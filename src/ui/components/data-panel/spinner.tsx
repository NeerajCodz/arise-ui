import { cn } from '@/lib/utils';
import * as React from 'react';
import { SpinnerBase, type SpinnerBaseProps } from '../_base/spinner';

export interface SpinnerProps extends SpinnerBaseProps {}

const sizeStyles: Record<NonNullable<SpinnerProps['size']>, string> = {
  xs: 'h-6 w-6',
  sm: 'h-7 w-7',
  md: 'h-9 w-9',
  lg: 'h-11 w-11',
  xl: 'h-14 w-14',
};

const dotOffsets: Record<NonNullable<SpinnerProps['size']>, string[]> = {
  xs: ['10%', '32%', '54%', '76%'],
  sm: ['10%', '32%', '54%', '76%'],
  md: ['10%', '32%', '54%', '76%'],
  lg: ['10%', '32%', '54%', '76%'],
  xl: ['10%', '32%', '54%', '76%'],
};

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
      return 'var(--dp-border)';
    default:
      return 'var(--dp-accent)';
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
        <div className="absolute inset-0 overflow-hidden border border-[var(--dp-border)]">
          <div
            className="absolute left-0 right-0 h-[18%] animate-[dpScan_1.1s_linear_infinite]"
            style={{ backgroundColor: `color-mix(in srgb, ${accent} 32%, transparent)` }}
          />
        </div>
        {dotOffsets[size].map((left, index) => (
          <span
            key={`dp-dot-${index}`}
            className="absolute top-1/2 h-1.5 w-1.5 -translate-y-1/2 rounded-full animate-pulse"
            style={{ left, backgroundColor: accent, animationDelay: `${index * 120}ms` }}
          />
        ))}
      </SpinnerBase>
    );
  }
);
Spinner.displayName = 'Spinner';
