import * as React from 'react';
import { TabsPrimitive } from '../_base/tabs';
import { cn } from '@/lib/utils';
import { tacticalHudEffectsClass, type TacticalHudEffects, bracketsStyle } from './_effects';

const Tabs = TabsPrimitive.Root;

type LeafPaint = {
  effects?: TacticalHudEffects;
  variant?: string;
  uiType?: string;
  visualType?: string;
  animated?: boolean;
};
type TriggerPaint = LeafPaint & { __ariseTacticalNativeTabsType?: boolean };
const opaqueVariants = new Set(['default', 'primary', 'secondary', 'accent', 'neutral', 'inverse', 'info', 'success', 'warning', 'destructive']);
const mirroredSurfaces = new Set(['primary', 'secondary', 'accent', 'neutral', 'inverse']);
const pairedSurface = 'text-[color:var(--df-accent-foreground,var(--th-text))]';
const authoredSurface = 'text-[color:var(--th-text)]';
const surfaceInk = (variant = 'default') => mirroredSurfaces.has(variant) ? pairedSurface : authoredSurface;

function stockPaint(props: LeafPaint & {
  asChild?: boolean;
  dangerouslySetInnerHTML?: unknown;
  forceMount?: boolean;
}, className?: string, style?: React.CSSProperties, nativeType = false) {
  return opaqueVariants.has(props.variant ?? 'default') &&
    (nativeType || ((props.uiType == null || props.uiType === 'default') &&
      (props.visualType == null || props.visualType === 'default'))) &&
    !props.asChild && props.dangerouslySetInnerHTML == null &&
    !props.forceMount && !className && !style;
}

const focusPaint = 'focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-[-3px] focus-visible:outline-current forced-colors:focus-visible:outline-[Highlight]';
const rail = 'relative after:pointer-events-none after:absolute after:bottom-[5px] after:left-1/2 after:h-[2px] after:w-5 after:-translate-x-1/2 after:bg-current after:scale-x-50 after:opacity-0 data-[state=active]:after:scale-x-100 data-[state=active]:after:opacity-100 forced-colors:after:[forced-color-adjust:none] forced-colors:after:bg-[CanvasText]';
const railMotion = 'after:transition-[scale] after:duration-150 motion-reduce:after:transition-none forced-colors:after:transition-none';

const TabsList = React.forwardRef<
  React.ComponentRef<typeof TabsPrimitive.List>,
  React.ComponentPropsWithoutRef<typeof TabsPrimitive.List> & LeafPaint
>(({ className, effects = 'on', style, ...props }, ref) => {
  const stock = stockPaint(props, className, style);
  return (
    <TabsPrimitive.List
      ref={ref}
      className={cn(tacticalHudEffectsClass(effects),
        'inline-flex h-12 items-center justify-center bg-[var(--th-surface)] p-1',
        stock ? surfaceInk(props.variant) : 'text-[var(--th-muted)]',
        className
      )}
      style={{ ...bracketsStyle, ...style }}
      {...props}
    />
  );
});
TabsList.displayName = TabsPrimitive.List.displayName;

const TabsTrigger = React.forwardRef<
  React.ComponentRef<typeof TabsPrimitive.Trigger>,
  React.ComponentPropsWithoutRef<typeof TabsPrimitive.Trigger> & TriggerPaint
>(({ className, effects = 'on', __ariseTacticalNativeTabsType, ...props }, ref) => {
  const nativeAlias = __ariseTacticalNativeTabsType === true &&
    (props.type === 'button' || props.type === 'submit' || props.type === 'reset') &&
    props.uiType === props.type && props.visualType === props.type;
  const stock = stockPaint(props, className, props.style, nativeAlias);
  if (!stock) {
    return (
      <TabsPrimitive.Trigger
        ref={ref}
        className={cn(tacticalHudEffectsClass(effects),
          'inline-flex items-center justify-center whitespace-nowrap px-4 py-2 text-sm font-sans font-bold uppercase tracking-wider ring-offset-[var(--th-bg)] transition-all arise-forced-focus focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--th-primary)] focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 data-[state=active]:bg-[var(--th-primary)] data-[state=active]:text-[var(--th-bg)] data-[state=active]:shadow-sm ',
          className
        )}
        style={{ ...bracketsStyle, '--corner': '2px', '--width': '1px', '--pip': '0px' } as React.CSSProperties}
        {...props}
      />
    );
  }
  // The handler forwards an undefined style even when the caller owns none.
  // Do not let that erase the authored bracket geometry on this stock host.
  const { animated, style: _style, ...native } = props;
  return (
    <TabsPrimitive.Trigger
      ref={ref}
      data-tactical-tabs-trigger=""
      className={cn(tacticalHudEffectsClass(effects),
        'inline-flex items-center justify-center whitespace-nowrap px-4 py-2 text-sm font-sans font-bold uppercase tracking-wider disabled:pointer-events-none disabled:opacity-50 data-[state=active]:bg-[var(--th-primary)] data-[state=active]:shadow-sm',
        surfaceInk(props.variant), 'data-[state=active]:text-[color:var(--df-accent-foreground,var(--th-bg))]',
        focusPaint, rail, effects !== 'off' && animated !== false && railMotion
      )}
      style={{ ...bracketsStyle, '--corner': '2px', '--width': '1px', '--pip': '0px' } as React.CSSProperties}
      {...native}
    />
  );
});
TabsTrigger.displayName = TabsPrimitive.Trigger.displayName;

const TabsContent = React.forwardRef<
  React.ComponentRef<typeof TabsPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof TabsPrimitive.Content> & LeafPaint
>(({ className, effects = 'on', style, ...props }, ref) => {
  const stock = stockPaint(props, className, style);
  return (
    <TabsPrimitive.Content
      ref={ref}
      className={cn(tacticalHudEffectsClass(effects),
        'mt-4 ring-offset-[var(--th-bg)] arise-forced-focus focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--th-primary)] focus-visible:ring-offset-2 p-4 bg-[var(--th-surface)] ',
        stock && surfaceInk(props.variant),
        className
      )}
      style={{ ...bracketsStyle, ...style }}
      {...props}
    />
  );
});
TabsContent.displayName = TabsPrimitive.Content.displayName;

export { Tabs, TabsList, TabsTrigger, TabsContent };
