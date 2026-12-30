import { overlayFrame, overlayFocus } from '../_shared/overlay-frame';
import * as React from 'react';
import { SwitchPrimitive } from '../_base/switch';
import { SwitchBase, SwitchThumbBase, type SwitchBaseProps } from '../_base/switch';
import { cn } from '@/lib/utils';
import { quantumGateEffectsClass, type QuantumGateEffects } from './_effects';

export interface SwitchProps extends SwitchBaseProps {
  effects?: QuantumGateEffects;
}

const getSizeStyles = (size: string = 'md') => {
  switch (size) {
    case 'sm': return 'h-4 w-8 [--corner:4px]';
    case 'md': return 'h-6 w-11 [--corner:6px]';
    case 'lg': return 'h-8 w-14 [--corner:8px]';
    default: return 'h-6 w-11 [--corner:6px]';
  }
};

const getThumbSizeStyles = (size: string = 'md') => {
  switch (size) {
    case 'sm': return 'h-2.5 w-2.5 translate-x-[5px] data-[state=checked]:translate-x-[17px] rtl:-translate-x-[5px] rtl:data-[state=checked]:-translate-x-[17px]';
    case 'md': return 'h-4 w-4 translate-x-1.5 data-[state=checked]:translate-x-[22px] rtl:-translate-x-1.5 rtl:data-[state=checked]:-translate-x-[22px]';
    case 'lg': return 'h-6 w-6 translate-x-1.5 data-[state=checked]:translate-x-[26px] rtl:-translate-x-1.5 rtl:data-[state=checked]:-translate-x-[26px]';
    default: return 'h-4 w-4 translate-x-1.5 data-[state=checked]:translate-x-[22px] rtl:-translate-x-1.5 rtl:data-[state=checked]:-translate-x-[22px]';
  }
};

export const Switch = React.forwardRef<React.ComponentRef<typeof SwitchPrimitive.Root>, SwitchProps>(
  ({ className, effects = 'on', size = 'md', ...props }, ref) => {
    return (
      <SwitchBase
        ref={ref}
        size={size}
        className={cn(quantumGateEffectsClass(effects), 
          overlayFrame(props, className, '[--cyber-border-color:color-mix(in_srgb,var(--qg-border,var(--color-border))_40%,var(--qg-text,var(--color-foreground)))]', 1, 'cyber-shape-frame'),
          overlayFocus(props, '[--cyber-focus-color:var(--qg-text,var(--df-text,var(--color-foreground)))]'),
          '[--cyber-cut-tl:var(--corner)] [--cyber-cut-tr:var(--corner)] [--cyber-cut-br:var(--corner)] [--cyber-cut-bl:var(--corner)] peer inline-flex shrink-0 cursor-pointer items-center transition-colors disabled:cursor-not-allowed disabled:opacity-50 motion-reduce:transition-none data-[state=checked]:[--cyber-focus-color:var(--qg-fold-light,var(--color-foreground))]',
          'data-[state=checked]:bg-(--qg-iris-1) data-[state=unchecked]:bg-(--qg-bg)',
          getSizeStyles(size),
          className
        )}
        {...props}
      >
        {props.asChild ? props.children : <SwitchThumbBase
          className={cn(quantumGateEffectsClass(effects), 
            'pointer-events-none block bg-(--qg-iris-1) ring-0 transition-transform motion-reduce:transition-none forced-colors:bg-[ButtonText] forced-colors:data-[state=checked]:bg-[Highlight] forced-colors:[forced-color-adjust:none] data-[state=checked]:bg-(--qg-fold-light)',
            getThumbSizeStyles(size),
            '[clip-path:polygon(30%_0%,70%_0%,100%_30%,100%_70%,70%_100%,30%_100%,0%_70%,0%_30%)]' // Octagonal thumb
          )}
        />}
      </SwitchBase>
    );
  }
);
Switch.displayName = 'Switch';
