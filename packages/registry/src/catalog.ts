import type { CatalogEntry, RegistryCategory } from './types.ts';
import { VERSIONS } from '../../../src/ui/types/common.ts';

// All current 21 directories contain these six source modules; not runtime certification.
export const SOURCE_VERSIONS: readonly string[] = Object.freeze([...VERSIONS].sort());

function entry(slug: string, title: string, category: RegistryCategory, description: string, exportNames: readonly string[]): CatalogEntry {
  return Object.freeze({
    slug, title, category, description,
    sourcePath: `src/ui/handlers/${slug}.tsx`,
    exportNames: Object.freeze([...exportNames]), sourceVersions: SOURCE_VERSIONS,
    verifiedVersions: Object.freeze([]),
    webStatus: 'source-present', nativeStatus: 'unimplemented', registryDependencies: Object.freeze([]),
  } satisfies CatalogEntry);
}

export const CATALOG: readonly CatalogEntry[] = Object.freeze([
  entry('alert', 'Alert', 'Overlays & Feedback', 'Contextual status notices with title and description.', ['Alert', 'AlertTitle', 'AlertDescription']),
  entry('badge', 'Badge', 'Data Display', 'Compact labels for semantic status.', ['Badge']),
  entry('button', 'Button', 'Inputs & Actions', 'Action control with a selectable visual version.', ['Button']),
  entry('card', 'Card', 'Navigation & Layout', 'Framed content with header, title, description, body and footer.', ['Card', 'CardHeader', 'CardTitle', 'CardDescription', 'CardContent', 'CardFooter']),
  entry('dialog', 'Dialog', 'Overlays & Feedback', 'Compound overlay with trigger, content, title and close controls.', ['Dialog']),
  entry('progress', 'Progress', 'Data Display', 'Progress indicator for task completion and resource levels.', ['Progress']),
]);

export function getCatalogEntry(slug: string): CatalogEntry | undefined {
  return CATALOG.find((item) => item.slug === slug);
}

export function filterCatalog(query: string, category?: RegistryCategory): CatalogEntry[] {
  const term = query.trim().toLowerCase();
  return CATALOG.filter((item) => (!category || item.category === category) &&
    (!term || [item.slug, item.title, item.description, item.category, ...item.exportNames]
      .some((value) => value.toLowerCase().includes(term))));
}
