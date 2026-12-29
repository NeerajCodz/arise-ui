import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { lstatSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { pathEntryExists } from './sdk-declaration-contract.mjs';
import { createPrivateSdkPreviewManifest } from './sdk-preview-manifest.mjs';
import { validateSdkTarball } from './stage-sdk-preview.mjs';
import {
  assertIsolatedConsumerDir, assertApprovedCacheScope, createConsumerManifest, projectConsumerLock, validateConsumerLock,
  verifyApprovedCache, verifyInstalledPeers,
} from './sdk-consumer-lock.mjs';

const receiptName = 'sdk-pack-receipt.json';
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const sri = bytes => 'sha512-' + createHash('sha512').update(bytes).digest('base64');

function regularBytes(file) {
  if (!pathEntryExists(file) || !lstatSync(file).isFile()) throw new Error('Missing or unsafe fixture file ' + file);
  return readFileSync(file);
}
function json(bytes) { return JSON.parse(bytes.toString('utf8')); }
function jsonText(value) { return JSON.stringify(value, null, 2) + '\n'; }

function safePackPath(name) {
  return typeof name === 'string' && !/[\\\0:\r\n]/.test(name)
    && !name.split('/').some(part => !part || part.startsWith('.'))
    && (name === 'package.json' || name === 'README.md' || name.startsWith('dist/')
      || (/^types\/(?:src|packages)\//.test(name) && /\.d\.(?:ts|mts|cts)$|\.json$/.test(name)))
    && !name.split('/').includes('node_modules');
}

// This binds the consumer to the actual local tarball bytes and the exact root
// lock from the trusted stage operation. It is not cryptographic provenance of
// the receipt producer; only pass a real receipt from verified stage/pack.
export function verifyPackReceipt(receipt, bytes, rootPackage, rootLockBytes) {
  if (receipt?.version !== 2 || receipt.rootLockSha256 !== sha(rootLockBytes)) {
    throw new Error('Pack receipt root lock mismatch');
  }
  if (receipt.tarball?.filename !== 'arise-ui-sdk-preview-0.0.0.tgz'
      || receipt.tarball.sha256 !== sha(bytes) || receipt.tarball.integrity !== sri(bytes)) {
    throw new Error('Pack receipt tarball digest mismatch');
  }
  const lock = json(rootLockBytes);
  for (const imports of [receipt.runtimeImports, receipt.declarationImports]) {
    if (!Array.isArray(imports) || imports.some(id => typeof id !== 'string')
        || new Set(imports).size !== imports.length) throw new Error('Invalid pack receipt import groups');
  }
  const expectedManifest = createPrivateSdkPreviewManifest({
    runtimeImports: receipt.runtimeImports, declarationImports: receipt.declarationImports, packageJson: rootPackage, lock,
  });
  if (jsonText(receipt.manifest) !== jsonText(expectedManifest)) throw new Error('Pack receipt private manifest mismatch');
  if (!Array.isArray(receipt.files) || receipt.files.some(file => !file || !safePackPath(file.path)
      || !Number.isSafeInteger(file.size) || file.size < 1 || !/^[0-9a-f]{64}$/.test(file.sha256))
      || new Set(receipt.files.map(file => file.path)).size !== receipt.files.length) {
    throw new Error('Invalid private pack file receipt');
  }
  const expected = new Map(receipt.files.map(file => [file.path, file]));
  for (const name of ['package.json', 'README.md', 'dist/index.js', 'dist/styles.css',
    'dist/sdk-candidate-artifacts.json', 'types/packages/ui/src/index.d.ts',
    'types/src/ui/types/colors.d.ts', 'types/src/ui/types/themes.d.ts']) {
    if (!expected.has(name)) throw new Error('Missing private pack export/receipt file ' + name);
  }
  const manifestBytes = Buffer.from(jsonText(expectedManifest));
  if (expected.get('package.json').sha256 !== sha(manifestBytes)
      || expected.get('package.json').size !== manifestBytes.length) throw new Error('Packed private manifest bytes mismatch');
  validateSdkTarball(bytes, receipt.files);
  return receipt;
}

// Shared browser/type consumer canaries; copy bytes, not repository aliases.
export function fixtureTemplateFiles() {
  const names = ['main.tsx', 'type-contract.tsx', 'tsconfig.json', 'index.html', 'verify-resolution.mjs'];
  return new Map(names.map(name => [name, regularBytes(fileURLToPath(
    new URL('./fixtures/sdk-consumer/' + name + '.template', import.meta.url))).toString('utf8')]));
}

function loadPack(directory, rootPackage, rootLockBytes) {
  const receiptBytes = regularBytes(path.join(directory, receiptName));
  const receipt = json(receiptBytes);
  // Select only the one fixed expected local filename, never follow an
  // arbitrary path named by metadata.
  const bytes = regularBytes(path.join(directory, 'arise-ui-sdk-preview-0.0.0.tgz'));
  verifyPackReceipt(receipt, bytes, rootPackage, rootLockBytes);
  return { receipt, receiptBytes, bytes };
}

function prepare(packDirectory, root, rootPackage, rootLockBytes) {
  const pack = loadPack(packDirectory, rootPackage, rootLockBytes);
  const manifest = createConsumerManifest(pack.receipt.manifest, pack.receipt.tarball.filename, json(rootLockBytes));
  const templates = fixtureTemplateFiles();
  const fixture = mkdtempSync(path.join(tmpdir(), 'arise-sdk-consumer-'));
  try {
    assertIsolatedConsumerDir(fixture, root);
    writeFileSync(path.join(fixture, pack.receipt.tarball.filename), pack.bytes, { flag: 'wx' });
    writeFileSync(path.join(fixture, receiptName), pack.receiptBytes, { flag: 'wx' });
    writeFileSync(path.join(fixture, 'package.json'), jsonText(manifest), { flag: 'wx' });
    for (const [name, text] of templates) writeFileSync(path.join(fixture, name), text, { flag: 'wx' });
  } catch (error) {
    rmSync(fixture, { recursive: true, force: true });
    throw error;
  }
  console.log('Prepared package-only consumer fixture:', fixture);
  console.log('No lock or package installation created. Use --project-lock to derive a validated candidate from the exact approved root graph, or supply a separately verified fixture lock and approved disposable npm cache.');
}

function hostPlatform() {
  return {
    os: process.platform, cpu: process.arch,
    libc: process.platform === 'linux' && process.report.getReport().header.glibcVersionRuntime ? 'glibc' : undefined,
  };
}

export function assertConsumerInputsUnchanged(fixture, templates, lockBytes) {
  for (const [name, expected] of templates) {
    if (!regularBytes(path.join(fixture, name)).equals(Buffer.from(expected))) {
      throw new Error('Consumer fixture input changed: ' + name);
    }
  }
  if (!regularBytes(path.join(fixture, 'package-lock.json')).equals(lockBytes)) {
    throw new Error('Consumer fixture input changed: package-lock.json');
  }
}

function inspectPreparedInputs(fixture, root, rootPackage, rootLockBytes) {
  assertIsolatedConsumerDir(fixture, root);
  const pack = loadPack(fixture, rootPackage, rootLockBytes);
  const fixtureManifest = createConsumerManifest(pack.receipt.manifest, pack.receipt.tarball.filename, json(rootLockBytes));
  const templates = fixtureTemplateFiles();
  templates.set('package.json', jsonText(fixtureManifest));
  const allowed = new Set([...templates.keys(), 'package-lock.json', receiptName, pack.receipt.tarball.filename]);
  for (const name of readdirSync(fixture)) {
    if (!allowed.has(name)) throw new Error('Unexpected consumer fixture entry ' + name);
  }
  for (const [name, expected] of templates) {
    if (!regularBytes(path.join(fixture, name)).equals(Buffer.from(expected))) {
      throw new Error('Consumer fixture input changed: ' + name);
    }
  }
  return { pack, fixtureManifest, templates };
}

function projectPreparedLock(fixture, root, rootPackage, rootLockBytes) {
  const { pack, fixtureManifest } = inspectPreparedInputs(fixture, root, rootPackage, rootLockBytes);
  const file = path.join(fixture, 'package-lock.json');
  if (pathEntryExists(file)) throw new Error('Fixture lock already exists; refusing overwrite');
  const fixtureLock = projectConsumerLock({
    fixtureManifest, rootLock: json(rootLockBytes), previewManifest: pack.receipt.manifest,
    filename: pack.receipt.tarball.filename, tarballIntegrity: pack.receipt.tarball.integrity, platform: hostPlatform(),
  });
  writeFileSync(file, jsonText(fixtureLock), { flag: 'wx' });
  console.log('Projected and validated exact root-lock candidate:', file);
  console.log('No npm metadata lookup or installation performed; offline npm ci still must verify the fixture.');
}

function verifyInputs(fixture, cache, root, rootPackage, rootLockBytes) {
  const { pack, fixtureManifest, templates } = inspectPreparedInputs(fixture, root, rootPackage, rootLockBytes);
  const fixtureLockBytes = regularBytes(path.join(fixture, 'package-lock.json'));
  assertConsumerInputsUnchanged(fixture, templates, fixtureLockBytes);
  const { cacheRecords } = validateConsumerLock({
    fixtureManifest, fixtureLock: json(fixtureLockBytes), rootLock: json(rootLockBytes),
    previewManifest: pack.receipt.manifest, filename: pack.receipt.tarball.filename,
    tarballIntegrity: pack.receipt.tarball.integrity, platform: hostPlatform(),
  });
  const approvedCache = assertApprovedCacheScope(cache, root, fixture);
  const verifiedCacheFiles = verifyApprovedCache(approvedCache, cacheRecords);
  return { pack, fixtureManifest, fixtureLockBytes, templates, approvedCache, verifiedCacheFiles, repoRoot: realpathSync(root) };
}

function inside(root, child) {
  const relative = path.relative(root, child);
  return !path.isAbsolute(relative) && relative !== '..' && !relative.startsWith('..' + path.sep);
}

function verifyInstalledSdk(fixture, receipt) {
  const sdkDirectory = path.join(fixture, 'node_modules', receipt.manifest.name);
  if (!pathEntryExists(sdkDirectory) || !lstatSync(sdkDirectory).isDirectory()
      || !inside(path.join(fixture, 'node_modules'), realpathSync(sdkDirectory))) throw new Error('SDK installed outside fixture');
  for (const file of receipt.files) {
    const target = path.join(sdkDirectory, file.path);
    const bytes = regularBytes(target);
    if (!inside(realpathSync(sdkDirectory), realpathSync(target))
        || bytes.length !== file.size || sha(bytes) !== file.sha256) throw new Error('Installed SDK file differs from tarball ' + file.path);
  }
}

function builtFiles(dist, prefix = '') {
  if (!pathEntryExists(dist) || !lstatSync(dist).isDirectory()) throw new Error('Missing consumer production build');
  const records = [];
  for (const name of readdirSync(dist).sort()) {
    if (name.startsWith('.') || /[\\\0:\r\n]/.test(name)) throw new Error('Unsafe consumer build path');
    const relative = prefix + name;
    const file = path.join(dist, name);
    const status = lstatSync(file);
    if (status.isDirectory()) records.push(...builtFiles(file, relative + '/'));
    else if (status.isFile()) {
      const bytes = regularBytes(file);
      if (!bytes.length) throw new Error('Empty consumer build artifact ' + relative);
      records.push({ path: relative, sha256: sha(bytes), size: bytes.length });
    } else throw new Error('Non-regular consumer build artifact ' + relative);
  }
  return records;
}

function toolEntry(fixture, name, relative, version) {
  const directory = path.join(fixture, 'node_modules', name);
  if (!lstatSync(directory).isDirectory() || json(regularBytes(path.join(directory, 'package.json'))).version !== version) {
    throw new Error('Fixture compiler/bundler dependency mismatch ' + name);
  }
  const file = path.join(directory, relative);
  if (!lstatSync(file).isFile() || !inside(realpathSync(directory), realpathSync(file))) throw new Error('Unsafe fixture tool entry ' + name);
  return file;
}

function runConsumer(fixture, cache, verified, rootLockBytes) {
  // --run is an explicit offline installation of verified package bytes into
  // this fresh fixture only. npm may update the explicitly approved disposable
  // cache metadata/logs. Never retry online or infer missing cache metadata.
  const controls = mkdtempSync(path.join(tmpdir(), 'arise-sdk-offline-controls-'));
  try {
    for (const name of ['user.npmrc', 'global.npmrc']) writeFileSync(path.join(controls, name), '', { flag: 'wx' });
    const environment = {
      PATH: process.env.PATH, ...(process.env.SystemRoot ? { SystemRoot: process.env.SystemRoot } : {}),
      HOME: controls, TMPDIR: controls, NODE_OPTIONS: '',
      npm_config_cache: cache, npm_config_userconfig: path.join(controls, 'user.npmrc'),
      npm_config_globalconfig: path.join(controls, 'global.npmrc'), npm_config_offline: 'true',
      npm_config_ignore_scripts: 'true', npm_config_update_notifier: 'false',
    };
    const run = (command, args, failure) => {
      const result = spawnSync(command, args, { cwd: fixture, env: environment, stdio: 'inherit', timeout: 180_000 });
      if (result.error) throw result.error;
      if (result.status !== 0) throw new Error(failure + ' (exit ' + result.status + ')');
    };
    // Recheck the write-path scope just before npm can mutate the approved cache.
    assertApprovedCacheScope(cache, verified.repoRoot, fixture);
    run('npm', ['ci', '--offline', '--ignore-scripts', '--no-audit', '--no-fund', '--include=dev', '--workspaces=false'],
      'Offline npm ci failed; the approved cache may lack metadata despite verified tarball bytes. No online fallback attempted');
    const { pack, fixtureManifest, fixtureLockBytes, templates } = verified;
    assertConsumerInputsUnchanged(fixture, templates, fixtureLockBytes);
    verifyInstalledPeers(fixture, pack.receipt.manifest.name, fixtureManifest);
    verifyInstalledSdk(fixture, pack.receipt);
    run(process.execPath, ['--experimental-import-meta-resolve', 'verify-resolution.mjs'], 'Fixture ESM/require peer resolution failed');
    assertConsumerInputsUnchanged(fixture, templates, fixtureLockBytes);
    const tsc = toolEntry(fixture, 'typescript', 'bin/tsc', fixtureManifest.devDependencies.typescript);
    const vite = toolEntry(fixture, 'vite', 'bin/vite.js', fixtureManifest.devDependencies.vite);
    run(process.execPath, [tsc, '--noEmit', '-p', 'tsconfig.json'], 'Strict isolated SDK consumer typecheck failed');
    run(process.execPath, [vite, 'build'], 'Isolated SDK consumer build failed');
    assertConsumerInputsUnchanged(fixture, templates, fixtureLockBytes);
    const distFiles = builtFiles(path.join(fixture, 'dist'));
    if (!distFiles.some(file => file.path === 'index.html') || !distFiles.some(file => file.path.endsWith('.js'))
        || !distFiles.some(file => file.path.endsWith('.css'))) throw new Error('Consumer build lacks HTML, JS or CSS');
    writeFileSync(path.join(fixture, 'consumer-build-receipt.json'), jsonText({
      version: 1,
      sdk: { name: pack.receipt.manifest.name, version: pack.receipt.manifest.version, tarballSha256: pack.receipt.tarball.sha256 },
      rootLockSha256: sha(rootLockBytes), fixtureLockSha256: sha(fixtureLockBytes),
      fixtureManifestSha256: sha(regularBytes(path.join(fixture, 'package.json'))),
      typecheck: 'pass', build: 'pass',
      peers: { react: fixtureManifest.dependencies.react, 'react-dom': fixtureManifest.dependencies['react-dom'] },
      distFiles,
    }), { flag: 'wx' });
    console.log('Isolated consumer typecheck and production build passed; browser acceptance remains separate:', fixture);
  } finally {
    rmSync(controls, { recursive: true, force: true });
  }
}

function main() {
  const [mode, directory, cache] = process.argv.slice(2);
  if (!directory || !['--prepare', '--project-lock', '--verify', '--run'].includes(mode)
      || (['--prepare','--project-lock'].includes(mode) ? process.argv.length !== 4 : (!cache || process.argv.length !== 5))) {
    throw new Error('Usage: node scripts/sdk-consumer-fixture.mjs --prepare <verified-pack-dir> | --project-lock <fixture> | --verify <fixture> <approved-disposable-npm-cache> | --run <fixture> <approved-disposable-npm-cache>');
  }
  const root = fileURLToPath(new URL('../', import.meta.url));
  const rootPackage = json(regularBytes(path.join(root, 'package.json')));
  const rootLockBytes = regularBytes(path.join(root, 'package-lock.json'));
  if (mode === '--prepare') {
    prepare(path.resolve(directory), root, rootPackage, rootLockBytes);
  } else if (mode === '--project-lock') {
    projectPreparedLock(path.resolve(directory), root, rootPackage, rootLockBytes);
  } else {
    const fixture = path.resolve(directory);
    const cacheDirectory = path.resolve(cache);
    const verified = verifyInputs(fixture, cacheDirectory, root, rootPackage, rootLockBytes);
    console.log('Verified fixture lock and approved cache tarball bytes:', verified.verifiedCacheFiles, 'registry packages.');
    if (mode === '--run') runConsumer(fixture, verified.approvedCache, verified, rootLockBytes);
    else console.log('Read-only preflight only; npm metadata and actual installation remain unverified.');
  }
}

if (process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url) {
  try { main(); } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
