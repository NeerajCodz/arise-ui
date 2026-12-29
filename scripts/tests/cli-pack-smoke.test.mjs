import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { chmodSync, cpSync, linkSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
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
      'cli/src/generate-wrapper.js','cli/src/generate-wrapper-executor.js',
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

function packCopy(t) {
  const f = installed(t);
  const binary = 'dist/cli/src/cli.js';
  const source = f.installed;
  const sourceBin = path.join(source, binary);
  chmodSync(sourceBin, 0o644); // ordinary TypeScript compiler output
  const expected = helper.inspectStagedCliCandidate(source);
  const copy = path.join(f.root, 'copied-stage');
  cpSync(source, copy, { recursive: true });
  const copyBin = path.join(copy, binary);
  const mode = file => lstatSync(file).mode & 0o7777;
  return { source, sourceBin, expected, copy, copyBin, mode };
}

test('pack preparation makes only the verified copied CLI entry executable', t => {
  const f = packCopy(t);
  assert.equal(f.mode(f.sourceBin), 0o644);
  assert.equal(f.mode(f.copyBin), 0o644);
  assert.throws(() => helper.verifyCliPackStageModes(f.copy, f.expected), /mode mismatch.*expected 0755.*observed 0644/);
  helper.prepareCopiedCliPackStage(f.source, f.copy, f.expected);
  assert.equal(f.mode(f.sourceBin), 0o644, 'compiled source stage untouched');
  assert.equal(f.mode(f.copyBin), 0o755);
  for (const file of f.expected.files) {
    assert.equal(f.mode(path.join(f.source, file.path)), 0o644);
    assert.equal(f.mode(path.join(f.copy, file.path)), file.mode);
    assert.deepEqual(readFileSync(path.join(f.copy, file.path)), readFileSync(path.join(f.source, file.path)));
  }
  helper.verifyCliPackStageModes(f.copy, f.expected);
  helper.prepareCopiedCliPackStage(f.source, f.copy, f.expected); // already-correct mode is safe
  helper.verifyCliPackStageModes(f.copy, f.expected);
});

test('pack preparation refuses unexpected permissions, aliasing and changed input before chmod', t => {
  const f = packCopy(t);
  const ordinary = path.join(f.copy, 'dist/cli/src/index.js');
  chmodSync(ordinary, 0o755);
  assert.throws(() => helper.prepareCopiedCliPackStage(f.source, f.copy, f.expected), /mode mismatch.*expected 0644.*observed 0755/);
  assert.equal(f.mode(f.copyBin), 0o644);
  chmodSync(ordinary, 0o644);
  chmodSync(f.copyBin, 0o4755);
  assert.throws(() => helper.prepareCopiedCliPackStage(f.source, f.copy, f.expected), /Unexpected copied CLI bin mode/);
  assert.equal(f.mode(f.copyBin), 0o4755, 'do not normalize unapproved privilege bits');
  chmodSync(f.copyBin, 0o644);
  assert.throws(() => helper.prepareCopiedCliPackStage(f.source, f.source, f.expected), /overlap/);
  assert.equal(f.mode(f.sourceBin), 0o644);
  writeFileSync(ordinary, 'export const changed = 1;');
  assert.throws(() => helper.prepareCopiedCliPackStage(f.source, f.copy, f.expected), /staged copy changed/);
  assert.equal(f.mode(f.copyBin), 0o644);
  writeFileSync(ordinary, 'export {};\n');
  rmSync(f.copyBin);
  symlinkSync(f.sourceBin, f.copyBin);
  assert.throws(() => helper.prepareCopiedCliPackStage(f.source, f.copy, f.expected), /Non-regular CLI output/);
  rmSync(f.copyBin);
  linkSync(f.sourceBin, f.copyBin);
  assert.throws(() => helper.prepareCopiedCliPackStage(f.source, f.copy, f.expected), /Non-regular CLI output/);
  assert.equal(f.mode(f.sourceBin), 0o644);
});

test('inspected installed-bin lifetime runs a synchronous visitor between unchanged/tree checks', t => {
  const f = installed(t);
  const expected = helper.inspectStagedCliCandidate(f.installed);
  assert.equal(typeof helper.withInspectedCliBin, 'function');
  const events = [];
  const result = helper.withInspectedCliBin(f.root, expected, () => events.push('inputs'), bin => {
    events.push('visit');
    assert.equal(bin, f.bin);
    assert.equal(lstatSync(bin).isSymbolicLink(), true);
    // Synthetic bin, never execute it.
    return 'synthetic visit receipt';
  });
  assert.equal(result, 'synthetic visit receipt');
  assert.deepEqual(events, ['inputs','visit','inputs']);
});

test('inspected installed-bin lifetime refuses failure or mutation without silently accepting visitor result', t => {
  assert.equal(typeof helper.withInspectedCliBin, 'function');
  const f = installed(t);
  const expected = helper.inspectStagedCliCandidate(f.installed);
  let calls = 0;
  assert.throws(() => helper.withInspectedCliBin(f.root, expected, () => { throw new Error('changed inputs'); }, () => calls++), /changed inputs/);
  assert.equal(calls, 0);
  let checks = 0;
  assert.throws(() => helper.withInspectedCliBin(f.root, expected, () => checks++, () => { throw new Error('visitor failed'); }), /visitor failed/);
  assert.equal(checks, 2);
  assert.throws(() => helper.withInspectedCliBin(f.root, expected, () => {}, async () => calls++), /synchronous/);
  assert.equal(calls, 0);
  assert.throws(() => helper.withInspectedCliBin(f.root, expected, () => {}, () => Promise.resolve()), /synchronous/);
  assert.throws(() => helper.withInspectedCliBin(f.root, expected, () => {}, () => {
    writeFileSync(path.join(f.installed, 'dist/cli/src/index.js'), 'changed');
    return 'cannot accept changed CLI';
  }), /installed CLI bytes/);
});
