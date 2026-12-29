/** Resolve existing visual aliases without confusing an injected native type. */
export function resolveHandlerTypeProps(
  type: string | undefined,
  uiType: string | undefined,
  visualType: string | undefined,
  defaultType: string,
  nativeTypeMatcher?: (value: unknown) => boolean,
): { rawType: string | undefined; visualType: string } {
  const native = type !== undefined && nativeTypeMatcher?.(type) === true;
  return {
    // Existing handlers pass through their raw type. A native-type-aware
    // handler passes through only a recognized native value.
    rawType: nativeTypeMatcher && !native ? undefined : type,
    visualType: visualType ?? uiType ?? (native ? undefined : type) ?? defaultType,
  };
}
