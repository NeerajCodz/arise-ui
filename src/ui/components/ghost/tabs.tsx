import { cn } from "@/lib/utils";
import * as React from "react";
import { TabsPrimitive } from '../_base/tabs';
import { ghostEffectsClass, type GhostEffects } from "./_effects";

const TabsEffectsContext = React.createContext<GhostEffects>("on");
type EffectsProps = { effects?: GhostEffects };

const Tabs = React.forwardRef<
  React.ComponentRef<typeof TabsPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof TabsPrimitive.Root> & EffectsProps
>(({ effects, ...props }, ref) => (
  <TabsEffectsContext.Provider value={effects ?? "on"}>
    <TabsPrimitive.Root ref={ref} {...props} />
  </TabsEffectsContext.Provider>
));
Tabs.displayName = TabsPrimitive.Root.displayName;

// Keep Ghost's existing visual branches. Only the transition generated here
// belongs to Tabs, and that motion must yield to native user preferences.
const listVisuals = (effects: GhostEffects) => ghostEffectsClass(effects).split(" ").filter(
  token => token !== "transition-all" && token !== "duration-150" && token !== "ease-[cubic-bezier(0.4,0,0.2,1)]"
).join(" ");
const listMotion = "[@media(prefers-reduced-motion:no-preference)_and_(forced-colors:none)]:[:where(&)]:transition-[background-color,border-color] [@media(prefers-reduced-motion:no-preference)_and_(forced-colors:none)]:[:where(&)]:duration-150 [@media(prefers-reduced-motion:no-preference)_and_(forced-colors:none)]:[:where(&)]:ease-[cubic-bezier(0.4,0,0.2,1)]";
const triggerMotion = "[@media(prefers-reduced-motion:no-preference)_and_(forced-colors:none)]:[:where(&)]:transition-[color,background-color,box-shadow]";

const TabsList = React.forwardRef<
  React.ComponentRef<typeof TabsPrimitive.List>,
  React.ComponentPropsWithoutRef<typeof TabsPrimitive.List> & EffectsProps
>(({ className, effects, ...props }, ref) => {
  const inherited = React.useContext(TabsEffectsContext);
  const resolved = effects ?? inherited;
  return (
    <TabsPrimitive.List
      ref={ref}
      className={cn(listVisuals(effects ?? "on"), resolved !== "off" && listMotion,
        "inline-flex h-10 items-center justify-center rounded-sm bg-transparent p-1 text-muted-foreground",
        className
      )}
      {...props}
    />
  );
});
TabsList.displayName = TabsPrimitive.List.displayName

const TabsTrigger = React.forwardRef<
  React.ComponentRef<typeof TabsPrimitive.Trigger>,
  React.ComponentPropsWithoutRef<typeof TabsPrimitive.Trigger> & EffectsProps
>(({ className, effects, ...props }, ref) => {
  const inherited = React.useContext(TabsEffectsContext);
  const resolved = effects ?? inherited;
  return (
    <TabsPrimitive.Trigger
      ref={ref}
      className={cn(
        "inline-flex items-center justify-center whitespace-nowrap rounded-sm px-3 py-1.5 text-sm font-medium ring-offset-background arise-forced-focus focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 data-[state=active]:bg-[var(--gh-surface-hover)] data-[state=active]:text-[var(--gh-text-hover)] data-[state=active]:shadow-sm hover:text-[var(--gh-text-hover)]",
        resolved !== "off" && triggerMotion,
        className
      )}
      {...props}
    />
  );
});
TabsTrigger.displayName = TabsPrimitive.Trigger.displayName

const TabsContent = React.forwardRef<
  React.ComponentRef<typeof TabsPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof TabsPrimitive.Content> & EffectsProps
>(({ className, effects: _effects, ...props }, ref) => (
  <TabsPrimitive.Content
    ref={ref}
    className={cn(
      "mt-2 ring-offset-background arise-forced-focus focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
      className
    )}
    {...props}
  />
))
TabsContent.displayName = TabsPrimitive.Content.displayName

export { Tabs,TabsContent,TabsList,TabsTrigger };
