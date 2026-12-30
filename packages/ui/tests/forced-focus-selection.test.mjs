import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import test from 'node:test';

const components = new URL('../../../src/ui/components/', import.meta.url);
const families = readdirSync(components, { withFileTypes: true }).filter(
  (entry) => entry.isDirectory() && !entry.name.startsWith('_')
).map((entry) => entry.name);

test('selection controls suppressing the default outline have a real forced-colors focus fallback', () => {
  for (const family of families) {
    for (const name of ['slider', 'tabs', 'toggle', 'toggle-group']) {
      const source = readFileSync(new URL(`${family}/${name}.tsx`, components), 'utf8');
      for (const line of source.split('\n')) {
        if (!/\boutline-none\b/.test(line) || line.includes('cyber-shape-frame')) continue;
        assert.match(line, /\barise-forced-focus\b/, `${family}/${name}`);
      }
    }
  }
});
