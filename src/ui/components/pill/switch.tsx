import * as React from 'react';
import { SwitchPrimitive } from '../_base/switch';
import { SwitchBase, SwitchThumbBase, type SwitchBaseProps } from '../_base/switch';
import { cn } from '@/lib/utils';

export interface SwitchProps extends SwitchBaseProps {}

const getSizeStyles = (size: string = 'md') => {
  switch (size) {
    case 'sm': return 'h-4 w-8';
    case 'md': return 'h-6 w-11';
    case 'lg': return 'h-8 w-14';
    default: return 'h-6 w-11';
  }
};

const getThumbSizeStyles = (size: string = 'md') => {
  switch (size) {
    case 'sm': return 'h-3 w-3 translate-x-0.5 data-[state=checked]:translate-x-3.5 rtl:-translate-x-0.5 rtl:data-[state=checked]:-translate-x-3.5';
    case 'md': return 'h-4 w-4 translate-x-1 data-[state=checked]:translate-x-5 rtl:-translate-x-1 rtl:data-[state=checked]:-translate-x-5';
    case 'lg': return 'h-6 w-6 translate-x-1 data-[state=checked]:translate-x-6 rtl:-translate-x-1 rtl:data-[state=checked]:-translate-x-6';
    default: return 'h-4 w-4 translate-x-1 data-[state=checked]:translate-x-5 rtl:-translate-x-1 rtl:data-[state=checked]:-translate-x-5';
  }
};

export const Switch = React.forwardRef<React.ComponentRef<typeof SwitchPrimitive.Root>, SwitchProps>(
  ({ className, size = 'md', ...props }, ref) => {
    return (
      <SwitchBase
        ref={ref}
        size={size}
        className={cn(
          'focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ac-text,var(--ac-edge-light,var(--color-foreground)))] forced-colors:focus-visible:[outline-color:Highlight]',
          'rounded-full border-2 border-[color:color-mix(in_srgb,var(--ac-border,var(--color-border))_40%,var(--ac-text,var(--ac-edge-light,var(--color-foreground))))] peer inline-flex shrink-0 cursor-pointer items-center transition-colors disabled:cursor-not-allowed disabled:opacity-50 motion-reduce:transition-none',
          'data-[state=checked]:bg-[var(--ac-accent)] data-[state=unchecked]:bg-[var(--ac-bg)]',
          getSizeStyles(size),
          className
        )}
        {...props}
      >
        {props.asChild ? props.children : <SwitchThumbBase
          className={cn(
            'pointer-events-none block rounded-full bg-[var(--ac-text,var(--ac-edge-light,var(--color-foreground)))] ring-0 transition-transform motion-reduce:transition-none data-[state=checked]:bg-[var(--df-accent-foreground,var(--color-accent-foreground))] forced-colors:bg-[ButtonText] forced-colors:data-[state=checked]:bg-[Highlight] forced-colors:[forced-color-adjust:none]',
            getThumbSizeStyles(size)
          )}
        />}
      </SwitchBase>
    );
  }
);
Switch.displayName = 'Switch';
