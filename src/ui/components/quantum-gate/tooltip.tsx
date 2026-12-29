import { overlayFrame } from '../_shared/overlay-frame';
import * as React from 'react';
import { TooltipPrimitive } from '../_base/tooltip';
import { cn } from '@/lib/utils';
import { quantumGateEffectsClass, type QuantumGateEffects } from './_effects';

const TooltipProvider = TooltipPrimitive.Provider;

const Tooltip = TooltipPrimitive.Root;

const TooltipTrigger = TooltipPrimitive.Trigger;


const TooltipContent = React.forwardRef<
  React.ComponentRef<typeof TooltipPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof TooltipPrimitive.Content> & { effects?: QuantumGateEffects }
>(({ className, effects = 'on', sideOffset = 4, ...props }, ref) => (
  <TooltipPrimitive.Content
    ref={ref}
    sideOffset={sideOffset}
    className={cn(quantumGateEffectsClass(effects), 
      overlayFrame(props, className, '[--cyber-border-color:color-mix(in_srgb,var(--qg-border,var(--color-border))_40%,var(--qg-text,var(--color-foreground)))]', 1, 'cyber-shape-frame'),
      '[--cyber-cut-tl:var(--fold)] [--cyber-cut-tr:0px] [--cyber-cut-br:var(--fold)] [--cyber-cut-bl:0px] [--fold:8px] z-50 overflow-hidden bg-(--qg-surface) px-3 py-1.5 text-xs text-(--text-primary) shadow-md animate-in fade-in-0 zoom-in-95 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 font-sans motion-reduce:animate-none',
      className
    )}
    {...props}
  />
));
TooltipContent.displayName = TooltipPrimitive.Content.displayName;

export { Tooltip, TooltipTrigger, TooltipContent, TooltipProvider };
