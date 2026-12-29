import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { gzipSync } from 'node:zlib';
import { createArtifactInventory, inventoryName } from '../sdk-artifact-inspection.mjs';
import { assembleSdkPreview, validatePackReport, validateSdkTarball } from '../stage-sdk-preview.mjs';

const packageJson = JSON.parse(readFileSync(new URL('../../package.json', import.meta.url), 'utf8'));
const lock = JSON.parse(readFileSync(new URL('../../package-lock.json', import.meta.url), 'utf8'));
const sha = value => createHash('sha256').update(value).digest('hex');

function fixture(t) {
  const stage = mkdtempSync(path.join(tmpdir(), 'arise-private-stage-'));
  t.after(() => rmSync(stage, { recursive: true, force: true }));
  const write = (relative, text) => {
    const file = path.join(stage, relative);
    mkdirSync(path.dirname(file), { recursive: true });
    writeFileSync(file, text);
  };
  const makeChunk = (code, imports, isEntry) => ({
    type: 'chunk', code, imports, dynamicImports: [], isEntry,
    referencedFiles: [], implicitlyLoadedBefore: [],
  });
  const bundle = {
    'index.js': makeChunk('import React from "react"; export { helper } from "./helper.js";', ['react', 'helper.js'], true),
    'helper.js': makeChunk('import clsx from "clsx"; export const helper = clsx;', ['clsx'], false),
    'styles.css': { type: 'asset', source: '.arise-system-shell{--arise-system-ink:cyan;color:var(--arise-system-ink)}.arise-system-frame{position:absolute}' },
  };
  for (const [name, output] of Object.entries(bundle)) write('dist/' + name, output.code ?? output.source);
  write('dist/' + inventoryName, JSON.stringify(createArtifactInventory(bundle)));
  // Synthetic declaration receipt only: never run npm pack on this fixture.
  const declarations = {
    'packages/ui/src/index.d.ts': 'export interface Example { name: string }\n',
    'src/ui/types/colors.d.ts': 'export type Color = string;\n',
    'src/ui/types/themes.d.ts': 'export type Theme = string;\n',
  };
  for (const [name, text] of Object.entries(declarations)) write('types/' + name, text);
  write('declaration-imports.json', JSON.stringify({
    version: 1, compiler: lock.packages['node_modules/typescript'].version,
    externalImports: ['@radix-ui/react-direction', 'react'],
    files: Object.entries(declarations).map(([name, text]) => ({ path: name, sha256: sha(text) })),
  }));
  return { stage, write, assemble: () => assembleSdkPreview(stage, packageJson, lock) };
}

test('stage verified bundle and declaration dependency union, private manifest and exact expected file allowlist', t => {
  const { stage, assemble } = fixture(t);
  const first = assemble();
  assert.equal(first.manifest.private, true);
  assert.deepEqual(first.manifest.dependencies, { '@radix-ui/react-direction': '1.1.1', clsx: '2.1.1' });
  assert.deepEqual(first.files.map(file => file.path).sort(), [
    'README.md', 'dist/helper.js', 'dist/index.js', 'dist/sdk-candidate-artifacts.json', 'dist/styles.css',
    'package.json', 'types/packages/ui/src/index.d.ts', 'types/src/ui/types/colors.d.ts', 'types/src/ui/types/themes.d.ts',
  ]);
  assert.ok(!first.files.some(file => file.path === 'declaration-imports.json'));
  assert.deepEqual(assemble(), first); // deterministic retry reads identical manifest/readme
  assert.equal(JSON.parse(readFileSync(path.join(stage, 'package.json'))).private, true);
});

test('staged README explicitly discloses the preview full-document theme boundary', t => {
  const { stage, assemble } = fixture(t);
  assemble();
  const readme = readFileSync(path.join(stage, 'README.md'), 'utf8');
  assert.match(readme, /full-document opt-in/i);
  assert.match(readme, /Tailwind Preflight/);
  assert.match(readme, /:root.*body/);
  assert.match(readme, /data-theme/);
  assert.match(readme, /localStorage.*theme-mode.*color-theme/);
  assert.match(readme, /portals.*document\.body/i);
  assert.match(readme, /not a scoped embed/i);
  assert.match(readme, /does not restore/i);
});

test('missing or changed receipts/types prevent any stage manifest creation', async t => {
  for (const [label, damage, pattern] of [
    ['missing dist', ({ stage }) => rmSync(path.join(stage, 'dist'), { recursive: true }), /Missing SDK output directory/],
    ['missing declaration receipt', ({ stage }) => rmSync(path.join(stage, 'declaration-imports.json')), /Missing declaration receipt/],
    ['changed declaration', ({ write }) => write('types/packages/ui/src/index.d.ts', 'fake'), /Declaration digest mismatch/],
    ['unrecorded declaration', ({ write }) => write('types/extra.d.ts', 'fake'), /Unrecorded declaration output/],
    ['unexpected stage config', ({ write }) => write('.npmrc', 'ignore-scripts=false'), /Unexpected SDK stage entry/],
    ['wrong compiler', ({ stage, write }) => {
      const receipt = JSON.parse(readFileSync(path.join(stage, 'declaration-imports.json'), 'utf8'));
      receipt.compiler = '0.0.0';
      write('declaration-imports.json', JSON.stringify(receipt));
    }, /Invalid SDK declaration receipt/],
    ['forbidden type dependency', ({ stage, write }) => {
      const receipt = JSON.parse(readFileSync(path.join(stage, 'declaration-imports.json'), 'utf8'));
      receipt.externalImports.push('express');
      write('declaration-imports.json', JSON.stringify(receipt));
    }, /Unapproved or invalid SDK import/],
    ['hidden type file', ({ stage, write }) => {
      const receipt = JSON.parse(readFileSync(path.join(stage, 'declaration-imports.json'), 'utf8'));
      receipt.files.push({ path: 'src/.env.json', sha256: sha('secret') });
      write('types/src/.env.json', 'secret');
      write('declaration-imports.json', JSON.stringify(receipt));
    }, /Invalid declaration output record/],
  ]) {
    await t.test(label, sub => {
      const f = fixture(sub);
      damage(f);
      assert.throws(f.assemble, pattern);
      assert.equal(existsSync(path.join(f.stage, 'package.json')), false);
    });
  }
});

