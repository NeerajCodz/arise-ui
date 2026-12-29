import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { VERSIONS } from '../../../../packages/core/src/versions.ts';

const source = relative => readFileSync(new URL(relative, import.meta.url), 'utf8');
const sonner = await import('../sonner-version.ts').catch(error => {
  if (error.code === 'ERR_MODULE_NOT_FOUND' && error.url?.endsWith('/sonner-version.ts')) return undefined;
  throw error;
});
const legacy = ['floating', 'minimalist', 'gradient-wave', 'pixel-art', 'hologram'];
const configured = [
  'default', 'compact', 'floating', 'angular-corner', 'holo-frame', 'data-panel',
  'circuit-board', 'quantum-gate', 'tactical-hud', 'energy-shield', 'terminal-window',
  'matrix-grid', 'neon', 'tech-panel', 'glass-morphism', 'minimalist',
  'gradient-wave', 'pixel-art', 'hologram',
];

test('Sonner names exact canonical families with named Toaster source, not legacy aliases', () => {
  assert.ok(sonner, 'missing Sonner named-source inventory');
  assert.deepEqual(sonner.SONNER_SOURCE_VERSIONS, VERSIONS);
  assert.equal(sonner.SONNER_SOURCE_VERSIONS.length, 21);
  assert.ok(Object.isFrozen(sonner.SONNER_SOURCE_VERSIONS));
  for (const family of sonner.SONNER_SOURCE_VERSIONS) {
    assert.match(source(`../../components/${family}/sonner.tsx`), /export\s*\{\s*Toaster\s*\}/, family);
  }
  for (const family of legacy) {
    assert.ok(!VERSIONS.includes(family));
    assert.ok(!existsSync(new URL(`../../components/${family}/sonner.tsx`, import.meta.url)));
  }
});

test('canonical and custom strings remain public; exact historical metadata records remain distinct from source families', async () => {
  const types = source('../../types/components/sonner.ts');
  assert.match(types, /export type SonnerVersion = Version;/);
  const { SONNER_VERSION_CONFIGS, getSonnerVersionConfig } = await import('../../types/components/sonner.ts');
  assert.deepEqual(Object.keys(SONNER_VERSION_CONFIGS), configured);
  for (const family of configured) {
    assert.equal(SONNER_VERSION_CONFIGS[family].version, family);
    assert.equal(getSonnerVersionConfig(family), SONNER_VERSION_CONFIGS[family]);
  }
  for (const family of [...VERSIONS.filter(family => !configured.includes(family)), 'custom-sonner', 'constructor', '__proto__']) {
    assert.equal(getSonnerVersionConfig(family), SONNER_VERSION_CONFIGS.default);
  }
  const handler = source('../sonner.tsx');
  assert.match(handler, /componentName: "sonner",\s*exportName: "Toaster"/);
  assert.match(handler, /getSonnerVersionConfig\(version\)/);
  assert.match(handler, /version=\{version\}/);
  assert.doesNotMatch(handler, /resolveKnownVersion/);
});

test('showcase lists all named families, with one separately selected public Sonner and a readiness-gated trigger', () => {
  const gallery = source('../../../pages/showcases/feedback/SonnerShowcase.tsx');
  assert.match(gallery, /versions=\{\[\.\.\.SONNER_SOURCE_VERSIONS\]\}/);
  assert.equal([...gallery.matchAll(/<Sonner\b/g)].length, 1);
  assert.match(gallery, /<Sonner\s+key=\{previewVersion\}\s+version=\{previewVersion\}\s+ref=\{previewRef\}/);
  assert.match(gallery, /disabled=\{mountedVersion !== previewVersion \|\| readyVersion !== previewVersion\}/);
  assert.match(gallery, /useEffect\(\(\) => \{\s*setReadyVersion\(mountedVersion\);\s*\}, \[mountedVersion\]\)/);
  assert.match(gallery, /onClick=\{\(\) => setPreviewVersion\(version\)\}/);
  assert.match(source('../../index.ts'), /export \{ SONNER_SOURCE_VERSIONS \} from '.\/handlers\/sonner-version';/);
});
