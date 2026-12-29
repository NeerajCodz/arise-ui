import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const read = (family) => readFileSync(new URL(
  `../../../src/ui/components/${family}/native-select.tsx`, import.meta.url
), 'utf8');

test('custom native select arrows reserve logical end padding and are decorative single-dropdown-only', () => {
  for (const family of ['default', 'large', 'matrix-grid', 'padding', 'raised']) {
    const source = read(family);
    assert.match(source, /<div dir=\{props\.dir\}/, family);
    assert.match(source, /const hasDisclosure = hasNativeSelectDisclosure\(props\)/, family);
    assert.match(source, /hasDisclosure[^\n]*appearance-none[^\n]*pe-(?:9|11)/, family);
    assert.match(source, /\{hasDisclosure && <ChevronDown aria-hidden="true"[^>]*end-[34]/, family);
    assert.doesNotMatch(source, /<ChevronDown[^>]*right-[34]/, family);
  }
});

test('only a single-row single-value native select has a disclosure', async () => {
  const { hasNativeSelectDisclosure } = await import(new URL(
    '../../../src/ui/components/_shared/native-select-display.ts', import.meta.url
  ));
  assert.equal(hasNativeSelectDisclosure({}), true);
  assert.equal(hasNativeSelectDisclosure({ size: 1 }), true);
  assert.equal(hasNativeSelectDisclosure({ size: 0, multiple: false }), true);
  assert.equal(hasNativeSelectDisclosure({ size: 3 }), false);
  assert.equal(hasNativeSelectDisclosure({ multiple: true }), false);
});
