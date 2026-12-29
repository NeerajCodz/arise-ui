import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import {
  existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, readdirSync,
  rmSync, writeFileSync,
} from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { gunzipSync } from 'node:zlib';
import { inspectSdkCandidate, inventoryName } from './sdk-artifact-inspection.mjs';
import { isBarePackageSpecifier, pathEntryExists } from './sdk-declaration-contract.mjs';
import { createPrivateSdkPreviewManifest } from './sdk-preview-manifest.mjs';

const stageRelative = 'build/arise-sdk-preview';
const declarationReceiptName = 'declaration-imports.json';
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const requiredTypes = [
  'packages/ui/src/index.d.ts', 'src/ui/types/colors.d.ts', 'src/ui/types/themes.d.ts',
];
const readme = [
  '# Arise UI private web SDK preview',
  '',
  'Local package candidate only; not published or approved for publication.',
  'Importing styles.css is a full-document opt-in: it includes Tailwind Preflight and global :root and body app-theme rules.',
  'UIProvider sets document.documentElement data-theme and root CSS custom properties.',
  'It reads and writes localStorage theme-mode and writes color-theme; unmount does not restore previous root theme or stored values.',
  'Default Dialog and Select portals render under document.body, outside the consumer mount DOM, while retaining React provider ownership.',
  'Only use this preview in an app that owns the document and accepts those global effects. It is not a scoped embed; separate theme instances and host isolation are not supported claims.',
  'Artifact and declaration receipt validation is not independent consumer compatibility.',
  'Complete the isolated locked tarball consumer and browser acceptance before use.',
  '',
].join('\n');

function safePath(name) {
  return typeof name === 'string' && name.length > 0 && !/[\\\0:\r\n]/.test(name)
    && !name.startsWith('/') && !name.split('/').some(part => !part || part.startsWith('.'));
}

function regularBytes(file, missingMessage) {
  if (!pathEntryExists(file)) throw new Error(missingMessage ?? ('Missing SDK file ' + file));
  if (!lstatSync(file).isFile()) throw new Error('Non-regular SDK file ' + file);
  return readFileSync(file);
}

function walkFiles(directory, prefix = '') {
  if (!existsSync(directory) || !lstatSync(directory).isDirectory()) throw new Error('Missing or unsafe SDK directory ' + directory);
  const files = [];
  for (const name of readdirSync(directory).sort()) {
    const relative = prefix + name;
    if (!safePath(relative)) throw new Error('Unsafe SDK path ' + relative);
    const absolute = path.join(directory, name);
    const status = lstatSync(absolute);
    if (status.isDirectory()) files.push(...walkFiles(absolute, relative + '/'));
    else if (status.isFile()) files.push(relative);
    else throw new Error('Non-regular SDK file ' + relative);
  }
  return files;
}

function inspectDeclarationReceipt(stage, lock) {
  const receipt = JSON.parse(regularBytes(path.join(stage, declarationReceiptName),
    'Missing declaration receipt').toString('utf8'));
  const lockedCompiler = lock.packages?.['node_modules/typescript']?.version;
  if (receipt.version !== 1 || typeof lockedCompiler !== 'string' || receipt.compiler !== lockedCompiler
      || !Array.isArray(receipt.files) || !Array.isArray(receipt.externalImports)
      || receipt.externalImports.some(id => !isBarePackageSpecifier(id))
      || new Set(receipt.externalImports).size !== receipt.externalImports.length) {
    throw new Error('Invalid SDK declaration receipt');
  }
  const directory = path.join(stage, 'types');
  const records = new Map();
  for (const record of receipt.files) {
    if (!record || !safePath(record.path) || !/^(?:src|packages)\//.test(record.path)
        || record.path.split('/').includes('node_modules')
        || !/\.d\.(?:ts|mts|cts)$|\.json$/.test(record.path)
        || typeof record.sha256 !== 'string' || !/^[0-9a-f]{64}$/.test(record.sha256)
        || records.has(record.path)) throw new Error('Invalid declaration output record ' + record?.path);
    records.set(record.path, record.sha256);
  }
  for (const required of requiredTypes) if (!records.has(required)) throw new Error('Missing required SDK declaration ' + required);
  const actual = walkFiles(directory);
  for (const name of actual) {
    if (!records.has(name)) throw new Error('Unrecorded declaration output ' + name);
  }
  for (const [name, digest] of records) {
    const bytes = regularBytes(path.join(directory, name), 'Missing declaration output ' + name);
    if (!bytes.length || sha(bytes) !== digest) throw new Error('Declaration digest mismatch ' + name);
  }
  return { files: actual, imports: receipt.externalImports };
}

