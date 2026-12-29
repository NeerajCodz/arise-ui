/** Multiple and multi-row selects have a native listbox, not dropdown disclosure. */
export function hasNativeSelectDisclosure({ multiple, size }: {
  multiple?: boolean;
  size?: number;
}): boolean {
  return !multiple && (size === undefined || size <= 1);
}
