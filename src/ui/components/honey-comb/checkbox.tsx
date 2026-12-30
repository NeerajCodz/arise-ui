"use client"

import { overlayFrame, overlayFocus } from '../_shared/overlay-frame';
import * as React from "react";
import { CheckboxPrimitive } from '../_base/checkbox';
import { Check, Minus } from "lucide-react";

import { cn } from "@/lib/utils";

const Checkbox = React.forwardRef<
  React.ComponentRef<typeof CheckboxPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof CheckboxPrimitive.Root>
>(({ className, ...props }, ref) => (
  <CheckboxPrimitive.Root
    ref={ref}
    className={cn(
      overlayFrame(props, className, '[--cyber-border-color:color-mix(in_srgb,var(--hc-border,var(--color-border))_40%,var(--hc-text,var(--hc-text-primary,var(--color-foreground))))]', 1, 'cyber-shape-frame cyber-shape-hex-flat'),
      overlayFocus(props, '[--cyber-focus-color:var(--hc-text-primary,var(--color-foreground))]'),
      "[&:is([data-state=checked],[data-state=indeterminate])]:[--cyber-focus-color:var(--df-accent-foreground,var(--color-accent-foreground))] peer h-5 w-5 shrink-0 bg-[var(--hc-bg)] disabled:cursor-not-allowed disabled:opacity-50 [&:is([data-state=checked],[data-state=indeterminate])]:bg-[var(--hc-accent)] [&:is([data-state=checked],[data-state=indeterminate])]:[color:var(--df-accent-foreground,var(--color-accent-foreground))] transition-colors motion-reduce:transition-none",
      className
    )}
    {...props}
  >
    {props.asChild ? props.children : <CheckboxPrimitive.Indicator
      className={cn("group/choice-indicator flex items-center justify-center text-current")}
    >
      <Check aria-hidden="true" className="h-3 w-3 group-data-[state=indeterminate]/choice-indicator:hidden" />
      <Minus aria-hidden="true" className="hidden h-3 w-3 group-data-[state=indeterminate]/choice-indicator:block" />
    </CheckboxPrimitive.Indicator>}
  </CheckboxPrimitive.Root>
))
Checkbox.displayName = CheckboxPrimitive.Root.displayName

export { Checkbox }
