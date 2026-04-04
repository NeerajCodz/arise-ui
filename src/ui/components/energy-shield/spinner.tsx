import { cn } from '@/lib/utils';
import * as React from 'react';
import { SpinnerBase, type SpinnerBaseProps } from '../_base/spinner';
import { energyShieldEffectsClass, type EnergyShieldEffects } from './_effects';

export interface SpinnerProps extends SpinnerBaseProps {
  effects?: EnergyShieldEffects;
}

const sizeStyles: Record<NonNullable<SpinnerProps['size']>, string> = {
  xs: 'h-5 w-5',
  sm: 'h-6 w-6',
  md: 'h-8 w-8',
  lg: 'h-10 w-10',
  xl: 'h-12 w-12',
};

const hexClip = 'polygon(5% 25%,5% 75%,50% 100%,95% 75%,95% 25%,50% 0%)';

function resolveShield(variant: string = 'default'): string {
  switch (variant) {
    case 'success':
      return 'var(--df-success)';
    case 'warning':
      return 'var(--df-warning)';
    case 'destructive':
      return 'var(--df-destructive)';
    case 'secondary':
    case 'neutral':
      return 'var(--es-hex-line)';
    default:
      return 'var(--es-plasma-1)';
  }
}

export const Spinner = React.forwardRef<HTMLDivElement, SpinnerProps>(
  ({ className, effects = 'on', size = 'md', variant = 'default', ...props }, ref) => {
    const shield = resolveShield(variant);

    return (
      <SpinnerBase
        ref={ref}
        size={size}
        variant={variant}
        className={cn(energyShieldEffectsClass(effects), 'relative inline-flex items-center justify-center', sizeStyles[size], className)}
        {...props}
      >
        <div
          className="absolute inset-0 animate-spin [animation-duration:1.3s]"
          style={{
            clipPath: hexClip,
            border: `2px solid ${shield}`,
            filter: `drop-shadow(0 0 6px ${shield})`,
          }}
        />
        <div
          className="absolute inset-[20%] animate-pulse [animation-duration:0.9s]"
          style={{
            clipPath: hexClip,
            background: `radial-gradient(circle at 50% 50%, color-mix(in srgb, ${shield} 45%, transparent) 0%, transparent 70%)`,
          }}
        />
        <div
          className="absolute inset-[10%] animate-ping [animation-duration:1.5s]"
          style={{
            clipPath: hexClip,
            border: `1px solid color-mix(in srgb, ${shield} 70%, transparent)`,
          }}
        />
      </SpinnerBase>
    );
  }
);
Spinner.displayName = 'Spinner';
