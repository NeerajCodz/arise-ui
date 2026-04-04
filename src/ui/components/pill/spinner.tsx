import { cn } from '@/lib/utils';
import * as React from 'react';
import { SpinnerBase, type SpinnerBaseProps } from '../_base/spinner';

export interface SpinnerProps extends SpinnerBaseProps {}

const sizeStyles: Record<NonNullable<SpinnerProps['size']>, string> = {
  xs: 'h-5 w-7',
  sm: 'h-6 w-8',
  md: 'h-7 w-10',
  lg: 'h-8 w-12',
  xl: 'h-10 w-14',
};

const dotSize: Record<NonNullable<SpinnerProps['size']>, string> = {
  xs: 'h-1.5 w-1.5',
  sm: 'h-1.5 w-1.5',
  md: 'h-2 w-2',
  lg: 'h-2 w-2',
  xl: 'h-2.5 w-2.5',
};

function resolvePill(variant: string = 'default'): string {
  switch (variant) {
    case 'success':
      return 'var(--df-success)';
    case 'warning':
      return 'var(--df-warning)';
    case 'destructive':
      return 'var(--df-destructive)';
    case 'secondary':
    case 'neutral':
      return 'var(--df-muted-text)';
    default:
      return 'var(--df-accent)';
  }
}

export const Spinner = React.forwardRef<HTMLDivElement, SpinnerProps>(
  ({ className, size = 'md', variant = 'default', ...props }, ref) => {
    const pill = resolvePill(variant);

    return (
      <SpinnerBase
        ref={ref}
        size={size}
        variant={variant}
        className={cn(
          'relative inline-flex items-center justify-between rounded-full px-[14%]',
          sizeStyles[size],
          className
        )}
        style={{
          border: `1px solid color-mix(in srgb, ${pill} 45%, transparent)`,
          backgroundColor: `color-mix(in srgb, ${pill} 12%, transparent)`,
        }}
        {...props}
      >
        {[0, 1, 2].map((index) => (
          <span
            key={`pill-dot-${index}`}
            className={cn('rounded-full animate-pulse', dotSize[size])}
            style={{ backgroundColor: pill, animationDelay: `${index * 130}ms` }}
          />
        ))}
      </SpinnerBase>
    );
  }
);
Spinner.displayName = 'Spinner';
