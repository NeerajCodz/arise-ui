import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import {
  createConsumerManifest, validateConsumerLock, verifyApprovedCache,
  cacheContentPath, assertIsolatedConsumerDir, verifyInstalledPeers, assertApprovedCacheScope,
} from '../sdk-consumer-lock.mjs';

const integrity = bytes => 'sha512-' + createHash('sha512').update(bytes).digest('base64');
const platform = { os: 'linux', cpu: 'x64', libc: 'glibc' };
const sdk = {
  name: '@arise-ui/sdk-preview', version: '0.0.0', private: true,
  dependencies: { clsx: '2.1.1' }, peerDependencies: { react: '^19.0.0', 'react-dom': '^19.0.0' },
};
const filename = 'arise-ui-sdk-preview-0.0.0.tgz';
const tarballIntegrity = integrity('synthetic-tarball');

function registry(name, version, metadata = {}) {
  return {
    version, resolved: 'https://registry.npmjs.org/' + name + '/-/' + name.split('/').at(-1) + '-' + version + '.tgz',
    integrity: integrity(name + '@' + version),
    ...metadata,
  };
}

function fixture() {
  const records = {
    'node_modules/react': registry('react', '19.2.4'),
    'node_modules/react-dom': registry('react-dom', '19.2.4', { dependencies: { scheduler: '^0.27.0' }, peerDependencies: { react: '^19.2.4' } }),
    'node_modules/scheduler': registry('scheduler', '0.27.0'),
    'node_modules/react-router-dom': registry('react-router-dom', '7.13.1', { dependencies: { 'react-router': '7.13.1' }, peerDependencies: { react: '>=18', 'react-dom': '>=18' } }),
    'node_modules/react-router': registry('react-router', '7.13.1', { peerDependencies: { react: '>=18', 'react-dom': '>=18' } }),
    'node_modules/clsx': registry('clsx', '2.1.1'),
    'node_modules/typescript': registry('typescript', '5.8.3'),
    'node_modules/@types/react': registry('@types/react', '19.2.14'),
    'node_modules/@types/react-dom': registry('@types/react-dom', '19.2.3', { peerDependencies: { '@types/react': '^19.2.0' } }),
    'node_modules/vite': registry('vite', '6.4.1', { optionalDependencies: { 'tool-linux': '1.0.0', 'tool-win': '1.0.0' } }),
    'node_modules/tool-linux': registry('tool-linux', '1.0.0', { os: ['linux'], cpu: ['x64'] }),
    'node_modules/tool-win': registry('tool-win', '1.0.0', { os: ['win32'] }),
  };
  const rootLock = { lockfileVersion: 3, packages: { '': {}, ...records } };
  const fixtureManifest = createConsumerManifest(sdk, filename, rootLock);
  const fixtureLock = {
    lockfileVersion: 3, name: fixtureManifest.name, version: fixtureManifest.version,
    packages: {
      '': {
        name: fixtureManifest.name, version: fixtureManifest.version,
        dependencies: fixtureManifest.dependencies, devDependencies: fixtureManifest.devDependencies,
      },
      ...structuredClone(records),
      'node_modules/@arise-ui/sdk-preview': {
        version: sdk.version, resolved: 'file:' + filename, integrity: tarballIntegrity,
        dependencies: sdk.dependencies, peerDependencies: sdk.peerDependencies,
      },
    },
  };
  return { fixtureManifest, fixtureLock, rootLock, previewManifest: sdk, filename, tarballIntegrity, platform };
}

test('locked consumer validates exact SDK, trusted registry dependency closure and host-only cache requirement', () => {
  const input = fixture();
  const result = validateConsumerLock(input);
  assert.equal(result.cacheRecords.some(record => record.name === 'tool-linux'), true);
  assert.equal(result.cacheRecords.some(record => record.name === 'tool-win'), false);
  assert.equal(result.cacheRecords.some(record => record.name === sdk.name), false);
  assert.equal(result.cacheRecords.some(record => record.name === 'clsx'), true);
  assert.equal(input.fixtureManifest.dependencies.react, '19.2.4');
  assert.equal(input.fixtureManifest.devDependencies.typescript, '5.8.3');
});

test('rejects fixture archive mismatch, missing required dependency, duplicate React and unknown registry versions', () => {
  const cases = [
    [f => { f.fixtureLock.packages['node_modules/@arise-ui/sdk-preview'].integrity = integrity('different'); }, /SDK tarball lock mismatch/],
    [f => { delete f.fixtureLock.packages['node_modules/scheduler']; }, /Missing locked dependency/],
    [f => { f.fixtureLock.packages['node_modules/@arise-ui/sdk-preview/node_modules/react'] = f.fixtureLock.packages['node_modules/react']; }, /React peer identity/],
    [f => { f.fixtureLock.packages['node_modules/clsx'].version = '9.9.9'; }, /Unapproved registry lock record/],
    [f => { f.fixtureLock.packages['node_modules/clsx'].resolved = 'https://example.org/clsx.tgz'; }, /Unapproved registry lock record/],
  ];
  for (const [mutate, pattern] of cases) {
    const input = fixture();
    mutate(input);
    assert.throws(() => validateConsumerLock(input), pattern);
  }
});

test('approved package versions cannot be substituted into an incompatible root-lock dependency edge', () => {
  const input = fixture();
  const other = registry('scheduler', '1.0.0');
  input.rootLock.packages['node_modules/other/node_modules/scheduler'] = other;
  input.fixtureLock.packages['node_modules/scheduler'] = other;
  assert.throws(() => validateConsumerLock(input), /Unapproved dependency resolution/);
});

