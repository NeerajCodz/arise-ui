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

function resolveBorder(variant: string = 'default'): string {
  switch (variant) {
    case 'success':
      return 'var(--df-success)';
    case 'warning':
      return 'var(--df-warning)';
    case 'destructive':
      return 'var(--df-destructive)';
    case 'secondary':
    case 'neutral':
      return 'var(--br-border-bright)';
    default:
      return 'var(--br-accent)';
  }
}

const Spinner = React.forwardRef<HTMLDivElement, SpinnerBaseProps>(
  ({ className, size = 'md', variant = 'default', ...props }, ref) => {
    const borderColor = resolveBorder(variant);

    return (
      <SpinnerBase
        ref={ref}
        size={size}
        variant={variant}
        className={cn('relative inline-flex items-center justify-center', sizeStyles[size], className)}
        {...props}
      >
        <div
          className="absolute inset-0 animate-spin [animation-duration:1.2s]"
          style={{
            border: `2px dashed ${borderColor}`,
            borderRadius: 0,
            boxShadow: `inset 0 0 0 1px color-mix(in srgb, ${borderColor} 40%, transparent)`,
          }}
        />
        <div className="absolute top-0 left-0 h-[3px] w-[3px]" style={{ backgroundColor: borderColor }} />
        <div className="absolute top-0 right-0 h-[3px] w-[3px]" style={{ backgroundColor: borderColor }} />
        <div className="absolute bottom-0 left-0 h-[3px] w-[3px]" style={{ backgroundColor: borderColor }} />
        <div className="absolute bottom-0 right-0 h-[3px] w-[3px]" style={{ backgroundColor: borderColor }} />
      </SpinnerBase>
    );
  }
);
Spinner.displayName = 'Spinner';

export { Spinner };
