import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
const read = file => readFileSync(new URL(`../../../${file}`, import.meta.url), 'utf8');

test('the four live framed buttons choose the paint based on the actual host, and icon wrappers reuse them', () => {
  for (const family of ['angular-corner', 'honey-comb', 'quantum-gate', 'energy-shield']) {
    const button = read(`src/ui/components/${family}/button.tsx`);
    assert.match(button, /buttonFrameClass\(/, family);
    assert.match(button, /cyber-shape-frame(?:-after)?/, family);
    assert.match(read(`src/ui/components/${family}/icon-button.tsx`), /<Button\b/, family);
  }
});

test('fallback keeps native border and keyboard outline, including forced colors', () => {
  const css = read('src/ui/styles/angular-buttons.css');
  assert.match(css, /\.arise-button-native-frame\s*\{[^}]*border:\s*var\(--cyber-border-width, 1px\) solid var\(--cyber-border-color, currentColor\)/);
  assert.match(css, /\.arise-button-native-frame:focus-visible\s*\{[^}]*outline:\s*var\(--cyber-focus-width, 2px\) solid var\(--cyber-focus-color, currentColor\)/);
  assert.match(css, /\.arise-button-native-frame--clipped:focus-visible\s*\{[^}]*outline-offset:\s*-3px/);
  assert.match(css, /@media \(forced-colors: active\)[\s\S]*\.arise-button-native-frame[\s\S]*CanvasText[\s\S]*Highlight/);
});

test('host selection conservatively guards both outer and child styles with the shared frame contract', () => {
  const helper = read('src/ui/components/_shared/button-frame.ts');
  assert.match(helper, /children\.type === 'button' \|\| children\.type === 'a'/);
  assert.match(helper, /shouldUseShapeFrame\(style, !standardHost\)/);
  assert.match(helper, /shouldUseShapeFrame\(childStyle\)/);
  for (const token of ['cyber-shape-frame', 'cyber-shape-frame-after', 'cyber-shape-hex-flat', 'cyber-shape-hex-pointed']) {
    assert.ok(helper.includes(token), token);
  }
});
