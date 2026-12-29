import { SliderThumbs } from '../_shared/slider-thumbs';
import { cn } from "@/lib/utils";
import * as React from "react";
import { SliderPrimitive } from '../_base/slider';
import { ghostEffectsClass, type GhostEffects } from "./_effects";

const Slider = React.forwardRef<
  React.ComponentRef<typeof SliderPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof SliderPrimitive.Root> & { effects?: GhostEffects }
>(({ className, effects = "on", ...props }, ref) => (
  <SliderPrimitive.Root
    ref={ref}
    className={cn(ghostEffectsClass(effects),
      "relative flex w-full touch-none select-none items-center data-[orientation=vertical]:flex-col data-[orientation=vertical]:w-8 data-[orientation=vertical]:min-h-24",
      className
    )}
    {...props}
  >
    <SliderPrimitive.Track className="relative h-2 w-full grow overflow-hidden data-[orientation=vertical]:h-full data-[orientation=vertical]:w-2 rounded-full bg-[var(--gh-surface)]/50">
      <SliderPrimitive.Range className="absolute h-full data-[orientation=vertical]:h-auto data-[orientation=vertical]:w-full bg-[var(--gh-surface-hover)]" />
    </SliderPrimitive.Track>
    <SliderThumbs value={props.value} defaultValue={props.defaultValue} renderThumb={(index) => (
      <SliderPrimitive.Thumb key={index} className="block h-5 w-5 rounded-full border-2 border-[var(--gh-border)] bg-[var(--gh-surface)] ring-offset-background transition-colors arise-forced-focus focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 hover:bg-[var(--gh-surface-hover)]" />
    )} />
  </SliderPrimitive.Root>
))
Slider.displayName = SliderPrimitive.Root.displayName

export { Slider };
