import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import test from 'node:test';
const root = new URL('../../../src/ui/components/', import.meta.url);
const read = family => readFileSync(new URL(`${family}/toggle-group.tsx`, root), 'utf8');

test('legacy grouped toggles forward the existing visual alias through their actual group context', () => {
  for (const e of readdirSync(root, { withFileTypes: true })) {
    if (!e.isDirectory() || e.name.startsWith('_') || ['default', 'border', 'circuit-board'].includes(e.name)) continue;
    const source = read(e.name);
    assert.match(source, /Provider value=\{\{ variant, size, visualType \}\}>\s*\{children\}/, e.name);
    assert.match(source, /resolveToggleStructure\(context\.visualType \?\? visualType, context\.variant \|\| variant\)/, e.name);
  }
});

test('public Default and Border/Circuit groups preserve existing outline choice', () => {
  assert.match(read('default'), /context\.visualType === 'outline' && 'border border-\[var\(--df-border\)\] bg-transparent'/);
  for (const family of ['border', 'circuit-board']) {
    const source = read(family);
    assert.match(source, /Provider value=\{visualType\}>\{children\}/);
    assert.match(source, /resolveToggleStructure\(context \?\? visualType\)/);
  }
});

test('gallery does not advertise an unimplemented ToggleGroup solid structural choice', () => {
  const source = readFileSync(new URL('../../../src/pages/showcases/buttons/ToggleGroupShowcase.tsx', import.meta.url), 'utf8');
  assert.match(source, /TOGGLE_GROUP_TYPES = \['default', 'outline'\]/);
});

test('the Base-backed Border and Circuit groups honor their existing separation option', () => {
  for (const family of ['border', 'circuit-board']) {
    const source = read(family);
    assert.match(source, /appearance === 'separated' \? 'gap-2' : buttonGroupSeamClass/);
    assert.match(source, /appearance=\{appearance\}/);
  }
});
