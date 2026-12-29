import type { CatalogEntry, RegistryCategory, SourceKind } from './types.ts';
import { VERSIONS } from '../../../src/ui/types/common.ts';

// Canonical named visual families, not a runtime certification list.
export const SOURCE_VERSIONS: readonly string[] = Object.freeze([...VERSIONS].sort());

interface Source {
  sourceKind?: SourceKind;
  sourcePath?: string;
  sourceVersions?: readonly string[];
}

function entry(slug: string, title: string, category: RegistryCategory, description: string, exportNames: readonly string[], source: Source = {}): CatalogEntry {
  return Object.freeze({
    slug, title, category, description,
    sourcePath: source.sourcePath ?? `src/ui/handlers/${slug}.tsx`,
    sourceKind: source.sourceKind ?? 'versioned-handler',
    exportNames: Object.freeze([...exportNames]),
    sourceVersions: source.sourceVersions === undefined ? SOURCE_VERSIONS : Object.freeze([...source.sourceVersions]),
    verifiedVersions: Object.freeze([]),
    webStatus: 'source-present', nativeStatus: 'unimplemented', registryDependencies: Object.freeze([]),
  } satisfies CatalogEntry);
}

const systemSource = {
  sourceKind: 'composition',
  sourcePath: 'src/ui/compositions/system/system-surfaces.tsx',
  sourceVersions: [],
} satisfies Source;

export const CATALOG: readonly CatalogEntry[] = Object.freeze([
  entry('accordion', 'Accordion', 'Navigation & Layout', 'Expandable sections with Item, Trigger and Content on the compound root.', ['Accordion']),
  entry('alert', 'Alert', 'Overlays & Feedback', 'Contextual status notices with title and description.', ['Alert', 'AlertTitle', 'AlertDescription']),
  // The padding family has an alert-dialog source file but lacks the Overlay target used by its compound handler.
  entry('alert-dialog', 'Alert Dialog', 'Overlays & Feedback', 'Compound confirmation overlay with action, cancel and named content parts.', ['AlertDialog'], {
    sourceVersions: SOURCE_VERSIONS.filter((version) => version !== 'padding'),
  }),
  entry('avatar', 'Avatar', 'Data Display', 'Identity image and fallback.', ['Avatar', 'AvatarImage', 'AvatarFallback']),
  entry('badge', 'Badge', 'Data Display', 'Compact labels for semantic status.', ['Badge']),
  entry('button', 'Button', 'Inputs & Actions', 'Action control with a selectable visual version.', ['Button']),
  entry('card', 'Card', 'Navigation & Layout', 'Framed content with header, title, description, body and footer.', ['Card', 'CardHeader', 'CardTitle', 'CardDescription', 'CardContent', 'CardFooter']),
  entry('checkbox', 'Checkbox', 'Inputs & Actions', 'Checkbox control with a state indicator.', ['Checkbox']),
  entry('dialog', 'Dialog', 'Overlays & Feedback', 'Compound overlay with trigger, content, title and close controls.', ['Dialog']),
  entry('input', 'Input', 'Inputs & Actions', 'Text input with selectable visual versions.', ['Input']),
  entry('progress', 'Progress', 'Data Display', 'Progress indicator for task completion and resource levels.', ['Progress']),
  entry('system-notification', 'System Notification', 'Overlays & Feedback', 'Original framed status notice with tone, announcement and dismissal options.', ['SystemNotification'], systemSource),
  entry('system-panel', 'System Panel', 'Navigation & Layout', 'Original framed content section with heading and status slots.', ['SystemPanel'], systemSource),
  // The public barrel directly exports the default Tooltip source, not its version handler.
  entry('tooltip', 'Tooltip', 'Overlays & Feedback', 'Default tooltip trigger, content and provider.', ['Tooltip', 'TooltipContent', 'TooltipProvider', 'TooltipTrigger'], {
    sourceKind: 'default-only',
    sourcePath: 'src/ui/components/default/tooltip.tsx',
    sourceVersions: ['default'],
  }),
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
