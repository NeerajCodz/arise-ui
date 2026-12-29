/** Legacy skins use a variant slot for two structural treatments. */
export interface ToggleStructureInput {
  visualType?: string;
}

/** Explicit structural choice wins; semantic color names are not style keys. */
export function resolveToggleStructure(
  visualType?: string | null,
  legacyVariant?: string | null,
): 'default' | 'outline' {
  return (visualType ?? legacyVariant) === 'outline' ? 'outline' : 'default';
}
