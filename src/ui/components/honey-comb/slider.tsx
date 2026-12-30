"use client"

import { SliderThumbs } from '../_shared/slider-thumbs';
import * as React from "react";
import { SliderPrimitive } from '../_base/slider';
import { cn } from "@/lib/utils";

const Slider = React.forwardRef<
  React.ComponentRef<typeof SliderPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof SliderPrimitive.Root>
>(({ className, ...props }, ref) => (
  <SliderPrimitive.Root
    ref={ref}
    className={cn(
      "relative flex w-full touch-none select-none items-center data-[orientation=vertical]:flex-col data-[orientation=vertical]:w-8 data-[orientation=vertical]:min-h-24",
      className
    )}
    {...props}
  >
    <SliderPrimitive.Track className="relative h-2 w-full grow overflow-hidden data-[orientation=vertical]:h-full data-[orientation=vertical]:w-2 bg-[var(--hc-surface)] border border-[var(--hc-border)]">
      <SliderPrimitive.Range className="absolute h-full data-[orientation=vertical]:h-auto data-[orientation=vertical]:w-full bg-[var(--hc-accent)]" />
    </SliderPrimitive.Track>
    <SliderThumbs value={props.value} defaultValue={props.defaultValue} renderThumb={(index) => (
      <SliderPrimitive.Thumb key={index}
        className="block h-5 w-5 cyber-shape-frame cyber-shape-hex-flat [--cyber-border-width:2px] [--cyber-border-color:var(--hc-accent)] [--cyber-focus-color:var(--hc-accent-bright)] [--cyber-focus-width:3px] bg-[var(--hc-bg)] transition-colors disabled:pointer-events-none disabled:opacity-50 hover:bg-[var(--hc-accent)]"
      />
    )} />
  </SliderPrimitive.Root>
))
Slider.displayName = SliderPrimitive.Root.displayName

export { Slider }
