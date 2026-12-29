import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
const read = (family) => readFileSync(new URL(
  `../../../src/ui/components/${family}/tabs.tsx`, import.meta.url
), 'utf8');

test('cut tab skins use guarded contour and contrasting inner focus on the interactive selected face', () => {
  for (const family of ['angular-corner', 'honey-comb']) {
    const source = read(family);
    assert.doesNotMatch(source, /clipPath:|AC_CLIP_PATH/);
    assert.match(source, /shouldUseShapeFrame\((?:props\.)?style, props\.asChild\)/);
    assert.match(source, /cyber-shape-frame/);
    assert.match(source, /data-\[state=active\]:\[--cyber-focus-color:/);
    assert.match(source, /<TabsPrimitive\.Trigger\s+ref=\{ref\}/);
  }
});

test('Pill uses a capsule list and trigger with a rounded content pane and native focus', () => {
  const source = read('pill');
  assert.doesNotMatch(source, /clipPath|AC_CLIP_PATH/);
  assert.match(source, /<TabsPrimitive\.List[\s\S]+?rounded-full/);
  assert.match(source, /<TabsPrimitive\.Trigger[\s\S]+?rounded-full/);
  assert.match(source, /<TabsPrimitive\.Content[\s\S]+?rounded-2xl/);
  assert.match(source, /focus-visible:outline-2/);
});
