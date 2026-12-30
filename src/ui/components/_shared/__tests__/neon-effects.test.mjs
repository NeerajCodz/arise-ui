import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import test from 'node:test';
import { getNeonGlow } from '../../neon/_effects.ts';
// Pure receipt regressions also run in the existing source-contract CI lane.
import '../../../../../scripts/tests/neon-paint-witness.test.mjs';

const glow = {
  default: 'shadow-[0_0_10px_var(--ne-primary)]',
  high: 'shadow-[0_0_20px_var(--ne-primary)]',
  inset: 'shadow-[inset_0_0_10px_var(--ne-primary)]',
  text: 'drop-shadow-[0_0_5px_var(--ne-primary)]',
};

test('legacy false and public string off both suppress every Neon glow', () => {
  for (const type of Object.keys(glow)) {
    assert.equal(getNeonGlow(false, type), '');
    assert.equal(getNeonGlow('off', type), '', type);
  }
});

test('legacy true, omitted effects and public string on retain the exact Neon classes', () => {
  for (const [type, expected] of Object.entries(glow)) {
    assert.equal(getNeonGlow(true, type), expected);
    assert.equal(getNeonGlow('on', type), expected);
    assert.equal(getNeonGlow(undefined, type), expected);
  }
});

const directory = new URL('../../neon/', import.meta.url);
const files = readdirSync(directory).filter((file) => file.endsWith('.tsx'));
const source = (file) => readFileSync(new URL(file, directory), 'utf8');

test('every Neon effect condition uses a normalized mode rather than truthiness', () => {
  const unnormalized = files.filter((file) => /\beffects\s*&&|&&\s*effects\b|\beffects\s*\?(?!:)/.test(source(file)));
  assert.deepEqual(unnormalized, []);
});

test('Neon component effect props accept the same modes as the family glow helper', () => {
  const booleanOnly = files.filter((file) => /effects\s*\?:\s*boolean\b/.test(source(file)));
  assert.deepEqual(booleanOnly, []);
});

test('decorative hover and focus glow on native field components is optional without removing focus indicators', () => {
  for (const [file, effectClass, focusClass] of [
    ['select.tsx', 'hover:shadow-[0_0_15px_var(--ne-primary)]', 'focus:ring-2'],
    ['textarea.tsx', 'focus-visible:shadow-[0_0_15px_var(--ne-primary)]', 'focus-visible:outline-2'],
  ]) {
    const code = source(file);
    const row = code.split('\n').find((line) => line.includes(effectClass));
    assert.ok(row?.includes('isNeonEffectEnabled(effects)'), file);
    assert.ok(code.includes(focusClass), file);
  }
});

test('Neon Card keeps a continuous native tube with layered optional light and caller shadow inference', () => {
  const card=source('card.tsx');
  assert.match(card,/rounded-none border-2 border-\[var\(--ne-primary\)\] bg-\[var\(--ne-bg\)\] text-\[var\(--ne-text\)\]/);
  assert.match(card,/inset_0_0_6px_color-mix\(in_srgb,transparent_80%,var\(--ne-primary\)\)/);
  assert.match(card,/inset_0_0_6px_color-mix\(in_srgb,transparent_70%,var\(--ne-primary\)\)/);
  assert.match(card,/0_0_40px_color-mix\(in_srgb,transparent_80%,var\(--ne-primary\)\)/);
  assert.match(card,/forced-colors:shadow-none/);
  assert.match(card,/isNeonEffectEnabled\(effects\)/);
  assert.match(card,/twMerge\(/);
  assert.doesNotMatch(card,/\banimate-|clipPath\s*:|clipPath=|cyber-shape-frame/);
});
