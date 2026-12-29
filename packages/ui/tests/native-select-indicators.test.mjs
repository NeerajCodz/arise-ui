import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const read = (family) => readFileSync(new URL(
  `../../../src/ui/components/${family}/native-select.tsx`, import.meta.url
), 'utf8');

test('native selects keep the platform disclosure arrow unless the skin supplies its own', () => {
  for (const family of [
    'angular-corner', 'border', 'circuit-board', 'compact', 'data-panel',
    'energy-shield', 'ghost', 'glass-morphism', 'holo-frame', 'honey-comb',
    'neon', 'pill', 'quantum-gate', 'tactical-hud', 'tech-panel', 'terminal-window',
  ]) {
    assert.doesNotMatch(read(family), /appearance-none/, family);
  }

  for (const family of ['default', 'large', 'matrix-grid', 'padding', 'raised']) {
    if (/appearance-none/.test(read(family))) {
      assert.match(read(family), /<ChevronDown\b/, family);
    }
  }
});
