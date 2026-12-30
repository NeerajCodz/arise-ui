import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const read = (file) => readFileSync(new URL(`../../../${file}`, import.meta.url), 'utf8');
const component = (name) => read(`src/ui/components/angular-corner/${name}.tsx`);

test('angular Button and IconButton share a contour without changing the trigger element', () => {
  const button = component('button');
  assert.match(button, /arise-angular-button cyber-shape-frame/);
  assert.doesNotMatch(button, /clipPath|AC_CLIP_PATH|after:border/);
  assert.match(button, /<ButtonBase\s+ref=\{ref\}/);
  assert.match(button, /style=\{style\}\s+\{\.\.\.props\}/);
  assert.match(button, /link: '[^']*focus-visible:outline-2[^']*'/);
  assert.match(button, /unstyled: ''/);

  const icon = component('icon-button');
  assert.match(icon, /<Button\s+ref=\{ref\}/);

  const pagination = component('pagination');
  assert.match(pagination, /buttonVariants\(/);
  assert.doesNotMatch(pagination, /clipPath|AC_CLIP_PATH/);
});

test('angular buttons reserve a visible inner stroke for keyboard focus', () => {
  const css = read('src/ui/styles/angular-buttons.css');
  assert.match(css, /--cyber-focus-width:\s*3px/);
  assert.match(css, /--cyber-border-width:\s*2px/);
  assert.match(css, /--cyber-cut-tl:\s*var\(--corner, 12px\)/);
  assert.match(css, /:hover:not\(:disabled, \[aria-disabled='true'\], :focus-visible\)/);
});
