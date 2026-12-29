import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { closeSync, constants, cpSync, fchmodSync, fstatSync, lstatSync, mkdirSync, mkdtempSync, openSync, readFileSync, readdirSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { isDeepStrictEqual as equal, types as utilTypes } from 'node:util';
import { createCliCandidateManifest, inspectStagedCliCandidate } from './cli-candidate-contract.mjs';
import { assertIsolatedConsumerDir } from './sdk-consumer-lock.mjs';
import { pathEntryExists } from './sdk-declaration-contract.mjs';
import { validatePackReport, validateSdkTarball } from './stage-sdk-preview.mjs';

export { inspectStagedCliCandidate };
const pkg = createCliCandidateManifest();
const filename = 'arise-ui-cli-preview-0.0.0.tgz';
const binName = 'arise-ui-preview';
const binPath = 'dist/cli/src/cli.js';
const location = 'node_modules/' + pkg.name;
const localReferences = new Set(['file:' + filename, 'file:./' + filename]);
const jsonText = value => JSON.stringify(value, null, 2) + '\n';
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const sri = bytes => 'sha512-' + createHash('sha512').update(bytes).digest('base64');
const exactKeys = (value, keys) => value && typeof value === 'object' && !Array.isArray(value)
  && equal(Object.keys(value).sort(), [...keys].sort());
const subsetKeys = (value, allowed) => value && typeof value === 'object' && !Array.isArray(value)
  && Object.keys(value).every(key => allowed.includes(key));

export function createCliFixtureManifest() {
  return { name: 'arise-cli-consumer-smoke', version: '0.0.0', private: true,
    dependencies: { [pkg.name]: 'file:' + filename } };
}

// npm generates a fixture lock from the verified local file with no registry
// lookup. Independently admit only that root and exact tarball package entry.
export function validateCliFixtureLock(lock, integrity) {
  const manifest = createCliFixtureManifest();
  const digest = typeof integrity === 'string' && /^sha512-([A-Za-z0-9+/]+={0,2})$/.exec(integrity);
  const raw = digest && Buffer.from(digest[1], 'base64');
  if (!raw || raw.length !== 64 || raw.toString('base64') !== digest[1]
      || !exactKeys(lock, ['name', 'version', 'lockfileVersion', 'requires', 'packages'])
      || lock.name !== manifest.name || lock.version !== manifest.version
      || lock.lockfileVersion !== 3 || lock.requires !== true
      || !exactKeys(lock.packages, ['', location])) throw new Error('Invalid CLI fixture lock identity');
  const root = lock.packages[''];
  const leaf = lock.packages[location];
  if (!exactKeys(root, ['name', 'version', 'dependencies']) || root.name !== manifest.name
      || root.version !== manifest.version || !exactKeys(root.dependencies, [pkg.name])
      || !localReferences.has(root.dependencies[pkg.name])) throw new Error('Invalid CLI fixture lock root dependency');
  if (!subsetKeys(leaf, ['name', 'version', 'resolved', 'integrity', 'bin', 'engines'])
      || (leaf.name !== undefined && leaf.name !== pkg.name)
      || leaf.version !== pkg.version || !localReferences.has(leaf.resolved)
      || leaf.integrity !== integrity || !exactKeys(leaf.bin, [binName])
      || ![binPath, './' + binPath].includes(leaf.bin[binName]) || !equal(leaf.engines, pkg.engines)) {
    throw new Error('Invalid CLI fixture lock tarball entry');
  }
}

function regularBytes(file) {
  const status = lstatSync(file);
  if (!status.isFile() || status.nlink !== 1) throw new Error('Unsafe CLI file ' + file);
  return readFileSync(file);
}
const octalMode = mode => mode.toString(8).padStart(4, '0');

function copiedFileStatus(root, relative) {
  const file = path.join(root, relative);
  const status = lstatSync(file);
  if (!status.isFile() || status.nlink !== 1 || realpathSync(file) !== file) throw new Error('Unsafe copied CLI file ' + relative);
  return status;
}

function expectCopiedMode(relative, actual, expected) {
  if (actual !== expected) throw new Error('CLI copied stage mode mismatch ' + relative + ': expected ' + octalMode(expected) + ', observed ' + octalMode(actual));
}

/** Verify exact staged bytes and real file modes, not just expected archive metadata. */
export function verifyCliPackStageModes(copy, expected) {
  const root = path.resolve(copy);
  if (!equal(inspectStagedCliCandidate(root), expected)) throw new Error('CLI staged copy changed');
  for (const file of expected.files) expectCopiedMode(file.path, copiedFileStatus(root, file.path).mode & 0o7777, file.mode);
}

/** Set executable mode on the single verified private copied bin before npm
 * pack. No source-stage, other member, or tarball permissions are modified. */
export function prepareCopiedCliPackStage(source, copy, expected) {
  const sourceRoot = path.resolve(source);
  const root = path.resolve(copy);
  if (within(sourceRoot, root) || within(root, sourceRoot)) throw new Error('CLI source and copied pack stage overlap');
  if (!equal(inspectStagedCliCandidate(sourceRoot), expected)) throw new Error('CLI source stage changed');
  if (!equal(inspectStagedCliCandidate(root), expected)) throw new Error('CLI staged copy changed');
  const binary = expected.files.find(file => file.path === binPath);
  if (!binary || binary.mode !== 0o755) throw new Error('Missing expected CLI executable record');
  // Validate every member before changing anything. The only admitted mode
  // transition is the compiler's ordinary 0644 bin becoming executable.
  for (const file of expected.files) {
    const mode = copiedFileStatus(root, file.path).mode & 0o7777;
    if (file.path !== binPath) expectCopiedMode(file.path, mode, file.mode);
    else if (mode !== 0o644 && mode !== 0o755) throw new Error('Unexpected copied CLI bin mode ' + octalMode(mode));
  }
  const executable = path.join(root, binPath);
  const checked = copiedFileStatus(root, binPath);
  // Open the verified regular file without following symlinks; fchmod the
  // checked descriptor, not a subsequently resolved path.
  const fd = openSync(executable, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
  try {
    const actual = fstatSync(fd);
    const mode = actual.mode & 0o7777;
    if (!actual.isFile() || actual.nlink !== 1 || actual.dev !== checked.dev || actual.ino !== checked.ino
        || (mode !== 0o644 && mode !== 0o755) || actual.size !== binary.size
        || sha(readFileSync(fd)) !== binary.sha256) throw new Error('CLI copied bin changed before mode preparation');
    fchmodSync(fd, binary.mode);
    expectCopiedMode(binPath, fstatSync(fd).mode & 0o7777, binary.mode);
  } finally {
    closeSync(fd);
  }
  verifyCliPackStageModes(root, expected);
}

function exactDirectory(directory, names, optional = []) {
  if (!lstatSync(directory).isDirectory() || realpathSync(directory) !== directory) throw new Error('Unexpected installed CLI tree ' + directory);
  const actual = readdirSync(directory);
  if (names.some(name => !actual.includes(name)) || actual.some(name => !names.includes(name) && !optional.includes(name))) {
    throw new Error('Unexpected installed CLI tree ' + directory);
  }
}
export function verifyInstalledCli(fixture, expected) {
  const nodeModules = path.join(fixture, 'node_modules');
  exactDirectory(nodeModules, ['.bin', '@arise-ui'], ['.package-lock.json']);
  if (pathEntryExists(path.join(nodeModules, '.package-lock.json'))) regularBytes(path.join(nodeModules, '.package-lock.json'));
  exactDirectory(path.join(nodeModules, '@arise-ui'), ['cli-preview']);
  exactDirectory(path.join(nodeModules, '.bin'), [binName]);
  const installed = path.join(fixture, location);
  if (!equal(inspectStagedCliCandidate(installed), expected)) throw new Error('Changed installed CLI bytes');
  const executable = path.join(installed, binPath);
  const link = path.join(nodeModules, '.bin', binName);
  if (!lstatSync(link).isSymbolicLink() || realpathSync(link) !== executable) throw new Error('Unexpected CLI bin target');
  if ((lstatSync(executable).mode & 0o7777) !== 0o755) throw new Error('Unexpected CLI executable mode');
  return link;
}

function within(parent, child) {
  const relative = path.relative(parent, child);
  return !path.isAbsolute(relative) && relative !== '..' && !relative.startsWith('..' + path.sep);
}

function run(command, args, cwd, env) {
  const result = spawnSync(command, args, { cwd, env, encoding: 'utf8', timeout: 120_000, maxBuffer: 16 * 1024 * 1024 });
  if (result.error) throw result.error;
  if (result.status === null) throw new Error('CLI acceptance process terminated');
  return result;
}
function mustRun(command, args, cwd, env) {
  const result = run(command, args, cwd, env);
  if (result.status !== 0) throw new Error('Offline CLI acceptance command failed (' + result.status + '): ' + result.stderr.trim());
  return result.stdout;
}

function smokeBin(bin, cwd, env) {
  const cases = [
    [['doctor'], ['Registry metadata valid', 'not SDK readiness']],
    [['list', '--query', 'System'], ['system-panel', 'system-notification']],
    [['plan', 'button', '--target', 'components/button.tsx', '--dry-run'], ['mode=source-inspection-only', 'writes=0']],
    [['help'], ['No install, source copying, or publishing', '--acknowledge-stable-project', 'not safe against hostile concurrent ancestor changes']],
  ];
  for (const [args, markers] of cases) {
    const result = run(bin, args, cwd, env);
    if (result.status !== 0 || result.stderr.trim() || markers.some(marker => !result.stdout.includes(marker))
        || (args[0] === 'plan' && !['mode=source-inspection-only', 'writes=0'].every(line => result.stdout.split(/\r?\n/).includes(line)))) {
      throw new Error('Installed CLI command failed: ' + args[0]);
    }
    if (readdirSync(cwd).length) throw new Error('Installed CLI unexpectedly wrote files');
  }
  // This no-dependency CLI fixture deliberately has no SDK project. The
  // wrapper must refuse both missing acknowledgment and missing SDK/project;
  // actual generation is separately gated on a fresh verified SDK fixture.
  const wrapper = ['generate-wrapper', 'system-panel', '--project', '.', '--target', 'Panel.tsx', '--write'];
  const negatives = [
    [['init'], 'Unknown or unsupported command: init'],
    [['add', 'system-panel'], 'Unknown or unsupported command: add'],
    [wrapper, 'Explicit --acknowledge-stable-project is required'],
    [[...wrapper, '--acknowledge-stable-project'], 'Wrapper generation refused:'],
  ];
  for (const [args, marker] of negatives) {
    const result = run(bin, args, cwd, env);
    if (result.status !== 1 || result.stdout.trim() || !result.stderr.includes(marker) || readdirSync(cwd).length) {
      throw new Error('Installed CLI refusal contract failed: ' + args[0]);
    }
  }
  return cases.length + negatives.length;
}

function assertSynchronousVisitor(visitor) {
  if (typeof visitor !== 'function' || utilTypes.isAsyncFunction(visitor) || utilTypes.isGeneratorFunction(visitor)) {
    throw new Error('Installed CLI visitor must be synchronous');
  }
}

// Internal seam used by the real gate and synthetic inventory fixtures. This
// checks an already-inspected installed tree and caller's immutable inputs,
// not archive/compiler provenance. Never execute a synthetic fixture bin.
export function withInspectedCliBin(fixture, expected, unchanged, visitor) {
  assertSynchronousVisitor(visitor);
  unchanged();
  const bin = verifyInstalledCli(fixture, expected);
  try {
    const result = visitor(bin);
    if (result && typeof result.then === 'function') throw new Error('Installed CLI visitor must be synchronous');
    return result;
  } finally {
    unchanged();
    if (verifyInstalledCli(fixture, expected) !== bin) throw new Error('Installed CLI bin changed during visitor');
  }
}

// Invoke only after reviewed locked compilation and compiled-copy smoke.
// All normal pack, install and standalone canaries run BEFORE the visitor,
// while the verified absolute bin exists. No registry dependency, release,
// publish operation, or persistent installed-bin path.
export function withVerifiedInstalledCli(visitor) {
  assertSynchronousVisitor(visitor);
  if (process.platform !== 'linux') throw new Error('Installed CLI acceptance requires Linux');
  const repo = realpathSync(fileURLToPath(new URL('../', import.meta.url)));
  const stage = path.join(repo, 'build/arise-cli-preview');
  const expected = inspectStagedCliCandidate(stage);
  const temp = realpathSync(process.env.RUNNER_TEMP || tmpdir());
  if (!lstatSync(temp).isDirectory() || within(repo, temp) || within(temp, repo)) throw new Error('CLI temporary directory overlaps checkout');
  const oldUmask = process.umask(0o022);
  const scratch = mkdtempSync(path.join(temp, 'arise-cli-installed-bin-'));
  try {
    assertIsolatedConsumerDir(scratch, repo);
    const copy = path.join(scratch, 'stage');
    const pack = path.join(scratch, 'pack');
    const fixture = path.join(scratch, 'fixture');
    const cwd = path.join(scratch, 'cwd');
    const controls = path.join(scratch, 'controls');
    for (const directory of [pack, fixture, cwd, controls]) mkdirSync(directory);
    cpSync(stage, copy, { recursive: true });
    prepareCopiedCliPackStage(stage, copy, expected);
    const cache = path.join(controls, 'cache');
    const user = path.join(controls, 'user.npmrc');
    const global = path.join(controls, 'global.npmrc');
    writeFileSync(user, '', { flag: 'wx' });
    writeFileSync(global, '', { flag: 'wx' });
    const env = { PATH: path.dirname(process.execPath) + path.delimiter + (process.env.PATH || ''), HOME: controls, TMPDIR: controls, NODE_OPTIONS: '', NODE_PATH: '',
      npm_config_cache: cache, npm_config_userconfig: user, npm_config_globalconfig: global,
      npm_config_offline: 'true', npm_config_ignore_scripts: 'true', npm_config_update_notifier: 'false' };
    const packArgs = ['pack', '--offline', '--ignore-scripts', '--workspaces=false', '--json', '--pack-destination', pack];
    const dryRun = JSON.parse(mustRun('npm', [...packArgs, '--dry-run'], copy, env));
    if (validatePackReport(dryRun, expected) !== filename || readdirSync(pack).length) throw new Error('Unexpected CLI dry-run output');
    verifyCliPackStageModes(copy, expected);
    const packed = JSON.parse(mustRun('npm', packArgs, copy, env));
    if (validatePackReport(packed, expected) !== filename || !equal(readdirSync(pack), [filename])) throw new Error('Unexpected CLI pack output');
    verifyCliPackStageModes(copy, expected);
    const tar = regularBytes(path.join(pack, filename));
    const integrity = sri(tar);
    if (packed[0].integrity !== integrity) throw new Error('CLI tarball integrity mismatch');
    validateSdkTarball(tar, expected.files);
    const fixtureArchive = path.join(fixture, filename);
    const manifestPath = path.join(fixture, 'package.json');
    const lockPath = path.join(fixture, 'package-lock.json');
    const manifestBytes = Buffer.from(jsonText(createCliFixtureManifest()));
    writeFileSync(fixtureArchive, tar, { flag: 'wx' });
    writeFileSync(manifestPath, manifestBytes, { flag: 'wx' });
    assertIsolatedConsumerDir(fixture, repo);
    const npmFlags = ['--offline', '--ignore-scripts', '--no-audit', '--no-fund', '--workspaces=false', '--package-lock=true'];
    // Only the verified local tar file can be selected, no registry metadata or
    // transitive resolution. Verify generated lock before any install.
    mustRun('npm', ['install', '--package-lock-only', '--lockfile-version=3', ...npmFlags], fixture, env);
    const lockBytes = regularBytes(lockPath);
    validateCliFixtureLock(JSON.parse(lockBytes.toString('utf8')), integrity);
    const unchanged = () => {
      if (!regularBytes(manifestPath).equals(manifestBytes) || !regularBytes(fixtureArchive).equals(tar)
          || !regularBytes(lockPath).equals(lockBytes) || !regularBytes(path.join(pack, filename)).equals(tar)
          || !equal(inspectStagedCliCandidate(stage), expected)) throw new Error('CLI fixture input changed');
      verifyCliPackStageModes(copy, expected);
    };
    unchanged();
    assertIsolatedConsumerDir(fixture, repo);
    if (!equal(readdirSync(fixture).sort(), [filename, 'package-lock.json', 'package.json'].sort())) throw new Error('Unexpected CLI lock-phase output');
    mustRun('npm', ['ci', ...npmFlags, '--bin-links=true'], fixture, env);
    unchanged();
    const bin = verifyInstalledCli(fixture, expected);
    const commands = smokeBin(bin, cwd, env);
    const receipt = Object.freeze({ package: pkg.name, files: expected.files.length,
      tarballSha256: sha(tar), fixtureLockSha256: sha(lockBytes), executable: binPath, commands });
    const result = withInspectedCliBin(fixture, expected, unchanged,
      installedBin => visitor(Object.freeze({ bin: installedBin, receipt })));
    return { receipt, result };
  } finally {
    rmSync(scratch, { recursive: true, force: true });
    process.umask(oldUmask);
  }
}

function main() {
  if (process.argv.length !== 2) throw new Error('Usage (Linux): node scripts/cli-pack-smoke.mjs');
  const { receipt } = withVerifiedInstalledCli(() => undefined);
  console.log('Private packed installed-bin PASS:', JSON.stringify(receipt));
}

if (process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url) {
  try { main(); } catch (error) { console.error(error.message); process.exitCode = 1; }
}
