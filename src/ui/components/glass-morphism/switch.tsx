import * as React from "react";
import { SwitchPrimitive } from '../_base/switch';
import { cn } from "@/lib/utils";

const legacyTrack = "peer inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-50 data-[state=checked]:bg-[var(--df-accent)]/80 data-[state=unchecked]:bg-[var(--gl-glass-bg)]/30 data-[state=unchecked]:border-[var(--gl-glass-border)]/30 border-solid";
const legacyThumb = "pointer-events-none block h-5 w-5 rounded-full bg-[var(--df-text)] shadow-lg ring-0 transition-transform data-[state=checked]:translate-x-5 data-[state=unchecked]:translate-x-0 backdrop-blur-md";
const opaqueVariants = new Set(['default','primary','secondary','accent','neutral','inverse','success','warning','destructive','info']);

// Retain the original translucent glass faces, capsule/20px thumb and
// shared data-arise-switch-motion cadence. Only eligible stock native
// controls borrow the existing qualified perimeter and paired thumb roles.
const stockTrack = cn(
  'peer [:where(&)]:inline-flex [:where(&)]:h-6 [:where(&)]:w-11 [:where(&)]:shrink-0 [:where(&)]:items-center [:where(&)]:rounded-full cursor-pointer disabled:cursor-not-allowed disabled:opacity-50 transition-colors',
  '[:where(&)]:border-2 [:where(&)]:border-solid [:where(&)]:[border-color:var(--df-ring,var(--gl-glass-border))] [:where(&[data-state=checked])]:bg-[var(--df-accent)]/80 [:where(&[data-state=unchecked])]:bg-[var(--gl-glass-bg)]/30',
  '[:where(&:focus-visible)]:[outline-style:solid] [:where(&:focus-visible)]:[outline-width:2px] [:where(&:focus-visible)]:[outline-offset:2px] [:where(&:focus-visible)]:[outline-color:var(--df-ring,var(--gl-accent))]',
  'forced-colors:[:where(&)]:[forced-color-adjust:none] forced-colors:[:where(&)]:[border-color:ButtonText] forced-colors:[:where(&[data-state=checked])]:[background-color:ButtonFace] forced-colors:[:where(&[data-state=unchecked])]:[background-color:ButtonFace] forced-colors:[:where(&:focus-visible)]:[outline-color:Highlight]'
);
const stockThumb = (variant?: string) => cn(
  'pointer-events-none block h-5 w-5 rounded-full shadow-lg ring-0 transition-transform data-[state=checked]:translate-x-5 data-[state=unchecked]:translate-x-0 backdrop-blur-md',
  // The dark inverse text alone is the failed quiet thumb on the authored
  // dark glass. Other quiet thumbnails retain their original text role.
  variant === 'inverse'
    ? '[:where(&[data-state=unchecked])]:[background-color:var(--df-ring)]'
    : '[:where(&[data-state=unchecked])]:[background-color:var(--df-text)]',
  '[:where(&[data-state=checked])]:[background-color:var(--df-accent-foreground,#ffffff)]',
  'forced-colors:[:where(&[data-state=checked])]:[background-color:ButtonText] forced-colors:[:where(&[data-state=unchecked])]:[background-color:ButtonText] forced-colors:shadow-none forced-colors:backdrop-filter-none'
);

type GlassSwitchProps = React.ComponentPropsWithoutRef<typeof SwitchPrimitive.Root> & {
  version?: string;
  variant?: string;
  visualType?: string;
  uiType?: string;
  size?: string;
  effects?: string;
};

const Switch = React.forwardRef<
  React.ComponentRef<typeof SwitchPrimitive.Root>,
  GlassSwitchProps
>(({ className, ...props }, ref) => {
  const { version: _version, variant, visualType, uiType, size: _size, effects: _effects, ...native } = props;
  const structure = visualType ?? uiType;
  const stock = !props.asChild && props.dangerouslySetInnerHTML == null &&
    (structure == null || structure === 'default') && (variant == null || opaqueVariants.has(variant));
  return (
    <SwitchPrimitive.Root
      className={cn(stock ? stockTrack : legacyTrack, className)}
      {...(stock ? native : props)}
      ref={ref}
    >
      {props.asChild ? props.children : props.dangerouslySetInnerHTML != null ? undefined : (
        <SwitchPrimitive.Thumb className={stock ? stockThumb(variant) : legacyThumb} />
      )}
    </SwitchPrimitive.Root>
  );
});
Switch.displayName = SwitchPrimitive.Root.displayName;

export { Switch };
