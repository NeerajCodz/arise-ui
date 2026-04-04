import { cn } from '@/lib/utils';
import * as React from 'react';
import { SpinnerBase, type SpinnerBaseProps } from '../_base/spinner';

export interface SpinnerProps extends SpinnerBaseProps {}

const sizeStyles: Record<NonNullable<SpinnerProps['size']>, string> = {
  xs: 'h-5 w-5',
  sm: 'h-6 w-6',
  md: 'h-8 w-8',
  lg: 'h-10 w-10',
  xl: 'h-12 w-12',
};

const octagonClip = 'polygon(18% 0%,82% 0%,100% 18%,100% 82%,82% 100%,18% 100%,0% 82%,0% 18%)';
const pipPositions = [
  'top-0 left-1/2 -translate-x-1/2',
  'left-0 top-1/2 -translate-y-1/2',
  'right-0 top-1/2 -translate-y-1/2',
  'bottom-0 left-1/2 -translate-x-1/2',
] as const;

function resolveAccent(variant: string = 'default'): string {
  switch (variant) {
    case 'success':
      return 'var(--df-success)';
    case 'warning':
      return 'var(--df-warning)';
    case 'destructive':
      return 'var(--df-destructive)';
    case 'secondary':
    case 'neutral':
      return 'var(--ac-border)';
    default:
      return 'var(--ac-accent)';
  }
}

export const Spinner = React.forwardRef<HTMLDivElement, SpinnerProps>(
  ({ className, size = 'md', variant = 'default', ...props }, ref) => {
    const accent = resolveAccent(variant);

    return (
      <SpinnerBase
        ref={ref}
        size={size}
        variant={variant}
        className={cn('relative inline-flex items-center justify-center', sizeStyles[size], className)}
        {...props}
      >
        <div
          className="absolute inset-0 animate-spin [animation-duration:1.15s]"
          style={{ clipPath: octagonClip, border: `2px solid ${accent}` }}
        />
        <div
          className="absolute inset-[24%] animate-spin [animation-direction:reverse] [animation-duration:0.8s] opacity-60"
          style={{ clipPath: octagonClip, border: `2px solid ${accent}` }}
        />
        <div className="absolute inset-[38%] animate-ping [animation-duration:1.2s] rounded-sm" style={{ backgroundColor: accent }} />
        {pipPositions.map((position, index) => (
          <span
            key={`ac-pip-${index}`}
            className={cn('absolute h-1 w-1 animate-pulse rounded-[1px]', position)}
            style={{ backgroundColor: accent, animationDelay: `${index * 80}ms` }}
          />
        ))}
      </SpinnerBase>
    );
  }
);
Spinner.displayName = 'Spinner';
