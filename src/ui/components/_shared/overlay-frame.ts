import type { CSSProperties } from 'react';
import { shapeFrameClass, shouldUseShapeFrame } from './shape-frame.ts';

type Props = { style?: CSSProperties; asChild?: boolean };
const widthClasses = ['[--cyber-border-width:0px]', '[--cyber-border-width:1px]', '[--cyber-border-width:2px]'] as const;
export function overlayFrame(props: Props, className: string | undefined, color: string, width: 1 | 2 = 1, contour = 'cyber-shape-frame') {
  const borderless = className?.split(/\s+/).some(token => token === 'border-none' || token === 'border-0');
  return [shapeFrameClass(props.style, contour, props.asChild), widthClasses[borderless ? 0 : width], color].join(' ');
}

export function overlayFocus(props: Props, innerColorClass: string) {
  return shouldUseShapeFrame(props.style, props.asChild)
    ? 'focus-visible:outline-none [--cyber-focus-width:2px] ' + innerColorClass
    : 'focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-foreground)] forced-colors:focus-visible:[outline-color:Highlight]';
}
