import * as React from 'react';
import { SpinnerBase, type SpinnerBaseProps } from '../_base/spinner';
import { cn } from '@/lib/utils';
import { glassEffectsClass, type GlassEffects } from './_effects';

export interface SpinnerProps extends SpinnerBaseProps {
  effects?: GlassEffects;
}

const sizeStyles: Record<NonNullable<SpinnerProps['size']>, string> = {
  xs: 'h-5 w-5',
  sm: 'h-6 w-6',
  md: 'h-8 w-8',
  lg: 'h-10 w-10',
  xl: 'h-12 w-12',
};

function resolveTint(variant: string = 'default'): string {
  switch (variant) {
    case 'success':
      return 'var(--df-success)';
    case 'warning':
      return 'var(--df-warning)';
    case 'destructive':
      return 'var(--df-destructive)';
    case 'secondary':
    case 'neutral':
      return 'var(--gl-glass-border)';
    default:
      return 'var(--gl-accent)';
  }
}

export const Spinner = React.forwardRef<HTMLDivElement, SpinnerProps>(
  ({ className, effects = 'on', size = 'md', variant = 'default', ...props }, ref) => {
    const tint = resolveTint(variant);

    return (
      <SpinnerBase
        ref={ref}
        size={size}
        variant={variant}
        className={cn(glassEffectsClass(effects), 'relative inline-flex items-center justify-center rounded-full', sizeStyles[size], className)}
        {...props}
      >
        <div
          className="absolute inset-0 rounded-full animate-spin [animation-duration:1.4s]"
          style={{
            background:
              'conic-gradient(from 0deg, transparent 0deg 70deg, color-mix(in srgb, var(--gl-accent) 85%, white) 165deg, transparent 250deg 360deg)',
            opacity: 0.9,
          }}
        />
        <div
          className="absolute inset-[16%] rounded-full border"
          style={{ borderColor: `color-mix(in srgb, ${tint} 32%, transparent)` }}
        />
        <div className="absolute inset-[32%] animate-pulse rounded-full" style={{ backgroundColor: `color-mix(in srgb, ${tint} 40%, transparent)` }} />
      </SpinnerBase>
    );
  }
);
Spinner.displayName = 'Spinner';
