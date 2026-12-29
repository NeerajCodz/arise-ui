import { shouldUseShapeFrame } from '../_shared/shape-frame';
import { cn } from '@/lib/utils';
import * as React from 'react';
import { TabsPrimitive } from '../_base/tabs';

const Tabs = TabsPrimitive.Root;

const TabsList = React.forwardRef<
  React.ComponentRef<typeof TabsPrimitive.List>,
  React.ComponentPropsWithoutRef<typeof TabsPrimitive.List>
>(({ className, ...props }, ref) => (
  <TabsPrimitive.List
    ref={ref}
    className={cn(
      'inline-flex h-12 items-center justify-center bg-[var(--ac-surface)] p-1 text-[var(--text-muted)]',
      shouldUseShapeFrame(props.style, props.asChild) ? 'cyber-shape-frame [--cyber-cut-tl:6px] [--cyber-cut-tr:6px] [--cyber-cut-br:6px] [--cyber-cut-bl:6px] [--cyber-border-width:1px] [--cyber-border-color:var(--ac-border)] [--cyber-focus-color:var(--ac-edge-light)] [--cyber-focus-width:3px]' : 'border border-[var(--ac-border)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ac-edge-light)]',
      className
    )}
    {...props}
  />
));
TabsList.displayName = TabsPrimitive.List.displayName;

const TabsTrigger = React.forwardRef<
  React.ComponentRef<typeof TabsPrimitive.Trigger>,
  React.ComponentPropsWithoutRef<typeof TabsPrimitive.Trigger>
>(({ className, ...props }, ref) => (
  <TabsPrimitive.Trigger
    ref={ref}
    className={cn(
      'inline-flex items-center justify-center whitespace-nowrap px-4 py-2 text-sm font-mono font-bold uppercase tracking-wider transition-all disabled:pointer-events-none disabled:opacity-50 data-[state=active]:bg-[var(--ac-accent)] data-[state=active]:text-[var(--ac-bg)] data-[state=active]:shadow-sm data-[state=active]:[--cyber-focus-color:var(--ac-bg)]',
      shouldUseShapeFrame(props.style, props.asChild) ? 'cyber-shape-frame [--cyber-cut-tl:4px] [--cyber-cut-tr:4px] [--cyber-cut-br:4px] [--cyber-cut-bl:4px] [--cyber-border-width:0px] [--cyber-border-color:var(--ac-border)] [--cyber-focus-color:var(--ac-edge-light)] [--cyber-focus-width:3px]' : 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ac-edge-light)]',
      className
    )}
    {...props}
  />
));
TabsTrigger.displayName = TabsPrimitive.Trigger.displayName;

const TabsContent = React.forwardRef<
  React.ComponentRef<typeof TabsPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof TabsPrimitive.Content>
>(({ className, ...props }, ref) => (
  <TabsPrimitive.Content
    ref={ref}
    className={cn(
      'mt-4 p-4 bg-[var(--ac-surface)]',
      shouldUseShapeFrame(props.style, props.asChild) ? 'cyber-shape-frame [--cyber-cut-tl:10px] [--cyber-cut-tr:10px] [--cyber-cut-br:10px] [--cyber-cut-bl:10px] [--cyber-border-width:1px] [--cyber-border-color:var(--ac-border)] [--cyber-focus-color:var(--ac-edge-light)] [--cyber-focus-width:3px]' : 'border border-[var(--ac-border)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ac-edge-light)]',
      className
    )}
    {...props}
  />
));
TabsContent.displayName = TabsPrimitive.Content.displayName;

export { Tabs,TabsContent,TabsList,TabsTrigger };
