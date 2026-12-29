import {
  CATALOG, getCatalogEntry, validateCatalogConsistency,
  type CatalogSourceParts, type SourceKind, type WebStatus,
} from '../../registry/src/index.ts';

export interface SourcePlanRequest {
  readonly slug: string;
  readonly targetPath: string;
  readonly version?: string;
  readonly platform?: string;
}

export interface SourceInspectionPlan {
  readonly mode: 'source-inspection-only';
  readonly slug: string;
  readonly platform: 'web';
  readonly sourcePath: string;
  readonly sourceKind: SourceKind;
  readonly exportNames: readonly string[];
  readonly sourceVersions: readonly string[];
  readonly sourceParts?: CatalogSourceParts;
  readonly requestedVersion: string | null;
  readonly webStatus: WebStatus;
  readonly verifiedVersions: readonly string[];
  readonly registryDependencies: readonly string[];
  readonly templateStatus: 'not-established';
  /** Syntax only; not a resolved destination, existence check, or symlink traversal check. */
  readonly targetPath: string;
  readonly targetAssessment: 'lexical-only';
  readonly writes: readonly never[];
}

export type SourcePlanResult =
  | { readonly ok: true; readonly plan: SourceInspectionPlan }
  | { readonly ok: false; readonly error: string };

const PORTABLE_SEGMENT = /^[A-Za-z0-9_][A-Za-z0-9_-]*$/;
const WINDOWS_DEVICE = /^(?:con|prn|aux|nul|com[1-9]|lpt[1-9])$/i;

/** Only a relative, slash-delimited .tsx candidate; never normalize or resolve the path. */
function isCandidatePath(targetPath: string): boolean {
  if (typeof targetPath !== 'string' || !targetPath || targetPath !== targetPath.trim()) return false;
  const segments = targetPath.split('/');
  if (segments.some(segment => segment.length === 0 || segment.length > 255)) return false;
  const file = segments.pop()!;
  if (!file.endsWith('.tsx')) return false;
  const names = [...segments, file.slice(0, -4)];
  return names.every(name => PORTABLE_SEGMENT.test(name) && !WINDOWS_DEVICE.test(name));
}

/**
 * A pure, offline source-inventory planning interface. The returned target is
 * hypothetical; it cannot be executed or safely interpreted as a copy plan.
 * No source content, consumer filesystem, template, network or package install is accessed.
 */
export function planSourceInspection(request: SourcePlanRequest): SourcePlanResult {
  if (!validateCatalogConsistency(CATALOG).valid) {
    return { ok: false, error: 'Registry metadata invalid; source inspection unavailable.' };
  }
  const entry = getCatalogEntry(request.slug);
  if (!entry) return { ok: false, error: 'Unknown component slug; use an exact slug from list.' };
  if (request.platform !== undefined && request.platform !== 'web') {
    return { ok: false, error: 'Unsupported platform; only web source inspection is available.' };
  }
  if (!isCandidatePath(request.targetPath)) {
    return { ok: false, error: 'Unsafe target; use a relative .tsx file with slash-separated portable names.' };
  }
  const sourceKind = entry.sourceKind ?? 'versioned-handler';
  if (request.version !== undefined) {
    if (sourceKind === 'composition') return { ok: false, error: 'This composition has no family version dispatch.' };
    if (sourceKind === 'partial-family-handler' && !entry.sourceVersions.includes(request.version)) {
      return { ok: false, error: 'Requested family is not a complete named-part source family; inspect part metadata without --version.' };
    }
    if (!entry.sourceVersions.includes(request.version)) {
      return { ok: false, error: 'Requested family is not listed in this component’s source versions.' };
    }
  }

  const plan: SourceInspectionPlan = Object.freeze({
    mode: 'source-inspection-only',
    slug: entry.slug,
    platform: 'web',
    sourcePath: entry.sourcePath,
    sourceKind,
    exportNames: entry.exportNames,
    sourceVersions: entry.sourceVersions,
    ...(entry.sourceParts ? { sourceParts: entry.sourceParts } : {}),
    requestedVersion: request.version ?? null,
    webStatus: entry.webStatus,
    verifiedVersions: entry.verifiedVersions,
    registryDependencies: entry.registryDependencies,
    templateStatus: 'not-established',
    targetPath: request.targetPath,
    targetAssessment: 'lexical-only',
    writes: Object.freeze<never[]>([]),
  });
  return { ok: true, plan };
}
