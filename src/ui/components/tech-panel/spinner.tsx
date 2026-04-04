import * as React from 'react';
import { SpinnerBase, type SpinnerBaseProps } from '../_base/spinner';
import { cn } from '@/lib/utils';
import { techPanelEffectsClass, type TechPanelEffects, TechPanelPowerLights } from './_effects';

export interface SpinnerProps extends SpinnerBaseProps {
  effects?: TechPanelEffects;
}

const sizeStyles: Record<NonNullable<SpinnerProps['size']>, string> = {
  xs: 'h-6 w-6',
  sm: 'h-7 w-7',
  md: 'h-9 w-9',
  lg: 'h-11 w-11',
  xl: 'h-12 w-12',
};

function resolvePanel(variant: string = 'default'): string {
  switch (variant) {
    case 'success':
      return 'var(--df-success)';
    case 'warning':
      return 'var(--df-warning)';
    case 'destructive':
      return 'var(--df-destructive)';
    case 'secondary':
    case 'neutral':
      return 'var(--tp-border-inner)';
    default:
      return 'var(--tp-accent)';
  }
}

export const Spinner = React.forwardRef<HTMLDivElement, SpinnerProps>(
  ({ className, effects = 'on', size = 'md', variant = 'default', ...props }, ref) => {
    const panel = resolvePanel(variant);

    return (
      <SpinnerBase
        ref={ref}
        size={size}
        variant={variant}
        className={cn(techPanelEffectsClass(effects), 'relative inline-flex items-center justify-center border border-[var(--tp-border-outer)] bg-[var(--tp-panel)]', sizeStyles[size], className)}
        {...props}
      >
        <div className="absolute inset-[8%] border border-[var(--tp-inset-border)]" />
        <div className="absolute left-[18%] right-[18%] top-[24%] h-px animate-pulse" style={{ backgroundColor: panel }} />
        <div className="absolute left-[18%] right-[18%] top-[50%] h-px animate-pulse" style={{ backgroundColor: panel, animationDelay: '100ms' }} />
        <div className="absolute left-[18%] right-[18%] top-[76%] h-px animate-pulse" style={{ backgroundColor: panel, animationDelay: '200ms' }} />
        <div className="absolute bottom-[8%] right-[8%] scale-75">
          <TechPanelPowerLights />
        </div>
      </SpinnerBase>
    );
  }
);
Spinner.displayName = 'Spinner';
