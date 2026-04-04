import * as React from 'react';
import { cn } from '@/lib/utils';
import { SpinnerBase, type SpinnerBaseProps } from '../_base/spinner';
import { terminalWindowEffectsClass, type TerminalWindowEffects } from './_effects';

export interface SpinnerProps extends SpinnerBaseProps {
  effects?: TerminalWindowEffects;
}

const sizeStyles: Record<NonNullable<SpinnerProps['size']>, string> = {
  xs: 'h-6 w-8',
  sm: 'h-7 w-10',
  md: 'h-8 w-12',
  lg: 'h-10 w-14',
  xl: 'h-12 w-16',
};

const textBySize: Record<NonNullable<SpinnerProps['size']>, string> = {
  xs: 'text-[7px]',
  sm: 'text-[8px]',
  md: 'text-[9px]',
  lg: 'text-[10px]',
  xl: 'text-[11px]',
};

function resolvePhosphor(variant: string = 'default'): string {
  switch (variant) {
    case 'success':
      return 'var(--df-success)';
    case 'warning':
      return 'var(--df-warning)';
    case 'destructive':
      return 'var(--df-destructive)';
    case 'secondary':
    case 'neutral':
      return 'var(--tm-phosphor-dim)';
    default:
      return 'var(--tm-phosphor)';
  }
}

export const Spinner = React.forwardRef<HTMLDivElement, SpinnerProps>(
  ({ className, size = 'md', effects = 'on', variant = 'default', ...props }, ref) => {
    const phosphor = resolvePhosphor(variant);

    return (
      <SpinnerBase
        ref={ref}
        size={size}
        variant={variant}
        className={cn(terminalWindowEffectsClass(effects), 'relative inline-flex items-center justify-center overflow-hidden border border-[var(--tm-phosphor-dim)] bg-[var(--tm-bg)]', sizeStyles[size], className)}
        {...props}
      >
        <span className={cn('font-mono uppercase tracking-[0.2em] animate-[tmType_1s_steps(4,end)_infinite]', textBySize[size])} style={{ color: phosphor }}>
          load
        </span>
        <span className="ml-0.5 h-[58%] w-[1.5px] animate-pulse" style={{ backgroundColor: phosphor }} />
      </SpinnerBase>
    );
  }
);
Spinner.displayName = 'Spinner';