function inspectRuntimeImports(stage, packageJson) {
  const dist = path.join(stage, 'dist');
  // Existing independent structural inspector verifies each emitted byte and
  // Rollup metadata closure before using its dependency observations.
  inspectSdkCandidate(dist, packageJson);
  const inventory = JSON.parse(regularBytes(path.join(dist, inventoryName)).toString('utf8'));
  const chunks = new Set(inventory.files.filter(file => file.type === 'chunk').map(file => file.path));
  const imports = new Set();
  for (const record of inventory.files) {
    if (record.type !== 'chunk') continue;
    for (const id of record.imports) {
      const local = id.startsWith('.') ? path.posix.normalize(path.posix.join(path.posix.dirname(record.path), id)) : id;
      if (!chunks.has(local)) imports.add(id);
    }
  }
  return { files: walkFiles(dist), imports: [...imports] };
}

function expectedFiles(stage, names) {
  return [...names].sort().map(name => {
    const bytes = regularBytes(path.join(stage, name));
    return { path: name, size: bytes.length, sha256: sha(bytes) };
  });
}

// Receipt structure/digest checks do not authenticate a producer. Invoke only
// after genuine locked build and declaration generation in the same stage.
export function assembleSdkPreview(stage, packageJson, lock) {
  if (!existsSync(stage) || !lstatSync(stage).isDirectory()) throw new Error('Missing SDK output directory ' + stage);
  const allowedStageEntries = new Set(['dist', 'types', declarationReceiptName, 'package.json', 'README.md']);
  for (const name of readdirSync(stage)) {
    if (!allowedStageEntries.has(name)) throw new Error('Unexpected SDK stage entry ' + name);
  }
  const runtime = inspectRuntimeImports(stage, packageJson);
  const declarations = inspectDeclarationReceipt(stage, lock);
  const manifest = createPrivateSdkPreviewManifest({
    runtimeImports: runtime.imports, declarationImports: declarations.imports, packageJson, lock,
  });

  const metadata = new Map([['package.json', JSON.stringify(manifest, null, 2) + '\n'], ['README.md', readme]]);
  // Check every pre-existing destination before creating either metadata file.
  // Identical retries are safe; never overwrite a different package or readme.
  for (const [name, text] of metadata) {
    const file = path.join(stage, name);
    if (pathEntryExists(file) && !regularBytes(file).equals(Buffer.from(text))) {
      throw new Error('Existing SDK stage metadata differs: ' + name);
    }
  }
  for (const [name, text] of metadata) {
    const file = path.join(stage, name);
    if (!pathEntryExists(file)) writeFileSync(file, text, { flag: 'wx' });
  }

  return {
    manifest,
    runtimeImports: [...new Set(runtime.imports)].sort(),
    declarationImports: [...new Set(declarations.imports)].sort(),
    files: expectedFiles(stage, [
      'package.json', 'README.md',
      ...runtime.files.map(name => 'dist/' + name),
      ...declarations.files.map(name => 'types/' + name),
    ]),
  };
}