test('all registry cache blobs for host closure must be present and hash-match; no npm or network calls', t => {
  const cache = mkdtempSync(path.join(tmpdir(), 'arise-consumer-cache-'));
  t.after(() => rmSync(cache, { recursive: true, force: true }));
  const { cacheRecords } = validateConsumerLock(fixture());
  assert.throws(() => verifyApprovedCache(cache, cacheRecords), /Missing approved npm cache bytes/);
  for (const record of cacheRecords) {
    const file = cacheContentPath(cache, record.integrity);
    mkdirSync(path.dirname(file), { recursive: true });
    writeFileSync(file, record.name + '@' + record.version);
  }
  assert.equal(verifyApprovedCache(cache, cacheRecords), cacheRecords.length);
  writeFileSync(cacheContentPath(cache, cacheRecords[0].integrity), 'changed');
  assert.throws(() => verifyApprovedCache(cache, cacheRecords), /Approved npm cache digest mismatch/);
});

test('consumer cannot live inside source checkout or resolve ancestor node_modules', t => {
  const base = mkdtempSync(path.join(tmpdir(), 'arise-consumer-isolation-'));
  t.after(() => rmSync(base, { recursive: true, force: true }));
  const repo = path.join(base, 'repo');
  const consumer = path.join(base, 'consumer');
  mkdirSync(repo);
  mkdirSync(consumer);
  assert.doesNotThrow(() => assertIsolatedConsumerDir(consumer, repo));
  const nested = path.join(repo, 'consumer');
  mkdirSync(nested);
  assert.throws(() => assertIsolatedConsumerDir(nested, repo), /inside source checkout/);
  mkdirSync(path.join(base, 'node_modules'));
  assert.throws(() => assertIsolatedConsumerDir(consumer, repo), /Ancestor node_modules/);
});

test('installed React and ReactDOM resolve to exactly the same fixture-local identity for host and SDK', t => {
  const consumer = mkdtempSync(path.join(tmpdir(), 'arise-peer-identity-'));
  t.after(() => rmSync(consumer, { recursive: true, force: true }));
  const write = (name, value) => {
    const file = path.join(consumer, name);
    mkdirSync(path.dirname(file), { recursive: true });
    writeFileSync(file, value);
  };
  write('package.json', '{"private":true}');
  write('node_modules/@arise-ui/sdk-preview/package.json', JSON.stringify(sdk));
  for (const peer of ['react', 'react-dom']) {
    write('node_modules/' + peer + '/package.json', JSON.stringify({ name: peer, version: '19.2.4', main: 'index.js' }));
    write('node_modules/' + peer + '/index.js', 'module.exports = {};');
  }
  write('node_modules/react-dom/client.js', 'module.exports = {};');
  for (const name of ['react-router-dom', 'react-router']) {
    write('node_modules/' + name + '/package.json', JSON.stringify({ name, version: '7.13.1', main: 'index.js' }));
    write('node_modules/' + name + '/index.js', 'module.exports = {};');
  }
  const manifest = createConsumerManifest(sdk, filename, fixture().rootLock);
  assert.doesNotThrow(() => verifyInstalledPeers(consumer, sdk.name, manifest));
  write('node_modules/@arise-ui/sdk-preview/node_modules/react/package.json', '{"name":"react","version":"19.2.4","main":"index.js"}');
  write('node_modules/@arise-ui/sdk-preview/node_modules/react/index.js', 'module.exports = {};');
  assert.throws(() => verifyInstalledPeers(consumer, sdk.name, manifest), /React peer identity/);
});

test('approved disposable cache must not resolve inside checkout or consumer fixture', t => {
  const base = mkdtempSync(path.join(tmpdir(), 'arise-cache-scope-'));
  t.after(() => rmSync(base, { recursive: true, force: true }));
  const repo = path.join(base, 'repo');
  const fixture = path.join(base, 'fixture');
  const external = path.join(base, 'cache');
  for (const directory of [repo, fixture, external]) mkdirSync(directory);
  for (const parent of [repo, fixture]) {
    const bad = path.join(parent,'cache');
    mkdirSync(bad);
    assert.throws(() => assertApprovedCacheScope(bad,repo,fixture), /outside source checkout and consumer fixture/);
  }
  const alias = path.join(base,'ancestor-alias');
  symlinkSync(repo,alias);
  assert.throws(() => assertApprovedCacheScope(path.join(alias,'cache'),repo,fixture), /outside source checkout and consumer fixture/);
  assert.equal(assertApprovedCacheScope(external,repo,fixture),external);
});

test('approved disposable cache cannot be an ancestor of source or fixture, nor contain symlinked write paths', t => {
  const base = mkdtempSync(path.join(tmpdir(),'arise-disjoint-cache-'));
  t.after(() => rmSync(base,{recursive:true,force:true}));
  const repo = path.join(base,'repo');
  const fixture = path.join(base,'fixture');
  const cache = path.join(base,'cache');
  for (const dir of [repo,fixture,cache]) mkdirSync(dir);
  assert.throws(() => assertApprovedCacheScope(base,repo,fixture), /disjoint/);
  mkdirSync(path.join(cache,'_cacache'));
  symlinkSync(repo,path.join(cache,'_cacache','index-v5'));
  assert.throws(() => assertApprovedCacheScope(cache,repo,fixture), /Unsafe cache entry/);
  rmSync(path.join(cache,'_cacache','index-v5'));
  symlinkSync(fixture,path.join(cache,'_logs'));
  assert.throws(() => assertApprovedCacheScope(cache,repo,fixture), /Unsafe cache entry/);
});
