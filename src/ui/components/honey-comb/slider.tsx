"use client"

import { getSliderThumbCount } from '../_shared/slider-values';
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
    {Array.from({ length: getSliderThumbCount(props) }, (_, index) => (
      <SliderPrimitive.Thumb key={index}
        className="block h-5 w-5 border-2 border-[var(--hc-accent)] bg-[var(--hc-bg)] ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 hover:bg-[var(--hc-accent)]"
        style={{
           clipPath: "polygon(25% 0%, 75% 0%, 100% 50%, 75% 100%, 25% 100%, 0% 50%)"
        }}
      />
    ))}
  </SliderPrimitive.Root>
))
Slider.displayName = SliderPrimitive.Root.displayName

export { Slider }
