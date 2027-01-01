import * as React from 'react';
import { TooltipPrimitive } from '../_base/tooltip';
import { cn } from '@/lib/utils';
import { twMerge } from 'tailwind-merge';
import { getNeonGlow, isNeonEffectEnabled, type NeonEffects } from './_effects';

const TooltipProvider = TooltipPrimitive.Provider;
const Tooltip = TooltipPrimitive.Root;
const TooltipTrigger = TooltipPrimitive.Trigger;

type TooltipContentProps = React.ComponentPropsWithoutRef<typeof TooltipPrimitive.Content> & {
  effects?: NeonEffects;
  visualType?: string;
};

const tube = 'z-50 overflow-hidden px-3 py-1.5 text-sm font-display uppercase tracking-widest [:where(&)]:rounded-none [:where(&)]:border-2 [:where(&)]:border-[var(--df-ring,var(--ne-primary))] [:where(&)]:bg-[var(--ne-bg)] [:where(&)]:text-[color:var(--ne-choice-surface-foreground,var(--ne-text-primary))] forced-colors:bg-[Canvas] forced-colors:border-[CanvasText] forced-colors:text-[CanvasText]';
const entry = 'motion-safe:[@media(forced-colors:none)]:transition-opacity motion-safe:[@media(forced-colors:none)]:duration-150 motion-safe:[@media(forced-colors:none)]:starting:opacity-0';

function callerOwnsEntry(className?: string, style?: React.CSSProperties) {
  return /\b(?:opacity|transition|animation|animate|duration|delay|ease|starting)(?:[-:])/.test(className ?? '')
    || Object.keys(style ?? {}).some(key=>key==='opacity'||key.startsWith('transition')||key.startsWith('animation'));
}

function stockClassName(generated: string, caller?: string) {
  const retained = new Set(twMerge(generated, caller).split(/\s+/));
  return cn(generated.split(/\s+/).filter(utility=>retained.has(utility)).join(' '), caller);
}

const TooltipContent = React.forwardRef<React.ComponentRef<typeof TooltipPrimitive.Content>, TooltipContentProps>(
  ({ className, sideOffset = 4, effects = true, asChild, visualType, style, ...props }, ref) => {
    const { version: _version, variant: _variant, size: _size, uiType, ...native } = props as typeof props & {
      version?: string;
      variant?: string;
      size?: string;
      uiType?: string;
    };
    const stock = !asChild && (visualType ?? uiType) !== 'unstyled';
    const glow = getNeonGlow(effects);
    const ownEntry = stock && isNeonEffectEnabled(effects) && !callerOwnsEntry(className, style);
    return (
      <TooltipPrimitive.Content
        {...native}
        ref={ref}
        sideOffset={sideOffset}
        asChild={asChild}
        style={style}
        className={stock ? stockClassName(cn(tube, glow, glow && 'forced-colors:shadow-none', ownEntry && entry), className) : className}
      />
    );
  }
);
TooltipContent.displayName = TooltipPrimitive.Content.displayName;

export { Tooltip, TooltipTrigger, TooltipContent, TooltipProvider };
