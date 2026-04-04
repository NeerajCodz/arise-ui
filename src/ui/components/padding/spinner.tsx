import * as React from 'react';
import { cn } from '@/lib/utils';
import { SpinnerBase, type SpinnerBaseProps } from '../_base/spinner';

export interface SpinnerProps extends SpinnerBaseProps {}

const sizeStyles: Record<NonNullable<SpinnerProps['size']>, string> = {
  xs: 'h-5 w-5',
  sm: 'h-6 w-6',
  md: 'h-8 w-8',
  lg: 'h-10 w-10',
  xl: 'h-12 w-12',
};

const dotSize: Record<NonNullable<SpinnerProps['size']>, string> = {
  xs: 'h-1.5 w-1.5',
  sm: 'h-1.5 w-1.5',
  md: 'h-2 w-2',
  lg: 'h-2 w-2',
  xl: 'h-2.5 w-2.5',
};

function resolveTone(variant: string = 'default'): string {
  switch (variant) {
    case 'success':
      return 'var(--df-success)';
    case 'warning':
      return 'var(--df-warning)';
    case 'destructive':
      return 'var(--df-destructive)';
    case 'secondary':
    case 'neutral':
      return 'var(--pd-muted)';
    default:
      return 'var(--pd-accent)';
  }
}

const Spinner = React.forwardRef<HTMLDivElement, SpinnerProps>(
  ({ className, size = 'md', variant = 'default', ...props }, ref) => {
    const tone = resolveTone(variant);

    return (
      <SpinnerBase
        ref={ref}
        size={size}
        variant={variant}
        className={cn('inline-flex items-center justify-center gap-[18%]', sizeStyles[size], className)}
        {...props}
      >
        {[0, 1, 2].map((index) => (
          <span
            key={`pd-dot-${index}`}
            className={cn('rounded-full animate-bounce', dotSize[size])}
            style={{ backgroundColor: tone, animationDelay: `${index * 140}ms`, animationDuration: '900ms' }}
          />
        ))}
      </SpinnerBase>
    );
  }
);
Spinner.displayName = 'Spinner';

export { Spinner };
