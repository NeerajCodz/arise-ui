import type { CatalogEntry, CatalogValidation } from './types.ts';
import { REGISTRY_CATEGORIES, WEB_STATUSES, NATIVE_STATUSES, SOURCE_KINDS, SHOWCASE_SOURCES } from './types.ts';
import { SOURCE_VERSIONS } from './catalog.ts';

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const SOURCE_PATH = /^src\/ui\/(?:[A-Za-z0-9_-]+\/)*[A-Za-z0-9_-]+\.tsx$/;
const SHOWCASE_PATH = /^\/ui\/[a-z0-9]+(?:-[a-z0-9]+)*$/;
const EXPORT_NAME = /^[A-Za-z_$][A-Za-z0-9_$]*$/;

/** Require dense own string slots; Array.every skips holes, and Set's
 * iterator can read inherited slots. Neither is valid source evidence. */
function unique(items: readonly string[]): boolean {
  if (!Array.isArray(items)) return false;
  const seen = new Set<string>();
  for (let index = 0; index < items.length; index++) {
    if (!Object.hasOwn(items, index)) return false;
    const value = items[index];
    if (typeof value !== 'string' || seen.has(value)) return false;
    seen.add(value);
  }
  return true;
}

function validPartialFamily(item: CatalogEntry): boolean {
  const parts = item.sourceParts;
  if (!unique(item.sourceVersions) || !parts || typeof parts !== 'object' || Array.isArray(parts)
      || !Array.isArray(parts.names) || !parts.names.length || !unique(parts.names)
      || !parts.names.every(name => typeof name === 'string' && EXPORT_NAME.test(name))
      || !parts.byVersion || typeof parts.byVersion !== 'object' || Array.isArray(parts.byVersion)
      || Object.keys(parts.byVersion).length !== SOURCE_VERSIONS.length
      || !SOURCE_VERSIONS.every(version => Object.hasOwn(parts.byVersion, version))) return false;
  const complete: string[] = [];
  let hasPartial = false;
  for (const version of SOURCE_VERSIONS) {
    const names = parts.byVersion[version];
    if (!Array.isArray(names) || !unique(names)
        || !names.every(name => typeof name === 'string' && parts.names.includes(name))) return false;
    if (names.length === parts.names.length) complete.push(version);
    else if (names.length > 0) hasPartial = true;
  }
  return hasPartial && complete.length === item.sourceVersions.length
    && complete.every(version => item.sourceVersions.includes(version));
}

export function validateCatalogConsistency(entries: readonly CatalogEntry[]): CatalogValidation {
  const errors: string[] = [];
  const bySlug = new Map<string, CatalogEntry>();
  for (const item of entries) {
    const { slug } = item;
    if (!SLUG.test(slug)) errors.push(`${slug}: unsafe slug`);
    if (bySlug.has(slug)) errors.push(`${slug}: duplicate slug`);
    else bySlug.set(slug, item);
    if (!item.title.trim() || !item.description.trim()) errors.push(`${slug}: blank metadata`);
    if (!REGISTRY_CATEGORIES.includes(item.category)) errors.push(`${slug}: invalid category`);
    if (!WEB_STATUSES.includes(item.webStatus)) errors.push(`${slug}: invalid web status`);
    if (!NATIVE_STATUSES.includes(item.nativeStatus)) errors.push(`${slug}: invalid native status`);
    if (!SOURCE_PATH.test(item.sourcePath)) errors.push(`${slug}: invalid source path`);
    if (!item.exportNames.length || !unique(item.exportNames) || !item.exportNames.every((name) => EXPORT_NAME.test(name))) {
      errors.push(`${slug}: invalid export names`);
    }
    if (item.showcase !== undefined) {
      const showcase = item.showcase;
      if (!showcase || typeof showcase !== 'object' || Array.isArray(showcase) ||
          typeof showcase.path !== 'string' || !SHOWCASE_PATH.test(showcase.path) ||
          !SHOWCASE_SOURCES.includes(showcase.source)) {
        errors.push(`${slug}: invalid showcase metadata`);
      }
    }
    const sourceKind = item.sourceKind === undefined ? 'versioned-handler' : item.sourceKind;
    if (!SOURCE_KINDS.includes(sourceKind)) errors.push(`${slug}: invalid source kind`);
    // Preserve acceptance of the original generic path format for legacy entries.
    if (item.sourceKind !== undefined &&
        (((sourceKind === 'versioned-handler' || sourceKind === 'partial-family-handler') && !item.sourcePath.startsWith('src/ui/handlers/')) ||
          (sourceKind === 'default-only' && !item.sourcePath.startsWith('src/ui/components/default/')) ||
          (sourceKind === 'composition' && !item.sourcePath.startsWith('src/ui/compositions/')))) {
      errors.push(`${slug}: source path does not match source kind`);
    }
    if (!unique(item.sourceVersions) || !item.sourceVersions.every((version) => SOURCE_VERSIONS.includes(version)) ||
        (sourceKind === 'versioned-handler' && item.sourceVersions.length === 0) ||
        (sourceKind === 'default-only' && (item.sourceVersions.length !== 1 || item.sourceVersions[0] !== 'default')) ||
        (sourceKind === 'composition' && item.sourceVersions.length !== 0)) {
      errors.push(`${slug}: invalid source versions`);
    }
    if (sourceKind === 'partial-family-handler' ? !validPartialFamily(item) : item.sourceParts !== undefined) {
      errors.push(`${slug}: invalid named-part source metadata`);
    }
    if (!unique(item.verifiedVersions) || !item.verifiedVersions.every((version) => item.sourceVersions.includes(version))) {
      errors.push(`${slug}: ungrounded verified versions`);
    }
    if ((item.webStatus === 'verified' && item.verifiedVersions.length === 0) ||
        (item.webStatus === 'source-present' && item.verifiedVersions.length !== 0)) {
      errors.push(`${slug}: web status does not match verification evidence`);
    }
    if (!unique(item.registryDependencies)) errors.push(`${slug}: duplicate dependency`);
  }
  for (const item of entries) {
    for (const dependency of item.registryDependencies) {
      if (!bySlug.has(dependency)) errors.push(`${item.slug}: unknown dependency ${dependency}`);
    }
  }
  // Visit each unique slug once, keeping the current path separate from finished nodes.
  const visiting = new Set<string>();
  const visited = new Set<string>();
  function visit(slug: string): void {
    if (visiting.has(slug)) {
      errors.push(`${slug}: dependency cycle`);
      return;
    }
    if (visited.has(slug)) return;
    const item = bySlug.get(slug);
    if (!item) return;
    visiting.add(slug);
    for (const dependency of item.registryDependencies) visit(dependency);
    visiting.delete(slug);
    visited.add(slug);
  }
  for (const slug of bySlug.keys()) visit(slug);
  return { valid: errors.length === 0, errors };
}
