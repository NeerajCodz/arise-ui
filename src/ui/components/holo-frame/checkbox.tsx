import * as React from 'react';
import { CheckboxPrimitive } from '../_base/checkbox';
import { CheckboxBase, CheckboxIndicatorBase, type CheckboxBaseProps } from '../_base/checkbox';
import { cn } from '@/lib/utils';
import { holoFrameEffectsClass, type HoloFrameEffects } from './_effects';
import { Check, Minus } from 'lucide-react';

export interface CheckboxProps extends CheckboxBaseProps {
  effects?: HoloFrameEffects;
}

const getVisualTypeStyles = (visualType: string = 'default') => {
  switch (visualType) {
    case 'default':
      return 'border border-[var(--hf-border-dim)] bg-[var(--hf-surface)] data-[state=checked]:bg-[var(--hf-border-main)] data-[state=checked]:text-[var(--hf-bg)] data-[state=checked]:border-[var(--hf-border-main)]';
    case 'solid':
      return 'border border-[var(--hf-border-main)] bg-[var(--hf-surface)] data-[state=checked]:bg-[var(--hf-border-main)] data-[state=checked]:text-[var(--hf-bg)]';
    case 'outline':
      return 'border border-[var(--hf-border-main)] bg-transparent data-[state=checked]:bg-[var(--hf-border-main)] data-[state=checked]:text-[var(--hf-bg)]';
    case 'ghost':
      return 'border-none bg-[var(--hf-surface)]/50 data-[state=checked]:bg-[var(--hf-border-main)]/20 data-[state=checked]:text-[var(--hf-border-main)]';
    case 'soft':
      return 'border-none bg-[var(--hf-border-main)]/10 text-[var(--hf-border-main)] data-[state=checked]:bg-[var(--hf-border-main)]/20';
    case 'subtle':
      return 'border-none bg-[var(--hf-surface)]/50 text-[var(--hf-text)] data-[state=checked]:bg-[var(--hf-surface)] data-[state=checked]:text-[var(--hf-text)]';
    case 'neutral':
      return 'border border-[var(--hf-border-dim)] bg-[var(--hf-surface)] data-[state=checked]:bg-[var(--hf-text)] data-[state=checked]:text-[var(--hf-bg)]';
    case 'disabled':
      return 'border border-[var(--hf-border-dim)]/50 bg-[var(--hf-bg)] opacity-50 cursor-not-allowed';
    case 'unstyled':
      return '';
    default:
      return 'border border-[var(--hf-border-dim)] bg-[var(--hf-surface)] data-[state=checked]:bg-[var(--hf-border-main)] data-[state=checked]:text-[var(--hf-bg)]';
  }
};

const getSizeStyles = (size: string = 'md') => {
  switch (size) {
    case 'sm': return 'h-4 w-4 ';
    case 'md': return 'h-5 w-5 ';
    case 'lg': return 'h-6 w-6 ';
    default: return 'h-5 w-5 ';
  }
};


