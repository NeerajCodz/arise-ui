import * as React from 'react';
import { cn } from '@/lib/utils';
import { SpinnerBase, type SpinnerBaseProps } from '../_base/spinner';
import { ghostEffectsClass, type GhostEffects } from './_effects';

export interface SpinnerProps extends SpinnerBaseProps {
  effects?: GhostEffects;
}

const sizeStyles: Record<NonNullable<SpinnerProps['size']>, string> = {
  xs: 'h-4 w-4',
  sm: 'h-5 w-5',
  md: 'h-7 w-7',
  lg: 'h-9 w-9',
  xl: 'h-11 w-11',
};

function resolvePulse(variant: string = 'default'): string {
  switch (variant) {
    case 'success':
      return 'var(--df-success)';
    case 'warning':
      return 'var(--df-warning)';
    case 'destructive':
      return 'var(--df-destructive)';
    case 'secondary':
    case 'neutral':
      return 'var(--gh-text)';
    default:
      return 'var(--gh-accent)';
  }
}

export const Spinner = React.forwardRef<HTMLDivElement, SpinnerProps>(
  ({ className, effects = 'on', size = 'md', variant = 'default', ...props }, ref) => {
    const pulse = resolvePulse(variant);

    return (
      <SpinnerBase
        ref={ref}
        size={size}
        variant={variant}
        className={cn(ghostEffectsClass(effects), 'relative inline-flex items-center justify-center', sizeStyles[size], className)}
        {...props}
      >
        <span
          className="absolute h-[24%] w-[24%] animate-ping rounded-full"
          style={{ backgroundColor: pulse }}
        />
        <span
          className="absolute h-[16%] w-[16%] animate-pulse rounded-full"
          style={{ backgroundColor: pulse }}
        />
      </SpinnerBase>
    );
  }
);
Spinner.displayName = 'Spinner';
