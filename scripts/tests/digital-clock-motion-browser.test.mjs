import assert from 'node:assert/strict';
import test from 'node:test';
import { assertClockMotionSample, clockTicksAdvanced } from '../digital-clock-motion-browser.mjs';

const staticPaint = { name: 'none', opacity: 1, animations: [] };
const pulsePaint = {
  name: 'arise-clock-separator-pulse', opacity: .9,
  duration: '2s', iterations: '2',
  animations: [{ name: 'arise-clock-separator-pulse', endTime: 4000 }],
};
function sample({ forced = false, reduced = false, effects = false, time = '12:34:56', stamp = '2026-12-30T12:34:56.000Z' } = {}) {
  const stationary = forced || reduced;
  const rows = ['large', 'matrix-grid', 'raised', 'terminal-window'].map(family => {
    const terminal = family === 'terminal-window';
    const marker = terminal && !effects ? 'static' : 'pulse';
    const paint = stationary || marker === 'static' ? staticPaint : pulsePaint;
    return {
      family, same: true, text: time, rootPaint: { ...staticPaint },
      digits: time.split(':').map(text => ({ text, ...staticPaint })),
      colons: [0, 1].map(() => ({ marker, text: ':', width: 7, height: 20, ...paint })),
    };
  });
  return {
    path: '/ui/digital-clock', forced, reduced, effects, rows,
    defaultClock: { same: true, text: time, expected: time, stamp, ariaLive: 'polite', ariaAtomic: 'true', ...staticPaint },
  };
}

test('live snapshot oracle rejects substituted clocks, animated digits, wrong separator geometry and non-finite motion', () => {
  const normal = sample();
  assertClockMotionSample(normal, { forced: false, reduced: false, effects: false });
  const fx = sample({ effects: true });
  assertClockMotionSample(fx, { forced: false, reduced: false, effects: true, baseline: normal, requireTerminalAnimation: true });
  assertClockMotionSample(sample({ reduced: true, effects: true }), { forced: false, reduced: true, effects: true, baseline: normal });
  assertClockMotionSample(sample({ forced: true, effects: true }), { forced: true, reduced: false, effects: true, baseline: normal });

  for (const mutate of [
    s => { s.rows[0].same = false; },
    s => { s.rows[1].digits[0].opacity = .5; },
    s => { s.rows[2].rootPaint.name = 'pulse'; },
    s => { s.rows[2].colons[0].iterations = 'infinite'; },
    s => { s.rows[0].colons[1].width = 11; },
    s => { s.rows[3].colons[0].marker = 'static'; },
    s => { s.rows[3].colons[0].animations = []; },
    s => { s.defaultClock.expected = '99:99:99'; },
  ]) {
    // Clone to avoid sharing nested paint fixtures through mutation.
    const broken = structuredClone(fx);
    mutate(broken);
    assert.throws(() => assertClockMotionSample(broken, { forced: false, reduced: false, effects: true, baseline: normal, requireTerminalAnimation: true }));
  }
  const reduced = sample({ reduced: true, effects: true });
  reduced.rows[0].colons[0].name = 'arise-clock-separator-pulse';
  assert.throws(() => assertClockMotionSample(reduced, { forced: false, reduced: true, effects: true, baseline: normal }));
});

test('clock tick oracle requires forward visible data in all three real ticking families and native default datetime, not Terminal snapshot', () => {
  const first = sample({ reduced: true });
  const advanced = sample({ reduced: true, time: '12:34:57', stamp: '2026-12-30T12:34:57.000Z' });
  advanced.rows[3] = first.rows[3];
  assert.equal(clockTicksAdvanced(first, advanced), true);
  for (let i = 0; i < 3; i++) {
    const stale = structuredClone(advanced);
    stale.rows[i].text = first.rows[i].text;
    assert.equal(clockTicksAdvanced(first, stale), false);
  }
  const staleDate = structuredClone(advanced);
  staleDate.defaultClock.stamp = first.defaultClock.stamp;
  assert.equal(clockTicksAdvanced(first, staleDate), false);
  const midnight = sample({ time: '23:59:59', stamp: '2026-12-30T23:59:59.000Z' });
  const next = sample({ time: '00:00:00', stamp: '2026-12-31T00:00:00.000Z' });
  assert.equal(clockTicksAdvanced(midnight, next), true);
  assert.equal(clockTicksAdvanced(next, midnight), false);
});
