import * as React from 'react';
import { SwitchPrimitive } from '../_base/switch';
import { cn } from '@/lib/utils';
import { twMerge } from 'tailwind-merge';
import { getNeonGlow, type NeonEffects } from './_effects';

type SwitchProps = React.ComponentPropsWithoutRef<typeof SwitchPrimitive.Root> & {
  effects?: NeonEffects;
  visualType?: string;
};

// Remove only generated utilities displaced by the caller. Keep the caller's
// original class string and let ordinary caller paint outrank the weak stock
// geometry and state paint (including when the state changes).
function stockClassName(generated: string, caller?: string) {
  const retained = new Set(twMerge(generated, caller).split(/\s+/));
  return cn(generated.split(/\s+/).filter(utility => retained.has(utility)).join(' '), caller);
}

const Switch = React.forwardRef<React.ComponentRef<typeof SwitchPrimitive.Root>, SwitchProps>(
  ({ className, effects = true, visualType, asChild, children, ...props }, ref) => {
    const { version: _version, variant: _variant, size: _size, uiType, ...native } = props as typeof props & {
      version?: string;
      variant?: string;
      size?: string;
      uiType?: string;
    };
    const stock = !asChild && (visualType ?? uiType) !== 'unstyled';
    const glow = getNeonGlow(effects);
    return (
      <SwitchPrimitive.Root
        {...native}
        asChild={asChild}
        ref={ref}
        className={stock ? stockClassName(cn(
          'peer inline-flex h-6 w-11 shrink-0 cursor-pointer items-center [:where(&)]:rounded-none [:where(&)]:border-2 [:where(&)]:border-[var(--df-ring,var(--ne-primary))]',
          '[:where(&[data-state=checked])]:bg-[var(--ne-primary)] [:where(&[data-state=unchecked])]:bg-[var(--ne-primary)]/20',
          'transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--df-ring,var(--ne-primary))] focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-50',
          'motion-reduce:transition-none forced-colors:transition-none forced-colors:border-[ButtonText] forced-colors:bg-[ButtonFace]',
          'forced-colors:focus-visible:outline-solid forced-colors:focus-visible:outline-2 forced-colors:focus-visible:outline-offset-2 forced-colors:focus-visible:outline-[Highlight]',
          glow,
          glow && 'forced-colors:shadow-none'
        ), className) : className}
      >
        {asChild ? children : <SwitchPrimitive.Thumb className={stock ? cn(
          'pointer-events-none block h-4 w-4 ms-0.5 rounded-none ring-0 transition-transform data-[state=checked]:translate-x-5 rtl:data-[state=checked]:-translate-x-5 data-[state=unchecked]:translate-x-0',
          'bg-[var(--ne-text-primary)] data-[state=checked]:bg-[var(--ne-choice-selected-foreground)]',
          'motion-reduce:transition-none forced-colors:transition-none forced-colors:bg-[ButtonText] forced-colors:data-[state=checked]:bg-[ButtonText] forced-colors:[forced-color-adjust:none]',
          glow,
          glow && 'forced-colors:shadow-none'
        ) : undefined} />}
      </SwitchPrimitive.Root>
    );
  }
);
Switch.displayName = SwitchPrimitive.Root.displayName;

export { Switch };
