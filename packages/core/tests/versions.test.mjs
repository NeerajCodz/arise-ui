import assert from 'node:assert/strict';
import { test } from 'node:test';

const expected = [
  'angular-corner', 'border', 'circuit-board', 'compact', 'data-panel',
  'default', 'energy-shield', 'ghost', 'glass-morphism', 'holo-frame',
  'honey-comb', 'large', 'matrix-grid', 'neon', 'padding',
  'quantum-gate', 'pill', 'raised', 'tactical-hud', 'tech-panel', 'terminal-window',
];

const coreEntry = new URL('../src/index.ts', import.meta.url);
const uiEntry = new URL('../../../src/ui/types/common.ts', import.meta.url);

test('framework-free core exposes the existing version IDs and order', async () => {
  await assert.doesNotReject(() => import(coreEntry.href), 'core source entry must be importable without React');
  const { VERSIONS, resolveKnownVersion } = await import(coreEntry.href);
  assert.deepEqual(VERSIONS, expected);
  for (const version of expected) assert.equal(resolveKnownVersion(version), version);
  for (const unknown of ['', 'unknown-family', 'constructor', '__proto__', 'PILL']) {
    assert.equal(resolveKnownVersion(unknown), 'default');
  }
});

test('legacy UI consumers use the exact immutable core inventory and resolver', async () => {
  const core = await import(coreEntry.href);
  const ui = await import(uiEntry.href);
  assert.strictEqual(ui.VERSIONS, core.VERSIONS);
  assert.strictEqual(ui.resolveKnownVersion, core.resolveKnownVersion);
  assert.equal(Object.isFrozen(core.VERSIONS), true);
  assert.equal(Reflect.set(ui.VERSIONS, 0, 'new-family'), false);
  assert.deepEqual(core.VERSIONS, expected);
  assert.equal(core.resolveKnownVersion('new-family'), 'default');
});
