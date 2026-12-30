"use client"

import { overlayFrame, overlayFocus } from '../_shared/overlay-frame';
import * as React from "react";
import { RadioGroupPrimitive } from '../_base/radio-group';

import { cn } from "@/lib/utils";

const RadioGroup = React.forwardRef<
  React.ComponentRef<typeof RadioGroupPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof RadioGroupPrimitive.Root>
>(({ className, ...props }, ref) => {
  return (
    <RadioGroupPrimitive.Root
      className={cn("grid gap-2", className)}
      {...props}
      ref={ref}
    />
  )
})
RadioGroup.displayName = RadioGroupPrimitive.Root.displayName

const RadioGroupItem = React.forwardRef<
  React.ComponentRef<typeof RadioGroupPrimitive.Item>,
  React.ComponentPropsWithoutRef<typeof RadioGroupPrimitive.Item>
>(({ className, ...props }, ref) => {
  return (
    <RadioGroupPrimitive.Item
      ref={ref}
      className={cn(
        overlayFrame(props, className, '[--cyber-border-color:color-mix(in_srgb,var(--hc-border,var(--color-border))_40%,var(--hc-text,var(--hc-text-primary,var(--color-foreground))))]', 1, 'cyber-shape-frame cyber-shape-hex-flat'),
        overlayFocus(props, '[--cyber-focus-color:var(--hc-text-primary,var(--color-foreground))]'),
        "aspect-square h-5 w-5 bg-[var(--hc-bg)] text-[var(--hc-accent)] disabled:cursor-not-allowed disabled:opacity-50 data-[state=checked]:bg-[var(--hc-hex-active)] transition-colors motion-reduce:transition-none",
        className
      )}
      {...props}
    >
      {props.asChild ? props.children : <RadioGroupPrimitive.Indicator className="flex items-center justify-center">
        <div className="h-2.5 w-2.5 bg-[var(--hc-accent)] forced-colors:bg-[Highlight] forced-colors:[forced-color-adjust:none]" style={{ clipPath: "polygon(25% 0%, 75% 0%, 100% 50%, 75% 100%, 25% 100%, 0% 50%)" }} />
      </RadioGroupPrimitive.Indicator>}
    </RadioGroupPrimitive.Item>
  )
})
RadioGroupItem.displayName = RadioGroupPrimitive.Item.displayName

export { RadioGroup, RadioGroupItem }
