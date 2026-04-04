import * as React from 'react';
import { cn } from '@/lib/utils';
import { SpinnerBase, type SpinnerBaseProps } from '../_base/spinner';

interface SpinnerProps extends SpinnerBaseProps {}

const sizeStyles: Record<NonNullable<SpinnerProps['size']>, string> = {
  xs: 'h-6 w-6',
  sm: 'h-7 w-7',
  md: 'h-9 w-9',
  lg: 'h-11 w-11',
  xl: 'h-14 w-14',
};

function resolveMatrix(variant: string = 'default'): string {
  switch (variant) {
    case 'success':
      return 'var(--df-success)';
    case 'warning':
      return 'var(--df-warning)';
    case 'destructive':
      return 'var(--df-destructive)';
    case 'secondary':
    case 'neutral':
      return 'var(--mg-text-dim)';
    default:
      return 'var(--mg-accent)';
  }
}

const Spinner = React.forwardRef<HTMLDivElement, SpinnerProps>(
  ({ className, size = 'md', variant = 'default', ...props }, ref) => {
    const matrix = resolveMatrix(variant);

    return (
      <SpinnerBase
        ref={ref}
        size={size}
        variant={variant}
        className={cn('relative inline-flex items-center justify-center overflow-hidden border border-[var(--mg-border)] bg-[var(--mg-surface)]', sizeStyles[size], className)}
        {...props}
      >
        <div
          className="absolute inset-0 opacity-40"
          style={{
            backgroundImage:
              'linear-gradient(color-mix(in srgb, var(--mg-grid) 100%, transparent) 1px, transparent 1px), linear-gradient(90deg, color-mix(in srgb, var(--mg-grid) 100%, transparent) 1px, transparent 1px)',
            backgroundSize: '6px 6px',
          }}
        />
        <span className="absolute left-[18%] top-[-36%] animate-[mgRain_1.1s_linear_infinite] text-[7px] font-bold leading-none" style={{ color: matrix }}>
          1
          <br />
          0
          <br />
          1
          <br />
          1
        </span>
        <span className="absolute left-[42%] top-[-40%] animate-[mgRain_1.25s_linear_infinite] text-[7px] font-bold leading-none" style={{ color: matrix, animationDelay: '90ms' }}>
          0
          <br />
          1
          <br />
          0
          <br />
          1
        </span>
        <span className="absolute left-[66%] top-[-30%] animate-[mgRain_1s_linear_infinite] text-[7px] font-bold leading-none" style={{ color: matrix, animationDelay: '160ms' }}>
          1
          <br />
          1
          <br />
          0
          <br />
          0
        </span>
      </SpinnerBase>
    );
  }
);
Spinner.displayName = 'Spinner';

export { Spinner };
