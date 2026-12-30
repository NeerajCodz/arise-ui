import { isValidElement, type CSSProperties, type ReactNode } from 'react';
import { shouldUseShapeFrame } from './shape-frame';

const frameTokens = new Set([
  'cyber-shape-frame', 'cyber-shape-frame-after', 'cyber-shape-hex-flat', 'cyber-shape-hex-pointed',
]);
const hasClip = (style?: CSSProperties) =>
  [style?.clipPath, style?.WebkitClipPath].some(value => value != null && value !== '' && value !== 'none');

/** A known native anchor/button can draw the real frame. Replaced hosts,
 * unknown Slot components and caller-owned shape/border styles get a native
 * perimeter and focus outline instead; the Slot target itself never changes. */
export function buttonFrameClass(
  classes: string, style: CSSProperties | undefined, asChild: boolean | undefined, children: ReactNode,
): string {
  const tokens = classes.split(/\s+/);
  if (!tokens.some(token => token === 'cyber-shape-frame' || token === 'cyber-shape-frame-after')) return classes;
  const standardHost = !asChild || (isValidElement(children) && (children.type === 'button' || children.type === 'a'));
  const childStyle = asChild && isValidElement<{ style?: CSSProperties }>(children) ? children.props.style : undefined;
  if (shouldUseShapeFrame(style, !standardHost) && shouldUseShapeFrame(childStyle)) return classes;
  return [
    ...tokens.filter(token => !frameTokens.has(token)), 'arise-button-native-frame',
    hasClip(style) || hasClip(childStyle) ? 'arise-button-native-frame--clipped' : '',
  ].join(' ').trim();
}
