import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
// The existing source-contract CI lane also runs the pure Spinner motion contracts.
import '../../../../../scripts/tests/spinner-motion.test.mjs';
import '../../../../../scripts/tests/spinner-motion-browser.test.mjs';

function source(file) {
  return readFileSync(new URL(`../../${file}`, import.meta.url), 'utf8');
}

test('each clipped live keyboard key uses a perimeter, while Pill is rounded', () => {
  for (const family of ['angular-corner', 'data-panel', 'energy-shield', 'holo-frame', 'quantum-gate', 'tactical-hud']) {
    const code = source(`${family}/kbd.tsx`);
    assert.match(code, /cyber-shape-frame/);
    assert.match(code, /--cyber-cut-tl/);
    assert.match(code, /--cyber-border-color/);
    assert.match(code, /<KbdBase/);
  }
  const pill = source('pill/kbd.tsx');
  assert.match(pill, /rounded-full/);
  assert.doesNotMatch(pill, /clipPath|clip-path|cyber-shape-frame/);
});

test('avatars frame their non-replaced root without changing the image element', () => {
  const angular = source('angular-corner/avatar.tsx');
  assert.match(angular, /cyber-shape-frame/);
  assert.match(angular, /--cyber-cut-tl:var\(--corner\)/);
  assert.match(angular, /shouldUseShapeFrame\(style, asChild\)/);
  assert.match(angular, /<AvatarImageBase/);
  const pill = source('pill/avatar.tsx');
  assert.match(pill, /shape === 'circle' \? 'rounded-full' : 'rounded-lg'/);
  assert.doesNotMatch(pill, /clipPath|clip-path/);
  const honey = source('honey-comb/avatar.tsx');
  assert.match(honey, /cyber-shape-frame cyber-shape-hex-flat/);
  assert.match(honey, /shouldUseShapeFrame\(style, asChild\)/);
  const fallback = honey.slice(honey.indexOf('const AvatarFallback'));
  assert.doesNotMatch(fallback, /border-\[|\brounded-full\b/);
});

test('HoneyComb analog and digital clocks preserve distinct clipped silhouettes', () => {
  const analog = source('honey-comb/analog-clock.tsx');
  const digital = source('honey-comb/digital-clock.tsx');
  assert.match(analog, /cyber-shape-frame cyber-shape-hex-pointed/);
  assert.match(analog, /--cyber-hex-pointed-inset:0%/);
  assert.match(digital, /cyber-shape-frame/);
  assert.match(digital, /--cyber-cut-tl:8px/);
  for (const code of [analog, digital]) assert.match(code, /shouldUseShapeFrame\(style\)/);
});

test('explicit native frame styles and arbitrary asChild elements opt out of the pseudo border', async () => {
  const { shouldUseShapeFrame } = await import('../shape-frame.ts');
  assert.equal(shouldUseShapeFrame(), true);
  assert.equal(shouldUseShapeFrame({ color: '#fff' }), true);
  assert.equal(shouldUseShapeFrame({ '--cyber-border-color': '#fff' }), true);
  assert.equal(shouldUseShapeFrame({}, true), false);
  for (const style of [{ clipPath: 'none' }, { clipPath: undefined }, { border: 0 }, { borderWidth: '4px' }, { borderColor: '#fff' }, { borderRadius: '100%' }, { position: 'static' }]) {
    assert.equal(shouldUseShapeFrame(style), false);
  }
});

test('public Avatar fallback follows the selected framed or pill root shape', () => {
  const handler = readFileSync(new URL('../../../handlers/avatar.tsx', import.meta.url), 'utf8');
  const fallback = handler.slice(handler.indexOf('const AvatarFallback'));
  assert.match(fallback, /React\.useContext\(AvatarContext\)/);
  assert.match(fallback, /version === 'angular-corner' \|\| version === 'honey-comb' \|\| version === 'pill'/);
  assert.match(fallback, /rounded-\[inherit\]/);
});