// Holo's authored opaque cyan is independent of the active palette. The
// selected glyph therefore uses the local dark Holo ink rather than the
// variant-mirrored background. Weak, mutually exclusive state defaults
// let a caller's host utilities and inline paint retain ownership.
const stockSelection = '[:where(&:is([data-state=checked],[data-state=indeterminate]))]:[background-color:var(--hf-border-main)] [:where(&:is([data-state=checked],[data-state=indeterminate]))]:[color:#0a0e14] [:where(&:is([data-state=checked],[data-state=indeterminate]))]:[border-color:var(--hf-border-main)]';
const stockVisual = (visualType: string) => {
  switch (visualType) {
    case 'solid':
      return '[:where(&[data-state=unchecked])]:[background-color:var(--hf-surface)] [:where(&[data-state=unchecked])]:[border-color:var(--hf-border-main)]';
    case 'outline':
      return '[:where(&[data-state=unchecked])]:[background-color:transparent] [:where(&[data-state=unchecked])]:[border-color:var(--hf-border-main)]';
    default:
      // Retain the dim Holo perimeter, qualified against the bundled grid.
      return '[:where(&[data-state=unchecked])]:[background-color:var(--hf-surface)] [:where(&[data-state=unchecked])]:[border-color:color-mix(in_srgb,var(--hf-border-dim)_85%,var(--hf-border-main))]';
  }
};
const stockSize = (size: string) => {
  switch (size) {
    case 'sm': return '[:where(&)]:h-4 [:where(&)]:w-4';
    case 'lg': return '[:where(&)]:h-6 [:where(&)]:w-6';
    default: return '[:where(&)]:h-5 [:where(&)]:w-5';
  }
};
const stockFrame = 'peer [:where(&)]:shrink-0 [:where(&)]:shadow-sm [:where(&)]:flex [:where(&)]:items-center [:where(&)]:justify-center [:where(&)]:font-bold [:where(&)]:[border-width:1px] [:where(&)]:[border-style:solid] [:where(&)]:rounded-none';
const stockFocus = '[:where(&:focus-visible)]:[outline-style:solid] [:where(&:focus-visible)]:[outline-width:2px] [:where(&:focus-visible)]:[outline-offset:2px] [:where(&:focus-visible)]:[outline-color:var(--hf-border-main)]';
const stockForced = 'forced-colors:[:where(&[data-state=unchecked])]:[background-color:ButtonFace] forced-colors:[:where(&[data-state=unchecked])]:[border-color:ButtonText] forced-colors:[:where(&[data-state=unchecked])]:[color:ButtonText] forced-colors:[:where(&:is([data-state=checked],[data-state=indeterminate]))]:[background-color:ButtonFace] forced-colors:[:where(&:is([data-state=checked],[data-state=indeterminate]))]:[border-color:ButtonText] forced-colors:[:where(&:is([data-state=checked],[data-state=indeterminate]))]:[color:ButtonText] forced-colors:[:where(&:focus-visible)]:[outline-color:Highlight]';
const stockMotion = 'transition-colors motion-reduce:transition-none forced-colors:transition-none disabled:cursor-not-allowed disabled:opacity-50';

export const Checkbox = React.forwardRef<React.ComponentRef<typeof CheckboxPrimitive.Root>, CheckboxProps>(
  ({ className, effects = 'on', visualType = 'default', size = 'md', style, ...props }, ref) => {
    const stock = visualType === 'default' || visualType === 'solid' || visualType === 'outline';
    return (
      <CheckboxBase
        ref={ref}
        visualType={visualType}
        size={size}
        style={style}
        className={stock ? cn(
          holoFrameEffectsClass(effects), stockFrame, stockSize(size), stockVisual(visualType),
          stockSelection, stockFocus, stockForced, stockMotion, className
        ) : cn(holoFrameEffectsClass(effects),
          'peer shrink-0 shadow-sm transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--hf-border-main)] disabled:cursor-not-allowed disabled:opacity-50',
          'flex items-center justify-center font-bold',
          getVisualTypeStyles(visualType),
          getSizeStyles(size),
          className
        )}
        {...props}
      >
        {props.asChild ? props.children : stock ? <CheckboxIndicatorBase className="group/choice-indicator flex items-center justify-center text-current">
          <Check aria-hidden="true" className="hidden h-4 w-4 stroke-[3px] group-data-[state=checked]/choice-indicator:block forced-colors:[forced-color-adjust:none]" />
          <Minus aria-hidden="true" className="hidden h-4 w-4 stroke-[3px] group-data-[state=indeterminate]/choice-indicator:block forced-colors:[forced-color-adjust:none]" />
        </CheckboxIndicatorBase> : <CheckboxIndicatorBase className="flex items-center justify-center text-current">
          <Check className="h-4 w-4 stroke-[3px]" />
        </CheckboxIndicatorBase>}
      </CheckboxBase>
    );
  }
);
Checkbox.displayName = 'Checkbox';
