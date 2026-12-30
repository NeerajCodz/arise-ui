import * as React from 'react';
import { TabsPrimitive } from '../_base/tabs';
import { cn } from '@/lib/utils';
import { preserveSelectedIrisCallerInk } from './_selected-iris-ink';
import { handleQuantumTabListFocus } from './_tab-entry-focus';
import { quantumGateEffectsClass, type QuantumGateEffects } from './_effects';


const Tabs = TabsPrimitive.Root;

// Each default row is naturally 48px (36px trigger + 10px block padding +
// 2px border). No separate minimum may constrain a caller's chosen height,
// including responsive, state-driven, important and slotted host styles.
const TabsList = React.forwardRef<
  React.ComponentRef<typeof TabsPrimitive.List>,
  React.ComponentPropsWithoutRef<typeof TabsPrimitive.List> & { effects?: QuantumGateEffects }
>(({ className, effects = 'on', onFocus, ...props }, ref) => (
  <TabsPrimitive.List
    ref={ref}
    className={cn(quantumGateEffectsClass(effects), 
      'inline-flex [:where(&)]:h-auto [:where(&)]:min-w-0 [:where(&)]:max-w-full [:where(&)]:flex-wrap items-center justify-center bg-[var(--qg-surface)] [:where(&)]:px-1 [:where(&)]:py-[5px] text-[var(--text-muted)] border border-[var(--qg-border)] ',
      className
    )}
    style={{ } as React.CSSProperties}
    {...props}
    onFocus={event => handleQuantumTabListFocus(event, onFocus)}
  />
));
TabsList.displayName = TabsPrimitive.List.displayName;

const TabsTrigger = React.forwardRef<
  React.ComponentRef<typeof TabsPrimitive.Trigger>,
  React.ComponentPropsWithoutRef<typeof TabsPrimitive.Trigger> & { effects?: QuantumGateEffects }
>(({ className, effects = 'on', ...props }, ref) => (
  <TabsPrimitive.Trigger
    ref={ref}
    className={cn(quantumGateEffectsClass(effects), 
      preserveSelectedIrisCallerInk('inline-flex items-center justify-center [:where(&)]:min-w-0 [:where(&)]:max-w-full [:where(&)]:whitespace-normal [:where(&)]:wrap-anywhere [:where(&)]:text-center px-4 py-2 text-sm font-sans font-bold uppercase tracking-wider ring-offset-[var(--qg-bg)] transition-all arise-forced-focus focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--qg-iris-1)] focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 data-[state=active]:bg-[var(--qg-iris-1)] data-[state=active]:text-[var(--qg-iris-1-foreground)] data-[state=active]:shadow-sm ', className, props.asChild ? props.children : undefined),
      className
    )}
    style={{ } as React.CSSProperties}
    {...props}
  />
));
TabsTrigger.displayName = TabsPrimitive.Trigger.displayName;

const TabsContent = React.forwardRef<
  React.ComponentRef<typeof TabsPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof TabsPrimitive.Content> & { effects?: QuantumGateEffects }
>(({ className, effects = 'on', ...props }, ref) => (
  <TabsPrimitive.Content
    ref={ref}
    className={cn(quantumGateEffectsClass(effects), 
      'mt-4 ring-offset-[var(--qg-bg)] arise-forced-focus focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--qg-iris-1)] focus-visible:ring-offset-2 p-4 border border-[var(--qg-border)] bg-[var(--qg-surface)] ',
      className
    )}
    style={{ } as React.CSSProperties}
    {...props}
  />
));
TabsContent.displayName = TabsPrimitive.Content.displayName;

export { Tabs, TabsList, TabsTrigger, TabsContent };
