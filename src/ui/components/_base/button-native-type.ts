/** Native form behavior is independent of the visual Button type. */
export type NativeButtonType = 'button' | 'submit' | 'reset';
export type ButtonNativeTarget = 'button' | 'slot-button' | 'slot-custom' | 'slot-other';

export function isNativeButtonType(value: unknown): value is NativeButtonType {
  return value === 'button' || value === 'submit' || value === 'reset';
}

/**
 * htmlType is the public native-form option; direct internal buttons may also
 * receive a native type (e.g. from a Radix trigger). Never leak a visual alias
 * as an invalid HTML type, which browsers interpret as a submit button.
 */
export function resolveNativeButtonType(
  target: ButtonNativeTarget,
  htmlType: unknown,
  nativeType: unknown,
  childType?: unknown,
): NativeButtonType | undefined {
  if (target === 'slot-other') return undefined;
  // Unknown custom render targets retain their own semantics. Preserve an
  // explicitly injected native type, but never manufacture one for them.
  if (target === 'slot-custom') return isNativeButtonType(nativeType) ? nativeType : undefined;
  // Radix Slot gives the child's own props precedence. Preserve a valid
  // native child type but do not let an invalid one become a form submit.
  if (target === 'slot-button' && isNativeButtonType(childType)) return childType;
  if (isNativeButtonType(htmlType)) return htmlType;
  if (isNativeButtonType(nativeType)) return nativeType;
  return 'button';
}

/** Only the Button's internal visual controls are excluded at native/Slot sinks. */
export function stripButtonVisualAliases<P extends object>(props: P): Omit<P, 'uiType' | 'visualType'> {
  const { uiType: _uiType, visualType: _visualType, ...forwarded } =
    props as P & { uiType?: unknown; visualType?: unknown };
  return forwarded;
}
