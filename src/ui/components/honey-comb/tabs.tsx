"use client"

import { shouldUseShapeFrame } from '../_shared/shape-frame';
import * as React from "react";
import { TabsPrimitive } from '../_base/tabs';
import { cn } from "@/lib/utils";

const Tabs = TabsPrimitive.Root

const TabsList = React.forwardRef<
  React.ComponentRef<typeof TabsPrimitive.List>,
  React.ComponentPropsWithoutRef<typeof TabsPrimitive.List>
>(({ className, style, ...props }, ref) => (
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
))
TabsList.displayName = TabsPrimitive.List.displayName

const TabsTrigger = React.forwardRef<
  React.ComponentRef<typeof TabsPrimitive.Trigger>,
  React.ComponentPropsWithoutRef<typeof TabsPrimitive.Trigger>
>(({ className, style, ...props }, ref) => (
  <TabsPrimitive.Trigger
    ref={ref}
    className={cn(
      "inline-flex items-center justify-center whitespace-nowrap px-3 py-1.5 text-sm font-medium transition-all disabled:pointer-events-none disabled:opacity-50 data-[state=active]:bg-[var(--hc-accent)] data-[state=active]:text-black data-[state=active]:shadow-sm font-display uppercase tracking-wider text-[var(--hc-text-secondary)] hover:text-[var(--hc-accent)] data-[state=active]:[--cyber-focus-color:var(--hc-bg)]",
      shouldUseShapeFrame(style, props.asChild) ? 'cyber-shape-frame [--cyber-cut-tl:5px] [--cyber-cut-tr:0px] [--cyber-cut-br:5px] [--cyber-cut-bl:0px] [--cyber-border-width:0px] [--cyber-border-color:var(--hc-border)] [--cyber-focus-color:var(--hc-accent-bright)] [--cyber-focus-width:3px]' : 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--hc-accent-bright)]',
      className
    )}
    style={style}
    {...props}
  />
))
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
