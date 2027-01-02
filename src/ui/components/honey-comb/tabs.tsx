"use client"

import { shouldUseShapeFrame } from '../_shared/shape-frame';
import * as React from "react";
import { TabsPrimitive } from '../_base/tabs';
import { isNativeButtonType } from '../_base/button-native-type';
import { cn } from "@/lib/utils";

const HoneyTabPaint = React.createContext(true);

const Tabs = React.forwardRef<
  React.ComponentRef<typeof TabsPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof TabsPrimitive.Root> & { variant?: string }
>((props, ref) => {
  const parent = React.useContext(HoneyTabPaint);
  const stock = parent && !props.asChild && props.dangerouslySetInnerHTML == null &&
    (props.variant == null || opaqueTabVariants.includes(props.variant)) && allowsStockTabPaint(props.className, props.style);
  return <HoneyTabPaint.Provider value={stock}><TabsPrimitive.Root {...props} ref={ref} /></HoneyTabPaint.Provider>;
});
Tabs.displayName = TabsPrimitive.Root.displayName;

const TabsList = React.forwardRef<
  React.ComponentRef<typeof TabsPrimitive.List>,
  React.ComponentPropsWithoutRef<typeof TabsPrimitive.List>
>(({ className, style, ...props }, ref) => {
  const parent = React.useContext(HoneyTabPaint);
  const stock = parent && !props.asChild && props.dangerouslySetInnerHTML == null && allowsStockTabPaint(className, style);
  return (
    <HoneyTabPaint.Provider value={stock}>
      <TabsPrimitive.List
        ref={ref}
        className={cn(
          "inline-flex h-10 items-center justify-center bg-[var(--hc-bg)] p-1 text-muted-foreground",
          shouldUseShapeFrame(style, props.asChild) ? 'cyber-shape-frame [--cyber-cut-tl:10px] [--cyber-cut-tr:0px] [--cyber-cut-br:10px] [--cyber-cut-bl:0px] [--cyber-border-width:1px] [--cyber-border-color:var(--hc-border)] [--cyber-focus-color:var(--hc-accent-bright)] [--cyber-focus-width:3px]' : 'border border-[var(--hc-border)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--hc-accent-bright)]',
          className
        )}
        style={style}
        {...props}
      />
    </HoneyTabPaint.Provider>
  );
})
TabsList.displayName = TabsPrimitive.List.displayName

// Unknown utilities may own the clipped frame, its pseudo, a descendant's
// ink or a variant state. Only unambiguous layout utilities are stock-safe.
function allowsStockTabPaint(className?: string, style?: React.CSSProperties) {
  const layout = /^(?:(?:min-|max-)?[wh]-(?:full|auto|screen|fit|min|max|none|px|xs|sm|md|lg|xl|[2-7]xl|\d+(?:\.\d+)?|\d+\/\d+)|(?:m[trblxyse]?|p[trblxyse]?|gap(?:-[xy])?)-(?:auto|px|\d+(?:\.\d+)?)|flex-(?:1|auto|initial|none)|(?:grow|shrink)(?:-0)?|self-(?:auto|start|end|center|stretch))$/;
  const layoutStyle = /^(?:(?:min|max)?(?:Width|Height)|width|height|margin(?:Top|Right|Bottom|Left|Inline|Block|InlineStart|InlineEnd|BlockStart|BlockEnd)?|padding(?:Top|Right|Bottom|Left|Inline|Block|InlineStart|InlineEnd|BlockStart|BlockEnd)?|gap|rowGap|columnGap|flex(?:Grow|Shrink|Basis)?|alignSelf)$/;
  return (className ?? '').split(/\s+/).filter(Boolean).every(token => layout.test(token)) &&
    Object.keys(style ?? {}).every(key => layoutStyle.test(key));
}

const opaqueTabVariants = ['default', 'primary', 'secondary', 'accent', 'neutral', 'inverse', 'info', 'success', 'warning', 'destructive'];
type HoneyTriggerProps = React.ComponentPropsWithoutRef<typeof TabsPrimitive.Trigger> & {
  variant?: string;
  uiType?: string;
  visualType?: string;
  __ariseHoneyTabStockTrigger?: boolean;
};

const TabsTrigger = React.forwardRef<
  React.ComponentRef<typeof TabsPrimitive.Trigger>,
  HoneyTriggerProps
>(({ className, style, __ariseHoneyTabStockTrigger, ...props }, ref) => {
  const parent = React.useContext(HoneyTabPaint);
  const native = props.type === undefined || isNativeButtonType(props.type);
  const visual = __ariseHoneyTabStockTrigger ?? (props.uiType == null && props.visualType == null);
  const stock = parent && native && visual && !props.asChild && props.dangerouslySetInnerHTML == null &&
    (props.variant == null || opaqueTabVariants.includes(props.variant)) && allowsStockTabPaint(className, style);
  return (
    <TabsPrimitive.Trigger
      ref={ref}
      className={cn(
        "inline-flex items-center justify-center whitespace-nowrap px-3 py-1.5 text-sm font-medium transition-all disabled:pointer-events-none disabled:opacity-50 data-[state=active]:bg-[var(--hc-accent)]",
        stock ? "data-[state=active]:text-[var(--hc-tabs-selected-ink,#000000)]" : "data-[state=active]:text-black",
        "data-[state=active]:shadow-sm font-display uppercase tracking-wider",
        stock ? "text-[var(--hc-tabs-inactive-ink,var(--hc-text-secondary))] hover:text-[var(--hc-tabs-hover-ink,var(--hc-accent))] data-[state=active]:[--cyber-focus-color:var(--hc-tabs-active-focus,var(--hc-bg))]" : "text-[var(--hc-text-secondary)] hover:text-[var(--hc-accent)] data-[state=active]:[--cyber-focus-color:var(--hc-bg)]",
        shouldUseShapeFrame(style, props.asChild) ? cn(
          'cyber-shape-frame [--cyber-cut-tl:5px] [--cyber-cut-tr:0px] [--cyber-cut-br:5px] [--cyber-cut-bl:0px] [--cyber-border-width:0px] [--cyber-border-color:var(--hc-border)]',
          stock ? '[--cyber-focus-color:var(--hc-tabs-inactive-focus,var(--hc-accent-bright))]' : '[--cyber-focus-color:var(--hc-accent-bright)]',
          '[--cyber-focus-width:3px]',
          stock && 'data-[state=active]:[--cyber-border-width:var(--hc-tabs-selected-width,0px)] data-[state=active]:[--cyber-border-color:var(--hc-tabs-selected-frame,var(--hc-border))] forced-colors:data-[state=active]:[--cyber-border-width:var(--hc-tabs-selected-forced-width,1px)]'
        ) : 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--hc-accent-bright)]',
        className
      )}
      style={style}
      {...props}
    />
  )
})
TabsTrigger.displayName = TabsPrimitive.Trigger.displayName

const TabsContent = React.forwardRef<
  React.ComponentRef<typeof TabsPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof TabsPrimitive.Content>
>(({ className, ...props }, ref) => (
  <TabsPrimitive.Content
    ref={ref}
    className={cn(
      "mt-2 ring-offset-background arise-forced-focus focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 text-[var(--hc-text-primary)] font-body",
      className
    )}
    {...props}
  />
))
TabsContent.displayName = TabsPrimitive.Content.displayName

export { Tabs, TabsList, TabsTrigger, TabsContent }
