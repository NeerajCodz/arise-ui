import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { chmodSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';

const executor = await import('../src/generate-wrapper-executor.ts').catch(error => {
  if (error.code === 'ERR_MODULE_NOT_FOUND' && error.url?.endsWith('/generate-wrapper-executor.ts')) return undefined;
  throw error;
});
const SDK = '@arise-ui/sdk-preview';
const ARCHIVE = 'arise-ui-sdk-preview-0.0.0.tgz';
const args = ['generate-wrapper','system-panel','--project','app','--target','components/Panel.tsx'];
const content = '// Generated local import wrapper; requires the installed private Arise SDK.\n'
  + '// Import @arise-ui/sdk-preview/styles.css and configure UIProvider explicitly.\n'
  + "export { SystemPanel, type SystemPanelProps } from '@arise-ui/sdk-preview';\n";
const linux = { skip: process.platform !== 'linux' };

function fixture(t: { after: (fn: () => void) => void }) {
  // Synthetic, disposable local identity metadata. NOT a real SDK archive,
  // producer receipt, npm installation or runtime acceptance.
  const cwd = mkdtempSync(path.join(tmpdir(), 'arise-wrapper-write-test-'));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  const project = path.join(cwd, 'app');
  const parent = path.join(project, 'components');
  const sdk = path.join(project, 'node_modules', SDK);
  const target = path.join(parent, 'Panel.tsx');
  mkdirSync(parent, { recursive: true });
  const packageFile = path.join(project, 'package.json');
  const pkg = { name: 'synthetic-wrapper-consumer', private: true, type: 'module', dependencies: { [SDK]: 'file:./' + ARCHIVE } };
  const sdkManifest = { name: SDK, version: '0.0.0', private: true, type: 'module',
    main: './dist/index.js', types: './types/packages/ui/src/index.d.ts',
    exports: { '.': { types: './types/packages/ui/src/index.d.ts', import: './dist/index.js' }, './styles.css': './dist/styles.css' } };
  const sdkPackage = path.join(sdk, 'package.json');
  const lockFile = path.join(project, 'package-lock.json');
  const archive = path.join(project, ARCHIVE);
  mkdirSync(path.join(sdk, 'dist'), { recursive: true });
  mkdirSync(path.join(sdk, 'types/packages/ui/src'), { recursive: true });
  writeFileSync(packageFile, JSON.stringify(pkg));
  writeFileSync(lockFile, 'synthetic lock sentinel, not an approved lock');
  writeFileSync(archive, 'synthetic archive bytes, not a tarball');
  writeFileSync(sdkPackage, JSON.stringify(sdkManifest));
  // Importing or executing this synthetic entry would fail. Executor must not.
  writeFileSync(path.join(sdk,'dist/index.js'), 'throw new Error("must not execute");');
  writeFileSync(path.join(sdk,'dist/styles.css'), '/* fixture */');
  writeFileSync(path.join(sdk,'types/packages/ui/src/index.d.ts'), 'export {};');
  return { cwd, project, parent, target, sdk, sdkPackage, sdkManifest, packageFile, pkg, lockFile, archive,
    context: { cwd, exclusiveOwnerControlled: true as const } };
}

test('default dry-run checks local package identity and creates no files', linux, t => {
  assert.ok(executor, 'missing wrapper filesystem prototype');
  const f = fixture(t);
  const result = executor.executeGenerateWrapper(args, f.context);
  assert.equal(result.ok, true);
  if (!result.ok) return;
  assert.equal(result.mode, 'dry-run');
  assert.equal(result.content, content);
  assert.equal(result.packageAssessment, 'local-identity-only');
  assert.deepEqual(result.writes, []);
  assert.equal(existsSync(f.target), false);
  assert.deepEqual(readdirSync(f.parent), []);
  assert.deepEqual(executor.executeGenerateWrapper([...args,'--dry-run'], f.context), result);
});

test('explicit write creates one exact wrapper and refuses existing identical target', linux, t => {
  assert.ok(executor);
  const f = fixture(t);
  const packageBytes = readFileSync(f.packageFile);
  const lockBytes = readFileSync(f.lockFile);
  const archiveBytes = readFileSync(f.archive);
  const sdkBytes = readFileSync(f.sdkPackage);
  const result = executor.executeGenerateWrapper([...args,'--write'], f.context);
  assert.equal(result.ok, true);
  if (!result.ok) return;
  assert.equal(result.mode, 'created');
  assert.deepEqual(result.writes, ['components/Panel.tsx']);
  assert.equal(readFileSync(f.target, 'utf8'), content);
  assert.deepEqual(readdirSync(f.parent), ['Panel.tsx']);
  const originalInode = lstatSync(f.target).ino;
  assert.equal(executor.executeGenerateWrapper([...args,'--write'], f.context).ok, false);
  assert.equal(lstatSync(f.target).ino, originalInode);
  assert.deepEqual(readFileSync(f.packageFile), packageBytes);
  assert.deepEqual(readFileSync(f.lockFile), lockBytes);
  assert.deepEqual(readFileSync(f.archive), archiveBytes);
  assert.deepEqual(readFileSync(f.sdkPackage), sdkBytes);
});

test('refuses missing parent, linked target/parent/project, writable-shared parent or nested dependency scope', linux, async t => {
  assert.ok(executor);
  const cases = [
    ['missing parent', (f: ReturnType<typeof fixture>) => rmSync(f.parent, { recursive: true })],
    ['dangling target', (f: ReturnType<typeof fixture>) => symlinkSync('../absent', f.target)],
    ['different existing target', (f: ReturnType<typeof fixture>) => writeFileSync(f.target, 'keep')],
    ['linked target parent', (f: ReturnType<typeof fixture>) => { rmSync(f.parent, { recursive: true }); symlinkSync(f.cwd, f.parent); }],
    ['linked project', (f: ReturnType<typeof fixture>) => { rmSync(f.project, { recursive: true }); symlinkSync(f.cwd, f.project); }],
    ['group-writable parent', (f: ReturnType<typeof fixture>) => chmodSync(f.parent, 0o775)],
    ['nested node_modules', (f: ReturnType<typeof fixture>) => mkdirSync(path.join(f.parent,'node_modules'))],
    ['nested package', (f: ReturnType<typeof fixture>) => writeFileSync(path.join(f.parent,'package.json'), '{}')],
  ] as const;
  for (const [label, damage] of cases) await t.test(label, sub => {
    const f = fixture(sub);
    damage(f);
    const result = executor.executeGenerateWrapper([...args,'--write'], f.context);
    assert.equal(result.ok, false);
    if (!result.ok) assert.equal(result.creation, 'not-created');
    if (label === 'missing parent') assert.equal(existsSync(f.parent), false);
    if (label === 'different existing target') assert.equal(readFileSync(f.target,'utf8'), 'keep');
    if (label === 'dangling target') assert.ok(lstatSync(f.target).isSymbolicLink());
    if (label === 'linked target parent') assert.equal(existsSync(path.join(f.cwd,'Panel.tsx')), false);
  });
});

test('refuses absent/nonlocal dependency, wrong installed manifest or unsafe/missing SDK exports', linux, async t => {
  assert.ok(executor);
  const cases = [
    ['nonlocal dependency', (f: ReturnType<typeof fixture>) => { f.pkg.dependencies[SDK] = '^0.0.0'; writeFileSync(f.packageFile, JSON.stringify(f.pkg)); }],
    ['missing archive', (f: ReturnType<typeof fixture>) => rmSync(f.archive)],
    ['wrong private SDK version', (f: ReturnType<typeof fixture>) => { f.sdkManifest.version = '1.0.0'; writeFileSync(f.sdkPackage, JSON.stringify(f.sdkManifest)); }],
    ['not private SDK', (f: ReturnType<typeof fixture>) => { f.sdkManifest.private = false; writeFileSync(f.sdkPackage, JSON.stringify(f.sdkManifest)); }],
    ['wrong SDK export', (f: ReturnType<typeof fixture>) => { f.sdkManifest.exports['.'].import = './outside.js'; writeFileSync(f.sdkPackage, JSON.stringify(f.sdkManifest)); }],
    ['missing type entry', (f: ReturnType<typeof fixture>) => rmSync(path.join(f.sdk,'types/packages/ui/src/index.d.ts'))],
    ['empty CSS entry', (f: ReturnType<typeof fixture>) => writeFileSync(path.join(f.sdk,'dist/styles.css'),'')],
    ['linked SDK entry', (f: ReturnType<typeof fixture>) => { const entry = path.join(f.sdk,'dist/index.js'); rmSync(entry); symlinkSync(f.archive, entry); }],
    ['linked SDK package', (f: ReturnType<typeof fixture>) => { rmSync(f.sdk,{ recursive:true }); symlinkSync(f.cwd, f.sdk); }],
  ] as const;
  for (const [label, damage] of cases) await t.test(label, sub => {
    const f = fixture(sub);
    damage(f);
    assert.equal(executor.executeGenerateWrapper([...args,'--write'], f.context).ok, false);
    assert.equal(existsSync(f.target), false);
  });
});

test('requires explicit owner-controlled non-concurrent scope; explicit dot project works', linux, t => {
  assert.ok(executor);
  const f = fixture(t);
  assert.equal(executor.executeGenerateWrapper([...args,'--write'], { cwd: f.cwd, exclusiveOwnerControlled: false }).ok, false);
  assert.equal(existsSync(f.target), false);
  const dot = ['generate-wrapper','system-panel','--project','.','--target','components/Panel.tsx'];
  assert.equal(executor.executeGenerateWrapper(dot, { cwd: f.project, exclusiveOwnerControlled: true }).ok, true);
  assert.equal(existsSync(f.target), false);
});


test('scope must use own data values and caller accessors are never invoked', linux, t => {
  assert.ok(executor);
  const f = fixture(t);
  let reads = 0;
  const context = { ...f.context };
  Object.defineProperty(context, 'cwd', { get() { reads++; return f.cwd; } });
  const result = executor.executeGenerateWrapper([...args,'--write'], context);
  assert.equal(result.ok, false);
  assert.equal(reads, 0);
  assert.equal(existsSync(f.target), false);
});


test('actual CLI dispatch requires exactly one standalone scope acknowledgment and explicit write', linux, t => {
  const f = fixture(t);
  const packageBytes = readFileSync(f.packageFile);
  const lockBytes = readFileSync(f.lockFile);
  const archiveBytes = readFileSync(f.archive);
  const sdkBytes = readFileSync(f.sdkPackage);
  const cli = fileURLToPath(new URL('../src/cli.ts', import.meta.url));
  const invoke = (arguments_: readonly string[], cwd = f.cwd) => {
    const result = spawnSync(process.execPath, [cli, ...arguments_], {
      cwd, encoding: 'utf8', timeout: 10_000, env: { ...process.env, NODE_OPTIONS: '', NODE_PATH: '' },
    });
    assert.ifError(result.error);
    return result;
  };
  const ack = '--acknowledge-stable-project';
  for (const rejected of [
    args, [...args, '--write'], [...args, ack, ack], [...args, ack, '--write', '--dry-run'],
    ['generate-wrapper','system-panel','--project',ack,'app','--target','components/Panel.tsx','--write'],
    ['generate-wrapper','system-panel','--project','app','--target',ack,'components/Panel.tsx','--write'],
    ['generate-wrapper','button',...args.slice(2),ack,'--write'],
  ]) {
    const result = invoke(rejected);
    assert.equal(result.status, 1, JSON.stringify(rejected));
    assert.equal(result.stdout, '');
    assert.ok(result.stderr);
    assert.equal(existsSync(f.target), false);
  }
  const dry = invoke([...args.slice(0, 2), ack, ...args.slice(2)]);
  assert.equal(dry.status, 0, dry.stderr);
  assert.equal(dry.stderr, '');
  assert.match(dry.stdout, /^mode=dry-run$/m);
  assert.match(dry.stdout, /^package-assessment=local-identity-only$/m);
  assert.match(dry.stdout, /^writes=0$/m);
  assert.match(dry.stdout, /SystemPanelProps/);
  assert.equal(existsSync(f.target), false);
  const write = invoke([...args, '--write', ack]);
  assert.equal(write.status, 0, write.stderr);
  assert.match(write.stdout, /^mode=created$/m);
  assert.match(write.stdout, /^writes=1$/m);
  assert.equal(readFileSync(f.target,'utf8'), content);
  const inode = lstatSync(f.target).ino;
  const again = invoke([...args, ack, '--write']);
  assert.equal(again.status, 1, again.stderr);
  assert.match(again.stderr, /refusing overwrite/);
  assert.equal(lstatSync(f.target).ino, inode);
  assert.equal(readFileSync(f.target,'utf8'), content);
  assert.deepEqual(readFileSync(f.packageFile), packageBytes);
  assert.deepEqual(readFileSync(f.lockFile), lockBytes);
  assert.deepEqual(readFileSync(f.archive), archiveBytes);
  assert.deepEqual(readFileSync(f.sdkPackage), sdkBytes);
  assert.deepEqual(readdirSync(f.parent), ['Panel.tsx']);
  for (const forbidden of [['init'], ['add','system-panel']]) {
    const result = invoke(forbidden);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /Unknown or unsupported command/);
  }
  const missing = invoke(['generate-wrapper','system-panel','--project','.','--target','Panel.tsx',ack,'--write']);
  assert.equal(missing.status, 1);
  assert.match(missing.stderr, /Wrapper generation refused/);
  assert.equal(existsSync(path.join(f.cwd,'Panel.tsx')), false);
  const help = invoke(['help']);
  assert.equal(help.status, 0);
  assert.match(help.stdout, /Usage: arise-ui-preview/);
  assert.match(help.stdout, /--acknowledge-stable-project/);
  assert.match(help.stdout, /not safe against hostile concurrent ancestor changes/);
  assert.match(help.stdout, /No install, source copying, or publishing/);
});

