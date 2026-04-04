import { cn } from '@/lib/utils';
import * as React from 'react';
import { SpinnerBase, type SpinnerBaseProps } from '../_base/spinner';

export interface SpinnerProps extends SpinnerBaseProps {}

const sizeStyles: Record<NonNullable<SpinnerProps['size']>, string> = {
  xs: 'h-4 w-4',
  sm: 'h-5 w-5',
  md: 'h-7 w-7',
  lg: 'h-9 w-9',
  xl: 'h-11 w-11',
};

const barHeights: Record<NonNullable<SpinnerProps['size']>, string[]> = {
  xs: ['35%', '60%', '85%'],
  sm: ['35%', '62%', '88%'],
  md: ['32%', '60%', '92%'],
  lg: ['30%', '58%', '90%'],
  xl: ['28%', '56%', '88%'],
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
      return 'var(--df-muted-text)';
    default:
      return 'var(--df-accent)';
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
        className={cn('inline-flex items-end justify-center gap-[10%]', sizeStyles[size], className)}
        {...props}
      >
        {barHeights[size].map((height, index) => (
          <span
            key={`default-bar-${index}`}
            className="w-[22%] rounded-sm animate-bounce"
            style={{
              height,
              backgroundColor: color,
              animationDelay: `${index * 120}ms`,
              animationDuration: '900ms',
            }}
          />
        ))}
      </SpinnerBase>
    );
  }
);
Spinner.displayName = 'Spinner';
