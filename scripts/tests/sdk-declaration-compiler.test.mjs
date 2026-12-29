// Run with the verified locked TypeScript installation; unlike the pure
// contract tests, these exercise actual compiler AST, resolution and emit.
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import ts from 'typescript';
import { collectSdkDeclarations } from '../emit-sdk-declarations.mjs';

function fixture(t, entrySource) {
  const root = mkdtempSync(path.join(tmpdir(), 'arise-dts-compiler-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  function write(rel, value) {
    const file = path.join(root, rel);
    mkdirSync(path.dirname(file), { recursive: true });
    writeFileSync(file, value);
  }
  write('tsconfig.sdk.types.json', JSON.stringify({
    compilerOptions: {
      module: 'ESNext', moduleResolution: 'Bundler', target: 'ES2022', strict: true,
      types: [], resolveJsonModule: true, declaration: true, emitDeclarationOnly: true, noEmit: false,
      noEmitOnError: true, declarationMap: false, rootDir: '.', outDir: 'build/arise-sdk-preview/types',
      paths: { '@/*': ['./src/*'] },
    },
    files: ['packages/ui/src/index.ts'],
  }));
  write('packages/ui/src/index.ts', entrySource);
  write('src/ui/types/colors.d.ts', 'export interface Color { primary: string }\n');
  write('src/ui/thing.ts', 'import type { Color } from "./types/colors.d"; export function identity(c: Color): Color { return c }\n');
  write('node_modules/sample-peer/package.json', JSON.stringify({ name: 'sample-peer', version: '1.0.0', types: './index.d.ts' }));
  write('node_modules/sample-peer/index.d.ts', 'export interface Public { value: number }\n');
  return root;
}

test('compiler emits real declarations, copies input declarations, rewrites aliases and records an external import', t => {
  const root = fixture(t, [
    'export type { Color } from "@/ui/types/colors.d";',
    'export { identity } from "@/ui/thing";',
    'export type External = import("sample-peer").Public;',
  ].join('\n'));
  const result = collectSdkDeclarations(ts, root);
  const main = result.files.get('packages/ui/src/index.d.ts');
  assert.match(main, /from ["']\.\.\/\.\.\/\.\.\/src\/ui\/types\/colors\.js["']/);
  assert.match(main, /from ["']\.\.\/\.\.\/\.\.\/src\/ui\/thing\.js["']/);
  assert.match(main, /import\(["']sample-peer["']\)/);
  assert.match(result.files.get('src/ui/thing.d.ts'), /from ["']\.\/types\/colors\.js["']/);
  assert.match(result.files.get('src/ui/types/colors.d.ts'), /interface Color/);
  assert.deepEqual(result.externalImports, ['sample-peer']);
  assert.deepEqual(result.externalOrigins, { 'sample-peer': ['packages/ui/src/index.d.ts'] });
  assert.deepEqual([...result.files.keys()].sort(), [
    'packages/ui/src/index.d.ts', 'src/ui/thing.d.ts', 'src/ui/types/colors.d.ts',
  ]);

  // Compile a second TypeScript project outside the source fixture, with no
  // paths aliases or root dependency resolution, using actual emitted types.
  const consumer = mkdtempSync(path.join(tmpdir(), 'arise-dts-consumer-'));
  t.after(() => rmSync(consumer, { recursive: true, force: true }));
  function write(rel, value) {
    const target = path.join(consumer, rel);
    mkdirSync(path.dirname(target), { recursive: true });
    writeFileSync(target, value);
  }
  write('package.json', JSON.stringify({ type: 'module' }));
  write('node_modules/@arise-ui/sdk-preview/package.json', JSON.stringify({
    name: '@arise-ui/sdk-preview', type: 'module',
    exports: { '.': { types: './types/packages/ui/src/index.d.ts' } },
  }));
  for (const [name, text] of result.files) write('node_modules/@arise-ui/sdk-preview/types/' + name, text);
  write('node_modules/sample-peer/package.json', JSON.stringify({ name: 'sample-peer', types: './index.d.ts' }));
  write('node_modules/sample-peer/index.d.ts', 'export interface Public { value: number }\n');
  write('consumer.ts', [
    'import { identity, type Color, type External } from "@arise-ui/sdk-preview";',
    'const color: Color = identity({ primary: "cyan" });',
    'const external: External = { value: 1 };',
    '// @ts-expect-error genuine source constraint',
    'identity({ primary: 123 });',
  ].join('\n'));
  const consumerProgram = ts.createProgram([path.join(consumer, 'consumer.ts')], {
    target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler, types: [],
    strict: true, skipLibCheck: false, noEmit: true,
  });
  assert.deepEqual(ts.getPreEmitDiagnostics(consumerProgram), []);

});

test('compiler cannot hide a relative app node_modules import in package types', t => {
  const root = fixture(t, 'export type { Public } from "../../../node_modules/sample-peer/index";');
  assert.throws(() => collectSdkDeclarations(ts, root), /Unsafe external declaration specifier/);
});

test('compiler diagnoses unresolved aliases rather than emitting placeholder declarations', t => {
  const root = fixture(t, 'export type { Missing } from "@/missing";');
  assert.throws(() => collectSdkDeclarations(ts, root), /Cannot find module.*@\/missing/);
});

test('actual DirectionProviderBase emits a reference to the public Radix Provider type', () => {
  const source = fileURLToPath(new URL('../../src/ui/components/_base/direction.tsx', import.meta.url));
  const program = ts.createProgram([source], {
    target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler, jsx: ts.JsxEmit.ReactJSX,
    declaration: true, emitDeclarationOnly: true, noEmitOnError: true, skipLibCheck: true,
  });
  const messages = diagnostics => diagnostics.map(item =>
    ts.flattenDiagnosticMessageText(item.messageText, '\n'));
  assert.deepEqual(messages(ts.getPreEmitDiagnostics(program)), []);
  const output = [];
  const result = program.emit(undefined, (_file, text) => output.push(text), undefined, true);
  assert.equal(result.emitSkipped, false);
  assert.deepEqual(messages(result.diagnostics), []);
  assert.match(output.join('\n'), /export declare const DirectionProviderBase:\s*typeof DirectionPrimitive\.Provider;/);
});

test('declaration emit handles imported JSON without skipping or manufacturing declarations for JSON', t => {
  const root = fixture(t, [
    'import palette from "@/ui/config/colors.json";',
    'import unused from "@/ui/config/unused.json";',
    'export type Palette = typeof palette;',
    'export const count: number = unused.count;',
  ].join('\n'));
  const config = path.join(root, 'src/ui/config');
  mkdirSync(config, { recursive: true });
  writeFileSync(path.join(config, 'colors.json'), '{"accent":"cyan"}\n');
  writeFileSync(path.join(config, 'unused.json'), '{"count":2}\n');
  const result = collectSdkDeclarations(ts, root);
  const main = result.files.get('packages/ui/src/index.d.ts');
  assert.match(main, /from ["']\.\.\/\.\.\/\.\.\/src\/ui\/config\/colors\.json["']/);
  assert.match(main, /type Palette = typeof palette/);
  assert.match(main, /declare const count: number/);
  assert.equal(result.files.get('src/ui/config/colors.json'), '{"accent":"cyan"}\n');
  assert.equal(result.files.has('src/ui/config/unused.json'), false);
  assert.deepEqual([...result.files.keys()].sort(), ['packages/ui/src/index.d.ts', 'src/ui/config/colors.json']);
  assert.deepEqual(result.externalImports, []);
  assert.deepEqual(result.externalOrigins, {});
});

test('actual Sonner style merge emits a nameable public option return type', () => {
  const source = fileURLToPath(new URL('../../src/ui/components/_shared/sonner-style-props.ts', import.meta.url));
  const program = ts.createProgram([source], {
    target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler, declaration: true,
    emitDeclarationOnly: true, noEmitOnError: true, skipLibCheck: true,
  });
  const messages = diagnostics => diagnostics.map(item => ts.flattenDiagnosticMessageText(item.messageText, '\n'));
  assert.deepEqual(messages(ts.getPreEmitDiagnostics(program)), []);
  const output = [];
  const result = program.emit(program.getSourceFile(source), (_file, text) => output.push(text), undefined, true);
  assert.equal(result.emitSkipped, false);
  assert.deepEqual(messages(result.diagnostics), []);
  assert.match(output.join('\n'), /mergeSonnerStyleProps<P extends StyleProps>[\s\S]*Omit<P, keyof StyleProps>[\s\S]*toastOptions: SonnerToastOptions/);
});
