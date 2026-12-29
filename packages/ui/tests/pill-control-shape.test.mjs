import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const source = (name) => readFileSync(new URL(
  `../../../src/ui/components/pill/${name}.tsx`, import.meta.url
), 'utf8');

test('Pill controls use their rounded silhouette and preserve native focus and refs', () => {
  for (const [name, base] of [
    ['button', 'ButtonBase'], ['input', 'InputBase'],
    ['textarea', 'TextareaBase'], ['native-select', 'NativeSelectBase'],
  ]) {
    const tsx = source(name);
    assert.doesNotMatch(tsx, /clipPath|AC_CLIP_PATH|ring-transparent/);
    assert.match(tsx, name === 'textarea' ? /rounded-2xl/ : /rounded-full/);
    assert.match(tsx, /focus-visible:outline-2/);
    assert.match(tsx, new RegExp(`<${base}\\b[\\s\\S]*?ref=\\{ref\\}`));
  }
  assert.doesNotMatch(source('pagination'), /clipPath|AC_CLIP_PATH/);
  assert.match(source('pagination'), /buttonVariants\(/);
  assert.doesNotMatch(source('native-select'), /appearance-none/);
});
