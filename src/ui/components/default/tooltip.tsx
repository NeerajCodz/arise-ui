import { cn } from '@/lib/utils';
import * as React from 'react';
import { TooltipArrowBase, TooltipBase, TooltipContentBase, TooltipProviderBase, TooltipTriggerBase } from '../_base/tooltip';
import { armDefaultTooltipEntry, canArmDefaultTooltipEntry, createDefaultTooltipOpenClaim, nextDefaultTooltipMotion } from './tooltip-motion';

type Effects = {effects?: string};
type NativeContent = React.ComponentRef<typeof TooltipContentBase>;
type Motion = {open:boolean;id:number;effects?:string;claim:(id:number)=>boolean};
const TooltipMotion = React.createContext<Motion>({open:false,id:0,claim:()=>false});

export function Tooltip({open, defaultOpen, onOpenChange, effects, ...props}: React.ComponentPropsWithoutRef<typeof TooltipBase> & Effects) {
  const [uncontrolled, setUncontrolled] = React.useState(defaultOpen ?? false);
  const current = open ?? uncontrolled;
  const [phase, setPhase] = React.useState({open:current,id:0});
  const [claim] = React.useState(createDefaultTooltipOpenClaim);
  if (current !== phase.open) setPhase(nextDefaultTooltipMotion(phase,current));

  function changed(next: boolean) {
    if (open === undefined) setUncontrolled(next);
    onOpenChange?.(next);
  }
  return (
    <TooltipMotion.Provider value={{...phase,effects,claim}}>
      <TooltipBase {...props} open={open} defaultOpen={defaultOpen} onOpenChange={changed}/>
    </TooltipMotion.Provider>
  );
}
Tooltip.displayName = 'Tooltip';
export const TooltipTrigger = TooltipTriggerBase;
export const TooltipProvider = TooltipProviderBase;

export const TooltipContent = React.forwardRef<NativeContent, React.ComponentPropsWithoutRef<typeof TooltipContentBase> & Effects>(
  ({ className, sideOffset = 4, effects, ...props }, ref) => {
    const phase = React.useContext(TooltipMotion);
    const [host, setHost] = React.useState<NativeContent | null>(null);
    const enabled = canArmDefaultTooltipEntry(effects ?? phase.effects, props.asChild, className);
    // Preserve native callback cleanup and the consumer's original ref target.
    const forwarded = React.useCallback((node:NativeContent | null) => {
      setHost(node);
      if (typeof ref !== 'function') {
        if (ref) ref.current = node;
        return;
      }
      const cleanup = (ref as React.RefCallback<NativeContent>)(node);
      if (typeof cleanup === 'function') return () => {
        setHost(current=>current===node?null:current);
        cleanup();
      };
    }, [ref]);

    React.useLayoutEffect(() => {
      if (!host?.isConnected || !phase.open || !phase.claim(phase.id)) return;
      const view = host.ownerDocument.defaultView;
      if (enabled && view?.matchMedia) return armDefaultTooltipEntry(host, view.matchMedia.bind(view));
    }, [host, phase.open, phase.id, phase.claim, enabled]);

    // Keep Radix's native content children and Slot behavior untouched; the
    // installed Tooltip's Content asChild has a separate upstream Slot identity
    // limitation. Do not insert or wrap children to implement decoration.
    return (
      <TooltipContentBase
        ref={forwarded}
        sideOffset={sideOffset}
        className={cn(
          'z-50 overflow-hidden rounded-md border border-[var(--df-border)] bg-[var(--df-surface)] px-3 py-1.5 text-sm text-[var(--df-text)] shadow-md',
          className
        )}
        {...props}
      />
    );
  }
);
TooltipContent.displayName = 'TooltipContent';

export const TooltipArrow = React.forwardRef<React.ComponentRef<typeof TooltipArrowBase>, React.ComponentPropsWithoutRef<typeof TooltipArrowBase>>(
  ({ className, ...props }, ref) => (
    <TooltipArrowBase ref={ref} className={cn('fill-[var(--df-border)]', className)} {...props} />
  )
);
TooltipArrow.displayName = 'TooltipArrow';
