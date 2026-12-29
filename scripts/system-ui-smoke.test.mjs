import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import test from 'node:test';
import { setTimeout as delay } from 'node:timers/promises';

const origin = 'http://127.0.0.1:4173';

// The strict-port preview's own stdout must announce this exact origin before
// any readiness request. Never mistake an existing process for our test server.
function previewReady(stdout) {
  const plain = stdout.replace(/\x1b\[[0-?]*[ -/]*[@-~]/g, '');
  return /(?:^|\r?\n)[ \t]*(?:➜[ \t]*)?Local:[ \t]*http:\/\/127\.0\.0\.1:4173\/[ \t]*(?:\r?\n|$)/.test(plain);
}

function devToolsPort(text) {
  const first = text.split(/\r?\n/, 1)[0];
  const port = Number(first);
  assert.ok(/^\d{1,5}$/.test(first) && Number.isInteger(port) && port >= 1 && port <= 65535,
    'Invalid DevToolsActivePort');
  return port;
}

function pageSocketUrl(target, port) {
  assert.ok(Number.isInteger(port) && port >= 1 && port <= 65535, 'Invalid DevTools port');
  const url = new URL(target);
  assert.ok(url.protocol === 'ws:' && url.hostname === '127.0.0.1' &&
    Number(url.port || '80') === port && !url.username && !url.password &&
    !url.search && !url.hash && /^\/devtools\/page\/[a-zA-Z0-9_-]+$/.test(url.pathname),
  'DevTools target must be a loopback page socket on the allocated port');
  return url.href;
}

function allShellsInState(values, expected) {
  return Array.isArray(values) && values.length === 7 && values.every(value => value === expected);
}

function assertSnapshot(state, width) {
  assert.equal(state.path, '/ui/system');
  assert.equal(state.heading, 'System UI');
  assert.equal(state.viewport, width);
  assert.ok(state.clientWidth > 0 && state.clientWidth <= width + 1 && state.scrollWidth <= state.clientWidth + 1,
    'horizontal document overflow: ' + JSON.stringify(state));
  assert.deepEqual(state.navLinks, ['/', '/panels', '/elements', '/ui'], 'missing or unexpected navigation links');
  assert.equal(state.bounds.length, 5, 'missing showcase or navigation bounds');
  for (const [left, right] of state.bounds) {
    assert.ok(Number.isFinite(left) && Number.isFinite(right) &&
      left >= -1 && right <= width + 1 && right <= state.clientWidth + 1 && right > left,
      'element outside viewport: ' + JSON.stringify({ width, left, right }));
  }
  assert.deepEqual(state.readiness, { min: '0', max: '100', now: '72' });
  assert.deepEqual(state.objective, { min: '0', max: '100', now: '50', text: '2 of 4 tasks complete' });
}

test('snapshot checks reject overflow and incorrect accessible progress', () => {
  const good = { path: '/ui/system', heading: 'System UI', viewport: 320, clientWidth: 320,
    scrollWidth: 320, navLinks: ['/', '/panels', '/elements', '/ui'],
    bounds: [[0, 320], [4, 76], [78, 153], [155, 231], [233, 316]],
    readiness: { min: '0', max: '100', now: '72' },
    objective: { min: '0', max: '100', now: '50', text: '2 of 4 tasks complete' } };
  assert.doesNotThrow(() => assertSnapshot(good, 320));
  assert.throws(() => assertSnapshot({ ...good, scrollWidth: 380 }, 320), /horizontal document overflow/);
  assert.throws(() => assertSnapshot({ ...good, bounds: [[-20, 320], ...good.bounds.slice(1)] }, 320), /element outside viewport/);
  assert.throws(() => assertSnapshot({ ...good, clientWidth: 300, scrollWidth: 300 }, 320), /element outside viewport/);
  assert.throws(() => assertSnapshot({ ...good, navLinks: ['/'] }, 320), /missing or unexpected navigation links/);
  assert.throws(() => assertSnapshot({ ...good, bounds: good.bounds.slice(0, 4) }, 320), /missing showcase or navigation bounds/);
  assert.throws(() => assertSnapshot({ ...good, readiness: { ...good.readiness, now: '0' } }, 320));
  assert.throws(() => assertSnapshot({ ...good, objective: { ...good.objective, text: '50%' } }, 320));
});

test('readiness and DevTools identity checks reject the wrong service or target', () => {
  assert.equal(previewReady('  ➜  Local:   http://127.0.0.1:4173/\n'), true);
  assert.equal(previewReady('  \x1b[32m➜\x1b[0m  \x1b[1mLocal\x1b[0m:   http://127.0.0.1:4173/\n'), true);
  for (const output of ['http://127.0.0.1:4173/', 'Local: http://127.0.0.1:4174/\n',
    'Local: http://localhost:4173/\n', 'Local: http://127.0.0.1:4173/other\n']) {
    assert.equal(previewReady(output), false, output);
  }
  assert.equal(devToolsPort('43210\n/devtools/browser/fixture\n'), 43210);
  for (const value of ['', '0\n', '65536\n', '1e2\n', ' 123\n']) assert.throws(() => devToolsPort(value));
  assert.equal(pageSocketUrl('ws://127.0.0.1:43210/devtools/page/fixture', 43210),
    'ws://127.0.0.1:43210/devtools/page/fixture');
  for (const target of ['ws://127.0.0.1:43211/devtools/page/fixture',
    'ws://localhost:43210/devtools/page/fixture', 'wss://127.0.0.1:43210/devtools/page/fixture',
    'ws://u@127.0.0.1:43210/devtools/page/fixture', 'ws://127.0.0.1:43210/devtools/browser/id',
    'ws://127.0.0.1:43210/devtools/page/id?x=1']) assert.throws(() => pageSocketUrl(target, 43210));
});

test('effects check requires all seven restored surfaces instead of a vacuous match', () => {
  assert.equal(allShellsInState(Array(7).fill('on'), 'on'), true);
  for (const values of [[], Array(6).fill('on'), Array(8).fill('on'),
    ['off', ...Array(6).fill('on')]]) assert.equal(allShellsInState(values, 'on'), false);
});

async function stopProcess(child, exited, command, pause = delay) {
  if (!exited()) child.kill('SIGTERM');
  for (let i = 0; i < 20 && !exited(); i++) await pause(100);
  if (!exited()) child.kill('SIGKILL');
  // A signal request is not termination. Wait for the actual exit before
  // considering the temporary browser profile eligible for removal.
  for (let i = 0; i < 50 && !exited(); i++) await pause(100);
  if (!exited()) throw Error('Process did not exit after SIGKILL: ' + command);
}

test('process cleanup waits after SIGKILL and rejects an unconfirmed exit', async () => {
  const signals = [];
  let postKillWaits = 0, finished = false;
  const child = { kill: signal => signals.push(signal) };
  await stopProcess(child, () => finished, 'fixture', async () => {
    if (signals.includes('SIGKILL') && ++postKillWaits === 3) finished = true;
  });
  assert.deepEqual(signals, ['SIGTERM', 'SIGKILL']);
  assert.equal(postKillWaits, 3);
  await assert.rejects(() => stopProcess({ kill() {} }, () => false, 'fixture', async () => {}),
    /did not exit after SIGKILL/);
});

function launch(command, args) {
  const child = spawn(command, args, { stdio: ['ignore', 'pipe', 'pipe'] });
  let output = '', stdout = '', failure;
  for (const stream of [child.stdout, child.stderr]) {
    stream.on('data', chunk => {
      output = (output + String(chunk)).slice(-4000);
      if (stream === child.stdout) stdout = (stdout + String(chunk)).slice(-4000);
    });
  }
  child.on('error', error => { failure = error; });
  const exited = () => child.exitCode !== null || child.signalCode !== null ||
    (child.pid === undefined && failure !== undefined);
  return {
    stdout: () => stdout,
    check() {
      if (failure || exited()) throw Error('Process failed: ' + command + '\n' + (failure || child.exitCode || child.signalCode) + '\n' + output);
    },
    stop: () => stopProcess(child, exited, command),
  };
}

async function poll(label, fn, health = () => {}) {
  let last;
  const deadline = Date.now() + 20_000;
  while (Date.now() < deadline) {
    health();
    try { last = await fn(); if (last) return last; } catch (error) { last = String(error); }
    await delay(200);
  }
  throw Error('Timed out: ' + label + (last ? ' (' + last + ')' : ''));
}

async function connect(url, onEvent) {
  const socket = new WebSocket(url);
  const pending = new Map();
  let id = 0, connectionError;
  socket.addEventListener('error', () => { connectionError = Error('Chrome DevTools connection error'); });
  socket.addEventListener('message', ({ data }) => {
    const message = JSON.parse(String(data));
    if (!message.id) { onEvent(message); return; }
    const job = pending.get(message.id);
    if (!job) return;
    pending.delete(message.id);
    message.error ? job.reject(Error(JSON.stringify(message.error))) : job.resolve(message.result);
  });
  socket.addEventListener('close', () => {
    for (const job of pending.values()) job.reject(Error('DevTools socket closed'));
    pending.clear();
  });
  try {
    await poll('DevTools connection', () => socket.readyState === WebSocket.OPEN, () => {
      if (connectionError || socket.readyState === WebSocket.CLOSED) throw connectionError || Error('Chrome DevTools socket closed before opening');
    });
  } catch (error) { socket.close(); throw error; }
  function send(method, params = {}) {
    const requestId = ++id;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => { pending.delete(requestId); reject(Error('DevTools timeout: ' + method)); }, 6000);
      pending.set(requestId, {
        resolve(result) { clearTimeout(timer); resolve(result); },
        reject(error) { clearTimeout(timer); reject(error); },
      });
      try { socket.send(JSON.stringify({ id: requestId, method, params })); }
      catch (error) { pending.get(requestId)?.reject(error); pending.delete(requestId); }
    });
  }
  return { send, close: () => socket.close() };
}

