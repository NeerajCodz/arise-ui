import assert from 'node:assert/strict';
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, lstatSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import {
  declarationPathForSource, declarationRelativeSpecifier, replaceDeclarationSpecifiers,
  isBarePackageSpecifier, isInternalSource,
} from '../sdk-declaration-contract.mjs';

const root = path.resolve('checkout');

test('declaration-only config targets the public source and keeps output outside immutable dist', () => {
  const config = JSON.parse(readFileSync(new URL('../../tsconfig.sdk.types.json', import.meta.url), 'utf8'));
  assert.deepEqual(config.files, ['packages/ui/src/index.ts']);
  assert.equal(config.extends, './tsconfig.json');
  assert.deepEqual(config.compilerOptions, {
    declaration: true, emitDeclarationOnly: true, noEmit: false, noEmitOnError: true,
    declarationMap: false, rootDir: '.', outDir: 'build/arise-sdk-preview/types',
  });
});

test('map source declarations without flattening source and internal package hierarchy', () => {
  for (const [source, output] of [
    ['src/ui/index.ts', 'src/ui/index.d.ts'],
    ['packages/ui/src/index.ts', 'packages/ui/src/index.d.ts'],
    ['src/ui/types/colors.d.ts', 'src/ui/types/colors.d.ts'],
    ['src/ui/button.tsx', 'src/ui/button.d.ts'],
    ['packages/core/src/index.mts', 'packages/core/src/index.d.mts'],
    ['packages/core/src/index.cts', 'packages/core/src/index.d.cts'],
    ['src/ui/config/colors.json', 'src/ui/config/colors.json'],
  ]) {
    assert.equal(declarationPathForSource(root, path.join(root, source)), output);
  }
});

test('internal path mapping rejects node_modules, unrelated checkout files and traversal', () => {
  for (const invalid of ['node_modules/foo/index.d.ts', '../other/src/index.ts', 'docs/readme.ts', 'src/node_modules/foo/index.d.ts']) {
    const absolute = path.resolve(root, invalid);
    assert.equal(isInternalSource(root, absolute), false, invalid);
    assert.throws(() => declarationPathForSource(root, absolute), /Outside SDK source roots/);
  }
});

test('rewrite to portable declaration-relative JS module specifiers and retain JSON path', () => {
  const entry = 'packages/ui/src/index.d.ts';
  assert.equal(declarationRelativeSpecifier(entry, 'src/ui/index.d.ts'), '../../../src/ui/index.js');
  assert.equal(declarationRelativeSpecifier('src/ui/index.d.ts', 'src/ui/types/colors.d.ts'), './types/colors.js');
  assert.equal(declarationRelativeSpecifier('src/ui/index.d.ts', 'src/ui/config/colors.json'), './config/colors.json');
  assert.equal(declarationRelativeSpecifier(entry, 'packages/core/src/index.d.mts'), '../../core/src/index.mjs');
  assert.equal(declarationRelativeSpecifier(entry, 'packages/core/src/index.d.cts'), '../../core/src/index.cjs');
});

test('rewrite only AST-selected spans, preserving unrelated text and handling multiple changes', () => {
  const original = 'export type { A } from "@/a";\nexport type { B } from "@/b";\n// "@/a"';
  const a = original.indexOf('"@/a"');
  const b = original.indexOf('"@/b"');
  assert.equal(replaceDeclarationSpecifiers(original, [
    { start: a, end: a + 5, value: '"./a.js"' },
    { start: b, end: b + 5, value: '"./b.js"' },
  ]), 'export type { A } from "./a.js";\nexport type { B } from "./b.js";\n// "@/a"');
  assert.throws(() => replaceDeclarationSpecifiers(original, [
    { start: a, end: a + 5, value: 'A' }, { start: a + 1, end: a + 4, value: 'B' },
  ]), /Overlapping or invalid declaration edit/);
});

test('bare external specifiers cannot disguise an app alias or checkout traversal', () => {
  for (const valid of ['react', 'react/jsx-runtime', '@radix-ui/react-slot']) assert.equal(isBarePackageSpecifier(valid), true, valid);
  for (const invalid of ['@/lib/utils', '../node_modules/react', './react', 'react/../express', '/checkout/react', 'https://somewhere', 'node:fs']) assert.equal(isBarePackageSpecifier(invalid), false, invalid);
});

test('emitter refuses dangling receipt entry before compiler or type output writes', t => {
  const fixture = mkdtempSync(path.join(tmpdir(), 'arise-dangling-dts-'));
  t.after(() => rmSync(fixture, { recursive: true, force: true }));
  mkdirSync(path.join(fixture, 'scripts'));
  for (const name of ['emit-sdk-declarations.mjs', 'sdk-declaration-contract.mjs']) {
    copyFileSync(new URL('../' + name, import.meta.url), path.join(fixture, 'scripts', name));
  }
  const stage = path.join(fixture, 'build/arise-sdk-preview');
  mkdirSync(stage, { recursive: true });
  const receipt = path.join(stage, 'declaration-imports.json');
  symlinkSync(path.join(stage, 'missing-target'), receipt);
  const result = spawnSync(process.execPath, [path.join(fixture, 'scripts/emit-sdk-declarations.mjs')], { encoding: 'utf8' });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /SDK declaration output already exists/);
  assert.throws(() => lstatSync(path.join(stage, 'types')), { code: 'ENOENT' });
  assert.equal(lstatSync(receipt).isSymbolicLink(), true);
});

test('Direction provider gives declaration emitter a nameable public Radix type without wrapping runtime provider', () => {
  const source = readFileSync(new URL('../../src/ui/components/_base/direction.tsx', import.meta.url), 'utf8');
  assert.match(source, /export const DirectionProviderBase:\s*typeof DirectionPrimitive\.Provider\s*=\s*DirectionPrimitive\.Provider;/);
});

test('SDK declaration-only emission targets each internal non-JSON source and requires its exact output', () => {
  const emitter = readFileSync(new URL('../emit-sdk-declarations.mjs', import.meta.url), 'utf8');
  assert.match(emitter, /!file\.isDeclarationFile\s*&&\s*file\.scriptKind\s*!==\s*ts\.ScriptKind\.JSON/);
  assert.match(emitter, /program\.emit\(sourceFile,/);
  assert.doesNotMatch(emitter, /program\.emit\(undefined,/);
  assert.match(emitter, /if \(result\.emitSkipped\) throw new Error\('SDK declaration emit was skipped for '/);
  assert.match(emitter, /captured !== 1 \|\| !records\.has\(expected\)/);
});

test('Sonner merge helper names the public option type while retaining other caller props', () => {
  const source = readFileSync(new URL('../../src/ui/components/_shared/sonner-style-props.ts', import.meta.url), 'utf8');
  assert.match(source, /mergeSonnerStyleProps<P extends StyleProps>\(family: StyleProps, caller: P\): Omit<P, keyof StyleProps> & \{ className: string; toastOptions: SonnerToastOptions \}/);
});
