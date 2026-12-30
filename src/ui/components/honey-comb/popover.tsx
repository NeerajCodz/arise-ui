"use client"

import { overlayFrame } from '../_shared/overlay-frame';
import * as React from "react";
import { PopoverPrimitive } from '../_base/popover';
import { cn } from "@/lib/utils";

const Popover = PopoverPrimitive.Root

const PopoverTrigger = PopoverPrimitive.Trigger

const PopoverContent = React.forwardRef<
  React.ComponentRef<typeof PopoverPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof PopoverPrimitive.Content>
>(({ className, align = "center", sideOffset = 4, style, ...props }, ref) => (
  <PopoverPrimitive.Portal>
    <PopoverPrimitive.Content
      ref={ref}
      align={align}
      sideOffset={sideOffset}
      className={cn(
        overlayFrame({ ...props, style }, className, '[--cyber-border-color:color-mix(in_srgb,var(--hc-border,var(--color-border))_40%,var(--hc-text,var(--hc-text-primary,var(--color-foreground))))]', 1, 'cyber-shape-frame'),
        "[--cyber-cut-tl:10px] [--cyber-cut-tr:0px] [--cyber-cut-br:10px] [--cyber-cut-bl:0px] z-50 w-72 bg-popover p-4 text-popover-foreground shadow-md outline-none data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 bg-[var(--hc-bg)] text-[var(--hc-text-primary)] font-body motion-reduce:animate-none",
        className
      )}
      style={style}
      {...props}
    />
  </PopoverPrimitive.Portal>
))
PopoverContent.displayName = PopoverPrimitive.Content.displayName

export { Popover, PopoverTrigger, PopoverContent }
