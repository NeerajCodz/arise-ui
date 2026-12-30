import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const read = (family, name) => readFileSync(new URL(
  `../../../src/ui/components/${family}/${name}.tsx`, import.meta.url
), 'utf8');

test('unchamfered flat and subtle native input states have visible native focus without drawing a new border', () => {
  for (const family of ['data-panel', 'energy-shield', 'holo-frame']) {
    const source = read(family, 'input');
    assert.match(source, /visualType !== 'unstyled' && 'focus-visible:outline-2 focus-visible:outline-offset-2'/, family);
    assert.match(source, /invalid \? 'focus-visible:outline-\[var\(--[^)]+\)\]'/, family);
    assert.doesNotMatch(source, /outline-none|ring-transparent| focus:border /, family);
    assert.match(source, /<InputBase\s+ref=\{ref\}[\s\S]+invalid=\{invalid\}/, family);
  }
});

test('Tactical HUD and Neon textareas have a focus outline independent of visual effects', () => {
  for (const family of ['tactical-hud', 'neon']) {
    const source = read(family, 'textarea');
    assert.match(source, /focus-visible:outline-2 focus-visible:outline-offset-2/, family);
    assert.doesNotMatch(source, /focus-visible:outline-none/, family);
    assert.match(source, /<TextareaBase\b[\s\S]+ref=\{ref\}/, family);
  }
});
