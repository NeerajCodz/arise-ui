import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const read = (family) => readFileSync(new URL(
  `../../../src/ui/components/${family}/slider.tsx`, import.meta.url
), 'utf8');

test('Angular and Honeycomb slider thumb contours preserve a continuous edge and focused stroke', () => {
  for (const family of ['angular-corner', 'honey-comb']) {
    const source = read(family);
    assert.doesNotMatch(source, /clipPath|AC_CLIP_PATH|focus-visible:outline-none/, family);
    assert.match(source, /<SliderPrimitive\.Thumb key=\{index\}[\s\S]*?cyber-shape-frame/, family);
    assert.match(source, /\[--cyber-focus-width:3px\]/, family);
  }
  assert.match(read('honey-comb'), /cyber-shape-hex-flat/);
});

test('Pill track and thumb are curved rather than angular and use ordinary native focus', () => {
  const source = read('pill');
  assert.doesNotMatch(source, /clipPath|AC_CLIP_PATH/);
  assert.match(source, /<SliderPrimitive\.Track[^>]*rounded-full/);
  assert.match(source, /<SliderPrimitive\.Thumb[^>]*rounded-full[^>]*focus-visible:outline-2/);
});
