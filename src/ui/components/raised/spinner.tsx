import * as React from 'react';
import { cn } from '@/lib/utils';
import { SpinnerBase, type SpinnerBaseProps } from '../_base/spinner';

interface SpinnerProps extends SpinnerBaseProps {}

const sizeStyles: Record<NonNullable<SpinnerProps['size']>, string> = {
  xs: 'h-5 w-5',
  sm: 'h-6 w-6',
  md: 'h-8 w-8',
  lg: 'h-10 w-10',
  xl: 'h-12 w-12',
};

function resolveRaised(variant: string = 'default'): string {
  switch (variant) {
    case 'success':
      return 'var(--df-success)';
    case 'warning':
      return 'var(--df-warning)';
    case 'destructive':
      return 'var(--df-destructive)';
    case 'secondary':
    case 'neutral':
      return 'var(--ra-border)';
    default:
      return 'var(--ra-accent)';
  }
}

const Spinner = React.forwardRef<HTMLDivElement, SpinnerProps>(
  ({ className, size = 'md', variant = 'default', ...props }, ref) => {
    const raised = resolveRaised(variant);

    return (
      <SpinnerBase
        ref={ref}
        size={size}
        variant={variant}
        className={cn('relative inline-flex items-center justify-center', sizeStyles[size], className)}
        {...props}
      >
        <div
          className="absolute inset-0 animate-[raStep_0.95s_steps(4,end)_infinite]"
          style={{
            border: `2px solid ${raised}`,
            boxShadow: `3px 3px 0 color-mix(in srgb, ${raised} 35%, #040610)`,
            borderRadius: '4px',
          }}
        />
        <div
          className="absolute inset-[24%]"
          style={{
            border: `1px solid color-mix(in srgb, ${raised} 65%, transparent)`,
            boxShadow: '2px 2px 0 rgba(0,0,0,0.35)',
            borderRadius: '3px',
          }}
        />
      </SpinnerBase>
    );
  }
);
Spinner.displayName = 'Spinner';

export { Spinner };
