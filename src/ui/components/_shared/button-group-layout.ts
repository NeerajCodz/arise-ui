/** Collapse only edges touching another child. A singleton keeps all corners. */
export function buttonGroupSeamClass(
  orientation: 'horizontal' | 'vertical',
  borderWidth: 1 | 2 = 1,
): string {
  return orientation === 'horizontal'
    ? 'gap-0 [&>*:not(:last-child)]:rounded-e-none [&>*:not(:first-child)]:rounded-s-none [&>*:focus-visible]:z-10 '
      + (borderWidth === 2 ? '[&>*:not(:first-child)]:-ms-[2px]' : '[&>*:not(:first-child)]:-ms-px')
    : 'gap-0 [&>*:not(:last-child)]:rounded-b-none [&>*:not(:first-child)]:rounded-t-none [&>*:focus-visible]:z-10 '
      + (borderWidth === 2 ? '[&>*:not(:first-child)]:-mt-[2px]' : '[&>*:not(:first-child)]:-mt-px');
}
