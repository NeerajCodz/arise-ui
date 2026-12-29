// Preparatory pure contract: deliberately absent from CLI dispatch and exports.
// No filesystem, package resolution, template lookup, network, or SDK import.
const packageName = '@arise-ui/sdk-preview' as const;
const content = '// Generated local import wrapper; requires the installed private Arise SDK.\n'
  + '// Import @arise-ui/sdk-preview/styles.css and configure UIProvider explicitly.\n'
  + "export { SystemPanel, type SystemPanelProps } from '@arise-ui/sdk-preview';\n";

export interface WrapperRequestPlan {
  readonly command: 'generate-wrapper';
  readonly slug: 'system-panel';
  /** Write requested is an intent only; this parser always performs zero writes. */
  readonly mode: 'dry-run' | 'write-requested';
  readonly projectPath: string;
  readonly targetPath: string;
  readonly pathAssessment: 'lexical-only';
  readonly packageName: typeof packageName;
  readonly packageAssessment: 'not-checked';
  readonly content: string;
  readonly writes: readonly never[];
}

export type WrapperRequestResult =
  | { readonly ok: true; readonly plan: WrapperRequestPlan }
  | { readonly ok: false; readonly error: string };

const WINDOWS_DEVICE = /^(?:con|prn|aux|nul|com[1-9]|lpt[1-9])$/i;

// Match the existing source plan's slash-delimited ASCII target policy,
// additionally reserving dependency directories. No normalization or resolution.
function portableSegment(segment: string): boolean {
  return segment.length > 0 && segment.length <= 255
    && /^[A-Za-z0-9_]/.test(segment) && !/[^A-Za-z0-9_-]/.test(segment)
    && !WINDOWS_DEVICE.test(segment) && segment.toLowerCase() !== 'node_modules';
}

function portableProject(projectPath: string): boolean {
  return projectPath === '.' || projectPath.split('/').every(portableSegment);
}

function portableTarget(targetPath: string): boolean {
  const segments = targetPath.split('/');
  const filename = segments.pop()!;
  return filename.length <= 255 && filename.endsWith('.tsx')
    && portableSegment(filename.slice(0, -4)) && segments.every(portableSegment);
}

const fail = (error: string): WrapperRequestResult => ({ ok: false, error });

// Snapshot own data descriptors exactly once. A getter is not a supplied
// argument, and reading the caller's array after validation risks a changed
// value. The command can have at most verb/slug, two key-value paths and mode.
function snapshotArguments(argv: unknown): readonly string[] | undefined {
  try {
    if (!Array.isArray(argv)) return undefined;
    const lengthDescriptor = Object.getOwnPropertyDescriptor(argv, 'length');
    if (!lengthDescriptor || !Object.hasOwn(lengthDescriptor, 'value')) return undefined;
    const length: unknown = lengthDescriptor.value;
    if (typeof length !== 'number' || !Number.isSafeInteger(length) || length < 0 || length > 7) return undefined;
    const snapshot: string[] = [];
    for (let index = 0; index < length; index++) {
      const descriptor = Object.getOwnPropertyDescriptor(argv, String(index));
      if (!descriptor || !Object.hasOwn(descriptor, 'value')) return undefined;
      const value: unknown = descriptor.value;
      if (typeof value !== 'string') return undefined;
      snapshot.push(value);
    }
    return snapshot;
  } catch {
    // Revoked or throwing proxies cannot supply a valid argument snapshot.
    return undefined;
  }
}

/** Parse a proposed command including the verb. Both paths must be explicit.
 * A later reviewed executor must establish the canonical project, admitted SDK
 * lock/receipt, existing parent, containment, symlink/collision checks and
 * write authority before any write. No such checks are inferred here. */
export function parseGenerateWrapper(argv: readonly string[]): WrapperRequestResult {
  const args = snapshotArguments(argv);
  if (!args) return fail('Invalid wrapper arguments.');
  if (args[0] !== 'generate-wrapper' || args[1] !== 'system-panel') {
    return fail('Only generate-wrapper system-panel is planned.');
  }

  let projectPath: string | undefined;
  let targetPath: string | undefined;
  let mode: WrapperRequestPlan['mode'] = 'dry-run';
  let modeSpecified = false;
  for (let index = 2; index < args.length; index++) {
    const flag = args[index];
    if (flag === '--dry-run' || flag === '--write') {
      if (modeSpecified) return fail('Specify at most one of --dry-run and --write.');
      modeSpecified = true;
      mode = flag === '--write' ? 'write-requested' : 'dry-run';
    } else if (flag === '--project' || flag === '--target') {
      if (flag === '--project' ? projectPath !== undefined : targetPath !== undefined) {
        return fail('Duplicate wrapper path option.');
      }
      const value = args[++index];
      if (!value || value.startsWith('-')) return fail('Missing explicit wrapper path value.');
      if (flag === '--project') projectPath = value;
      else targetPath = value;
    } else {
      return fail('Unknown or unsupported wrapper option.');
    }
  }
  if (projectPath === undefined || targetPath === undefined) return fail('Both --project and --target are required.');
  if (!portableProject(projectPath)) return fail('Use an explicit portable relative project path or .');
  if (!portableTarget(targetPath)) return fail('Use a portable project-relative .tsx target.');

  return {
    ok: true,
    plan: Object.freeze({
      command: 'generate-wrapper', slug: 'system-panel', mode, projectPath, targetPath,
      pathAssessment: 'lexical-only', packageName, packageAssessment: 'not-checked', content,
      writes: Object.freeze<never[]>([]),
    } satisfies WrapperRequestPlan),
  };
}
