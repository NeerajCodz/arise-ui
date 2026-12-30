import * as React from 'react';
import { isNeonEffectEnabled, type NeonEffects } from './_effects';
import { TabsPrimitive } from '../_base/tabs';
import { cn } from '@/lib/utils';
import { preserveNeonChoiceCallerInk } from './_choice-ink';

const Tabs = TabsPrimitive.Root;

const TabsList = React.forwardRef<
  React.ElementRef<typeof TabsPrimitive.List>,
  React.ComponentPropsWithoutRef<typeof TabsPrimitive.List>
>(({ className, ...props }, ref) => (
  <TabsPrimitive.List
    ref={ref}
    className={cn(
      'inline-flex h-10 items-center justify-center rounded-none bg-[var(--ne-bg)] p-1 [:where(&)]:text-[var(--ne-choice-surface-foreground)] border-b-2 border-[var(--ne-primary)]',
      className
    )}
    {...props}
  />
));
TabsList.displayName = TabsPrimitive.List.displayName;

const TabsTrigger = React.forwardRef<
  React.ElementRef<typeof TabsPrimitive.Trigger>,
  React.ComponentPropsWithoutRef<typeof TabsPrimitive.Trigger> & { effects?: NeonEffects }
>(({ className, effects = true, ...props }, ref) => (
  <TabsPrimitive.Trigger
    ref={ref}
    className={cn(
      preserveNeonChoiceCallerInk('inline-flex items-center justify-center whitespace-nowrap px-3 py-1.5 text-sm font-medium ring-offset-background transition-all arise-forced-focus focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 data-[state=active]:bg-[var(--ne-primary)] data-[state=active]:text-[var(--ne-choice-selected-foreground)] data-[state=active]:shadow-sm font-display uppercase tracking-widest', className, props.asChild ? props.children : undefined),
      // A selected-only currentColor underline remains visible even when the
      // variant has identical opaque list and selected fills. No extra layout.
      'data-[state=active]:[:where(&)]:underline data-[state=active]:[:where(&)]:decoration-2 data-[state=active]:[:where(&)]:decoration-current data-[state=active]:[:where(&)]:underline-offset-4',
      isNeonEffectEnabled(effects) && 'data-[state=active]:shadow-[0_0_10px_var(--ne-primary)]',
      className
    )}
    {...props}
  />
));
TabsTrigger.displayName = TabsPrimitive.Trigger.displayName;

const TabsContent = React.forwardRef<
  React.ElementRef<typeof TabsPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof TabsPrimitive.Content>
>(({ className, ...props }, ref) => (
  <TabsPrimitive.Content
    ref={ref}
    className={cn(
      'mt-2 ring-offset-background arise-forced-focus focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 font-body',
      className
    )}
    {...props}
  />
));
TabsContent.displayName = TabsPrimitive.Content.displayName;

export { Tabs, TabsList, TabsTrigger, TabsContent };
