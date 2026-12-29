import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import test from 'node:test';

const components = new URL('../../../src/ui/components/', import.meta.url);
const families = readdirSync(components, { withFileTypes: true }).filter(
  (entry) => entry.isDirectory() && !entry.name.startsWith('_')
).map((entry) => entry.name);

test('button controls suppressing the default outline have a real forced-colors focus fallback', () => {
  for (const family of families) {
    for (const name of ['button', 'icon-button']) {
      const source = readFileSync(new URL(`${family}/${name}.tsx`, components), 'utf8');
      for (const line of source.split('\n')) {
        if (!/\boutline-none\b/.test(line) || line.includes('cyber-shape-frame')) continue;
        assert.match(line, /\barise-forced-focus\b/, `${family}/${name}`);
      }
    }
  }
});

test('the imported control stylesheet provides a non-shadow Highlight outline in forced colors only', () => {
  const css = readFileSync(new URL('../../../src/ui/styles/angular-buttons.css', import.meta.url), 'utf8');
  assert.match(css, /@media \(forced-colors: active\)\s*\{\s*\.arise-forced-focus:focus-visible\s*\{\s*outline: 2px solid Highlight;\s*outline-offset: 2px;/);
  const index = readFileSync(new URL('../../../src/index.css', import.meta.url), 'utf8');
  assert.match(index, /@import "\.\/ui\/styles\/angular-buttons\.css";/);
});
