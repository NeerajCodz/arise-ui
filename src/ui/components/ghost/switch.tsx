import { cn } from "@/lib/utils";
import * as React from "react";
import { twMerge } from "tailwind-merge";
import { SwitchPrimitive } from '../_base/switch';
import { isNativeButtonType } from '../_base/button-native-type';
import { ghostEffectsClass, type GhostEffects } from "./_effects";

type GhostSwitchProps = React.ComponentPropsWithoutRef<typeof SwitchPrimitive.Root> & {
  effects?: GhostEffects;
  variant?: string;
  uiType?: string;
  visualType?: string;
  // Internal Ghost-only native type dispatch; never forwarded to Radix.
  __ariseGhostNativeTypeDefault?: boolean;
  'data-arise-switch-motion'?: string;
};

const opaqueVariants = new Set(['default','primary','secondary','accent','neutral','inverse','success','warning','destructive','info']);
const legacyTrack = "peer inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-50 data-[state=checked]:bg-[var(--gh-surface-hover)] data-[state=unchecked]:bg-[var(--gh-surface)]/50";
const legacyThumb = "pointer-events-none block h-5 w-5 rounded-full bg-[var(--gh-text)] shadow-lg ring-0 transition-transform data-[state=checked]:translate-x-5 data-[state=unchecked]:translate-x-0";

// Keep Ghost's authored translucent two-state face and original capsule. Its
// reserved two-pixel rim becomes visible, using the existing qualified role.
// Direct caller classes retain priority over the weak generated skin.
const stockTrack = cn(
  'peer inline-flex h-6 w-11 shrink-0 cursor-pointer items-center [:where(&)]:rounded-full [:where(&)]:border-2 [:where(&)]:border-solid [:where(&)]:border-[var(--df-ring,var(--gh-border))]',
  '[:where(&[data-state=checked])]:bg-[var(--gh-surface-hover)] [:where(&[data-state=unchecked])]:bg-[var(--gh-surface)]/50',
  'transition-colors duration-150 [:where(&:focus-visible)]:outline-solid [:where(&:focus-visible)]:outline-2 [:where(&:focus-visible)]:outline-offset-2 [:where(&:focus-visible)]:outline-[color:var(--df-ring,var(--gh-border))] disabled:cursor-not-allowed disabled:opacity-50',
  'motion-reduce:transition-none forced-colors:transition-none forced-colors:[:where(&)]:border-[ButtonText] forced-colors:[:where(&[data-state=checked])]:bg-[ButtonFace] forced-colors:[:where(&[data-state=unchecked])]:bg-[ButtonFace] forced-colors:[:where(&:focus-visible)]:outline-[Highlight]'
);
const stockThumb = 'pointer-events-none block h-5 w-5 rounded-full bg-[var(--gh-text)] ring-0 transition-transform duration-150 data-[state=checked]:translate-x-5 data-[state=unchecked]:translate-x-0 motion-reduce:transition-none forced-colors:transition-none forced-colors:bg-[ButtonText] forced-colors:data-[state=checked]:bg-[ButtonText] forced-colors:[forced-color-adjust:none] forced-colors:shadow-none';

function stockClassName(generated: string, caller?: string) {
  const retained = new Set(twMerge(generated, caller).split(/\s+/));
  return cn(generated.split(/\s+/).filter(utility => retained.has(utility)).join(' '), caller);
}

const Switch = React.forwardRef<React.ComponentRef<typeof SwitchPrimitive.Root>, GhostSwitchProps>(
  ({ className, effects = "on", asChild, children, __ariseGhostNativeTypeDefault, ...props }, ref) => {
    const callerOwns = asChild || props.dangerouslySetInnerHTML != null;
    const visual = props.visualType ?? props.uiType ?? (isNativeButtonType(props.type) ? 'default' : props.type ?? 'default');
    const implicitNative = __ariseGhostNativeTypeDefault === true && isNativeButtonType(props.type) && visual === props.type;
    const stock = !callerOwns && (visual === 'default' || implicitNative) &&
      (props.variant == null || opaqueVariants.has(props.variant));
    // Only native owned paint gets the motion marker. Slot and raw hosts
    // already own their children and never receive a generated Thumb.
    const native = callerOwns ? { ...props, 'data-arise-switch-motion': undefined } : props;
    return (
      <SwitchPrimitive.Root
        className={callerOwns ? className : stock ? stockClassName(cn(
          stockTrack, effects === "on" && '[:where(&:hover)]:bg-[rgba(255,255,255,0.05)] ease-[cubic-bezier(0.4,0,0.2,1)]'
        ), className) : cn(ghostEffectsClass(effects), legacyTrack, className)}
        asChild={asChild}
        {...native}
        ref={ref}
      >
        {callerOwns ? children : <SwitchPrimitive.Thumb
          className={stock ? cn(
            stockThumb,
            // Inverse's dark authored resting ink disappears on the checked
            // Ghost reveal face. Every other stock thumb retains its role.
            props.variant === 'inverse' && 'data-[state=checked]:bg-[var(--gh-text-hover)]',
            effects === "on" ? 'shadow-lg' : 'shadow-none'
          ) : legacyThumb}
        />}
      </SwitchPrimitive.Root>
    );
  }
);
Switch.displayName = SwitchPrimitive.Root.displayName;

export { Switch };