test('pre-existing conflicting metadata is not overwritten', t => {
  const f = fixture(t);
  f.write('package.json', '{"private":false}\n');
  assert.throws(f.assemble, /Existing SDK stage metadata differs/);
  assert.equal(readFileSync(path.join(f.stage, 'package.json'), 'utf8'), '{"private":false}\n');
});

function packReport(info) {
  return [{ name: info.manifest.name, version: info.manifest.version,
    filename: 'arise-ui-sdk-preview-0.0.0.tgz',
    files: info.files.map(({ path, size }) => ({ path, size })),
  }];
}

test('npm JSON pack report must exactly match verified file names, sizes and private package identity', t => {
  const info = fixture(t).assemble();
  const report = packReport(info);
  assert.equal(validatePackReport(report, info), 'arise-ui-sdk-preview-0.0.0.tgz');
  const extra = structuredClone(report);
  extra[0].files.push({ path: '.env', size: 1 });
  assert.throws(() => validatePackReport(extra, info), /Unexpected or duplicate packed file/);
  const missing = structuredClone(report);
  missing[0].files.pop();
  assert.throws(() => validatePackReport(missing, info), /Missing packed files/);
  const wrong = structuredClone(report);
  wrong[0].files[0].size++;
  assert.throws(() => validatePackReport(wrong, info), /Packed size mismatch/);
});

function tarEntry(name, content, type = '0', mode = '0000644', version = '00', paddingByte = 0) {
  const data = Buffer.from(content);
  const header = Buffer.alloc(512);
  header.write(name, 0, 100);
  header.write(mode + '\0', 100, 8);
  header.write(data.length.toString(8).padStart(11, '0') + '\0', 124, 12);
  header.fill(32, 148, 156);
  header.write(type, 156, 1);
  header.write('ustar\0', 257, 6);
  header.write(version, 263, 2);
  const checksum = header.reduce((sum, value) => sum + value, 0);
  header.write(checksum.toString(8).padStart(6, '0') + '\0 ', 148, 8);
  return Buffer.concat([header, data, Buffer.alloc((512 - data.length % 512) % 512, paddingByte)]);
}

test('real tarball validation can compare regular archive members to expected bytes without extraction', () => {
  const files = [{ path: 'dist/index.js', size: 3, sha256: sha('abc') }];
  const encoded = entries => gzipSync(Buffer.concat([...entries, Buffer.alloc(1024)]));
  assert.equal(validateSdkTarball(encoded([tarEntry('package/dist/index.js', 'abc')]), files), 1);
  assert.throws(() => validateSdkTarball(encoded([tarEntry('package/dist/index.js', 'xyz')]), files), /Packed digest mismatch/);
  assert.throws(() => validateSdkTarball(encoded([tarEntry('package/dist/index.js', 'abc', '2')]), files), /Non-regular packed member/);
  assert.throws(() => validateSdkTarball(encoded([tarEntry('package/dist/index.js', 'abc'), tarEntry('package/secret', 'x')]), files), /Unexpected or duplicate packed file/);
});

test('dangling stage metadata symlink blocks before either metadata file is created', t => {
  const f = fixture(t);
  const readmePath = path.join(f.stage, 'README.md');
  symlinkSync(path.join(f.stage, 'missing-target'), readmePath);
  assert.throws(f.assemble, /Non-regular SDK file/);
  assert.equal(existsSync(path.join(f.stage, 'package.json')), false);
  assert.equal(existsSync(path.join(f.stage, 'missing-target')), false);
});

test('tar validation rejects privilege bits, noncanonical modes, member padding and USTAR versions', () => {
  const files = [{ path: 'dist/index.js', size: 3, sha256: sha('abc') }];
  const encoded = entry => gzipSync(Buffer.concat([entry, Buffer.alloc(1024)]));
  for (const mode of ['0004755', '0002755', '0001755', '0000666']) {
    assert.throws(() => validateSdkTarball(encoded(tarEntry('package/dist/index.js', 'abc', '0', mode)), files), /Invalid packed mode/);
  }
  assert.throws(() => validateSdkTarball(encoded(tarEntry('package/dist/index.js', 'abc', '0', '0000644', '99')), files), /Invalid packed tar header/);
  assert.throws(() => validateSdkTarball(encoded(tarEntry('package/dist/index.js', 'abc', '0', '0000644', '00', 1)), files), /Nonzero packed member padding/);
  assert.equal(validateSdkTarball(encoded(tarEntry('package/dist/index.js', 'abc', '0', '0000755')), files), 1);
});

test('tar validator also enforces caller-required exact member mode', () => {
  const files = [{ path: 'dist/cli.js', size: 3, sha256: sha('abc'), mode: 0o755 }];
  const encoded = mode => gzipSync(Buffer.concat([tarEntry('package/dist/cli.js', 'abc', '0', mode), Buffer.alloc(1024)]));
  assert.throws(() => validateSdkTarball(encoded('0000644'), files), /Packed mode mismatch dist\/cli\.js: expected 0755, observed 0644/);
  assert.equal(validateSdkTarball(encoded('0000755'), files), 1);
});
