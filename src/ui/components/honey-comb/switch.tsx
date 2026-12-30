"use client"

import { overlayFrame, overlayFocus } from '../_shared/overlay-frame';
import * as React from "react";
import { SwitchPrimitives } from '../_base/switch';
import { cn } from "@/lib/utils";

const Switch = React.forwardRef<
  React.ComponentRef<typeof SwitchPrimitives.Root>,
  React.ComponentPropsWithoutRef<typeof SwitchPrimitives.Root>
>(({ className, ...props }, ref) => (
  <SwitchPrimitives.Root
    className={cn(
      overlayFrame(props, className, '[--cyber-border-color:color-mix(in_srgb,var(--hc-border,var(--color-border))_40%,var(--hc-text,var(--hc-text-primary,var(--color-foreground))))]', 2, 'cyber-shape-frame cyber-shape-hex-flat'),
      overlayFocus(props, '[--cyber-focus-color:var(--hc-text-primary,var(--color-foreground))]'),
      "[--cyber-hex-flat-shoulder:0.1] data-[state=checked]:[--cyber-focus-color:var(--df-accent-foreground,var(--color-accent-foreground))] peer inline-flex h-6 w-11 shrink-0 cursor-pointer items-center transition-colors disabled:cursor-not-allowed disabled:opacity-50 data-[state=checked]:bg-[var(--hc-accent)] data-[state=unchecked]:bg-[var(--hc-surface)] motion-reduce:transition-none",
      className
    )}
    {...props}
    ref={ref}
  >
    {props.asChild ? props.children : <SwitchPrimitives.Thumb
      className={cn(
        "pointer-events-none block h-4 w-4 ring-0 transition-transform motion-reduce:transition-none translate-x-[6px] data-[state=checked]:translate-x-[22px] rtl:-translate-x-[6px] rtl:data-[state=checked]:-translate-x-[22px] forced-colors:bg-[ButtonText] forced-colors:data-[state=checked]:bg-[Highlight] forced-colors:[forced-color-adjust:none] bg-[var(--hc-text-primary)] data-[state=checked]:bg-[var(--df-accent-foreground,var(--color-accent-foreground))]"
      )}
      style={{
         clipPath: "polygon(25% 0%, 75% 0%, 100% 50%, 75% 100%, 25% 100%, 0% 50%)"
      }}
    />}
  </SwitchPrimitives.Root>
))
Switch.displayName = SwitchPrimitives.Root.displayName

export { Switch }
