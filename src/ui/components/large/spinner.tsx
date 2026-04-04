import * as React from 'react';
import { cn } from '@/lib/utils';
import { SpinnerBase, type SpinnerBaseProps } from '../_base/spinner';

export interface SpinnerProps extends SpinnerBaseProps {}

const sizeStyles: Record<NonNullable<SpinnerProps['size']>, string> = {
  xs: 'h-6 w-6',
  sm: 'h-7 w-7',
  md: 'h-10 w-10',
  lg: 'h-14 w-14',
  xl: 'h-16 w-16',
};

const ringSizes: Record<NonNullable<SpinnerProps['size']>, string[]> = {
  xs: ['100%', '74%', '48%'],
  sm: ['100%', '76%', '52%'],
  md: ['100%', '78%', '54%'],
  lg: ['100%', '80%', '56%'],
  xl: ['100%', '82%', '58%'],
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
      return 'var(--lg-text)';
    default:
      return 'var(--lg-accent)';
  }
}

const Spinner = React.forwardRef<HTMLDivElement, SpinnerProps>(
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
        {ringSizes[size].map((ring, index) => (
          <span
            key={`lg-ring-${index}`}
            className="absolute rounded-full border border-dashed animate-spin"
            style={{
              width: ring,
              height: ring,
              borderColor: `color-mix(in srgb, ${accent} ${80 - index * 20}%, transparent)`,
              animationDuration: `${1.1 + index * 0.35}s`,
              animationDirection: index % 2 === 0 ? 'normal' : 'reverse',
            }}
          />
        ))}
      </SpinnerBase>
    );
  }
);
Spinner.displayName = 'Spinner';

export { Spinner };
