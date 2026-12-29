import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const read = (family) => readFileSync(new URL(
  `../../../src/ui/components/${family}/label.tsx`, import.meta.url
), 'utf8');

test('the documented LabelBase required indicator is visible but not announced as part of its accessible name', () => {
  const source = read('_base');
  assert.match(source, /data-required=\{required \? '' : undefined\}/);
  assert.match(source, /required && <span aria-hidden="true" className="ms-1">\*<\/span>/);
  assert.match(source, /asChild \|\| props\.dangerouslySetInnerHTML \? children/);
  assert.match(source, /asChild=\{asChild\}/);
  assert.match(source, /ref=\{ref\}[\s\S]+\{\.\.\.props\}/);
});

test('Tech Panel applies the LabelBase disabled visual state without disabling a native label', () => {
  const source = read('tech-panel');
  assert.match(source, /data-\[disabled\]:opacity-50/);
  assert.match(source, /data-\[disabled\]:cursor-not-allowed/);
  assert.match(source, /<LabelBase/);
});
