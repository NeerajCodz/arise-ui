import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const read = (file) => readFileSync(new URL(`../../../${file}`, import.meta.url), 'utf8');
const component = (name) => read(`src/ui/components/angular-corner/${name}.tsx`);

test('angular native fields keep their ref target and share the non-pseudo-element contour', () => {
  for (const [name, base] of [['input', 'InputBase'], ['textarea', 'TextareaBase'], ['native-select', 'NativeSelectBase']]) {
    const source = component(name);
    assert.match(source, /arise-angular-field/);
    assert.match(source, new RegExp(`<${base}\\b[\\s\\S]*?ref=\\{ref\\}`));
    assert.doesNotMatch(source, /clipPath|AC_CLIP_PATH|focus:ring-transparent/);
  }
  assert.match(component('input'), /visualType !== 'unstyled' && 'arise-angular-field'/);
});

test('angular native fields reserve a visible stroke for focus and leave native focus in forced colors', () => {
  const fields = read('src/ui/styles/angular-inputs.css');
  assert.match(fields, /\.arise-angular-field:focus\s*\{[^}]*--arise-field-width:\s*3px/);
  assert.match(fields, /\.arise-angular-field\[aria-invalid='true'\]/);
  assert.match(fields, /@media \(forced-colors: active\)\s*\{[\s\S]*clip-path: none[\s\S]*outline:\s*2px solid Highlight/);
  assert.doesNotMatch(fields, /\.arise-angular-field::(before|after)/);
});

test('native stroke math offsets each diagonal by the same perpendicular thickness as the sides', () => {
  const fields = read('src/ui/styles/angular-inputs.css');
  const stopFactor = Number(fields.match(/--arise-field-stop:\s*calc\(var\(--arise-field-cut\) \* ([.\d]+) \+ var\(--arise-field-width\)\)/)?.[1]);
  const extentFactor = Number(fields.match(/--arise-field-extent:\s*calc\(var\(--arise-field-cut\) \+ var\(--arise-field-width\) \* ([.\d]+)\)/)?.[1]);
  assert.ok(Number.isFinite(stopFactor) && Number.isFinite(extentFactor));
  for (const cut of [6, 8, 10]) {
    for (const width of [1, 3]) {
      const outerOffset = cut / Math.SQRT2;
      assert.ok(Math.abs(cut * stopFactor + width - outerOffset - width) < 1e-6);
      assert.ok(cut + width * extentFactor >= cut + Math.SQRT2 * width);
    }
  }
  assert.equal((fields.match(/linear-gradient\((?:45|135|225|315)deg,/g) ?? []).length, 4);
});
