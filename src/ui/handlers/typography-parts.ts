// Named-part source availability, not a claim of runtime, visual or native verification.
export const TYPOGRAPHY_PARTS = Object.freeze([
  'H1', 'H2', 'H3', 'H4', 'P', 'Blockquote', 'List', 'Code', 'Lead', 'Large',
  'Small', 'Muted', 'Callout', 'CodeBlock',
] as const);

export type TypographyPartName = (typeof TYPOGRAPHY_PARTS)[number];

const fallbackTags = {
  H1: 'h1', H2: 'h2', H3: 'h3', H4: 'h4', P: 'p', Blockquote: 'blockquote',
  List: 'ul', Code: 'code', Lead: 'p', Large: 'div', Small: 'small', Muted: 'p',
  Callout: 'div', CodeBlock: 'pre',
} as const satisfies Record<TypographyPartName, string>;

export function getTypographyFallbackTag(part: TypographyPartName) {
  return fallbackTags[part];
}

const noParts: readonly TypographyPartName[] = Object.freeze([]);
const prefixedParts: readonly TypographyPartName[] = Object.freeze([
  'H1', 'H2', 'H3', 'H4', 'P', 'Blockquote', 'List', 'Code', 'Lead', 'Large', 'Small', 'Muted',
]);
const sourceParts: Readonly<Record<string, readonly TypographyPartName[]>> = Object.freeze({
  border: prefixedParts,
  'circuit-board': prefixedParts,
  default: prefixedParts,
  'honey-comb': Object.freeze<TypographyPartName[]>(['H1', 'H2', 'H3', 'H4', 'P', 'Blockquote']),
  padding: Object.freeze<TypographyPartName[]>(['H1', 'H2', 'H3', 'H4', 'P', 'Blockquote', 'Code', 'Lead', 'Large', 'Small', 'Muted']),
});

/** Only named parts available in this exact family, excluding import/default/HTML fallbacks. */
export function getTypographySourceParts(version: string): readonly TypographyPartName[] {
  return Object.hasOwn(sourceParts, version) ? sourceParts[version] : noParts;
}

function isComponentExport(value: unknown): boolean {
  if (typeof value === 'function') return true;
  if (!value || typeof value !== 'object') return false;
  const forwarded = value as { $$typeof?: unknown; render?: unknown };
  // All current named parts use functions or React.forwardRef. A symbol alone
  // is not a component, and other wrapper APIs need separate evidence.
  return forwarded.$$typeof === Symbol.for('react.forward_ref') && typeof forwarded.render === 'function';
}

/** Match the three existing named-export conventions; do not reinterpret a generic Typography prop API. */
export function resolveTypographyPart(module: Readonly<Record<string, unknown>>, part: TypographyPartName):
  { component: unknown; exportName: string } | undefined {
  for (const exportName of [part, `Typography${part}`, part.toLowerCase()]) {
    if (!Object.hasOwn(module, exportName)) continue;
    const component = module[exportName];
    if (isComponentExport(component)) return { component, exportName };
  }
  return undefined;
}

export type TypographyExportModule = Readonly<Record<string, unknown>>;
export interface TypographyModuleSnapshot {
  readonly version: string;
  readonly module: TypographyExportModule;
}

/** Never render a previous family's parts while an exact version change is loading. */
export function selectTypographyModule(version: string, snapshot: TypographyModuleSnapshot | null): TypographyExportModule | null {
  return snapshot?.version === version ? snapshot.module : null;
}