// Compare npm's structured pack listing with the exact verified stage inventory.
export function validatePackReport(report, info) {
  const [result] = Array.isArray(report) ? report : [];
  const filename = info.manifest.name.replace(/^@/, '').replaceAll('/', '-') + '-' + info.manifest.version + '.tgz';
  if (!result || report.length !== 1 || result.name !== info.manifest.name
      || result.version !== info.manifest.version || result.filename !== filename
      || !Array.isArray(result.files) || info.manifest.private !== true) {
    throw new Error('Unexpected private SDK pack identity');
  }
  const expected = new Map(info.files.map(file => [file.path, file]));
  const seen = new Set();
  for (const file of result.files) {
    const name = file?.path;
    if (!safePath(name) || !expected.has(name) || seen.has(name)) throw new Error('Unexpected or duplicate packed file ' + name);
    if (file.size !== expected.get(name).size) throw new Error('Packed size mismatch ' + name);
    seen.add(name);
  }
  if (seen.size !== expected.size) throw new Error('Missing packed files');
  return filename;
}

function tarText(header, start, length) {
  const bytes = header.subarray(start, start + length);
  const end = bytes.indexOf(0);
  return (end === -1 ? bytes : bytes.subarray(0, end)).toString('utf8');
}

function tarOctal(header, start, length) {
  const text = tarText(header, start, length).trim();
  const value = /^[0-7]+$/.test(text) ? Number.parseInt(text, 8) : NaN;
  if (!Number.isSafeInteger(value)) throw new Error('Invalid packed tar header number');
  return value;
}

// Inspect the actual npm tarball's regular USTAR members without extraction.
// Unreviewed extension records (PAX, hard links, symlinks, special files) fail
// closed; only verified stage file bytes may be present.
export function validateSdkTarball(compressed, files) {
  const expected = new Map(files.map(file => [file.path, file]));
  const limit = files.reduce((sum, file) => sum + file.size + 1024, 10240);
  const tar = gunzipSync(compressed, { maxOutputLength: limit });
  let offset = 0;
  const seen = new Set();
  while (offset + 512 <= tar.length) {
    const header = tar.subarray(offset, offset + 512);
    if (header.every(byte => byte === 0)) break;
    const checksum = header.reduce((sum, byte, index) => sum + (index >= 148 && index < 156 ? 32 : byte), 0);
    if (checksum !== tarOctal(header, 148, 8) || tarText(header, 257, 6) !== 'ustar' || tarText(header, 263, 2) !== '00') throw new Error('Invalid packed tar header');
    if (header[156] !== 0 && header[156] !== 48) throw new Error('Non-regular packed member');
    const mode = tarOctal(header, 100, 8);
    if (mode !== 0o644 && mode !== 0o755) throw new Error('Invalid packed mode');
    const prefix = tarText(header, 345, 155);
    const fullName = [prefix, tarText(header, 0, 100)].filter(Boolean).join('/');
    const name = fullName.startsWith('package/') ? fullName.slice(8) : '';
    const file = expected.get(name);
    if (!safePath(name) || !file || seen.has(name)) throw new Error('Unexpected or duplicate packed file ' + fullName);
    if (file.mode !== undefined && mode !== file.mode) {
      throw new Error('Packed mode mismatch ' + name + ': expected ' + file.mode.toString(8).padStart(4, '0') + ', observed ' + mode.toString(8).padStart(4, '0'));
    }
    const size = tarOctal(header, 124, 12);
    const start = offset + 512;
    const end = start + size;
    if (size !== file.size || end > tar.length) throw new Error('Packed size mismatch ' + name);
    if (sha(tar.subarray(start, end)) !== file.sha256) throw new Error('Packed digest mismatch ' + name);
    seen.add(name);
    offset = start + Math.ceil(size / 512) * 512;
    if (offset > tar.length || !tar.subarray(end, offset).every(byte => byte === 0)) {
      throw new Error('Nonzero packed member padding');
    }
  }
  if (tar.length - offset < 1024 || !tar.subarray(offset).every(byte => byte === 0)) throw new Error('Invalid packed tar end');
  if (seen.size !== expected.size) throw new Error('Missing packed files');
  return seen.size;
}

