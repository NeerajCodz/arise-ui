export const REGISTRY_CATEGORIES = Object.freeze(['Inputs & Actions', 'Navigation & Layout', 'Overlays & Feedback', 'Data Display'] as const);
export type RegistryCategory = (typeof REGISTRY_CATEGORIES)[number];
export const WEB_STATUSES = Object.freeze(['source-present', 'verified'] as const);
export type WebStatus = (typeof WEB_STATUSES)[number];
export const NATIVE_STATUSES = Object.freeze(['unimplemented'] as const);
export type NativeStatus = (typeof NATIVE_STATUSES)[number];

export const SOURCE_KINDS = Object.freeze(['versioned-handler', 'default-only', 'composition'] as const);
export type SourceKind = (typeof SOURCE_KINDS)[number];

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
  /** Complete named handler targets, a fixed default export, or no family dispatch for a composition. */
  readonly sourceVersions: readonly string[];
  readonly verifiedVersions: readonly string[];
  readonly webStatus: WebStatus;
  readonly nativeStatus: NativeStatus;
  readonly registryDependencies: readonly string[];
}

export interface CatalogValidation {
  valid: boolean;
  errors: string[];
}
