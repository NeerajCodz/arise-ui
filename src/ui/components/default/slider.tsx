import { SliderThumbs } from '../_shared/slider-thumbs';
import { cn } from '@/lib/utils';
import * as React from 'react';
import { SliderBase, SliderRangeBase, SliderThumbBase, SliderTrackBase, type SliderBaseProps } from '../_base/slider';

export const Slider = React.forwardRef<React.ComponentRef<typeof SliderBase>, SliderBaseProps>(
  ({ className, ...props }, ref) => (
    <SliderBase
      ref={ref}
      className={cn(
        'relative flex w-full touch-none select-none items-center data-[orientation=vertical]:flex-col data-[orientation=vertical]:w-8 data-[orientation=vertical]:min-h-24',
        className
      )}
      {...props}
    >
      <SliderTrackBase className='relative h-2 w-full grow overflow-hidden data-[orientation=vertical]:h-full data-[orientation=vertical]:w-2 rounded-full bg-[var(--df-secondary)]'>
        <SliderRangeBase className='absolute h-full data-[orientation=vertical]:h-auto data-[orientation=vertical]:w-full bg-[var(--df-accent)]' />
      </SliderTrackBase>
      <SliderThumbs value={props.value} defaultValue={props.defaultValue} renderThumb={(index) => (
        <SliderThumbBase key={index} className='block h-5 w-5 rounded-full border-2 border-[var(--df-accent)] bg-[var(--df-surface)] ring-offset-background transition-colors arise-forced-focus focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--df-ring)] focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50' />
      )} />
    </SliderBase>
  )
);
Slider.displayName = 'Slider';
