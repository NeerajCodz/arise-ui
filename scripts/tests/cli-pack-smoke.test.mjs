import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { chmodSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { createCliCandidateManifest } from '../cli-candidate-contract.mjs';

const helper = await import('../cli-pack-smoke.mjs').catch(error => {
  if (error.code === 'ERR_MODULE_NOT_FOUND' && error.url?.endsWith('/cli-pack-smoke.mjs')) return undefined;
  throw error;
});
const pkg = createCliCandidateManifest();
const filename = 'arise-ui-cli-preview-0.0.0.tgz';
const integrity = 'sha512-' + createHash('sha512').update('test payload only').digest('base64');
const fixtureManifest = { name: 'arise-cli-consumer-smoke', version: '0.0.0', private: true,
  dependencies: { [pkg.name]: 'file:' + filename } };
const location = 'node_modules/' + pkg.name;
function lock() {
  return { name: fixtureManifest.name, version: fixtureManifest.version, lockfileVersion: 3, requires: true,
    packages: {
      '': { name: fixtureManifest.name, version: fixtureManifest.version, dependencies: fixtureManifest.dependencies },
      [location]: { version: pkg.version, resolved: 'file:' + filename, integrity,
        bin: { 'arise-ui-preview': 'dist/cli/src/cli.js' }, engines: pkg.engines },
    } };
}

test('exact fixture lock requires just approved local tarball and root, no other packages or links', () => {
  assert.ok(helper, 'missing installed-bin verifier');
  assert.deepEqual(helper.createCliFixtureManifest(), fixtureManifest);
  assert.doesNotThrow(() => helper.validateCliFixtureLock(lock(), integrity));
  const bad = [
    l => { l.packages['node_modules/extra'] = {}; },
    l => { l.packages[location].integrity = 'sha512-' + Buffer.alloc(64).toString('base64'); },
    l => { l.packages[location].resolved = 'https://example.com/cli.tgz'; },
    l => { l.packages[location].link = true; },
    l => { l.packages[location].dependencies = { extra: '1.0.0' }; },
    l => { l.packages[location].peerDependencies = { react: '*' }; },
    l => { l.packages[location].optionalDependencies = { extra: '*' }; },
    l => { l.packages[location].hasInstallScript = true; },
    l => { l.packages[location].bin['arise-ui-preview'] = 'dist/other.js'; },
    l => { l.packages[''].devDependencies = { extra: '*' }; },
  ];
  for (const damage of bad) {
    const candidate = structuredClone(lock());
    damage(candidate);
    assert.throws(() => helper.validateCliFixtureLock(candidate, integrity), /CLI fixture lock/);
  }
});

function installed(t) {
  const root = mkdtempSync(path.join(tmpdir(), 'arise-cli-bin-test-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const installed = path.join(root, location);
  const files = {
    'package.json': JSON.stringify(pkg, null, 2) + '\n',
    ...Object.fromEntries(['cli/src/cli.js','cli/src/index.js','cli/src/runner.js','cli/src/plan.js',
      'registry/src/index.js','registry/src/catalog.js','registry/src/types.js','registry/src/validate.js',
      'core/src/index.js','core/src/versions.js'].map(name => ['dist/' + name, name === 'cli/src/cli.js' ? '#!/usr/bin/env node\nexport {};\n' : 'export {};\n'])),
  };
  for (const [name, text] of Object.entries(files)) {
    const file = path.join(installed, name);
    mkdirSync(path.dirname(file), { recursive: true });
    writeFileSync(file, text);
    chmodSync(file, name === 'dist/cli/src/cli.js' ? 0o755 : 0o644);
  }
  const bin = path.join(root, 'node_modules/.bin/arise-ui-preview');
  mkdirSync(path.dirname(bin));
  symlinkSync('../' + pkg.name + '/dist/cli/src/cli.js', bin);
  return { root, installed, bin };
}

test('installed bin is the fixture-local symlink to exact executable bytes and isolated package tree', t => {
  assert.ok(helper);
  const f = installed(t);
  const info = helper.inspectStagedCliCandidate(f.installed);
  // Reading exact inventory is enough for the synthetic witness; never execute it.
  assert.equal(helper.verifyInstalledCli(f.root, info), f.bin);
  chmodSync(path.join(f.installed, 'dist/cli/src/cli.js'), 0o644);
  assert.throws(() => helper.verifyInstalledCli(f.root, info), /executable mode/);
  chmodSync(path.join(f.installed, 'dist/cli/src/cli.js'), 0o755);
  writeFileSync(path.join(f.installed, 'dist/cli/src/index.js'), 'export const unexpected = 1;');
  assert.throws(() => helper.verifyInstalledCli(f.root, info), /installed CLI bytes/);
  writeFileSync(path.join(f.installed, 'dist/cli/src/index.js'), 'export {};\n');
  rmSync(f.bin);
  symlinkSync('/bin/sh', f.bin);
  assert.throws(() => helper.verifyInstalledCli(f.root, info), /bin target/);
});

test('installed CLI refuses foreign package or bin entries', t => {
  assert.ok(helper);
  const f = installed(t);
  const info = helper.inspectStagedCliCandidate(f.installed);
  mkdirSync(path.join(f.root, 'node_modules/foreign'));
  assert.throws(() => helper.verifyInstalledCli(f.root, info), /Unexpected installed CLI tree/);
});
