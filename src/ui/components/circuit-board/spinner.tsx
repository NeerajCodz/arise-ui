import * as React from 'react';
import { cn } from '@/lib/utils';
import { SpinnerBase, type SpinnerBaseProps } from '@/ui/components/_base/spinner';

const sizeStyles: Record<NonNullable<SpinnerBaseProps['size']>, string> = {
  xs: 'h-5 w-5',
  sm: 'h-6 w-6',
  md: 'h-8 w-8',
  lg: 'h-10 w-10',
  xl: 'h-12 w-12',
};

function resolveTrace(variant: string = 'default'): string {
  switch (variant) {
    case 'success':
      return 'var(--df-success)';
    case 'warning':
      return 'var(--df-warning)';
    case 'destructive':
      return 'var(--df-destructive)';
    case 'secondary':
    case 'neutral':
      return 'var(--cb-node)';
    default:
      return 'var(--cb-trace-lit)';
  }
}

const Spinner = React.forwardRef<HTMLDivElement, SpinnerBaseProps>(
  ({ className, size = 'md', variant = 'default', ...props }, ref) => {
    const trace = resolveTrace(variant);

    return (
      <SpinnerBase
        ref={ref}
        size={size}
        variant={variant}
        className={cn('relative inline-flex items-center justify-center', sizeStyles[size], className)}
        {...props}
      >
        <div className="absolute inset-[8%] border border-[var(--cb-trace)]/70" />
        <div className="absolute left-[14%] right-[14%] top-1/2 h-px animate-pulse" style={{ backgroundColor: trace }} />
        <div className="absolute top-[14%] bottom-[14%] left-1/2 w-px animate-pulse" style={{ backgroundColor: trace, animationDelay: '120ms' }} />
        <div className="absolute top-[16%] left-[16%] h-1 w-1 rounded-full animate-ping" style={{ backgroundColor: trace }} />
        <div className="absolute top-[16%] right-[16%] h-1 w-1 rounded-full animate-ping" style={{ backgroundColor: trace, animationDelay: '180ms' }} />
        <div className="absolute bottom-[16%] left-[16%] h-1 w-1 rounded-full animate-ping" style={{ backgroundColor: trace, animationDelay: '240ms' }} />
        <div className="absolute bottom-[16%] right-[16%] h-1 w-1 rounded-full animate-ping" style={{ backgroundColor: trace, animationDelay: '300ms' }} />
        <div className="absolute h-[2px] w-[35%] animate-[cbTrace_1.1s_linear_infinite]" style={{ top: '50%', left: '14%', backgroundColor: trace }} />
      </SpinnerBase>
    );
  }
);
Spinner.displayName = 'Spinner';

export { Spinner };
