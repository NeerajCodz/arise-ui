import * as React from 'react';
import { RadioGroupPrimitive } from '../_base/radio-group';
import { overlayFocus, overlayFrame } from '../_shared/overlay-frame';
import { cn } from '@/lib/utils';
import { quantumGateEffectsClass, type QuantumGateEffects } from './_effects';

const RadioGroup = React.forwardRef<
  React.ComponentRef<typeof RadioGroupPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof RadioGroupPrimitive.Root> & { effects?: QuantumGateEffects }
>(({ className, effects = 'on', ...props }, ref) => {
  return (
    <RadioGroupPrimitive.Root
      className={cn(quantumGateEffectsClass(effects), 'grid gap-2', className)}
      {...props}
      ref={ref}
    />
  );
});
RadioGroup.displayName = RadioGroupPrimitive.Root.displayName;

// Quantum's two opposed folds are a complete ring, not a clipped rectangular border.
const radioFold = '[--cyber-cut-tl:3px] [--cyber-cut-tr:0px] [--cyber-cut-br:3px] [--cyber-cut-bl:0px] [--cyber-focus-width:3px]';
const radioEdge = '[--cyber-border-color:color-mix(in_srgb,var(--qg-iris-1,#6600ff)_40%,var(--qg-iris-2,#00ccff))]';
const radioFocus = '[--cyber-focus-color:var(--qg-iris-2,#00ccff)]';
const radioMark = 'block h-2 w-2 bg-current [clip-path:polygon(2px_0,100%_0,100%_calc(100%_-_2px),calc(100%_-_2px)_100%,0_100%,0_2px)] forced-colors:bg-[ButtonText] forced-colors:[forced-color-adjust:none]';

const RadioGroupItem = React.forwardRef<
  React.ComponentRef<typeof RadioGroupPrimitive.Item>,
  React.ComponentPropsWithoutRef<typeof RadioGroupPrimitive.Item> & { effects?: QuantumGateEffects }
>(({ className, effects = 'on', ...props }, ref) => {
  return (
    <RadioGroupPrimitive.Item
      ref={ref}
      className={cn(
        quantumGateEffectsClass(effects),
        overlayFrame(props, className, radioEdge),
        overlayFocus(props, radioFocus),
        radioFold,
        'aspect-square h-4 w-4 [:where(&)]:text-[var(--qg-iris-2,#00ccff)] disabled:cursor-not-allowed disabled:opacity-50',
        !props.asChild && 'inline-grid place-items-center',
        className
      )}
      style={{ '--corner': '3px' } as React.CSSProperties}
      {...props}
    >
      {props.asChild ? props.children : <RadioGroupPrimitive.Indicator aria-hidden="true" className="pointer-events-none">
        <span className={radioMark} data-quantum-radio-mark="" />
      </RadioGroupPrimitive.Indicator>}
    </RadioGroupPrimitive.Item>
  );
});
RadioGroupItem.displayName = RadioGroupPrimitive.Item.displayName;

export { RadioGroup, RadioGroupItem };
