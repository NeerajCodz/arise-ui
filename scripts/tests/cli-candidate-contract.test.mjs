import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import * as contract from '../cli-candidate-contract.mjs';
const { createCliCandidateManifest, stageCliCandidate } = contract;

const root = new URL('../../', import.meta.url);
const compiled = [
  'cli/src/cli.js', 'cli/src/index.js', 'cli/src/runner.js', 'cli/src/plan.js',
  'cli/src/generate-wrapper.js', 'cli/src/generate-wrapper-executor.js',
  'registry/src/index.js', 'registry/src/catalog.js', 'registry/src/types.js', 'registry/src/validate.js',
  'core/src/index.js', 'core/src/versions.js',
];

function fixture(t) {
  const stage = mkdtempSync(path.join(tmpdir(), 'arise-cli-candidate-'));
  t.after(() => rmSync(stage, { recursive: true, force: true }));
  for (const name of compiled) {
    const file = path.join(stage, 'dist', name);
    mkdirSync(path.dirname(file), { recursive: true });
    writeFileSync(file, name === 'cli/src/cli.js' ? '#!/usr/bin/env node\nexport {};\n' : 'export {};\n');
  }
  return stage;
}

test('compiles only the registry/core/CLI source closure with rewritten Node ESM imports', () => {
  const configPath = new URL('tsconfig.cli.candidate.json', root);
  assert.ok(existsSync(configPath), 'missing CLI candidate compiler config');
  const config = JSON.parse(readFileSync(configPath, 'utf8'));
  assert.deepEqual(config.files, ['packages/cli/src/cli.ts']);
  assert.equal(config.extends, undefined);
  assert.equal(config.compilerOptions.rootDir, 'packages');
  assert.equal(config.compilerOptions.outDir, 'build/arise-cli-preview/dist');
  assert.equal(config.compilerOptions.module, 'NodeNext');
  assert.equal(config.compilerOptions.moduleResolution, 'NodeNext');
  assert.equal(config.compilerOptions.rewriteRelativeImportExtensions, true);
  assert.equal(config.compilerOptions.strict, true);
  assert.equal(config.compilerOptions.noEmitOnError, true);
  assert.equal(config.compilerOptions.newLine, 'lf');
  assert.deepEqual(config.compilerOptions.lib, ['ES2022']);
  assert.deepEqual(config.compilerOptions.types, ['node']);
  const catalog = readFileSync(new URL('packages/registry/src/catalog.ts', root), 'utf8');
  assert.match(catalog, /from '\.\.\/\.\.\/core\/src\/index\.ts'/);
  assert.doesNotMatch(catalog, /src\/ui\/types\/common/);
  const cli = readFileSync(new URL('packages/cli/src/cli.ts', root), 'utf8');
  assert.match(cli, /^#!\/usr\/bin\/env node\r?\n/);
});

test('private candidate manifest advertises only the compiled bin and dist file allowlist', () => {
  const manifest = createCliCandidateManifest();
  assert.equal(manifest.name, '@arise-ui/cli-preview');
  assert.equal(manifest.private, true);
  assert.equal(manifest.type, 'module');
  assert.deepEqual(manifest.bin, { 'arise-ui-preview': './dist/cli/src/cli.js' });
  assert.deepEqual(manifest.files, ['dist']);
  assert.deepEqual(manifest.engines, { node: '>=24.0.0' });
  for (const key of ['dependencies', 'scripts', 'exports', 'publishConfig', 'license']) assert.equal(manifest[key], undefined);
});

test('stages manifest only when a synthetic compiled tree has the expected bin and closure', t => {
  const stage = fixture(t);
  const target = stageCliCandidate(stage);
  assert.equal(target, path.join(stage, 'package.json'));
  assert.deepEqual(JSON.parse(readFileSync(target, 'utf8')), createCliCandidateManifest());
  assert.throws(() => stageCliCandidate(stage), /already exists/);
});

test('rejects missing, whitespace-only, or non-shebang CLI output without creating a manifest', async t => {
  for (const [name, broken] of [['missing registry', null], ['empty bin', '   '], ['missing shebang', 'export {};']]) {
    await t.test(name, sub => {
      const stage = fixture(sub);
      const target = path.join(stage, 'dist', broken === null ? 'registry/src/catalog.js' : 'cli/src/cli.js');
      if (broken === null) rmSync(target); else writeFileSync(target, broken);
      assert.throws(() => stageCliCandidate(stage), /missing|empty|shebang/i);
      assert.equal(existsSync(path.join(stage, 'package.json')), false);
    });
  }
});

test('rejects a missing source-plan output even when every prior compiler output exists', t => {
  const stage = fixture(t);
  rmSync(path.join(stage, 'dist/cli/src/plan.js'));
  assert.throws(() => stageCliCandidate(stage), /Missing CLI compiler output cli\/src\/plan\.js/);
  assert.equal(existsSync(path.join(stage, 'package.json')), false);
});

test('rejects unexpected package output and symlinks without staging a manifest', async t => {
  for (const [name, mutate] of [
    ['UI output', stage => { mkdirSync(path.join(stage, 'dist/ui/src'), { recursive: true }); writeFileSync(path.join(stage, 'dist/ui/src/index.js'), 'export {};'); }],
    ['foreign stage root file', stage => writeFileSync(path.join(stage, 'README.md'), 'unrelated')],
    ['source typescript', stage => writeFileSync(path.join(stage, 'dist/cli/src/extra.ts'), 'export {};')],
    ['unexpected JS in known directory', stage => writeFileSync(path.join(stage, 'dist/cli/src/unrelated.js'), 'export {};')],
    ['unexpected empty directory in known scope', stage => mkdirSync(path.join(stage, 'dist/registry/src/unrelated'))],
    ['symlink', stage => { rmSync(path.join(stage, 'dist/cli/src/runner.js')); symlinkSync(path.join(stage, 'dist/cli/src/index.js'), path.join(stage, 'dist/cli/src/runner.js')); }],
  ]) {
    await t.test(name, sub => {
      const stage = fixture(sub);
      mutate(stage);
      assert.throws(() => stageCliCandidate(stage), /unexpected|non-regular/i);
      assert.equal(existsSync(path.join(stage, 'package.json')), false);
    });
  }
});

test('source-only metadata CLI runs with just its internal package source closure, not the app', t => {
  const fixtureRoot = mkdtempSync(path.join(tmpdir(), 'arise-cli-source-'));
  t.after(() => rmSync(fixtureRoot, { recursive: true, force: true }));
  for (const name of ['cli', 'registry', 'core']) {
    const directory = path.join(fixtureRoot, 'packages', name);
    mkdirSync(directory, { recursive: true });
    cpSync(new URL(`packages/${name}/src/`, root), path.join(directory, 'src'), { recursive: true });
    cpSync(new URL(`packages/${name}/package.json`, root), path.join(directory, 'package.json'));
  }
  assert.equal(existsSync(path.join(fixtureRoot, 'src')), false);
  const result = spawnSync(process.execPath, [path.join(fixtureRoot, 'packages/cli/src/cli.ts'), 'doctor'], {
    cwd: fixtureRoot, encoding: 'utf8', timeout: 10_000, env: { ...process.env, NODE_OPTIONS: '' },
  });
  assert.ifError(result.error);
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /Registry metadata valid/);
  assert.match(result.stdout, /not SDK readiness/);
  const plan = spawnSync(process.execPath, [path.join(fixtureRoot, 'packages/cli/src/cli.ts'), 'plan', 'button', '--target', 'components/button.tsx', '--dry-run'], {
    cwd: fixtureRoot, encoding: 'utf8', timeout: 10_000, env: { ...process.env, NODE_OPTIONS: '' },
  });
  assert.ifError(plan.error);
  assert.equal(plan.status, 0, plan.stderr);
  assert.match(plan.stdout, /mode=source-inspection-only/);
  assert.match(plan.stdout, /writes=0/);
  assert.equal(existsSync(path.join(fixtureRoot, 'components')), false);
});

