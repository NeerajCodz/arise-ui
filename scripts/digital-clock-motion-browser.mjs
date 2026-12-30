import assert from 'node:assert/strict';

const families = ['large', 'matrix-grid', 'raised', 'terminal-window'];
const pulse = 'arise-clock-separator-pulse';
const effectsControl = 'button[aria-label="Effects"]';

// Execute inside the real built gallery. Retain only observational references
// while switching display preferences and clicking the native FX control.
function clockMotionSnapshot() {
  if (location.pathname !== '/ui/digital-clock') return null;
  const names = ['large', 'matrix-grid', 'raised', 'terminal-window'];
  const defaultTime = document.querySelector('[data-showcase-family="default"] time[data-clock-time]');
  const effectsButton = document.querySelector('button[aria-label="Effects"]');
  if (!defaultTime || !effectsButton) return null;

  const nodes = names.map(family => {
    const tile = document.querySelector('[data-showcase-family="' + family + '"]');
    const colons = [...(tile?.querySelectorAll('[data-arise-clock-separator]') || [])];
    const root = colons[0]?.parentElement;
    if (!root) return null;
    const digits = [...root.children].filter(child => !child.hasAttribute('data-arise-clock-separator'));
    return { root, colons, digits };
  });
  if (nodes.some(node => !node)) return null;
  window.__ariseDigitalClockMotionWitness ??= { defaultTime, nodes };
  const previous = window.__ariseDigitalClockMotionWitness;
  const sameNodes = (before, after) => before.length === after.length && before.every((node, i) => node === after[i]);
  const paint = node => {
    const style = getComputedStyle(node);
    return {
      name: style.animationName, opacity: Number(style.opacity),
      duration: style.animationDuration, iterations: style.animationIterationCount,
      animations: node.getAnimations().map(animation => ({
        name: animation.animationName,
        endTime: Number(animation.effect?.getComputedTiming().endTime),
      })),
    };
  };
  const rows = nodes.map(({ root, colons, digits }, i) => ({
    family: names[i], text: root.textContent,
    same: root === previous.nodes[i].root &&
      sameNodes(previous.nodes[i].colons, colons) && sameNodes(previous.nodes[i].digits, digits),
    rootPaint: paint(root),
    digits: digits.map(node => ({ text: node.textContent, ...paint(node) })),
    colons: colons.map(node => {
      const rect = node.getBoundingClientRect();
      return {
        marker: node.dataset.ariseClockSeparator, text: node.textContent,
        width: rect.width, height: rect.height, ...paint(node),
      };
    }),
  }));
  const stamp = defaultTime.getAttribute('datetime');
  return {
    path: location.pathname,
    forced: matchMedia('(forced-colors: active)').matches,
    reduced: matchMedia('(prefers-reduced-motion: reduce)').matches,
    effects: effectsButton.getAttribute('aria-pressed') === 'true',
    rows, defaultClock: {
      same: defaultTime === previous.defaultTime,
      text: defaultTime.textContent,
      expected: new Intl.DateTimeFormat(undefined, { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false }).format(new Date(stamp)),
      stamp, ariaLive: defaultTime.getAttribute('aria-live'), ariaAtomic: defaultTime.getAttribute('aria-atomic'),
      ...paint(defaultTime),
    },
  };
}

function assertStatic(paint, label) {
  assert.equal(paint.name, 'none', label + ': animation');
  assert.equal(paint.opacity, 1, label + ': opacity');
  assert.deepEqual(paint.animations, [], label + ': active animations');
}

export function assertClockMotionSample(state, { forced, reduced, effects, baseline, requireTerminalAnimation = false }) {
  assert.equal(state.path, '/ui/digital-clock');
  assert.deepEqual([state.forced, state.reduced, state.effects], [forced, reduced, effects]);
  assert.deepEqual(state.rows.map(row => row.family), families);
  const time = state.defaultClock;
  assert.equal(time.same, true, 'native Default time node replaced');
  assert.ok(time.stamp && Number.isFinite(Date.parse(time.stamp)), 'native Default datetime');
  assert.equal(time.text, time.expected, 'native Default time readout');
  assert.deepEqual([time.ariaLive, time.ariaAtomic], ['polite', 'true'], 'native Default accessibility');
  assertStatic(time, 'Default time');

  for (const [index, row] of state.rows.entries()) {
    const family = row.family, terminal = family === 'terminal-window';
    assert.equal(row.same, true, family + ': clock or separator/digit nodes replaced');
    assert.match(row.text, /^\d{2}:\d{2}:\d{2}$/, family + ': readable time');
    assertStatic(row.rootPaint, family + ' host');
    assert.deepEqual(row.digits.map(digit => digit.text), row.text.split(':'), family + ': visible digit groups');
    for (const digit of row.digits) assertStatic(digit, family + ' digits');
    assert.equal(row.colons.length, 2, family + ': separator count');
    for (const [n, colon] of row.colons.entries()) {
      const label = family + ' separator ' + n;
      const marker = terminal && !effects ? 'static' : 'pulse';
      assert.equal(colon.marker, marker, label + ': motion marker');
      assert.equal(colon.text, ':', label + ': punctuation');
      assert.ok(colon.width > 0 && colon.height > 0, label + ': geometry');
      if (baseline) {
        const original = baseline.rows[index].colons[n];
        assert.ok(Math.abs(colon.width - original.width) <= .5 &&
          Math.abs(colon.height - original.height) <= .5, label + ': layout changed');
      }
      if (forced || reduced || marker === 'static') {
        assertStatic(colon, label);
      } else {
        assert.deepEqual([colon.name, colon.duration, colon.iterations], [pulse, '2s', '2'], label + ': bounded pulse');
        assert.ok(colon.opacity >= .849 && colon.opacity <= 1, label + ': pulse opacity');
        for (const animation of colon.animations) {
          assert.deepEqual([animation.name, animation.endTime], [pulse, 4000], label + ': live finite animation');
        }
        if (terminal && requireTerminalAnimation) assert.equal(colon.animations.length, 1, label + ': actual FX animation did not start');
      }
    }
  }
}

