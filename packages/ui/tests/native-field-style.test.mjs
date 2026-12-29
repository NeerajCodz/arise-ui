import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const read = file => readFileSync(new URL(`../../../${file}`, import.meta.url), 'utf8');
const families = {
  'angular-corner': ['input', 'textarea', 'native-select'],
  'honey-comb': ['input', 'textarea', 'native-select'],
  'quantum-gate': ['input'],
};

test('all seven actual native gradient fields use the caller-style fallback', () => {
  for (const [family, names] of Object.entries(families)) for (const name of names) {
    const source = read(`src/ui/components/${family}/${name}.tsx`);
    assert.match(source, /nativeFieldFallbackClass\((?:props\.)?style\)/, `${family}/${name}`);
    assert.match(source, /ref=\{ref\}/);
  }
});

test('explicit gradient, border and clip overrides select fallback without affecting safe colors', async () => {
  const { nativeFieldFallbackClass } = await import('../../../src/ui/components/_shared/native-field-frame.ts');
  for (const style of [undefined, {}, { color: 'white', backgroundColor: '#121212' }, { padding: 4 }, { background: undefined, border: undefined, clipPath: undefined }]) {
    assert.equal(nativeFieldFallbackClass(style), '');
  }
  for (const style of [
    { background: '#121212' }, { backgroundImage: 'none' }, { backgroundSize: 'cover' },
    { backgroundPosition: 'center' }, { border: '0' }, { borderColor: 'red' }, { borderRadius: 8 },
    { backgroundClip: 'content-box' },
  ]) {
    assert.equal(nativeFieldFallbackClass(style), 'arise-angular-field--native');
  }
  for (const style of [{ clipPath: 'polygon(0 0,100% 0,100% 100%,0 100%)' }, { WebkitClipPath: 'inset(2px)' }]) {
    assert.equal(nativeFieldFallbackClass(style), 'arise-angular-field--native arise-angular-field--native-clipped');
  }
  assert.equal(nativeFieldFallbackClass({ clipPath: 'none' }), 'arise-angular-field--native');
});

test('native fallback retains real border and focus without painting or suppressing native CSS', () => {
  const css = read('src/ui/styles/angular-inputs.css');
  assert.match(css, /\.arise-angular-field\s*\{[^}]*border: 1px solid var\(--arise-field-edge\)/);
  assert.match(css, /\.arise-angular-field:focus\s*\{[^}]*outline: 2px solid var\(--arise-field-edge\)/);
  assert.match(css, /\.arise-angular-field--native-clipped:focus\s*\{[^}]*outline-offset:\s*-3px/);
  assert.match(css, /@supports[^}]+\.arise-angular-field:where\(:not\(\.arise-angular-field--native\)\)\s*\{/);
  assert.match(css, /\.arise-angular-field:where\(:not\(\.arise-angular-field--native\)\):focus\s*\{[^}]*outline: none/);
  // :where keeps specificity at the original level, so later forced-color
  // rules still replace the contour with CanvasText and Highlight.
  assert.match(css, /@media \(forced-colors: active\)[\s\S]*background-image: none[\s\S]*border: 1px solid CanvasText[\s\S]*outline: 2px solid Highlight/);
});
