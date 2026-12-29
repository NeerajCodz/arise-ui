import type { CSSProperties } from 'react';
import { shapeFrameClass, shouldUseShapeFrame } from './shape-frame.ts';

type FrameProps = { style?: CSSProperties; asChild?: boolean };
type Tone = 'neutral' | 'accent' | 'destructive' | 'disabled';
const widths = ['[--cyber-border-width:0px]', '[--cyber-border-width:1px]', '[--cyber-border-width:2px]'] as const;
const colors: Record<Tone, string> = {
  neutral: '[--cyber-border-color:color-mix(in_srgb,var(--ac-border,var(--color-border))_40%,var(--ac-text,var(--ac-edge-light,var(--color-foreground))))]',
  accent: '[--cyber-border-color:color-mix(in_srgb,var(--ac-accent,var(--color-accent))_60%,var(--ac-text,var(--ac-edge-light,var(--color-foreground))))]',
  destructive: '[--cyber-border-color:var(--ac-destructive,var(--color-destructive))]',
  disabled: '[--cyber-border-color:color-mix(in_srgb,var(--ac-border,var(--color-border))_50%,transparent)]',
};

// Keep explicit native borders/shapes and unknown Slot children. Plain border-none/0
// preserves a shaped fill but never paints a second perimeter.
export function angularFrame(props: FrameProps, className?: string, width: 0 | 1 | 2 = 1, tone: Tone = 'neutral') {
  const borderless = className?.split(/\s+/).some(token => token === 'border-none' || token === 'border-0');
  return [shapeFrameClass(props.style, 'cyber-shape-frame', props.asChild), widths[borderless ? 0 : width], colors[tone]].join(' ');
}

export const angularCorners = '[--cyber-cut-tl:var(--corner)] [--cyber-cut-tr:var(--corner)] [--cyber-cut-br:var(--corner)] [--cyber-cut-bl:var(--corner)]';
export const angularNativeFocus = 'focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ac-text,var(--color-foreground))] forced-colors:focus-visible:[outline-color:Highlight]';
export function angularFocus(props: FrameProps) {
  return shouldUseShapeFrame(props.style, props.asChild)
    ? 'focus-visible:outline-none [--cyber-focus-width:2px] [--cyber-focus-color:var(--ac-text,var(--color-foreground))]'
    : angularNativeFocus;
}
