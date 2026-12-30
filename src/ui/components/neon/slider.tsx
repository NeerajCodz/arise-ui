import { SliderThumbs } from '../_shared/slider-thumbs';
import * as React from 'react';
import { SliderPrimitive } from '../_base/slider';
import { cn } from '@/lib/utils';
import { getNeonGlow, type NeonEffects } from './_effects';

const Slider = React.forwardRef<
  React.ElementRef<typeof SliderPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof SliderPrimitive.Root> & { effects?: NeonEffects }
>(({ className, effects = true, ...props }, ref) => (
  <SliderPrimitive.Root
    ref={ref}
    className={cn(
      'relative flex w-full touch-none select-none items-center data-[orientation=vertical]:flex-col data-[orientation=vertical]:w-8 data-[orientation=vertical]:min-h-24',
      className
    )}
    {...props}
  >
    <SliderPrimitive.Track className={cn(
      "relative h-1.5 w-full grow overflow-hidden data-[orientation=vertical]:h-full data-[orientation=vertical]:w-1.5 rounded-full bg-[var(--ne-primary)]/20",
      getNeonGlow(effects)
    )}>
      <SliderPrimitive.Range className={cn(
        "absolute h-full data-[orientation=vertical]:h-auto data-[orientation=vertical]:w-full bg-[var(--ne-primary)]",
        getNeonGlow(effects)
      )} />
    </SliderPrimitive.Track>
    <SliderThumbs value={props.value} defaultValue={props.defaultValue} renderThumb={(index) => (
      <SliderPrimitive.Thumb key={index} className={cn(
        "block h-5 w-5 rounded-full border-2 border-[var(--ne-primary)] bg-[var(--ne-bg)] ring-offset-background transition-colors arise-forced-focus focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 hover:bg-[var(--ne-primary)]",
        getNeonGlow(effects)
      )} />
    )} />
  </SliderPrimitive.Root>
));
Slider.displayName = SliderPrimitive.Root.displayName;

export { Slider };
