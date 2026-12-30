import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const read = (file) => readFileSync(new URL(`../../../${file}`, import.meta.url), 'utf8');
const control = (name) => read(`src/ui/components/honey-comb/${name}.tsx`);

test('HoneyComb uses its chamfer and distinct flat-top hex without breaking native form targets', () => {
  const button = control('button');
  assert.match(button, /arise-honey-button cyber-shape-frame/);
  assert.match(button, /cyber-shape-hex-flat/);
  assert.match(button, /resolveButtonTarget\(asChild, children, htmlType, nativeType\)/);
  for (const controlName of ['button', 'input', 'textarea', 'native-select']) {
    assert.doesNotMatch(control(controlName), /clipPath|focus-visible:outline-none/);
  }
  for (const controlName of ['input', 'textarea', 'native-select']) {
    assert.match(control(controlName), /arise-angular-field--bevel arise-angular-field--honey/);
    assert.match(control(controlName), /ref=\{ref\}/);
  }
  assert.doesNotMatch(control('native-select'), /appearance-none/);
});

test('beveled native controls zero the opposing cuts without changing the other diagonal strokes', () => {
  const css = read('src/ui/styles/angular-inputs.css');
  assert.match(css, /\.arise-angular-field--bevel\s*\{\s*--arise-field-opposite-cut:\s*0px/);
  assert.match(css, /linear-gradient\(225deg, var\(--arise-field-opposite-diagonal\)\)/);
  assert.match(css, /linear-gradient\(45deg, var\(--arise-field-opposite-diagonal\)\)/);
});
