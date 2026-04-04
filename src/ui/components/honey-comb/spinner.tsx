import { cn } from '@/lib/utils';
import { SpinnerBase, type SpinnerBaseProps } from '../_base/spinner';
import { honeyCombEffectsClass, type HoneyCombEffects } from './_effects';

export interface SpinnerProps extends SpinnerBaseProps {
  effects?: HoneyCombEffects;
}

const sizeStyles: Record<NonNullable<SpinnerProps['size']>, string> = {
  xs: 'h-5 w-5',
  sm: 'h-6 w-6',
  md: 'h-8 w-8',
  lg: 'h-10 w-10',
  xl: 'h-12 w-12',
};

export function Spinner({ className, effects = 'on', size = 'md', ...props }: SpinnerProps) {
  const ringSize = sizeStyles[size];

  return (
    <SpinnerBase
      size={size}
      className={cn(honeyCombEffectsClass(effects), 'relative inline-flex items-center justify-center', ringSize, className)}
      {...props}
    >
      <div
        className="absolute inset-0 animate-spin [animation-duration:1.1s]"
        style={{
          clipPath: 'polygon(25% 0%,75% 0%,100% 50%,75% 100%,25% 100%,0% 50%)',
          border: '2px solid color-mix(in srgb, var(--hc-hex-stroke) 70%, transparent)',
        }}
      />
      <div
        className="absolute inset-[18%] animate-pulse [animation-duration:0.9s]"
        style={{
          clipPath: 'polygon(25% 0%,75% 0%,100% 50%,75% 100%,25% 100%,0% 50%)',
          background:
            'radial-gradient(circle at 50% 50%, color-mix(in srgb, var(--hc-accent-bright) 45%, transparent) 0%, color-mix(in srgb, var(--hc-accent) 25%, transparent) 68%, transparent 72%)',
        }}
      />
      <div className="absolute inset-0 animate-ping [animation-duration:1.6s] opacity-50" style={{ clipPath: 'polygon(25% 0%,75% 0%,100% 50%,75% 100%,25% 100%,0% 50%)', border: '1px solid var(--hc-accent)' }} />
    </SpinnerBase>
  );
}
