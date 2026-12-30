import assert from 'node:assert/strict';
import test from 'node:test';
import { assertProgressMotionRows, assertDeterminateTransitionTrace, assertNoRangeTransition } from '../progress-motion-browser.mjs';

const specs = [
  { name: 'default', label: 'Packed motion default', units: 'samples', inline: false },
  { name: 'inline', label: 'Packed motion inline', units: 'samples', inline: true, caller: 'Caller inline motion' },
];
const highlight = 'rgb(52, 101, 164)';
function sample({ value = 7.5, indeterminate = false, reduced = false, forced = false } = {}) {
  const unknown = value === null || indeterminate;
  const fraction = unknown ? 0 : value / 20;
  const stationary = unknown || forced || reduced;
  return { reduced, forced, highlight, rows: specs.map(spec => ({
    name: spec.name, same: true, rootCount: 1, fillCount: 1, rootMarker: false,
    role: 'progressbar', label: spec.label, tabIndex: -1, aria: ['0','20',unknown ? null : String(value),unknown ? null : value + ' of 20 samples'],
    rootState: unknown ? 'indeterminate' : 'loading', fillState: unknown ? 'indeterminate' : 'loading',
    explicitUnknown: indeterminate, tag: spec.inline ? 'SPAN' : 'DIV',
    fillTag: spec.inline ? 'SPAN' : 'DIV', callerIntact: true, callerText: spec.caller ?? null,
    overflow: spec.inline ? 'visible' : 'hidden', width: 200, fillWidth: 200, fillHeight: 12,
    visibleFill: 200 * fraction, offset: 200 * (fraction - 1), visibility: unknown ? 'hidden' : 'visible',
    transition: stationary ? 'none' : 'transform', duration: stationary ? '0s' : '0.15s',
    activeTransforms: 0, color: forced ? highlight : 'rgb(0, 100, 200)', adjust: forced ? 'none' : 'auto',
    trackPaint: 'rgb(0, 0, 0)', pointer: spec.inline ? 'none' : null,
  })), events: [] };
}
const opts = { value: 7.5, indeterminate: false, reduced: false, forced: false };

test('range oracle rejects stale unknown paint, missing preference instant behavior, or replaced semantic/Slot hosts', () => {
  const normal = sample();
  assertProgressMotionRows(normal, specs, opts);
  assertProgressMotionRows(sample({ value: null }), specs, { ...opts, value: null, baseline: normal });
  assertProgressMotionRows(sample({ indeterminate: true }), specs, { ...opts, indeterminate: true, baseline: normal });
  assertProgressMotionRows(sample({ reduced: true }), specs, { ...opts, reduced: true, baseline: normal });
  assertProgressMotionRows(sample({ forced: true }), specs, { ...opts, forced: true, baseline: normal });
  for (const mutate of [
    s => { s.rows[0].transition = 'all'; },
    s => { s.rows[0].aria[2] = '12'; },
    s => { s.rows[0].offset = -100; },
    s => { s.rows[1].callerIntact = false; },
    s => { s.rows[1].same = false; },
    s => { s.rows[1].rootMarker = true; },
  ]) {
    const broken = structuredClone(normal);
    mutate(broken);
    assert.throws(() => assertProgressMotionRows(broken, specs, opts));
  }
  for (const mutate of [
    s => { s.rows[0].visibility = 'visible'; },
    s => { s.rows[0].visibleFill = 20; },
    s => { s.rows[1].transition = 'transform'; },
    s => { s.rows[1].activeTransforms = 1; },
    s => { s.rows[1].aria[2] = '7.5'; },
  ]) {
    const broken = sample({ indeterminate: true });
    mutate(broken);
    assert.throws(() => assertProgressMotionRows(broken, specs, { ...opts, indeterminate: true, baseline: normal }));
  }
  const forced = sample({ forced: true });
  forced.rows[0].color = forced.rows[0].trackPaint;
  assert.throws(() => assertProgressMotionRows(forced, specs, { ...opts, forced: true, baseline: normal }));
});

test('normal transition traces require genuine transform run/start/end in each actual fill; unknown and preferences cannot animate', () => {
  const events = specs.flatMap(spec => ['transitionrun','transitionstart','transitionend'].map(type => ({
    name: spec.name, type, property: 'transform', trusted: true,
    elapsed: type === 'transitionend' ? .15 : 0, now: '7.5', state: 'loading',
  })));
  assertDeterminateTransitionTrace(events, specs, 7.5);
  assertNoRangeTransition([]);
  assert.throws(() => assertNoRangeTransition(events));
  for (const change of [
    x => x.pop(),
    x => { x[0].trusted = false; },
    x => { x[2].elapsed = .3; },
    x => { x[0].property = 'opacity'; },
    x => { x[0].now = '13'; },
  ]) {
    const broken = structuredClone(events);
    change(broken);
    assert.throws(() => assertDeterminateTransitionTrace(broken, specs, 7.5));
  }
});
