import * as React from 'react';
import { cn } from '@/lib/utils';
import { SpinnerBase, type SpinnerBaseProps } from '../_base/spinner';
import { getNeonGlow } from './_effects';

export interface SpinnerProps extends SpinnerBaseProps {
  effects?: boolean;
}

const sizeStyles: Record<NonNullable<SpinnerProps['size']>, string> = {
  xs: 'h-5 w-5',
  sm: 'h-6 w-6',
  md: 'h-8 w-8',
  lg: 'h-10 w-10',
  xl: 'h-12 w-12',
};

function resolveNeon(variant: string = 'default'): string {
  switch (variant) {
    case 'success':
      return 'var(--df-success)';
    case 'warning':
      return 'var(--df-warning)';
    case 'destructive':
      return 'var(--df-destructive)';
    case 'secondary':
    case 'neutral':
      return 'var(--ne-secondary)';
    default:
      return 'var(--ne-primary)';
  }
}

export const Spinner = React.forwardRef<HTMLDivElement, SpinnerProps>(
  ({ className, size = 'md', variant = 'default', effects = true, ...props }, ref) => {
    const neon = resolveNeon(variant);

    return (
      <SpinnerBase
        ref={ref}
        size={size}
        variant={variant}
        className={cn('relative inline-flex items-center justify-center', sizeStyles[size], className)}
        {...props}
      >
        <div
          className={cn('absolute inset-0 animate-[neonWarm_0.95s_steps(3,end)_infinite] border-2', getNeonGlow(effects, 'high'))}
          style={{
            borderColor: neon,
            boxShadow: `inset 0 0 6px ${neon}, 0 0 12px ${neon}`,
          }}
        />
        <div
          className={cn('absolute inset-[24%] border', getNeonGlow(effects, 'inset'))}
          style={{ borderColor: `color-mix(in srgb, ${neon} 85%, white)` }}
        />
      </SpinnerBase>
    );
  }
);
Spinner.displayName = 'Spinner';
