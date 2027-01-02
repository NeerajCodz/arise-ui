import { SliderThumbs } from '../_shared/slider-thumbs';
import * as React from 'react';
import { SliderPrimitive } from '../_base/slider';
import { cn } from '@/lib/utils';

type PillSliderProps = React.ComponentPropsWithoutRef<typeof SliderPrimitive.Root> & {
  variant?: string;
  visualType?: string;
  uiType?: string;
};

// These five bundled opaque palettes mirror their accent into both the
// track and thumb surface. Use the existing paired accent ink only there;
// the destructive stock red range needs its already-qualified text role.
const pairedRanges = new Set(['primary', 'secondary', 'accent', 'neutral', 'inverse']);
const stockRangePaint = (variant?: string) =>
  pairedRanges.has(variant ?? '') ? 'bg-[color:var(--df-accent-foreground,var(--ac-accent))]'
    : variant === 'destructive' ? 'bg-[color:var(--ac-text,var(--ac-accent))]'
    : 'bg-[var(--ac-accent)]';

const rootLayout = 'relative flex w-full touch-none select-none items-center data-[orientation=vertical]:flex-col data-[orientation=vertical]:w-8 data-[orientation=vertical]:min-h-24';
const stockRootLayout = '[:where(&)]:relative [:where(&)]:flex [:where(&)]:touch-none [:where(&)]:select-none [:where(&)]:items-center [:where(&[data-orientation=horizontal])]:w-full [:where(&[data-orientation=vertical])]:flex-col [:where(&[data-orientation=vertical])]:w-8 [:where(&[data-orientation=vertical])]:min-h-24';

const Slider = React.forwardRef<
  React.ComponentRef<typeof SliderPrimitive.Root>,
  PillSliderProps
>(({ className, ...props }, ref) => {
  const stock = (props.visualType ?? props.uiType ?? 'default') === 'default';
  return (
    <SliderPrimitive.Root
      ref={ref}
      className={cn(
        stock ? stockRootLayout : rootLayout,
        className
      )}
      {...props}
    >
      {props.asChild ? props.children : <>
        <SliderPrimitive.Track
          data-pill-slider-track={stock ? '' : undefined}
          className={cn(
            'relative h-2 w-full grow overflow-hidden data-[orientation=vertical]:h-full data-[orientation=vertical]:w-2 bg-[var(--ac-bg)] rounded-full border',
            stock
              ? 'border-[color:var(--df-ring,var(--ac-border))] forced-colors:[background-color:ButtonFace] forced-colors:[border-color:ButtonText] forced-colors:[forced-color-adjust:none]'
              : 'border-[var(--ac-border)]'
          )}
        >
          <SliderPrimitive.Range data-pill-slider-range={stock ? '' : undefined} className={cn(
            'absolute h-full data-[orientation=vertical]:h-auto data-[orientation=vertical]:w-full',
            stock
              ? cn(stockRangePaint(props.variant), 'forced-colors:[background-color:ButtonText] forced-colors:[forced-color-adjust:none]')
              : 'bg-[var(--ac-accent)]'
          )} />
        </SliderPrimitive.Track>
        <SliderThumbs value={props.value} defaultValue={props.defaultValue} renderThumb={(index) => (
          <SliderPrimitive.Thumb key={index}
            className={stock
              ? cn('block h-5 w-5 rounded-full border-2 border-[color:var(--df-ring,var(--ac-accent))] transition-colors focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--df-ring,var(--ac-accent))] disabled:pointer-events-none disabled:opacity-50 motion-reduce:transition-none forced-colors:transition-none forced-colors:[background-color:ButtonFace] forced-colors:[border-color:ButtonText] forced-colors:focus-visible:[outline-color:Highlight] forced-colors:[forced-color-adjust:none]',
                // The Primary surface is identical to its rail, so its round pad also needs the existing paired ink.
                props.variant === 'primary' ? 'bg-[color:var(--df-accent-foreground,var(--ac-surface))]' : 'bg-[var(--ac-surface)]')
              : 'block h-5 w-5 rounded-full border-2 border-[var(--ac-accent)] bg-[var(--ac-surface)] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ac-accent)] disabled:pointer-events-none disabled:opacity-50'}
          />
        )} />
      </>}
    </SliderPrimitive.Root>
  );
});
Slider.displayName = SliderPrimitive.Root.displayName;

export { Slider };