function pageSnapshot() {
  const preview = document.querySelector('.arise-system-preview');
  const links = [...document.querySelectorAll('nav a')];
  function progress(label, text) {
    const el = preview?.querySelector('[role="progressbar"][aria-label="' + label + '"]');
    return el && { min: el.getAttribute('aria-valuemin'), max: el.getAttribute('aria-valuemax'),
      now: el.getAttribute('aria-valuenow'), ...(text ? { text: el.getAttribute('aria-valuetext') } : {}) };
  }
  return {
    path: location.pathname, heading: preview?.querySelector('h1')?.textContent, viewport: innerWidth,
    clientWidth: document.documentElement.clientWidth, scrollWidth: document.documentElement.scrollWidth,
    navLinks: links.map(el => el.getAttribute('href')),
    bounds: [preview, ...links].filter(Boolean).map(el => {
      const { left, right } = el.getBoundingClientRect(); return [left, right];
    }),
    readiness: progress('Readiness', false), objective: progress('Objective completion', true),
  };
}

test('built System UI on real Chrome/Chromium', { timeout: 120_000 }, async () => {
  assert.ok(existsSync('dist/index.html'), 'Build must succeed before browser smoke');
  const chrome = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser']
    .find(existsSync);
  assert.ok(chrome, 'No installed Chrome/Chromium binary on runner (no download fallback)');
  const profile = await mkdtemp(join(tmpdir(), 'arise-smoke-'));
  let preview, browser, cdp, testError;
  const errors = [], fontWarnings = [];
  const localRequests = new Set();
  const onEvent = ({ method, params: p }) => {
    if (method === 'Runtime.exceptionThrown') errors.push(p.exceptionDetails.text + ': ' + (p.exceptionDetails.exception?.description || ''));
    if (method === 'Runtime.consoleAPICalled' && ['error', 'assert'].includes(p.type)) {
      errors.push('console.' + p.type + ': ' + p.args.map(arg => arg.description || String(arg.value)).join(' '));
    }
    if (method === 'Log.entryAdded' && p.entry.level === 'error') {
      let optionalFont = false;
      try { optionalFont = p.entry.source === 'network' && ['fonts.googleapis.com', 'fonts.gstatic.com'].includes(new URL(p.entry.url).hostname); } catch {}
      (optionalFont ? fontWarnings : errors).push(p.entry.text);
    }
    if (method === 'Network.requestWillBeSent' && p.request.url.startsWith(origin + '/')) localRequests.add(p.requestId);
    if (method === 'Network.responseReceived' && p.response.url.startsWith(origin + '/') && p.response.status >= 400) {
      errors.push('HTTP ' + p.response.status + ': ' + p.response.url);
    }
    if (method === 'Network.loadingFailed' && localRequests.has(p.requestId) && !p.canceled) errors.push('Local resource failed: ' + p.errorText);
  };
  try {
    preview = launch(process.execPath, [resolve('node_modules/vite/bin/vite.js'), 'preview',
      '--host', '127.0.0.1', '--port', '4173', '--strictPort']);
    await poll('own Vite preview listen announcement', () => previewReady(preview.stdout()), preview.check);
    await poll('built app preview', async () => (await fetch(origin + '/ui/system',
      { signal: AbortSignal.timeout(1000), redirect: 'error' })).ok, preview.check);
    preview.check();
    browser = launch(chrome, ['--headless=new', '--remote-debugging-address=127.0.0.1',
      '--remote-debugging-port=0', '--user-data-dir=' + profile, '--no-first-run', '--no-default-browser-check',
      '--disable-background-networking', '--disable-dev-shm-usage', 'about:blank']);
    const port = await poll('Chrome DevToolsActivePort', async () => devToolsPort(await readFile(join(profile, 'DevToolsActivePort'), 'utf8')), browser.check);
    const target = await poll('Chrome page target', async () => {
      const tabs = await (await fetch('http://127.0.0.1:' + port + '/json/list', { signal: AbortSignal.timeout(1000), redirect: 'error' })).json();
      const url = tabs.find(tab => tab.type === 'page' && tab.url === 'about:blank')?.webSocketDebuggerUrl;
      return url && pageSocketUrl(url, port);
    }, browser.check);
    cdp = await connect(target, onEvent);
    const send = cdp.send;
    for (const domain of ['Runtime', 'Page', 'Network', 'Log']) await send(domain + '.enable');
    async function evaluate(expression) {
      const result = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
      if (result.exceptionDetails) throw Error('Page evaluation: ' + JSON.stringify(result.exceptionDetails));
      return result.result?.value;
    }
    async function viewport(width) {
      await send('Emulation.setDeviceMetricsOverride', { width, height: 900, deviceScaleFactor: 1, mobile: false });
      await evaluate('new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))');
    }
    async function click(selector) {
      const point = await evaluate('(() => { const el = document.querySelector(' + JSON.stringify(selector) +
        '); if (!el) throw Error("Missing control"); el.scrollIntoView({ block: "center", inline: "center" }); const r = el.getBoundingClientRect(); return { x: r.left + r.width/2, y: r.top + r.height/2 }; })()');
      assert.equal(await evaluate('document.querySelector(' + JSON.stringify(selector) + ').contains(document.elementFromPoint(' + point.x + ',' + point.y + '))'), true, 'Control obscured: ' + selector);
      await send('Input.dispatchMouseEvent', { type: 'mousePressed', ...point, button: 'left', clickCount: 1 });
      await send('Input.dispatchMouseEvent', { type: 'mouseReleased', ...point, button: 'left', clickCount: 1 });
    }

    await viewport(1440);
    const navigation = await send('Page.navigate', { url: origin + '/ui/system' });
    assert.ok(!navigation.errorText, navigation.errorText);
    await poll('System UI and both progress bars', () => evaluate('document.querySelector(".arise-system-preview h1")?.textContent === "System UI" && document.querySelectorAll(".arise-system-preview [role=progressbar]").length === 2'));
    await delay(400);
    assertSnapshot(await evaluate('(' + pageSnapshot.toString() + ')()'), 1440);

    const dismiss = 'button[aria-label="Dismiss sample briefing"]';
    const restore = '.arise-system-preview__controls button:not([aria-pressed])';
    const glow = '.arise-system-preview__controls button[aria-pressed]';
    await click(dismiss);
    await poll('dismissal and focus restoration', () => evaluate('!document.querySelector(' + JSON.stringify(dismiss) + ') && document.activeElement === document.querySelector(' + JSON.stringify(restore) + ')'));
    await click(restore);
    await poll('restored field briefing', () => evaluate('!!document.querySelector(' + JSON.stringify(dismiss) + ') && document.querySelectorAll(".arise-system-preview .arise-system-shell").length === 7'));
    for (const [pressed, value] of [['false', 'off'], ['true', 'on']]) {
      await click(glow);
      await poll('panel glow ' + value, async () => {
        const state = await evaluate('({ pressed: document.querySelector(' + JSON.stringify(glow) +
          ').getAttribute("aria-pressed"), effects: [...document.querySelectorAll(".arise-system-preview .arise-system-shell")].map(el => el.dataset.effects) })');
        return state.pressed === pressed && allShellsInState(state.effects, value);
      });
    }
    console.log('PASS: 1440px, progress ARIA, dismissal/restore/focus and glow toggle');

    for (const width of [768, 320]) {
      await viewport(width);
      assertSnapshot(await evaluate('(' + pageSnapshot.toString() + ')()'), width);
      console.log('PASS: ' + width + 'px viewport and progress ARIA');
    }
    await delay(200);
    assert.deepEqual(errors, [], 'Unexpected browser errors');
    if (fontWarnings.length) console.log('Optional Google Fonts unavailable: ' + fontWarnings.join('; '));
  } catch (error) {
    testError = error;
    throw error;
  } finally {
    const failures = [];
    try {
      // Prefer a graceful Chrome close. CDP may close its socket before
      // replying, so actual process exit below is the cleanup authority.
      if (cdp) await cdp.send('Browser.close');
    } catch {} finally {
      try { cdp?.close(); } catch (error) { failures.push(error); }
    }
    const stopped = await Promise.allSettled([
      (async () => browser?.stop())(),
      (async () => preview?.stop())(),
    ]);
    for (const result of stopped) {
      if (result.status === 'rejected') failures.push(result.reason);
    }
    if (stopped[0].status === 'fulfilled') {
      try { await rm(profile, { recursive: true, force: true }); }
      catch (error) { failures.push(error); }
    } else {
      failures.push(Error('Browser termination unconfirmed; retaining temporary profile'));
    }
    if (failures.length) throw new AggregateError(testError ? [testError, ...failures] : failures, 'System smoke cleanup failed');
  }
});
