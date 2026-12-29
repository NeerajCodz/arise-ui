import { getSliderThumbCount } from '../_shared/slider-values';
import * as React from 'react';
import { SliderPrimitive } from '../_base/slider';
import { cn } from '@/lib/utils';

const AC_CLIP_PATH = 'polygon(var(--corner) 0%, calc(100% - var(--corner)) 0%, 100% var(--corner), 100% calc(100% - var(--corner)), calc(100% - var(--corner)) 100%, var(--corner) 100%, 0% calc(100% - var(--corner)), 0% var(--corner))';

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
      className="relative h-2 w-full grow overflow-hidden data-[orientation=vertical]:h-full data-[orientation=vertical]:w-2 bg-[var(--ac-bg)] border border-[var(--ac-border)] [--corner:2px]"
      style={{ clipPath: AC_CLIP_PATH } as React.CSSProperties}
    >
      <SliderPrimitive.Range className="absolute h-full data-[orientation=vertical]:h-auto data-[orientation=vertical]:w-full bg-[var(--ac-accent)]" />
    </SliderPrimitive.Track>
    {Array.from({ length: getSliderThumbCount(props) }, (_, index) => (
      <SliderPrimitive.Thumb key={index}
        className="block h-5 w-5 border-2 border-[var(--ac-accent)] bg-[var(--ac-surface)] ring-offset-[var(--ac-bg)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ac-accent)] focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 [--corner:2px]"
        style={{ clipPath: AC_CLIP_PATH } as React.CSSProperties}
      />
    ))}
  </SliderPrimitive.Root>
));
Slider.displayName = SliderPrimitive.Root.displayName;

export { Slider };
