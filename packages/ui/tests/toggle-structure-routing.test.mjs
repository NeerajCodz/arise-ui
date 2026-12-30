import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import test from 'node:test';
const root = new URL('../../../src/ui/components/', import.meta.url);
const legacy = readdirSync(root, { withFileTypes: true })
  .filter(e => e.isDirectory() && !e.name.startsWith('_') && !['default', 'border', 'circuit-board'].includes(e.name))
  .map(e => e.name);
const read = (family, name) => readFileSync(new URL(`${family}/${name}.tsx`, root), 'utf8');

test('legacy Toggle skins receive visualType separately from the historical variant alias', () => {
  for (const family of legacy) {
    const source = read(family, 'toggle');
    assert.match(source, /visualType, variant, size/, family);
    assert.match(source, /variant: resolveToggleStructure\(visualType, variant\)/, family);
  }
});

test('the existing outline structure wins over semantic color, unsupported types fall back to default', async () => {
  const { resolveToggleStructure } = await import(new URL('_shared/toggle-structure.ts', root));
  assert.equal(resolveToggleStructure('outline', 'success'), 'outline');
  assert.equal(resolveToggleStructure('default', 'outline'), 'default');
  assert.equal(resolveToggleStructure(undefined, 'outline'), 'outline');
  assert.equal(resolveToggleStructure(undefined, 'success'), 'default');
  assert.equal(resolveToggleStructure('solid', 'outline'), 'default');
});
