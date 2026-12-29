import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import test from 'node:test';
const root = new URL('../../../src/ui/components/', import.meta.url);
const read = (family) => readFileSync(new URL(`${family}/button-group.tsx`, root), 'utf8');

test('every actual ButtonGroup variant retains group semantics, orientation and attachment state', () => {
  for (const entry of readdirSync(root, { withFileTypes: true })) {
    if (!entry.isDirectory() || entry.name.startsWith('_')) continue;
    const source = read(entry.name);
    assert.match(source, /<ButtonGroupBase\b/, entry.name);
    assert.match(source, /orientation=\{orientation\}/, entry.name);
    assert.match(source, /attached=\{attached\}/, entry.name);
    assert.match(source, /orientation === ['"]vertical['"]/, entry.name);
  }
});

test('attached skins join only real neighbors and preserve logical start/end direction', async () => {
  const { buttonGroupSeamClass } = await import(new URL('_shared/button-group-layout.ts', root));
  assert.match(buttonGroupSeamClass('horizontal'), /:not\(:first-child\)\]:-ms-px/);
  assert.match(buttonGroupSeamClass('horizontal'), /:not\(:last-child\)\]:rounded-e-none/);
  assert.match(buttonGroupSeamClass('horizontal'), /:not\(:first-child\)\]:rounded-s-none/);
  assert.doesNotMatch(buttonGroupSeamClass('horizontal'), /-ml-px/);
  assert.match(buttonGroupSeamClass('vertical'), /:not\(:first-child\)\]:-mt-px/);
  assert.match(buttonGroupSeamClass('horizontal', 2), /-ms-\[2px\]/);
  for (const family of ['default', 'padding', 'pill']) {
    assert.match(read(family), /attached \? buttonGroupSeamClass\(orientation(?:, 2)?\) : 'gap-[12]'/, family);
  }
});

test('joined groups preserve focus order and do not clone arbitrary children', () => {
  for (const family of ['large', 'raised', 'terminal-window']) {
    const source = read(family);
    assert.doesNotMatch(source, /React\.cloneElement|React\.Children\.map/, family);
    assert.match(source, /\[&>\*:focus-visible\]:z-10|buttonGroupSeamClass/, family);
  }
  assert.match(read('tech-panel'), /border-s-0/);
});

test('the gallery group uses actual child theme versions and accessible group names', () => {
  const source = readFileSync(new URL('../../../src/pages/showcases/buttons/ButtonGroupShowcase.tsx', import.meta.url), 'utf8');
  assert.equal((source.match(/<Button version=\{version\} variant=\{variant\} effects=\{effects\}>/g) ?? []).length, 3);
  assert.match(source, /<ButtonGroup[^>]+aria-label=/);
  const handler = readFileSync(new URL('../../../src/ui/handlers/button-group.tsx', import.meta.url), 'utf8');
  assert.match(handler, /attached\?: boolean/);
});
