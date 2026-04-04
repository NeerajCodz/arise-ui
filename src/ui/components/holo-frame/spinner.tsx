import * as React from 'react';
import { SpinnerBase, type SpinnerBaseProps } from '../_base/spinner';
import { cn } from '@/lib/utils';
import { holoFrameEffectsClass, type HoloFrameEffects } from './_effects';

export interface SpinnerProps extends SpinnerBaseProps {
  effects?: HoloFrameEffects;
}

const sizeStyles: Record<NonNullable<SpinnerProps['size']>, string> = {
  xs: 'h-5 w-5',
  sm: 'h-6 w-6',
  md: 'h-8 w-8',
  lg: 'h-10 w-10',
  xl: 'h-12 w-12',
};

const frameClip = 'polygon(14% 0%,100% 0%,86% 100%,0% 100%)';

function resolveGlow(variant: string = 'default'): string {
  switch (variant) {
    case 'success':
      return 'var(--df-success)';
    case 'warning':
      return 'var(--df-warning)';
    case 'destructive':
      return 'var(--df-destructive)';
    case 'secondary':
    case 'neutral':
      return 'var(--hf-text)';
    default:
      return 'var(--hf-border-main)';
  }
}

export const Spinner = React.forwardRef<HTMLDivElement, SpinnerProps>(
  ({ className, effects = 'on', size = 'md', variant = 'default', ...props }, ref) => {
    const glow = resolveGlow(variant);

    return (
      <SpinnerBase
        ref={ref}
        size={size}
        variant={variant}
        className={cn(holoFrameEffectsClass(effects), 'relative inline-flex items-center justify-center', sizeStyles[size], className)}
        {...props}
      >
        <div
          className="absolute inset-0 animate-spin [animation-duration:1.2s]"
          style={{
            clipPath: frameClip,
            border: `2px solid ${glow}`,
            boxShadow: `0 0 10px color-mix(in srgb, ${glow} 45%, transparent)`,
          }}
        />
        <div
          className="absolute inset-[22%] animate-[hfGlitch_0.9s_steps(2,end)_infinite]"
          style={{
            clipPath: frameClip,
            border: `1px solid color-mix(in srgb, ${glow} 65%, transparent)`,
          }}
        />
      </SpinnerBase>
    );
  }
);
Spinner.displayName = 'Spinner';
