import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import test from 'node:test';

const root = new URL('../../../src/ui/components/', import.meta.url);

test('each slider variant delegates count to the shared data-driven thumbs and has directional layout', () => {
  for (const family of readdirSync(root, { withFileTypes: true }).filter((item) =>
    item.isDirectory() && !item.name.startsWith('_')
  ).map((item) => item.name)) {
    const source = readFileSync(new URL(`${family}/slider.tsx`, root), 'utf8');
    assert.match(source, /<SliderThumbs value=\{props\.value\} defaultValue=\{props\.defaultValue\}/, family);
    assert.match(source, /renderThumb=\{\(index\) => \(/, family);
    assert.match(source, /<(?:SliderThumbBase|SliderPrimitive\.Thumb)\s+key=\{index\}/, family);
    assert.match(source, /data-\[orientation=vertical\]:flex-col/, family);
    assert.match(source, /data-\[orientation=vertical\]:h-full/, family);
    assert.match(source, /data-\[orientation=vertical\]:h-auto data-\[orientation=vertical\]:w-full/, family);
  }
});

test('controlled slider values determine thumb count before defaults; missing values retain one thumb', async () => {
  const { getSliderThumbCount } = await import(new URL('_shared/slider-values.ts', root));
  assert.equal(getSliderThumbCount({}), 1);
  assert.equal(getSliderThumbCount({ defaultValue: [0] }), 1);
  assert.equal(getSliderThumbCount({ defaultValue: [20, 80] }), 2);
  assert.equal(getSliderThumbCount({ value: [10, 50, 90], defaultValue: [0] }), 3);
  assert.equal(getSliderThumbCount({ value: [], defaultValue: [0] }), 0);
});

test('uncontrolled thumbs retain their initial count rather than reading a later defaultValue while controlled arrays can resize', () => {
  const source = readFileSync(new URL('_shared/slider-thumbs.tsx', root), 'utf8');
  assert.match(source, /useState\(\(\) => getSliderThumbCount\(\{ defaultValue \}\)\)/);
  assert.match(source, /value\?\.length \?\? initialCount/);
  assert.match(source, /Array\.from\(\{ length: count \}/);
});
