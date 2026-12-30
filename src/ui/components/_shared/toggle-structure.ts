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

/**
 * Keep a historical outline alias before the generic handler injects its
 * default. Explicit UI aliases or raw visual type names still take priority.
 */
export function resolveToggleHandlerUiType(
  uiType?: string,
  legacyVariant?: string,
  rawType?: string,
): string | undefined {
  if (uiType != null) return uiType;
  const native = rawType === undefined ||
    ['button', 'submit', 'reset', 'single', 'multiple'].includes(rawType);
  return native && legacyVariant === 'outline' ? 'outline' : undefined;
}
