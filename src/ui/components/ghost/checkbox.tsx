import { cn } from "@/lib/utils";
import { Check, Minus } from "lucide-react";
import * as React from "react";
import { CheckboxPrimitive } from '../_base/checkbox';
import { isNativeButtonType } from '../_base/button-native-type';
import { ghostEffectsClass, type GhostEffects } from "./_effects";

// Ghost's 5% reveal is translucent over the bundled dark gallery. Keep
// authored rims where they clear both that revealed face and the outside
// backing; only the five weak opaque palettes borrow the existing ring.
// Other visual/semantic variants and caller-owned Slot/raw hosts remain legacy.
const stockVariants = new Set(['default','primary','secondary','accent','neutral','inverse','success','warning','destructive','info']);
const weakRimVariants = new Set(['default','secondary','accent','neutral','destructive']);
const stockBox = 'peer [:where(&)]:h-4 [:where(&)]:w-4 [:where(&)]:shrink-0 [:where(&)]:rounded-sm [:where(&)]:[border-width:1px] [:where(&)]:[border-style:solid] [:where(&)]:[background-color:transparent] disabled:cursor-not-allowed disabled:opacity-50';
const stockSelected = '[:where(&[data-state=checked])]:[background-color:var(--gh-surface-hover)] [:where(&:is([data-state=checked],[data-state=indeterminate]))]:[color:var(--gh-text-hover,#fafafa)]';
const stockFocus = '[:where(&:focus-visible)]:[outline-width:2px] [:where(&:focus-visible)]:[outline-style:solid] [:where(&:focus-visible)]:[outline-offset:2px] [:where(&:focus-visible)]:[outline-color:var(--df-ring,var(--gh-text-hover,#fafafa))]';
const stockForced = 'forced-colors:[:where(&)]:[background-color:ButtonFace] forced-colors:[:where(&)]:[border-color:ButtonText] forced-colors:[:where(&)]:[color:ButtonText] forced-colors:[:where(&[data-state=checked])]:[background-color:ButtonFace] forced-colors:[:where(&:is([data-state=checked],[data-state=indeterminate]))]:[color:ButtonText] forced-colors:[:where(&:hover)]:[background-color:ButtonFace] forced-colors:[:where(&:focus-visible)]:[outline-color:Highlight]';
const stockMotion = '[:where(&)]:transition-all [:where(&)]:duration-150 [:where(&)]:ease-[cubic-bezier(0.4,0,0.2,1)] [@media(hover:hover)_and_(forced-colors:none)]:[:where(&:hover)]:[background-color:rgba(255,255,255,0.05)]';
const stockPreferences = 'motion-reduce:[:where(&)]:transition-none forced-colors:[:where(&)]:transition-none';

// Only well-known non-host targets are excluded from the conservative
// ownership check. A descendant or pseudo's token cannot own the native rim;
// unknown arbitrary selectors still keep the previous caller-owned path.
function callerOwnsRimClass(className?: string) {
  return (className ?? '').split(/\s+/).some(utility => {
    const index = utility.indexOf('[--gh-border:');
    if (index < 0) return false;
    const prefix = utility.slice(0, index);
    return !/(?:^|:)(?:before|after|\[&>span\]|\[&_\*\]):$/.test(prefix);
  });
}

const Checkbox = React.forwardRef<
  React.ComponentRef<typeof CheckboxPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof CheckboxPrimitive.Root> & { effects?: GhostEffects; __ariseGhostCheckboxNativeTypeDefault?: boolean }
>(({ className, effects = "on", __ariseGhostCheckboxNativeTypeDefault, ...props }, ref) => {
  const { variant, visualType, uiType, type } = props as typeof props & { variant?: string; visualType?: string; uiType?: string; type?: string };
  const visual = visualType ?? uiType ?? (isNativeButtonType(type) ? 'default' : type ?? 'default');
  const implicitNative = __ariseGhostCheckboxNativeTypeDefault === true && isNativeButtonType(type) && visual === type;
  // A caller may explicitly assign the existing rim token rather than a
  // border-color property. Do not replace that authored token with the
  // stock qualification on this host.
  const ownsRimToken = Object.prototype.hasOwnProperty.call(props.style ?? {}, '--gh-border') ||
    callerOwnsRimClass(className);
  const stock = !ownsRimToken && (effects === "on" || effects === "off") && !props.asChild && props.dangerouslySetInnerHTML == null &&
    (props.role == null || props.role === 'checkbox') &&
    (visual === 'default' || implicitNative) &&
    (variant == null || stockVariants.has(variant));
  const stockRim = weakRimVariants.has(variant ?? 'default')
    ? '[:where(&)]:[border-color:var(--df-ring,var(--gh-text-hover,#fafafa))]'
    : '[:where(&)]:[border-color:var(--gh-border)]';
  return (
  <CheckboxPrimitive.Root
    ref={ref}
    className={stock ? cn(stockBox, stockRim, stockSelected, stockFocus, stockForced,
      effects === "on" && stockMotion, stockPreferences, className
    ) : cn(ghostEffectsClass(effects),
      "peer h-4 w-4 shrink-0 rounded-sm border border-[var(--gh-border)] ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 data-[state=checked]:bg-[var(--gh-surface-hover)] data-[state=checked]:text-[var(--gh-text-hover)]",
      className
    )}
    {...props}
  >
    {props.asChild ? props.children : stock ? <CheckboxPrimitive.Indicator
      className="group/ghost-checkbox-mark flex items-center justify-center text-current"
    >
      <Check aria-hidden="true" className="hidden h-4 w-4 group-data-[state=checked]/ghost-checkbox-mark:block" />
      <Minus aria-hidden="true" className="hidden h-4 w-4 group-data-[state=indeterminate]/ghost-checkbox-mark:block" />
    </CheckboxPrimitive.Indicator> : <CheckboxPrimitive.Indicator
      className={cn("flex items-center justify-center text-current")}
    >
      <Check className="h-4 w-4" />
    </CheckboxPrimitive.Indicator>}
  </CheckboxPrimitive.Root>
  );
})
Checkbox.displayName = CheckboxPrimitive.Root.displayName

export { Checkbox };
