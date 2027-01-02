import { cn } from '@/lib/utils';
import * as React from 'react';
import { HoverCardPrimitive } from '../_base/hover-card';
import { angularCorners, angularFrame } from '../_shared/angular-frame';
import { shouldUseShapeFrame } from '../_shared/shape-frame';

const HoverCard = HoverCardPrimitive.Root;

const HoverCardTrigger = HoverCardPrimitive.Trigger;

// Preserve the existing continuous native cut and text. A second, pointer-free
// accent ring only settles on first paint, never animates the Popper host.
const angularHoverSkin = 'z-50 w-64 bg-[var(--ac-surface,var(--color-card))] p-4 text-[var(--text-primary)] shadow-md outline-none';
const legacyHoverMotion = 'data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 [--corner:10px] motion-reduce:animate-none';
const hoverEntryRim = cn(
  "[:where(&)::after]:[content:''] [:where(&)::after]:absolute [:where(&)::after]:inset-0 [:where(&)::after]:z-[1] [:where(&)::after]:pointer-events-none",
  '[:where(&)::after]:[clip-path:polygon(evenodd,var(--_cyber-ring-outer),var(--_cyber-ring-inner))] [:where(&)::after]:bg-[color:var(--ac-accent,var(--color-accent))]',
  '[:where(&)::after]:opacity-0 [:where(&)::after]:[transition:none]'
);
const hoverEntryPulse = cn(
  '[@media(prefers-reduced-motion:no-preference)_and_(forced-colors:none)]:[:where(&[data-state=open])::after]:[transition:opacity_160ms_cubic-bezier(.2,.7,.3,1)]',
  '[@media(prefers-reduced-motion:no-preference)_and_(forced-colors:none)]:starting:[:where(&[data-state=open])::after]:opacity-60'
);

type AngularHoverCardContentProps = React.ComponentPropsWithoutRef<typeof HoverCardPrimitive.Content> & {
  effects?: string; animated?: boolean; uiType?: string; visualType?: string; type?: string;
};

const HoverCardContent = React.forwardRef<
  React.ComponentRef<typeof HoverCardPrimitive.Content>,
  AngularHoverCardContentProps
>(({ className, align = 'center', sideOffset = 4, ...props }, ref) => {
  // A caller that supplies its own class/style may own either pseudo or
  // motion. Keep those hosts, retained Content, raw and Slot byte-exact.
  const ownsEntry = !props.asChild && !props.forceMount && props.dangerouslySetInnerHTML == null &&
    (props.visualType ?? props.uiType ?? props.type ?? 'default') === 'default' &&
    !className?.trim() && !Object.keys(props.style ?? {}).length && shouldUseShapeFrame(props.style, props.asChild);
  const enabled = ownsEntry && props.effects !== 'off' && props.animated !== false;
  return (
    <HoverCardPrimitive.Content
      ref={ref}
      align={align}
      sideOffset={sideOffset}
      className={cn(
        angularFrame(props, className),
        angularCorners,
        angularHoverSkin,
        ownsEntry ? '[--corner:10px]' : legacyHoverMotion,
        ownsEntry && hoverEntryRim,
        enabled && hoverEntryPulse,
        className
      )}
      {...props}
      {...(ownsEntry ? { 'data-arise-angular-hover-entry': enabled ? 'on' : 'off' } : {})}
    />
  );
});
HoverCardContent.displayName = HoverCardPrimitive.Content.displayName;

export { HoverCard,HoverCardContent,HoverCardTrigger };