function secondOfDay(text) {
  if (!/^\d{2}:\d{2}:\d{2}$/.test(text)) return NaN;
  const [h, m, s] = text.split(':').map(Number);
  return h < 24 && m < 60 && s < 60 ? h * 3600 + m * 60 + s : NaN;
}

// The source-backed Large/Matrix/Raised timers and native Default clock must
// keep advancing in each media mode. Terminal accepts a supplied snapshot,
// not a ticking clock contract, and is intentionally excluded.
export function clockTicksAdvanced(before, after) {
  if (!before || !after) return false;
  const stampDelta = Date.parse(after.defaultClock.stamp) - Date.parse(before.defaultClock.stamp);
  if (!(stampDelta > 0 && stampDelta <= 30_000) || after.defaultClock.text === before.defaultClock.text) return false;
  return families.slice(0, 3).every(family => {
    const a = before.rows.find(row => row.family === family);
    const b = after.rows.find(row => row.family === family);
    if (!a || !b) return false;
    const seconds = (secondOfDay(b.text) - secondOfDay(a.text) + 86_400) % 86_400;
    return seconds > 0 && seconds <= 30;
  });
}

export async function assertDigitalClockMotion({ send, evaluate, click, poll, setMedia, origin }) {
  const read = () => evaluate('(' + clockMotionSnapshot.toString() + ')()');
  let failure;
  try {
    await setMedia(false, false);
    const navigation = await send('Page.navigate', { url: origin + '/ui/digital-clock' });
    assert.ok(!navigation.errorText, navigation.errorText);
    const normal = await poll('actual digital clock faces', async () => {
      // First observe the real mounted faces; geometry reads may themselves
      // initiate font loading. Capture the baseline once that has settled.
      if (!(await read()) || !(await evaluate('document.fonts.status === "loaded"'))) return null;
      return read();
    });
    assertClockMotionSample(normal, { forced: false, reduced: false, effects: false });
    await click(effectsControl);
    const on = await poll('native Digital Clock FX on', async () => {
      const state = await read();
      return state?.effects && state.rows[3].colons.every(colon => colon.marker === 'pulse') ? state : null;
    });
    assertClockMotionSample(on, {
      forced: false, reduced: false, effects: true, baseline: normal, requireTerminalAnimation: true,
    });

    for (const { forced, reduced } of [{ forced: false, reduced: true }, { forced: true, reduced: false }]) {
      await setMedia(forced, reduced);
      const before = await read();
      const options = { forced, reduced, effects: true, baseline: normal };
      assertClockMotionSample(before, options);
      const after = await poll('real clock ticks: forced=' + forced + ' reduced=' + reduced, async () => {
        const state = await read();
        return clockTicksAdvanced(before, state) ? state : null;
      });
      assertClockMotionSample(after, options);
    }

    await setMedia(false, false);
    await click(effectsControl);
    const off = await poll('native Digital Clock FX off', async () => {
      const state = await read();
      return state && !state.effects && state.rows[3].colons.every(colon => colon.marker === 'static') ? state : null;
    });
    assertClockMotionSample(off, { forced: false, reduced: false, effects: false, baseline: normal });
  } catch (error) {
    failure = error;
    throw error;
  } finally {
    const failures = [];
    async function attempt(action) { try { await action(); } catch (error) { failures.push(error); } }
    await attempt(() => setMedia(false, false));
    await attempt(async () => {
      if (await evaluate('location.pathname === "/ui/digital-clock" && document.querySelector(\'button[aria-label="Effects"]\')?.getAttribute("aria-pressed") === "true"')) {
        await click(effectsControl);
        await poll('restore Digital Clock FX off', () => evaluate('document.querySelector(\'button[aria-label="Effects"]\')?.getAttribute("aria-pressed") === "false"'));
      }
    });
    await attempt(() => evaluate('delete window.__ariseDigitalClockMotionWitness'));
    if (failures.length) throw new AggregateError(failure ? [failure, ...failures] : failures, 'clock motion browser cleanup failed');
  }
}
