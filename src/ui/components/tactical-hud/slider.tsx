import { SliderThumbs } from '../_shared/slider-thumbs';
import * as React from 'react';
import { SliderPrimitive } from '../_base/slider';
import { cn } from '@/lib/utils';
import { tacticalHudEffectsClass, type TacticalHudEffects, bracketsStyle, getBracketsStyle } from './_effects';

type TacticalSliderProps = React.ComponentPropsWithoutRef<typeof SliderPrimitive.Root> & {
  effects?: TacticalHudEffects;
  variant?: string;
  uiType?: string;
  visualType?: string;
  type?: string;
};

const opaqueVariants = new Set(['default','primary','secondary','accent','neutral','inverse','success','warning','destructive','info']);
const weakRangeVariants = new Set(['default','primary','secondary','accent','neutral','inverse']);
const paintTokens = ['--th-bg','--th-surface','--th-primary','--th-text','--th-bracket','--th-pip','--df-accent-foreground','--df-ring'];

function ownsNativePaint(className: string | undefined, style: React.CSSProperties | undefined) {
  if (paintTokens.some(token => Object.prototype.hasOwnProperty.call(style ?? {}, token))) return true;
  return (className ?? '').split(/\s+/).some(utility => paintTokens.some(token => {
    const index = utility.indexOf(`[${token}:`);
    if (index < 0) return false;
    // The root and painted span descendants can both own these cascading
    // roles. Only known pseudo-only and hidden-input-only targets are not
    // native paint ownership; keep other/unknown selectors conservative.
    const prefix = utility.slice(0, index).replace(/!$/, '');
    return !/(?:^|:)(?:before|after|\[&_input\]|\[&>input\]):$/.test(prefix);
  }));
}

const trackClass = 'relative h-2 w-full grow overflow-hidden data-[orientation=vertical]:h-full data-[orientation=vertical]:w-2 bg-[var(--th-bg)]/50';
const rangeClass = 'absolute h-full data-[orientation=vertical]:h-auto data-[orientation=vertical]:w-full';
const legacyThumb = 'block h-5 w-5 bg-[var(--th-surface)] ring-offset-[var(--th-bg)] transition-colors arise-forced-focus focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--th-primary)] focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 ';
const stockThumb = 'block h-5 w-5 bg-[var(--th-surface)] transition-colors focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--df-ring)] disabled:pointer-events-none disabled:opacity-50 motion-reduce:transition-none forced-colors:transition-none forced-colors:border-2 forced-colors:border-[ButtonText] forced-colors:bg-[ButtonFace] forced-colors:focus-visible:outline-[Highlight]';

const Slider = React.forwardRef<React.ComponentRef<typeof SliderPrimitive.Root>, TacticalSliderProps>(
  ({ className, effects = 'on', style, asChild, children, ...props }, ref) => {
    const callerOwns = asChild || props.dangerouslySetInnerHTML != null;
    if (callerOwns) return <SliderPrimitive.Root ref={ref} className={className} style={{ ...style }} asChild={asChild} {...props}>{children}</SliderPrimitive.Root>;
    const variant = props.variant ?? 'default';
    const stock = (props.visualType ?? props.uiType ?? props.type ?? 'default') === 'default' &&
      opaqueVariants.has(variant) && (effects === 'on' || effects === 'off') && !ownsNativePaint(className, style);
    // These original local dimensions were previously declared as CSS
    // variables on a helper with fixed 15px/2px/4px literals. Generate the
    // authored smaller layers directly, retaining the same L-bracket assets.
    const trackStyle = stock ? {
      ...getBracketsStyle('2px', '1px', '4px'), '--corner': '2px', '--width': '1px',
      ...(variant === 'inverse' ? { '--th-bracket': 'var(--th-text)' } : {}),
      ...(variant === 'primary' || variant === 'inverse' ? { '--th-pip': 'var(--th-text)' } : {}),
    } : { ...bracketsStyle, '--corner': '2px', '--width': '1px' };
    const thumbStyle = stock ? {
      ...getBracketsStyle('4px', '2px', '0px'), '--corner': '4px', '--width': '2px', '--pip': '0px',
      ...(variant === 'primary' || variant === 'inverse' ? { '--th-bracket': 'var(--df-accent-foreground)' } : {}),
    } : { ...bracketsStyle, '--corner': '4px', '--width': '2px', '--pip': '0px' };
    return (
      <SliderPrimitive.Root
        ref={ref}
        className={cn(tacticalHudEffectsClass(effects),
          'relative flex w-full touch-none select-none items-center data-[orientation=vertical]:flex-col data-[orientation=vertical]:w-8 data-[orientation=vertical]:min-h-24',
          className
        )}
        style={{ ...style }}
        asChild={asChild}
        {...props}
      >
        <SliderPrimitive.Track
          className={cn(trackClass, stock && 'forced-colors:bg-[ButtonFace] forced-colors:outline-solid forced-colors:outline-1 forced-colors:outline-offset-[-1px] forced-colors:outline-[ButtonText]')}
          style={trackStyle as React.CSSProperties}
        >
          <SliderPrimitive.Range className={cn(rangeClass,
            stock && weakRangeVariants.has(variant) ? 'bg-[var(--th-text)]' : 'bg-[var(--th-primary)]',
            stock && 'forced-colors:bg-[Highlight] forced-colors:[forced-color-adjust:none]'
          )} />
        </SliderPrimitive.Track>
        <SliderThumbs value={props.value} defaultValue={props.defaultValue} renderThumb={(index) => (
          <SliderPrimitive.Thumb key={index}
            className={stock ? stockThumb : legacyThumb}
            style={thumbStyle as React.CSSProperties}
          />
        )} />
      </SliderPrimitive.Root>
    );
  }
);
Slider.displayName = SliderPrimitive.Root.displayName;

export { Slider };
