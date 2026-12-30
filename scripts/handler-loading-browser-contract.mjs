import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const mappingKey = /["']\.\.\/components\/large\/button\.tsx["']/g;
const mappingImport = /["']\.\.\/components\/large\/button\.tsx["']\s*:\s*\(\)\s*=>\s*(?:[\w$]+\(\s*\(\)\s*=>\s*)?import\(\s*["']\.\/(button-[\w-]+\.js)["']\s*\)/g;

// Resolve the actual Vite dynamic-import mapping, not a guessed chunk name.
// Require one canonical path mapping and an emitted flat button asset.
export function resolveLargeButtonChunk(sources, assetNames) {
  const keys = sources.flatMap(source => [...source.matchAll(mappingKey)]);
  const matches = sources.flatMap(source => [...source.matchAll(mappingImport)]);
  assert.equal(keys.length, 1, 'large button lazy mapping must occur exactly once');
  assert.equal(matches.length, 1, 'cannot resolve exact emitted large button chunk');
  const name = matches[0][1];
  assert.ok(assetNames.includes(name), 'mapped lazy chunk is absent from production build');
  return name;
}

export function findLargeButtonChunk(dist = 'dist') {
  const directory = join(dist, 'assets');
  const assets = readdirSync(directory, { withFileTypes: true })
    .filter(entry => entry.isFile() && /^[\w-]+\.js$/.test(entry.name))
    .map(entry => entry.name);
  const sources = assets.map(name => readFileSync(join(directory, name), 'utf8'));
  return resolveLargeButtonChunk(sources, assets);
}

function pendingLargeButtonSnapshot() {
  const family = document.querySelector('[data-showcase-family="large"]');
  if (!family) return null;
  const placeholders = family.querySelectorAll('.arise-handler-loading');
  if (!placeholders.length) return null;
  const placeholder = placeholders[0];
  window.__ariseHeldHandlerLoading ??= placeholder;
  const style = getComputedStyle(placeholder), rect = placeholder.getBoundingClientRect();
  return {
    count: placeholders.length,
    same: placeholder === window.__ariseHeldHandlerLoading,
    nativeButtons: family.querySelectorAll('button').length,
    width: rect.width,
    height: rect.height,
    animationName: style.animationName,
    animationDuration: style.animationDuration,
    animationIterations: style.animationIterationCount,
    opacity: Number(style.opacity),
  };
}

export function assertPendingHandlerLoading(state, mode, initial = state) {
  assert.equal(state.count, 1, mode + ': one real loading placeholder');
  assert.equal(state.same, true, mode + ': same pending native node');
  assert.equal(state.nativeButtons, 0, mode + ': unresolved family already rendered a button');
  assert.ok(Math.abs(state.width - 96) <= .5 && Math.abs(state.height - 40) <= .5, mode + ': fallback dimensions changed');
  assert.equal(state.width, initial.width, mode + ': fallback width changed with media');
  assert.equal(state.height, initial.height, mode + ': fallback height changed with media');
  if (mode === 'normal') {
    assert.equal(state.animationName, 'arise-handler-loading-pulse');
    assert.equal(state.animationDuration, '1.2s');
    assert.equal(state.animationIterations, '2');
    assert.ok(state.opacity >= .849 && state.opacity <= 1, 'loading pulse must remain low-amplitude');
  } else {
    assert.equal(state.animationName, 'none', mode + ': decorative loading motion');
    assert.equal(state.opacity, 1, mode + ': dimmed static placeholder');
  }
}

function loadedLargeButtonSnapshot() {
  const family = document.querySelector('[data-showcase-family="large"]');
  if (!family || family.querySelectorAll('button').length !== 1) return null;
  return {
    families: [...document.querySelectorAll('[data-showcase-family]')].map(node => node.dataset.showcaseFamily),
    buttonCount: document.querySelectorAll('[data-showcase-family] button').length,
    fallbacks: document.querySelectorAll('[data-showcase-family] .arise-handler-loading').length,
    largeFallbackDisconnected: window.__ariseHeldHandlerLoading?.isConnected === false,
  };
}

// Use the existing production gallery visit. Pause exactly one real local JS
// request at its request stage, observe genuine Suspense while it is held,
// then release it and require the actual native family implementations.
export async function assertHandlerLoadingMotion({
  send, evaluate, poll, settle, setMedia, origin, heldLazyRequests, expectedFamilies,
}) {
  const host = new URL(origin);
  assert.ok(host.protocol === 'http:' && host.hostname === '127.0.0.1' &&
    host.pathname === '/' && !host.search && !host.hash && !host.username && !host.password,
  'loading witness must use the established loopback preview');
  const lazyUrl = new URL('/assets/' + findLargeButtonChunk(), host).href;
  assert.equal(heldLazyRequests.length, 0, 'unexpected previous paused request');
  const continued = new Set();
  let fetchEnabled = false, cacheTouched = false, failure;

  async function releasePending() {
    for (const request of heldLazyRequests) {
      if (continued.has(request.requestId)) continue;
      await send('Fetch.continueRequest', { requestId: request.requestId });
      continued.add(request.requestId);
    }
  }
  const pending = () => evaluate('(' + pendingLargeButtonSnapshot.toString() + ')()');
  try {
    await setMedia(false, false);
    cacheTouched = true;
    await send('Network.setCacheDisabled', { cacheDisabled: true });
    fetchEnabled = true;
    await send('Fetch.enable', { patterns: [{ urlPattern: lazyUrl, requestStage: 'Request' }] });
    const navigation = await send('Page.navigate', { url: origin + '/ui/button' });
    assert.ok(!navigation.errorText, navigation.errorText);
    await poll('actual large button lazy network request', () => heldLazyRequests.length > 0);
    assert.equal(heldLazyRequests.length, 1, 'expected exactly one held import request');
    const request = heldLazyRequests[0];
    assert.ok(typeof request.requestId === 'string' && request.requestId.length > 0);
    assert.equal(request.request.url, lazyUrl);
    assert.equal(request.request.method, 'GET');
    assert.equal(request.responseStatusCode, undefined, 'must hold a request before its response');

    const normal = await poll('actual pending large button fallback', pending);
    assertPendingHandlerLoading(normal, 'normal');
    await setMedia(false, true);
    assertPendingHandlerLoading(await pending(), 'reduced', normal);
    await setMedia(true, false);
    assertPendingHandlerLoading(await pending(), 'forced', normal);
    assert.equal(heldLazyRequests.length, 1, 'unexpected additional paused requests');
    assert.equal(continued.size, 0, 'actual lazy import was not held across media changes');

    await setMedia(false, false);
    await releasePending();
    await send('Fetch.disable');
    fetchEnabled = false;

    const resolved = await poll('actual loaded native buttons after lazy request release', async () => {
      const state = await evaluate('(' + loadedLargeButtonSnapshot.toString() + ')()');
      return state?.buttonCount === expectedFamilies.length ? state : null;
    });
    assert.deepEqual(resolved.families, [...expectedFamilies]);
    assert.equal(resolved.fallbacks, 0, 'loading placeholders remained after real family mounts');
    assert.equal(resolved.largeFallbackDisconnected, true, 'original pending node did not unmount');
    await settle();
  } catch (error) {
    failure = error;
    throw error;
  } finally {
    const failures = [];
    async function attempt(action) { try { await action(); } catch (error) { failures.push(error); } }
    if (fetchEnabled) {
      await attempt(releasePending);
      await attempt(() => send('Fetch.disable'));
    }
    if (cacheTouched) await attempt(() => send('Network.setCacheDisabled', { cacheDisabled: false }));
    await attempt(() => setMedia(false, false));
    await attempt(() => evaluate('delete window.__ariseHeldHandlerLoading'));
    heldLazyRequests.length = 0;
    if (failures.length) throw new AggregateError(failure ? [failure, ...failures] : failures, 'handler loading browser cleanup failed');
  }
}
