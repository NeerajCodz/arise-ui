import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
const read = (family, name) => readFileSync(new URL(
  `../../../src/ui/components/${family}/${name}.tsx`, import.meta.url
), 'utf8');

test('Angular and Honeycomb standalone and grouped toggles share guarded continuous contour and selected focus', () => {
  for (const family of ['angular-corner', 'honey-comb']) {
    const single = read(family, 'toggle');
    const grouped = read(family, 'toggle-group');
    assert.doesNotMatch(single + grouped, /clipPath:|AC_CLIP_PATH/);
    assert.match(single, /shouldUseShapeFrame\(style, asChild\)/);
    assert.match(single, /cyber-shape-frame/);
    assert.match(single, /data-\[state=on\]:\[--cyber-focus-color:/);
    assert.match(grouped, /toggleShapeClass\(props\.style, props\.asChild\)/);
    assert.match(grouped, /<ToggleGroupPrimitive\.Item\s+ref=\{ref\}/);
  }
});

test('Pill standalone and grouped toggles retain their rounded silhouette and visible focus', () => {
  const single = read('pill', 'toggle');
  const grouped = read('pill', 'toggle-group');
  assert.doesNotMatch(single + grouped, /clipPath|AC_CLIP_PATH/);
  assert.match(single, /rounded-full/);
  assert.match(single, /focus-visible:outline-2/);
  assert.match(grouped, /toggleVariants\(/);
});

test('Tactical HUD toggle focus is independent of its static bracket decoration', () => {
  const single = read('tactical-hud', 'toggle');
  const grouped = read('tactical-hud', 'toggle-group');
  assert.match(single, /focus-visible:outline-2 focus-visible:outline-offset-2/);
  assert.doesNotMatch(single, /focus-visible:outline-none/);
  assert.match(grouped, /toggleVariants\(/);
});