test('staged inventory binds exactly twelve JS modules and manifest, requiring executable archive bin', t => {
  const stage = fixture(t);
  stageCliCandidate(stage);
  assert.equal(typeof contract.inspectStagedCliCandidate, 'function');
  const info = contract.inspectStagedCliCandidate(stage);
  assert.deepEqual(info.manifest, createCliCandidateManifest());
  assert.deepEqual(info.files.map(file => file.path), [...compiled.map(name => 'dist/' + name), 'package.json'].sort());
  for (const file of info.files) {
    const bytes = readFileSync(path.join(stage, file.path));
    assert.equal(file.size, bytes.length);
    assert.equal(file.sha256, createHash('sha256').update(bytes).digest('hex'));
    assert.equal(file.mode, file.path === 'dist/cli/src/cli.js' ? 0o755 : 0o644);
  }
  writeFileSync(path.join(stage, 'package.json'), '{"private":true}');
  assert.throws(() => contract.inspectStagedCliCandidate(stage), /manifest/);
});


test('candidate refuses either missing wrapper dispatch module', t => {
  for (const module of ['generate-wrapper.js','generate-wrapper-executor.js']) {
    const stage = fixture(t);
    rmSync(path.join(stage, 'dist/cli/src', module));
    assert.throws(() => stageCliCandidate(stage), /Missing CLI compiler output cli\/src\/generate-wrapper/);
  }
});
