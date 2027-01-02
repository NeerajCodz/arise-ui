import * as React from "react";
import { CheckboxPrimitive } from '../_base/checkbox';
import { Check, Minus } from "lucide-react";
import { cn } from "@/lib/utils";

// Padding keeps its authored 24px space-led square, quiet translucent face,
// and opaque selected accent. Only the stock native skin borrows the existing
// paired ink and qualified edge/focus role. Caller Slot/raw and nonstock
// choices retain their former visual defaults.
const legacySkin = "peer h-6 w-6 shrink-0 rounded-[4px] border border-[rgba(255,255,255,0.2)] ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 data-[state=checked]:bg-[var(--pd-accent)] data-[state=checked]:text-white data-[state=checked]:border-transparent bg-[rgba(255,255,255,0.05)] transition-colors";
const opaqueVariants = new Set(['default','primary','secondary','accent','neutral','inverse','success','warning','destructive','info']);
const stockSkin = cn(
  'peer [:where(&)]:inline-grid [:where(&)]:place-items-center [:where(&)]:h-6 [:where(&)]:w-6 [:where(&)]:shrink-0 [:where(&)]:rounded-[4px] [:where(&)]:[border-width:1px] [:where(&)]:[border-style:solid] [:where(&)]:[border-color:var(--df-ring,var(--pd-border))]',
  '[:where(&[data-state=unchecked])]:[background-color:rgba(255,255,255,0.05)] [:where(&:is([data-state=checked],[data-state=indeterminate]))]:[background-color:var(--pd-accent)] [:where(&:is([data-state=checked],[data-state=indeterminate]))]:[color:var(--df-accent-foreground,#ffffff)]',
  '[:where(&:focus-visible)]:[outline-style:solid] [:where(&:focus-visible)]:[outline-width:2px] [:where(&:focus-visible)]:[outline-offset:2px] [:where(&:focus-visible)]:[outline-color:var(--df-ring,var(--pd-accent))]',
  'forced-colors:[:where(&)]:[forced-color-adjust:none] forced-colors:[:where(&)]:[border-color:ButtonText] forced-colors:[:where(&[data-state=unchecked])]:[background-color:ButtonFace] forced-colors:[:where(&:is([data-state=checked],[data-state=indeterminate]))]:[background-color:ButtonFace] forced-colors:[:where(&:is([data-state=checked],[data-state=indeterminate]))]:[color:ButtonText] forced-colors:[:where(&:focus-visible)]:[outline-color:Highlight]',
  '[:where(&)]:transition-colors motion-reduce:[:where(&)]:transition-none forced-colors:[:where(&)]:transition-none disabled:cursor-not-allowed disabled:opacity-50'
);

type PaddingCheckboxProps = React.ComponentPropsWithoutRef<typeof CheckboxPrimitive.Root> & {
  visualType?: string;
  uiType?: string;
  variant?: string;
  version?: string;
  size?: string;
  effects?: string;
};

const Checkbox = React.forwardRef<
  React.ComponentRef<typeof CheckboxPrimitive.Root>,
  PaddingCheckboxProps
>(({ className, ...props }, ref) => {
  const { visualType, uiType, variant, version: _version, size: _size, effects: _effects, ...native } = props;
  const structure = visualType ?? uiType;
  const stock = !props.asChild && props.dangerouslySetInnerHTML == null &&
    (structure == null || structure === 'default') && (variant == null || opaqueVariants.has(variant));
  return (
    <CheckboxPrimitive.Root
      ref={ref}
      className={cn(stock ? stockSkin : legacySkin, className)}
      {...(stock ? native : props)}
    >
      {props.asChild ? props.children : props.dangerouslySetInnerHTML != null ? undefined : (
        <CheckboxPrimitive.Indicator className={stock ? 'group/padding-mark flex items-center justify-center text-current' : 'flex items-center justify-center text-current'}>
          {stock ? <>
            <Check aria-hidden="true" className="hidden h-4 w-4 group-data-[state=checked]/padding-mark:block" />
            <Minus aria-hidden="true" className="hidden h-4 w-4 group-data-[state=indeterminate]/padding-mark:block" />
          </> : <Check className="h-4 w-4" />}
        </CheckboxPrimitive.Indicator>
      )}
    </CheckboxPrimitive.Root>
  );
});
Checkbox.displayName = CheckboxPrimitive.Root.displayName;

export { Checkbox };
