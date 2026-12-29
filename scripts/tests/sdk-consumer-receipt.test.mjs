import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { gzipSync } from 'node:zlib';
import { createPrivateSdkPreviewManifest } from '../sdk-preview-manifest.mjs';
import { verifyPackReceipt, fixtureTemplateFiles, assertConsumerInputsUnchanged } from '../sdk-consumer-fixture.mjs';

const rootPackage = JSON.parse(readFileSync(new URL('../../package.json', import.meta.url), 'utf8'));
const rootLockBytes = readFileSync(new URL('../../package-lock.json', import.meta.url));
const rootLock = JSON.parse(rootLockBytes.toString('utf8'));
const sha = value => createHash('sha256').update(value).digest('hex');

function tarEntry(name, content) {
  const data = Buffer.from(content);
  const header = Buffer.alloc(512);
  header.write('package/' + name, 0, 100);
  header.write('0000644\0', 100, 8);
  header.write(data.length.toString(8).padStart(11, '0') + '\0', 124, 12);
  header.fill(32, 148, 156);
  header.write('0', 156, 1);
  header.write('ustar\0', 257, 6);
  header.write('00', 263, 2);
  header.write(header.reduce((sum, value) => sum + value, 0).toString(8).padStart(6, '0') + '\0 ', 148, 8);
  return Buffer.concat([header, data, Buffer.alloc((512 - data.length % 512) % 512)]);
}

function synthetic(declarationImports = ['react']) {
  const manifest = createPrivateSdkPreviewManifest({
    runtimeImports: ['react', 'clsx'], declarationImports,
    packageJson: rootPackage, lock: rootLock,
  });
  const contents = {
    'package.json': JSON.stringify(manifest, null, 2) + '\n', 'README.md': 'synthetic fixture',
    'dist/index.js': 'export const placeholder = true;',
    'dist/styles.css': '.arise-system-shell{color:cyan}',
    'dist/sdk-candidate-artifacts.json': '{}',
    'types/packages/ui/src/index.d.ts': 'export declare const placeholder: boolean;',
    'types/src/ui/types/colors.d.ts': 'export type C = string;',
    'types/src/ui/types/themes.d.ts': 'export type T = string;',
  };
  const bytes = gzipSync(Buffer.concat([
    ...Object.entries(contents).map(([name, text]) => tarEntry(name, text)), Buffer.alloc(1024),
  ]));
  const receipt = {
    version: 2, manifest, rootLockSha256: sha(rootLockBytes), runtimeImports: ['react','clsx'], declarationImports,
    files: Object.entries(contents).map(([name, text]) => ({ path: name, size: Buffer.byteLength(text), sha256: sha(text) })),
    tarball: { filename: 'arise-ui-sdk-preview-0.0.0.tgz', sha256: sha(bytes),
      integrity: 'sha512-' + createHash('sha512').update(bytes).digest('base64') },
  };
  return { receipt, bytes };
}

test('verify pack receipt ties private manifest, root lock and exact tarball bytes before a consumer can be prepared', () => {
  const { receipt, bytes } = synthetic();
  const verified = verifyPackReceipt(receipt, bytes, rootPackage, rootLockBytes);
  assert.equal(verified.manifest.private, true);
  assert.throws(() => verifyPackReceipt({ ...receipt, rootLockSha256: '0'.repeat(64) }, bytes, rootPackage, rootLockBytes), /root lock/);
  assert.throws(() => verifyPackReceipt(receipt, Buffer.concat([bytes, Buffer.from([0])]), rootPackage, rootLockBytes), /tarball digest/);
  const forged = structuredClone(receipt);
  forged.manifest.private = false;
  assert.throws(() => verifyPackReceipt(forged, bytes, rootPackage, rootLockBytes), /private manifest/);
});

test('consumer templates use package-only imports, strict declaration mode and no monorepo aliases', () => {
  const files = fixtureTemplateFiles();
  const config = JSON.parse(files.get('tsconfig.json'));
  assert.equal(config.compilerOptions.moduleResolution, 'Bundler');
  assert.equal(config.compilerOptions.skipLibCheck, false);
  assert.equal(config.compilerOptions.strict, true);
  assert.equal(config.compilerOptions.paths, undefined);
  assert.match(files.get('main.tsx'), /from '@arise-ui\/sdk-preview'/);
  assert.match(files.get('main.tsx'), /import '@arise-ui\/sdk-preview\/styles.css'/);
  assert.match(files.get('main.tsx'), /from 'react-router-dom'/);
  assert.match(files.get('type-contract.tsx'), /@ts-expect-error/);
  assert.match(files.get('verify-resolution.mjs'), /experimental-import-meta-resolve/);
});

test('post-install input recheck detects changed manifest, lock or canary/template before executing compiler', t => {
  const fixture = mkdtempSync(path.join(tmpdir(),'arise-consumer-input-recheck-'));
  t.after(() => rmSync(fixture,{recursive:true,force:true}));
  const templates = new Map([
    ['package.json','{"private":true}'], ['main.tsx','export {};'],
    ['verify-resolution.mjs','export {};'], ['tsconfig.json','{}'],
  ]);
  const lock = Buffer.from('{"lockfileVersion":3}');
  for (const [name,bytes] of templates) writeFileSync(path.join(fixture,name),bytes);
  writeFileSync(path.join(fixture,'package-lock.json'),lock);
  assert.doesNotThrow(() => assertConsumerInputsUnchanged(fixture,templates,lock));
  for (const [name,original] of [...templates,['package-lock.json',lock]]) {
    writeFileSync(path.join(fixture,name),'changed');
    assert.throws(() => assertConsumerInputsUnchanged(fixture,templates,lock), /Consumer fixture input changed/);
    writeFileSync(path.join(fixture,name),original);
  }
});


test('pack receipt preserves declaration-only dependency provenance', () => {
  const context = '@radix-ui/react-context';
  const { receipt, bytes } = synthetic(['react',context]);
  assert.equal(verifyPackReceipt(receipt, bytes, rootPackage, rootLockBytes).manifest.dependencies[context], '1.1.2');
  assert.throws(() => verifyPackReceipt({...receipt, declarationImports: undefined},bytes,rootPackage,rootLockBytes), /Invalid pack receipt import groups/);
  assert.throws(() => verifyPackReceipt({...receipt, runtimeImports:[...receipt.runtimeImports,context],declarationImports:['react']},bytes,rootPackage,rootLockBytes), /Unapproved or invalid SDK import/);
});
