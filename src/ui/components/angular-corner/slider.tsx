import { SliderThumbs } from '../_shared/slider-thumbs';
import { cn } from '@/lib/utils';
import * as React from 'react';
import { SliderPrimitive } from '../_base/slider';

const Slider = React.forwardRef<
  React.ComponentRef<typeof SliderPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof SliderPrimitive.Root>
>(({ className, ...props }, ref) => (
  <SliderPrimitive.Root
    ref={ref}
    className={cn(
      'relative flex w-full touch-none select-none items-center data-[orientation=vertical]:flex-col data-[orientation=vertical]:w-8 data-[orientation=vertical]:min-h-24',
      className
    )}
    {...props}
  >
    <SliderPrimitive.Track
      className="relative h-2 w-full grow overflow-hidden data-[orientation=vertical]:h-full data-[orientation=vertical]:w-2 bg-[var(--ac-bg)] cyber-shape-frame-after [--cyber-cut-tl:2px] [--cyber-cut-tr:2px] [--cyber-cut-br:2px] [--cyber-cut-bl:2px] [--cyber-border-width:1px] [--cyber-border-color:var(--ac-border)]"
    >
      <SliderPrimitive.Range className="absolute h-full data-[orientation=vertical]:h-auto data-[orientation=vertical]:w-full bg-[var(--ac-accent)]" />
    </SliderPrimitive.Track>
    <SliderThumbs value={props.value} defaultValue={props.defaultValue} renderThumb={(index) => (
      <SliderPrimitive.Thumb key={index}
        className="block h-5 w-5 cyber-shape-frame [--cyber-cut-tl:2px] [--cyber-cut-tr:2px] [--cyber-cut-br:2px] [--cyber-cut-bl:2px] [--cyber-border-width:2px] [--cyber-border-color:var(--ac-accent)] [--cyber-focus-color:var(--ac-edge-light)] [--cyber-focus-width:3px] bg-[var(--ac-surface)] transition-colors disabled:pointer-events-none disabled:opacity-50"
      />
    )} />
  </SliderPrimitive.Root>
));
Slider.displayName = SliderPrimitive.Root.displayName;

export { Slider };
