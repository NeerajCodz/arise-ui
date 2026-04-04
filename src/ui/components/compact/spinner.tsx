import { cn } from '@/lib/utils';
import * as React from 'react';
import { SpinnerBase, type SpinnerBaseProps } from '../_base/spinner';

export interface SpinnerProps extends SpinnerBaseProps {}

const sizeStyles: Record<NonNullable<SpinnerProps['size']>, string> = {
  xs: 'h-4 w-4',
  sm: 'h-5 w-5',
  md: 'h-6 w-6',
  lg: 'h-8 w-8',
  xl: 'h-10 w-10',
};

const barHeights: Record<NonNullable<SpinnerProps['size']>, string[]> = {
  xs: ['26%', '48%', '70%', '88%'],
  sm: ['26%', '50%', '72%', '90%'],
  md: ['24%', '48%', '72%', '92%'],
  lg: ['24%', '46%', '70%', '90%'],
  xl: ['22%', '44%', '68%', '88%'],
};

function resolveColor(variant: string = 'default'): string {
  switch (variant) {
    case 'success':
      return 'var(--df-success)';
    case 'warning':
      return 'var(--df-warning)';
    case 'destructive':
      return 'var(--df-destructive)';
    case 'secondary':
    case 'neutral':
      return 'var(--cp-text)';
    default:
      return 'var(--cp-accent)';
  }
}

export const Spinner = React.forwardRef<HTMLDivElement, SpinnerProps>(
  ({ className, size = 'md', variant = 'default', ...props }, ref) => {
    const color = resolveColor(variant);

    return (
      <SpinnerBase
        ref={ref}
        size={size}
        variant={variant}
        className={cn('inline-flex items-end justify-center gap-[6%]', sizeStyles[size], className)}
        {...props}
      >
        {barHeights[size].map((height, index) => (
          <span
            key={`compact-bar-${index}`}
            className="w-[16%] animate-pulse"
            style={{
              height,
              backgroundColor: color,
              animationDelay: `${index * 70}ms`,
            }}
          />
        ))}
      </SpinnerBase>
    );
  }
);
Spinner.displayName = 'Spinner';
