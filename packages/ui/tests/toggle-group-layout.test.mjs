import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import test from 'node:test';
const root = new URL('../../../src/ui/components/', import.meta.url);
const read = (family) => readFileSync(new URL(`${family}/toggle-group.tsx`, root), 'utf8');

test('all actual ToggleGroup skins render a column for vertical Radix orientation', () => {
  for (const entry of readdirSync(root, { withFileTypes: true })) {
    if (entry.isDirectory() && !entry.name.startsWith('_')) {
      assert.match(read(entry.name), /data-\[orientation=vertical\]:flex-col/, entry.name);
    }
  }
});

test('public Default ToggleGroup honors separated appearance and grows for the largest item', () => {
  const source = read('default');
  assert.match(source, /appearance === 'separated' \? 'gap-2' : 'gap-0'/);
  assert.match(source, /min-h-10/);
  assert.doesNotMatch(source, /'inline-flex h-10/);
});

test('Tech Panel joins the correct axis and uses logical horizontal separator direction', () => {
  const source = read('tech-panel');
  assert.match(source, /props\.orientation === 'vertical' \? '\[&>\*:not\(:last-child\)\]:border-b-0' : '\[&>\*:not\(:last-child\)\]:border-e-0'/);
  assert.match(source, /\[&>\*:focus-visible\]:z-10/);
  assert.doesNotMatch(source, /border-r-0 last:border-r/);
});
