import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { test } from 'node:test';
import { CATALOG, filterCatalog, getCatalogEntry, validateCatalogConsistency, type CatalogEntry } from '../src/index.ts';

const expected = {
  alert: ['Alert', 'AlertTitle', 'AlertDescription'],
  badge: ['Badge'],
  button: ['Button'],
  card: ['Card', 'CardHeader', 'CardTitle', 'CardDescription', 'CardContent', 'CardFooter'],
  dialog: ['Dialog'],
  progress: ['Progress'],
};
const versions = ['angular-corner','border','circuit-board','compact','data-panel','default','energy-shield','ghost','glass-morphism','holo-frame','honey-comb','large','matrix-grid','neon','padding','pill','quantum-gate','raised','tactical-hud','tech-panel','terminal-window'];
const fixture = (slug: string, overrides: Partial<CatalogEntry> = {}): CatalogEntry => ({
  slug, title: slug, category: 'Inputs & Actions', description: 'Fixture', sourcePath: `src/ui/handlers/${slug}.tsx`,
  exportNames: ['Button'], sourceVersions: ['default'], verifiedVersions: [], webStatus: 'source-present', nativeStatus: 'unimplemented', registryDependencies: [], ...overrides,
});

test('starter catalog maps six public SDK exports to actual source and does not claim runtime or native proof', () => {
  assert.deepEqual(CATALOG.map((x) => x.slug).sort(), Object.keys(expected));
  for (const [slug, exports] of Object.entries(expected)) {
    const entry = getCatalogEntry(slug);
    assert.ok(entry);
    assert.deepEqual(entry.exportNames, exports);
    assert.equal(entry.sourcePath, `src/ui/handlers/${slug}.tsx`);
    assert.ok(existsSync(new URL(`../../../${entry.sourcePath}`, import.meta.url)));
    assert.deepEqual(entry.sourceVersions, versions);
    for (const version of versions) assert.ok(existsSync(new URL(`../../../src/ui/components/${version}/${slug}.tsx`, import.meta.url)));
    assert.deepEqual(entry.verifiedVersions, []);
    assert.equal(entry.webStatus, 'source-present');
    assert.equal(entry.nativeStatus, 'unimplemented');
  }
  assert.equal(getCatalogEntry('not-real'), undefined);
  assert.equal(validateCatalogConsistency(CATALOG).valid, true);
});

test('search combines case-insensitive query and category without changing catalog', () => {
  assert.deepEqual(filterCatalog('  DIAlog ', 'Overlays & Feedback').map((x) => x.slug), ['dialog']);
  assert.deepEqual(filterCatalog('dialog', 'Inputs & Actions'), []);
  assert.equal(filterCatalog('  ').length, 6);
  assert.equal(CATALOG.length, 6);
});

test('validator rejects duplicate and unsafe slugs', () => {
  assert.equal(validateCatalogConsistency([fixture('a'), fixture('a')]).valid, false);
  for (const slug of ['../bad','/bad','foo/bar','Bad','', 'foo--bar']) assert.equal(validateCatalogConsistency([fixture(slug)]).valid, false);
});

test('validator rejects blank metadata, unsafe source paths, and bad export names', () => {
  for (const overrides of [{ title: ' ' }, {description: ''}, {sourcePath: '../bad.tsx'}, {sourcePath: 'src/ui/../../bad.tsx'}, {exportNames: []}, {exportNames: ['Button', 'Button']}, {exportNames: ['A;bad']}]) {
    assert.equal(validateCatalogConsistency([fixture('a', overrides)]).valid, false);
  }
});

test('validator rejects unknown, duplicate, and cyclic dependencies but permits a shared dependency', () => {
  assert.equal(validateCatalogConsistency([fixture('a', { registryDependencies: ['missing'] })]).valid, false);
  assert.equal(validateCatalogConsistency([fixture('a', { registryDependencies: ['b','b'] }), fixture('b')]).valid, false);
  assert.equal(validateCatalogConsistency([fixture('a', { registryDependencies: ['a'] })]).valid, false);
  assert.equal(validateCatalogConsistency([fixture('a', { registryDependencies: ['b'] }), fixture('b', { registryDependencies: ['a'] })]).valid, false);
  assert.equal(validateCatalogConsistency([fixture('a', { registryDependencies: ['c'] }), fixture('b', { registryDependencies: ['c'] }), fixture('c')]).valid, true);
});

test('validator rejects ungrounded variant verification', () => {
  assert.equal(validateCatalogConsistency([fixture('a', { verifiedVersions: ['missing'] })]).valid, false);
  assert.equal(validateCatalogConsistency([fixture('a', { webStatus: 'verified' })]).valid, false);
  assert.equal(validateCatalogConsistency([fixture('a', { verifiedVersions: ['default'], webStatus: 'verified' })]).valid, true);
  assert.equal(validateCatalogConsistency([fixture('a', { verifiedVersions: ['default'] })]).valid, false);
  assert.equal(validateCatalogConsistency([fixture('a', { sourceVersions: ['default','default'] })]).valid, false);
});

test('validator refuses arbitrary enum values from a JavaScript caller', () => {
  for (const override of [{ category: 'Other' }, { webStatus: 'shipped' }, { nativeStatus: 'stable' }]) {
    const invalid = fixture('a', override as unknown as Partial<CatalogEntry>);
    assert.equal(validateCatalogConsistency([invalid]).valid, false);
  }
});

test('validator refuses invented source versions even if slug syntax is valid', () => {
  assert.equal(validateCatalogConsistency([fixture('a', { sourceVersions: ['imaginary'] })]).valid, false);
});

test('catalog entries and nested arrays cannot be modified by JS consumers', () => {
  const item = getCatalogEntry('button');
  assert.ok(item);
  // Assert frozen before any mutation attempt so RED does not corrupt shared test state.
  assert.ok(Object.isFrozen(CATALOG));
  assert.ok(Object.isFrozen(item));
  for (const array of [item.exportNames, item.sourceVersions, item.verifiedVersions, item.registryDependencies]) {
    assert.ok(Object.isFrozen(array));
    assert.equal(Reflect.set(array, 0, 'corrupted'), false);
  }
  assert.equal(Reflect.set(item, 'title', 'corrupted'), false);
  assert.equal(Reflect.set(CATALOG, 0, item), false);
  assert.equal(getCatalogEntry('button')?.title, 'Button');
});
