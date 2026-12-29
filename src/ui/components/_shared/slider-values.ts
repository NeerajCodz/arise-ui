/** Radix renders one Thumb per indexed value; controlled values supersede defaults. */
export function getSliderThumbCount({
  value, defaultValue,
}: {
  value?: readonly number[];
  defaultValue?: readonly number[];
}): number {
  return (value ?? defaultValue)?.length ?? 1;
}