function npmPack(stage, work, dryRun) {
  const options = ['pack', '--offline', '--ignore-scripts', '--json', '--pack-destination', work];
  if (dryRun) options.push('--dry-run');
  const result = spawnSync('npm', options, {
    cwd: stage, encoding: 'utf8', timeout: 120_000, maxBuffer: 16 * 1024 * 1024,
    env: {
      // Do not inherit registry/token or user npm configuration variables.
      PATH: process.env.PATH, ...(process.env.SystemRoot ? { SystemRoot: process.env.SystemRoot } : {}),
      HOME: work, TMPDIR: work, NODE_OPTIONS: '', npm_config_cache: path.join(work, 'cache'),
      npm_config_userconfig: path.join(work, 'user.npmrc'), npm_config_globalconfig: path.join(work, 'global.npmrc'),
      npm_config_offline: 'true', npm_config_ignore_scripts: 'true', npm_config_update_notifier: 'false',
    },
  });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error('Offline npm pack failed: ' + result.stderr.trim());
  return JSON.parse(result.stdout);
}

function main() {
  if (process.argv.length > 3 || (process.argv[2] && process.argv[2] !== '--pack')) {
    throw new Error('Usage: node scripts/stage-sdk-preview.mjs [--pack]');
  }
  const pack = process.argv[2] === '--pack';
  const root = fileURLToPath(new URL('../', import.meta.url));
  const stage = path.join(root, stageRelative);
  const packageJson = JSON.parse(regularBytes(path.join(root, 'package.json')).toString('utf8'));
  const lockBytes = regularBytes(path.join(root, 'package-lock.json'));
  const lock = JSON.parse(lockBytes.toString('utf8'));
  const buildDirectory = path.join(root, 'build');
  if (pathEntryExists(buildDirectory) && !lstatSync(buildDirectory).isDirectory()) throw new Error('Unsafe SDK build directory');
  const info = assembleSdkPreview(stage, packageJson, lock);

  const work = mkdtempSync(path.join(root, 'build', 'arise-sdk-pack-'));
  let preserved = false;
  try {
    writeFileSync(path.join(work, 'user.npmrc'), '', { flag: 'wx' });
    writeFileSync(path.join(work, 'global.npmrc'), '', { flag: 'wx' });
    const dryRun = npmPack(stage, work, true);
    const filename = validatePackReport(dryRun, info);
    console.log('Private SDK npm pack dry-run verified:', info.files.length, 'files.');
    if (pack) {
      // Re-read stage just before the actual pack; verify actual member bytes too.
      if (JSON.stringify(assembleSdkPreview(stage, packageJson, lock)) !== JSON.stringify(info)) throw new Error('SDK stage changed since dry-run');
      const result = npmPack(stage, work, false);
      validatePackReport(result, info);
      const tarball = path.join(work, filename);
      const bytes = regularBytes(tarball);
      const integrity = 'sha512-' + createHash('sha512').update(bytes).digest('base64');
      if (result[0].integrity !== integrity) throw new Error('Packed tarball integrity mismatch');
      validateSdkTarball(bytes, info.files);
      writeFileSync(path.join(work, 'sdk-pack-receipt.json'), JSON.stringify({
        version: 2, manifest: info.manifest, files: info.files, rootLockSha256: sha(lockBytes),
        runtimeImports: info.runtimeImports, declarationImports: info.declarationImports,
        tarball: { filename, sha256: sha(bytes), integrity },
      }, null, 2) + '\n', { flag: 'wx' });
      for (const name of ['cache', 'user.npmrc', 'global.npmrc']) rmSync(path.join(work, name), { recursive: true, force: true });
      preserved = true;
      console.log('Verified local private SDK tarball:', tarball, 'sha256=' + sha(bytes));
    }
  } finally {
    if (!preserved) rmSync(work, { recursive: true, force: true });
  }
}

if (process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url) {
  try {
    main();
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
