import * as React from 'react';
import { SwitchPrimitives } from '../_base/switch';
import { cn } from '@/lib/utils';
import { twMerge } from 'tailwind-merge';

type SwitchProps = React.ComponentPropsWithoutRef<typeof SwitchPrimitives.Root> & {
  effects?: string | boolean;
  visualType?: string;
};

// Retain the caller's original utilities; remove only displaced generated
// classes. Weak native stock paint yields to direct or state-owned caller CSS.
function stockClassName(generated: string, caller?: string) {
  const retained = new Set(twMerge(generated, caller).split(/\s+/));
  return cn(generated.split(/\s+/).filter(utility => retained.has(utility)).join(' '), caller);
}

const Switch = React.forwardRef<React.ComponentRef<typeof SwitchPrimitives.Root>, SwitchProps>(
  ({ className, visualType, effects: _effects, asChild, children, ...props }, ref) => {
    const { version: _version, variant, size: _size, uiType, ...native } = props as typeof props & {
      version?: string;
      variant?: string;
      size?: string;
      uiType?: string;
    };
    const stock = !asChild && (visualType ?? uiType) !== 'unstyled';
    // The opaque Primary surface and accent are the same cyan. Its authored
    // white off pad is below 3:1; reuse the already paired provider ink there.
    // All other stock off pads retain the original authored Matrix text role.
    const offInk = variant === 'primary' ? 'bg-[var(--df-accent-foreground)]' : 'bg-[var(--mg-text)]';
    return (
      <SwitchPrimitives.Root
        {...native}
        asChild={asChild}
        ref={ref}
        className={stock ? stockClassName(cn(
          'peer inline-flex h-6 w-11 shrink-0 cursor-pointer items-center [:where(&)]:rounded-none [:where(&)]:border-2 [:where(&)]:border-[var(--df-ring,var(--mg-border))]',
          '[:where(&[data-state=checked])]:bg-[var(--mg-accent)] [:where(&[data-state=unchecked])]:bg-[var(--mg-surface)]',
          'transition-colors focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--df-ring,var(--mg-accent))] disabled:cursor-not-allowed disabled:opacity-50',
          'motion-reduce:transition-none forced-colors:transition-none forced-colors:border-[ButtonText] forced-colors:bg-[ButtonFace] forced-colors:focus-visible:outline-[Highlight]'
        ), className) : className}
      >
        {asChild ? children : <SwitchPrimitives.Thumb className={stock ? cn(
          'pointer-events-none block h-5 w-5 rounded-none shadow-none ring-0 transition-transform data-[state=checked]:translate-x-5 rtl:data-[state=checked]:-translate-x-5 data-[state=unchecked]:translate-x-0',
          offInk,
          'data-[state=checked]:bg-[var(--df-accent-foreground)] motion-reduce:transition-none forced-colors:transition-none forced-colors:bg-[ButtonText] forced-colors:data-[state=checked]:bg-[ButtonText] forced-colors:[forced-color-adjust:none] forced-colors:shadow-none'
        ) : undefined} />}
      </SwitchPrimitives.Root>
    );
  }
);
Switch.displayName = SwitchPrimitives.Root.displayName;

export { Switch };
