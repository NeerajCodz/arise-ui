import * as React from 'react';
import { SpinnerBase, type SpinnerBaseProps } from '../_base/spinner';
import { cn } from '@/lib/utils';
import { quantumGateEffectsClass, type QuantumGateEffects } from './_effects';

export interface SpinnerProps extends SpinnerBaseProps {
  effects?: QuantumGateEffects;
}

const sizeStyles: Record<NonNullable<SpinnerProps['size']>, string> = {
  xs: 'h-5 w-5',
  sm: 'h-6 w-6',
  md: 'h-8 w-8',
  lg: 'h-10 w-10',
  xl: 'h-12 w-12',
};

const foldClip = 'polygon(18% 0%,100% 0%,100% 82%,82% 100%,0% 100%,0% 18%)';

function resolveIris(variant: string = 'default'): string {
  switch (variant) {
    case 'success':
      return 'var(--df-success)';
    case 'warning':
      return 'var(--df-warning)';
    case 'destructive':
      return 'var(--df-destructive)';
    case 'secondary':
    case 'neutral':
      return 'var(--qg-iris-2)';
    default:
      return 'var(--qg-iris-1)';
  }
}

export const Spinner = React.forwardRef<HTMLDivElement, SpinnerProps>(
  ({ className, effects = 'on', size = 'md', variant = 'default', ...props }, ref) => {
    const iris = resolveIris(variant);

    return (
      <SpinnerBase
        ref={ref}
        size={size}
        variant={variant}
        className={cn(quantumGateEffectsClass(effects), 'relative inline-flex items-center justify-center', sizeStyles[size], className)}
        {...props}
      >
        <div
          className="absolute inset-0 animate-spin [animation-duration:1.15s]"
          style={{
            clipPath: foldClip,
            border: `2px solid ${iris}`,
            background:
              'conic-gradient(from 0deg, color-mix(in srgb, var(--qg-iris-1) 55%, transparent), color-mix(in srgb, var(--qg-iris-2) 55%, transparent), color-mix(in srgb, var(--qg-iris-3) 55%, transparent), color-mix(in srgb, var(--qg-iris-4) 55%, transparent), color-mix(in srgb, var(--qg-iris-1) 55%, transparent))',
            opacity: 0.65,
          }}
        />
        <div
          className="absolute inset-[20%] animate-[qgFold_0.8s_ease-in-out_infinite] border"
          style={{
            clipPath: foldClip,
            borderColor: `color-mix(in srgb, ${iris} 80%, white)`,
            transformOrigin: 'center',
          }}
        />
      </SpinnerBase>
    );
  }
);
Spinner.displayName = 'Spinner';
