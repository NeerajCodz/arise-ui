export const REGISTRY_CATEGORIES = Object.freeze(['Inputs & Actions', 'Navigation & Layout', 'Overlays & Feedback', 'Data Display'] as const);
export type RegistryCategory = (typeof REGISTRY_CATEGORIES)[number];
export const WEB_STATUSES = Object.freeze(['source-present', 'verified'] as const);
export type WebStatus = (typeof WEB_STATUSES)[number];
export const NATIVE_STATUSES = Object.freeze(['unimplemented'] as const);
export type NativeStatus = (typeof NATIVE_STATUSES)[number];

export const SOURCE_KINDS = Object.freeze(['versioned-handler', 'partial-family-handler', 'default-only', 'composition'] as const);
export type SourceKind = (typeof SOURCE_KINDS)[number];

export const SHOWCASE_SOURCES = Object.freeze(['catalog-source', 'alternate-handler'] as const);
export type ShowcaseSource = (typeof SHOWCASE_SOURCES)[number];

/** A local documentation link, never a claim that the route verifies the public SDK API. */
export interface CatalogShowcase {
  readonly path: string;
  /** 'alternate-handler' indicates that the example imports a different handler than the SDK exposes. */
  readonly source: ShowcaseSource;
}

/** Named parts, recorded for every canonical family (including empty inventories).
 * Partial parts and generic/semantic fallbacks are not complete family targets. */
export interface CatalogSourceParts {
  readonly names: readonly string[];
  readonly byVersion: Readonly<Record<string, readonly string[]>>;
}

/** Source inventory is not runtime certification. Verified versions require separate evidence. */
export interface CatalogEntry {
  readonly slug: string;
  readonly title: string;
  readonly category: RegistryCategory;
  readonly description: string;
  readonly sourcePath: string;
  readonly exportNames: readonly string[];
  /** Omitted in legacy metadata; defaults to a versioned handler. */
  readonly sourceKind?: SourceKind;
  /** Explicit local route; optional where no example is cataloged. */
  readonly showcase?: CatalogShowcase;
  /** Complete named handler targets, a fixed default export, or no family dispatch for a composition. */
  readonly sourceVersions: readonly string[];
  /** Required only for partial-family handlers; never substitutes for complete sourceVersions. */
  readonly sourceParts?: CatalogSourceParts;
  readonly verifiedVersions: readonly string[];
  readonly webStatus: WebStatus;
  readonly nativeStatus: NativeStatus;
  readonly registryDependencies: readonly string[];
}

export interface CatalogValidation {
  valid: boolean;
  errors: string[];
}
