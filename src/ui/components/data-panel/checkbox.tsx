import { cn } from '@/lib/utils';
import { Check, Minus } from 'lucide-react';
import * as React from 'react';
import { CheckboxBase, CheckboxIndicatorBase, CheckboxPrimitive, type CheckboxBaseProps } from '../_base/checkbox';

export interface CheckboxProps extends CheckboxBaseProps {}

const getVisualTypeStyles = (visualType: string = 'default') => {
  switch (visualType) {
    case 'ghost':
      return 'border-none bg-[var(--dp-surface)]/50 data-[state=checked]:bg-[var(--dp-accent)]/20 data-[state=checked]:text-[var(--dp-accent)]';
    case 'soft':
      return 'border-none bg-[var(--dp-accent)]/10 text-[var(--dp-accent)] data-[state=checked]:bg-[var(--dp-accent)]/20';
    case 'subtle':
      return 'border-none bg-[var(--dp-surface)]/50 text-[var(--text-secondary)] data-[state=checked]:bg-[var(--dp-surface)] data-[state=checked]:text-[var(--text-primary)]';
    case 'neutral':
      return 'border border-[var(--dp-border)] bg-[var(--dp-surface)] data-[state=checked]:bg-[var(--text-secondary)] data-[state=checked]:text-[var(--dp-bg)]';
    case 'disabled':
      return 'border border-[var(--dp-border)]/50 bg-[var(--dp-bg)] opacity-50 cursor-not-allowed';
    case 'unstyled':
      return '';
    default:
      return 'border border-[var(--dp-border)] bg-[var(--dp-surface)] data-[state=checked]:bg-[var(--dp-accent)] data-[state=checked]:text-[var(--dp-bg)]';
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

// Stock rails have a native square edge and distinct unchecked/selected
// paint. Keep the defaults weak: the caller still owns sizing and classes.
const stockBox = [
  'peer [:where(&)]:shrink-0 [:where(&)]:flex [:where(&)]:items-center [:where(&)]:justify-center [:where(&)]:font-bold [:where(&)]:shadow-sm',
  '[:where(&)]:rounded-none [:where(&)]:[border-width:1px] [:where(&)]:[border-style:solid] [:where(&)]:[border-color:var(--df-ring,var(--dp-border,#1e2a44))]',
  '[:where(&:focus-visible)]:[outline-width:2px] [:where(&:focus-visible)]:[outline-style:solid] [:where(&:focus-visible)]:[outline-offset:2px] [:where(&:focus-visible)]:[outline-color:var(--df-ring,var(--dp-accent,#38bdf8))]',
  '[:where(&)]:transition-colors motion-reduce:[:where(&)]:transition-none forced-colors:[:where(&)]:transition-none disabled:cursor-not-allowed disabled:opacity-50',
  'forced-colors:[:where(&)]:[background-color:ButtonFace] forced-colors:[:where(&)]:[border-color:ButtonText] forced-colors:[:where(&)]:[color:ButtonText] forced-colors:[:where(&:focus-visible)]:[outline-color:Highlight]',
  'forced-colors:[:where(&[data-state=unchecked])]:[background-color:ButtonFace] forced-colors:[:where(&:is([data-state=checked],[data-state=indeterminate]))]:[background-color:ButtonFace] forced-colors:[:where(&:is([data-state=checked],[data-state=indeterminate]))]:[color:ButtonText]',
].join(' ');
const stockSelected = '[:where(&:is([data-state=checked],[data-state=indeterminate]))]:[background-color:var(--dp-accent)] [:where(&:is([data-state=checked],[data-state=indeterminate]))]:[color:var(--df-accent-foreground,var(--dp-bg,#060810))]';
const stockSize = (size: string) => {
  switch (size) {
    case 'sm': return '[:where(&)]:h-4 [:where(&)]:w-4';
    case 'lg': return '[:where(&)]:h-6 [:where(&)]:w-6';
    default: return '[:where(&)]:h-5 [:where(&)]:w-5';
  }
};

export const Checkbox = React.forwardRef<React.ComponentRef<typeof CheckboxPrimitive.Root>, CheckboxProps>(
  ({ className, visualType = 'default', size = 'md', style, ...props }, ref) => {
    const stock = ['default', 'solid', 'outline'].includes(visualType);
    // Retain the existing caller-owned style and native host.
    const componentStyle = visualType !== 'unstyled'
      ? { ...style } 
      : style;

    return (
      <CheckboxBase
        ref={ref}
        visualType={visualType}
        size={size}
        style={componentStyle}
        className={cn(
          stock ? stockBox : 'peer shrink-0 shadow-sm transition-all focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--dp-accent)] disabled:cursor-not-allowed disabled:opacity-50 flex items-center justify-center font-bold',
          stock ? (visualType === 'outline' ? '[:where(&[data-state=unchecked])]:[background-color:transparent]' : '[:where(&[data-state=unchecked])]:[background-color:var(--dp-surface)]') : getVisualTypeStyles(visualType),
          stock && stockSelected,
          stock ? stockSize(size) : getSizeStyles(size),
          className
        )}
        {...props}
      >
        {props.asChild ? props.children : stock ? (
          <CheckboxIndicatorBase className="group/choice-indicator flex items-center justify-center text-current">
            <Check aria-hidden="true" className="h-4 w-4 stroke-[3px] hidden group-data-[state=checked]/choice-indicator:block" />
            <Minus aria-hidden="true" className="h-4 w-4 stroke-[3px] hidden group-data-[state=indeterminate]/choice-indicator:block" />
          </CheckboxIndicatorBase>
        ) : <CheckboxIndicatorBase className="flex items-center justify-center text-current">
          <Check className="h-4 w-4 stroke-[3px]" />
        </CheckboxIndicatorBase>}
      </CheckboxBase>
    );
  }
);
Checkbox.displayName = 'Checkbox';
