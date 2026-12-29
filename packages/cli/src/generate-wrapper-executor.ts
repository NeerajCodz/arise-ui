import { closeSync, constants, fstatSync, fsyncSync, lstatSync, openSync, readFileSync, realpathSync, writeFileSync, type BigIntStats } from 'node:fs';
import path from 'node:path';
import { isDeepStrictEqual as equal } from 'node:util';
import { parseGenerateWrapper, type WrapperRequestPlan } from './generate-wrapper.ts';

// Called only by executable dispatch; no installed SDK import or npm.
// The caller must own and exclusively control a private Linux fixture. This
// attestation does not prove concurrent ancestor changes are impossible.
export interface WrapperExecutionScope {
  readonly cwd: string;
  readonly exclusiveOwnerControlled: boolean;
}

export type WrapperExecutionResult = {
  readonly ok: false;
  readonly error: string;
  readonly creation: 'not-created' | 'may-have-created';
} | {
  readonly ok: true;
  readonly mode: 'dry-run' | 'created';
  readonly content: string;
  readonly projectPath: string;
  readonly targetPath: string;
  readonly packageAssessment: 'local-identity-only';
  readonly writes: readonly string[];
};

const SDK = '@arise-ui/sdk-preview';
const ARCHIVE = 'arise-ui-sdk-preview-0.0.0.tgz';
const localArchive = new Set(['file:' + ARCHIVE, 'file:./' + ARCHIVE]);
const entry = './dist/index.js';
const types = './types/packages/ui/src/index.d.ts';
const style = './dist/styles.css';
type Identity = { path: string; dev: bigint; ino: bigint; mode: bigint; uid: bigint };
const identity = (file: string, stat: BigIntStats): Identity => ({ path: file, dev: stat.dev, ino: stat.ino, mode: stat.mode, uid: stat.uid });

function absent(file: string): boolean {
  try { lstatSync(file); return false; }
  catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return true;
    throw error;
  }
}

function ownerControlled(stat: BigIntStats, uid: number): boolean {
  return stat.uid === BigInt(uid) && (stat.mode & 0o022n) === 0n;
}

function directory(file: string, uid: number): Identity {
  const stat = lstatSync(file, { bigint: true });
  if (!stat.isDirectory() || !ownerControlled(stat, uid) || realpathSync(file) !== file) {
    throw new Error('Unsafe noncanonical or non-owner-controlled directory.');
  }
  return identity(file, stat);
}

function regular(file: string, uid: number): Identity {
  const stat = lstatSync(file, { bigint: true });
  if (!stat.isFile() || stat.nlink !== 1n || !ownerControlled(stat, uid)
      || !stat.size || realpathSync(file) !== file) {
    throw new Error('Unsafe or missing regular local SDK/project file.');
  }
  return identity(file, stat);
}

type JsonObject = Record<string, unknown>;
const object = (value: unknown): value is JsonObject => !!value && typeof value === 'object' && !Array.isArray(value);
function json(bytes: Buffer): JsonObject {
  const value: unknown = JSON.parse(bytes.toString('utf8'));
  if (!object(value)) throw new Error('Invalid local package manifest.');
  return value;
}

// Reusable read-only snapshot. Verify exact project and target directory
// segments rather than relying on a string prefix or following a symlink.
function inspect(plan: WrapperRequestPlan, base: string, uid: number, requireAbsent: boolean) {
  const dirs: Identity[] = [directory(base, uid)];
  const files: Identity[] = [];
  const walk = (start: string, parts: readonly string[], check?: (dir: string) => void) => {
    let current = start;
    for (const part of parts) {
      current = path.join(current, part);
      dirs.push(directory(current, uid));
      check?.(current);
    }
    return current;
  };
  const project = walk(base, plan.projectPath === '.' ? [] : plan.projectPath.split('/'));
  const targetParts = plan.targetPath.split('/');
  const filename = targetParts.pop()!;
  const parent = walk(project, targetParts, dir => {
    if (!absent(path.join(dir, 'node_modules')) || !absent(path.join(dir, 'package.json'))) {
      throw new Error('Nested package or dependency scope is not supported.');
    }
  });
  const target = path.join(parent, filename);
  if (requireAbsent && !absent(target)) throw new Error('Target already exists; refusing overwrite.');

  const projectFile = path.join(project, 'package.json');
  files.push(regular(projectFile, uid));
  const projectBytes = readFileSync(projectFile);
  const projectManifest = json(projectBytes);
  if (projectManifest.private !== true || !object(projectManifest.dependencies)
      || !Object.hasOwn(projectManifest.dependencies, SDK)
      || typeof projectManifest.dependencies[SDK] !== 'string'
      || !localArchive.has(projectManifest.dependencies[SDK])
      || [projectManifest.devDependencies, projectManifest.optionalDependencies, projectManifest.peerDependencies]
        .some(group => object(group) && Object.hasOwn(group, SDK))) {
    throw new Error('Private project must declare the fixed local SDK archive dependency.');
  }
  files.push(regular(path.join(project, ARCHIVE), uid));
  const sdkPath = walk(project, ['node_modules', '@arise-ui', 'sdk-preview']);
  const sdkFile = path.join(sdkPath, 'package.json');
  files.push(regular(sdkFile, uid));
  const sdkBytes = readFileSync(sdkFile);
  const sdk = json(sdkBytes);
  if (sdk.name !== SDK || sdk.version !== '0.0.0' || sdk.private !== true || sdk.type !== 'module'
      || sdk.main !== entry || sdk.types !== types
      || !equal(sdk.exports, { '.': { types, import: entry }, './styles.css': style })) {
    throw new Error('Installed local private SDK identity or exports do not match.');
  }
  const dist = walk(sdkPath, ['dist']);
  const typed = walk(sdkPath, ['types','packages','ui','src']);
  for (const file of [path.join(dist,'index.js'), path.join(dist,'styles.css'), path.join(typed,'index.d.ts')]) {
    files.push(regular(file, uid));
  }
  return { target, dirs, files, projectBytes, sdkBytes };
}