test('actual CLI reports possible creation after a real post-open readback failure', {
  skip: process.platform !== 'linux' || process.getuid?.() === 0,
}, t => {
  const f = fixture(t);
  const cli = fileURLToPath(new URL('../src/cli.ts', import.meta.url));
  // Real permission failure: open with umask 0777 creates a mode-000 file.
  // A normal non-root user can write via the new fd but cannot reopen it for
  // verification. No injected production fault or cleanup path.
  const child = [
    "import {pathToFileURL} from 'node:url';",
    'process.umask(0o777);',
    'process.argv=[process.execPath,...process.argv.slice(1)];',
    'await import(pathToFileURL(process.argv[1]).href);',
  ].join('\n');
  const lockBytes = readFileSync(f.lockFile);
  const result = spawnSync(process.execPath, [
    '--input-type=module', '-e', child, cli, ...args, '--acknowledge-stable-project', '--write',
  ], { cwd: f.cwd, encoding: 'utf8', timeout: 10_000, env: { ...process.env, NODE_OPTIONS: '', NODE_PATH: '' } });
  assert.ifError(result.error);
  assert.equal(result.status, 1, result.stderr);
  assert.equal(result.stdout, '');
  assert.match(result.stderr, /creation=may-have-created/);
  assert.match(result.stderr, /No cleanup was attempted/);
  assert.equal(lstatSync(f.target).mode & 0o777, 0);
  // Restore readability in the disposable test, only after proving the
  // application did not remove or silently replace the created file.
  chmodSync(f.target, 0o600);
  assert.equal(readFileSync(f.target,'utf8'), content);
  assert.deepEqual(readFileSync(f.lockFile), lockBytes);
});
