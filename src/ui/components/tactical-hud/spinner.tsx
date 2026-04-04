import * as React from 'react';
import { SpinnerBase, type SpinnerBaseProps } from '../_base/spinner';
import { cn } from '@/lib/utils';
import { tacticalHudEffectsClass, type TacticalHudEffects } from './_effects';

export interface SpinnerProps extends SpinnerBaseProps {
  effects?: TacticalHudEffects;
}

const sizeStyles: Record<NonNullable<SpinnerProps['size']>, string> = {
  xs: 'h-5 w-5',
  sm: 'h-6 w-6',
  md: 'h-8 w-8',
  lg: 'h-10 w-10',
  xl: 'h-12 w-12',
};

function resolveHud(variant: string = 'default'): string {
  switch (variant) {
    case 'success':
      return 'var(--df-success)';
    case 'warning':
      return 'var(--df-warning)';
    case 'destructive':
      return 'var(--df-destructive)';
    case 'secondary':
    case 'neutral':
      return 'var(--th-text-dim)';
    default:
      return 'var(--th-bracket)';
  }
}

const bracket = {
  clipPath: 'polygon(0 0,100% 0,100% 28%,28% 28%,28% 100%,0 100%)',
};

export const Spinner = React.forwardRef<HTMLDivElement, SpinnerProps>(
  ({ className, effects = 'on', size = 'md', variant = 'default', ...props }, ref) => {
    const hud = resolveHud(variant);

    return (
      <SpinnerBase
        ref={ref}
        size={size}
        variant={variant}
        className={cn(tacticalHudEffectsClass(effects), 'relative inline-flex items-center justify-center', sizeStyles[size], className)}
        {...props}
      >
        <div className="absolute inset-0 animate-[thScan_0.95s_linear_infinite]">
          <span className="absolute left-0 top-0 h-[30%] w-[30%]" style={{ ...bracket, backgroundColor: hud }} />
          <span className="absolute right-0 top-0 h-[30%] w-[30%] rotate-90" style={{ ...bracket, backgroundColor: hud }} />
          <span className="absolute left-0 bottom-0 h-[30%] w-[30%] -rotate-90" style={{ ...bracket, backgroundColor: hud }} />
          <span className="absolute right-0 bottom-0 h-[30%] w-[30%] rotate-180" style={{ ...bracket, backgroundColor: hud }} />
          <span className="absolute left-1/2 top-1/2 h-1 w-1 -translate-x-1/2 -translate-y-1/2 rounded-full animate-ping" style={{ backgroundColor: hud }} />
        </div>
      </SpinnerBase>
    );
  }
);
Spinner.displayName = 'Spinner';