export function executeGenerateWrapper(argv: readonly string[], scope: WrapperExecutionScope): WrapperExecutionResult {
  let creation: 'not-created' | 'may-have-created' = 'not-created';
  try {
    const parsed = parseGenerateWrapper(argv);
    if (parsed.ok === false) return { ok: false, error: parsed.error, creation };
    const plan = parsed.plan;
    // This is an internal scope attestation, never an inferred permission.
    // Do not execute a caller accessor or reuse a changing cwd after validation.
    const cwdDescriptor = Object.getOwnPropertyDescriptor(scope, 'cwd');
    const exclusiveDescriptor = Object.getOwnPropertyDescriptor(scope, 'exclusiveOwnerControlled');
    const cwd: unknown = cwdDescriptor && Object.hasOwn(cwdDescriptor, 'value') ? cwdDescriptor.value : undefined;
    const exclusive: unknown = exclusiveDescriptor && Object.hasOwn(exclusiveDescriptor, 'value') ? exclusiveDescriptor.value : undefined;
    if (process.platform !== 'linux' || typeof process.getuid !== 'function'
        || exclusive !== true || typeof cwd !== 'string' || !path.isAbsolute(cwd)
        || path.resolve(cwd) !== cwd || realpathSync(cwd) !== cwd
        || cwd.split(path.sep).some(part => ['.git','node_modules'].includes(part.toLowerCase()))) {
      throw new Error('Use only a canonical, exclusively owner-controlled Linux project scope.');
    }
    const uid = process.getuid();
    const before = inspect(plan, cwd, uid, true);
    const success = (mode: 'dry-run' | 'created', writes: readonly string[]): WrapperExecutionResult => ({
      ok: true, mode, content: plan.content, projectPath: plan.projectPath, targetPath: plan.targetPath,
      packageAssessment: 'local-identity-only', writes: Object.freeze([...writes]),
    });
    if (plan.mode === 'dry-run') return success('dry-run', []);
    if (!equal(inspect(plan, cwd, uid, true), before)) throw new Error('Project identity changed before write.');
    if (typeof constants.O_NOFOLLOW !== 'number') throw new Error('Exclusive no-follow write is unavailable.');

    // Exclusive creation and no-follow protect the leaf ONLY. This prototype
    // assumes stable, non-concurrent owner-controlled ancestor directories.
    // Do not use in adversarial/shared trees or claim race-free path safety.
    creation = 'may-have-created';
    const fd = openSync(before.target, constants.O_CREAT | constants.O_EXCL | constants.O_WRONLY | constants.O_NOFOLLOW, 0o644);
    let created: Identity;
    try {
      const stat = fstatSync(fd, { bigint: true });
      if (!stat.isFile() || stat.nlink !== 1n || !ownerControlled(stat, uid) || stat.size !== 0n) {
        throw new Error('Unexpected exclusively created file.');
      }
      created = identity(before.target, stat);
      writeFileSync(fd, plan.content, 'utf8');
      fsyncSync(fd);
    } finally {
      closeSync(fd);
    }
    if (!equal(regular(before.target, uid), created)
        || !readFileSync(before.target).equals(Buffer.from(plan.content))
        || !equal(inspect(plan, cwd, uid, false), before)) throw new Error('Created wrapper or project identity did not read back.');
    return success('created', [plan.targetPath]);
  } catch (error) {
    // No cleanup of an uncertain destination after attempting exclusive open.
    return { ok: false, error: error instanceof Error ? error.message : 'Invalid wrapper request.', creation };
  }
}
