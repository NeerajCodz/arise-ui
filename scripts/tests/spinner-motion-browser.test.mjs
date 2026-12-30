import assert from 'node:assert/strict';
import test from 'node:test';
import { assertSpinnerMotionRows } from '../spinner-motion-browser.mjs';

const ink = 'rgb(255, 255, 255)';
const transparent = 'rgba(0, 0, 0, 0)';
const specs = [
  { name: 'default', label: 'Loading...', marker: 'spin', ring: true },
  { name: 'ghost', label: 'Loading...', marker: 'spin', ring: false },
  { name: 'static', label: 'Consumer loading (static)', marker: 'static', ring: true },
  { name: 'quantum-gate', label: 'Loading...', marker: 'spin', ring: true },
];
function sample({ reduced = false, forced = false, effects = true } = {}) {
  const rows = specs.map(item => {
    const spin = !reduced && !forced && item.marker === 'spin' && (item.name !== 'quantum-gate' || effects);
    return {
      name: item.name, same: true, hostCount: 1, spinCount: 1, visualCount: 1, tag: 'DIV',
      role: 'status', live: 'polite', label: item.label, statusCount: 1, liveCount: 1,
      marker: item.marker, leakedAnimated: false, width: 24, height: 24, visible: true,
      animation: spin ? 'spin' : 'none', duration: spin ? '1s' : '0s',
      iterations: spin ? 'infinite' : '1', runningSpin: spin ? 1 : 0,
      ring: item.ring,
      borderWidths: item.ring ? [2, 2, 2, 2] : [0, 0, 0, 0],
      borderStyles: item.ring ? ['solid','solid','solid','solid'] : ['none','none','none','none'],
      borderColors: item.ring ? (forced ? [ink,ink,transparent,transparent] : [ink,transparent,transparent,transparent]) : [],
      adjust: forced && item.ring ? 'none' : 'auto',
      stroke: item.ring ? '' : ink, strokeWidth: item.ring ? 0 : 2,
      opacity: item.ring || forced ? 1 : .5,
    };
  });
  return { reduced, forced, effects, ink, rows };
}
const opts = { reduced: false, forced: false, effects: true };

test('Spinner browser oracle requires a live normal semantic spin, explicit static state, and visible forced-color arc/ink', () => {
  const normal = sample();
  assertSpinnerMotionRows(normal, specs, opts);
  assertSpinnerMotionRows(sample({ effects: false }), specs, { ...opts, effects: false });
  assertSpinnerMotionRows(sample({ reduced: true }), specs, { ...opts, reduced: true, baseline: normal });
  assertSpinnerMotionRows(sample({ forced: true }), specs, { ...opts, forced: true, baseline: normal });
  for (const mutate of [
    s => { s.rows[0].runningSpin = 0; },
    s => { s.rows[0].role = ''; },
    s => { s.rows[1].spinCount = 2; },
    s => { s.rows[1].same = false; },
    s => { s.rows[1].leakedAnimated = true; },
    s => { s.rows[2].animation = 'spin'; },
    s => { s.rows[3].liveCount = 2; },
  ]) {
    const broken = structuredClone(normal);
    mutate(broken);
    assert.throws(() => assertSpinnerMotionRows(broken, specs, opts));
  }
  for (const mutate of [
    s => { s.rows[0].borderColors = [ink,ink,ink,ink]; },
    s => { s.rows[0].adjust = 'auto'; },
    s => { s.rows[0].borderWidths[0] = 0; },
    s => { s.rows[1].stroke = transparent; },
    s => { s.rows[1].opacity = .5; },
    s => { s.rows[2].width = 30; },
    s => { s.rows[3].animation = 'spin'; },
  ]) {
    const broken = sample({ forced: true });
    mutate(broken);
    assert.throws(() => assertSpinnerMotionRows(broken, specs, { ...opts, forced: true, baseline: normal }));
  }
});
