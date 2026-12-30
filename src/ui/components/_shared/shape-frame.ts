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

/**
 * Use the same tone and thickness on the native box when its perimeter is
 * caller-defined. The caller's inline CSS (including side-specific borders)
 * still takes precedence, and a zero-width themed variant remains borderless.
 */
export const nativeShapeFrameClass =
  '[border-style:solid] [border-width:var(--cyber-border-width,0px)] [border-color:var(--cyber-border-color,transparent)]';

export function shapeFrameClass(style: CSSProperties | undefined, contour: string, asChild = false): string {
  return shouldUseShapeFrame(style, asChild) ? contour : nativeShapeFrameClass;
}
