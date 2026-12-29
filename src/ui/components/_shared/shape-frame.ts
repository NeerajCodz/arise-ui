import type { CSSProperties } from 'react';

/**
 * Use the theme contour on a normal box. Preserve explicit native borders,
 * caller-supplied shapes and unknown Slot children rather than trying to paint
 * a second conflicting contour or a pseudo on a replaced element.
 */
export function shouldUseShapeFrame(style?: CSSProperties, asChild = false): boolean {
  return !asChild && (!style || (
    style.position !== 'static' && style.display !== 'contents' &&
    !Object.keys(style).some((key) =>
      key === 'clipPath' || key === 'WebkitClipPath' || key.startsWith('border')
    )
  ));
}
