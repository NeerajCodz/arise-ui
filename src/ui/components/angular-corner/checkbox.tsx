import { cn } from '@/lib/utils';
import { Check, Minus } from 'lucide-react';
import * as React from 'react';
import { CheckboxBase, CheckboxIndicatorBase, CheckboxPrimitive, type CheckboxBaseProps } from '../_base/checkbox';
import { angularCorners, angularFocus, angularFrame } from '../_shared/angular-frame';

export interface CheckboxProps extends CheckboxBaseProps {}

const getVisualTypeStyles = (visualType: string = 'default') => {
  switch (visualType) {
    case 'default':
      return 'bg-[var(--ac-surface)] [&:is([data-state=checked],[data-state=indeterminate])]:bg-[var(--ac-accent)] [&:is([data-state=checked],[data-state=indeterminate])]:[--cyber-focus-color:var(--df-accent-foreground,var(--color-accent-foreground))] [&:is([data-state=checked],[data-state=indeterminate])]:text-[var(--df-accent-foreground,var(--color-accent-foreground))] [&:is([data-state=checked],[data-state=indeterminate])]:[--cyber-border-color:var(--ac-accent,var(--color-accent))]';
    case 'solid':
      return 'bg-[var(--ac-surface)] [&:is([data-state=checked],[data-state=indeterminate])]:bg-[var(--ac-accent)] [&:is([data-state=checked],[data-state=indeterminate])]:[--cyber-focus-color:var(--df-accent-foreground,var(--color-accent-foreground))] [&:is([data-state=checked],[data-state=indeterminate])]:text-[var(--df-accent-foreground,var(--color-accent-foreground))]';
    case 'outline':
      return 'bg-transparent [&:is([data-state=checked],[data-state=indeterminate])]:bg-[var(--ac-accent)] [&:is([data-state=checked],[data-state=indeterminate])]:[--cyber-focus-color:var(--df-accent-foreground,var(--color-accent-foreground))] [&:is([data-state=checked],[data-state=indeterminate])]:text-[var(--df-accent-foreground,var(--color-accent-foreground))]';
    case 'ghost':
      return 'bg-[var(--ac-surface)]/50 [&:is([data-state=checked],[data-state=indeterminate])]:bg-[var(--ac-accent)]/20 [&:is([data-state=checked],[data-state=indeterminate])]:text-[var(--ac-accent)]';
    case 'soft':
      return 'bg-[var(--ac-accent)]/10 text-[var(--ac-accent)] [&:is([data-state=checked],[data-state=indeterminate])]:bg-[var(--ac-accent)]/20';
    case 'subtle':
      return 'bg-[var(--ac-surface)]/50 text-[var(--text-secondary)] [&:is([data-state=checked],[data-state=indeterminate])]:bg-[var(--ac-surface)] [&:is([data-state=checked],[data-state=indeterminate])]:text-[var(--text-primary)]';
    case 'neutral':
      return 'bg-[var(--ac-surface)] [&:is([data-state=checked],[data-state=indeterminate])]:bg-[var(--text-secondary)] [&:is([data-state=checked],[data-state=indeterminate])]:text-[var(--df-accent-foreground,var(--color-accent-foreground))]';
    case 'disabled':
      return 'bg-[var(--ac-bg)] opacity-50 cursor-not-allowed';
    case 'unstyled':
      return '';
    default:
      return 'bg-[var(--ac-surface)] [&:is([data-state=checked],[data-state=indeterminate])]:bg-[var(--ac-accent)] [&:is([data-state=checked],[data-state=indeterminate])]:[--cyber-focus-color:var(--df-accent-foreground,var(--color-accent-foreground))] [&:is([data-state=checked],[data-state=indeterminate])]:text-[var(--df-accent-foreground,var(--color-accent-foreground))]';
  }
};

const getSizeStyles = (size: string = 'md') => {
  switch (size) {
    case 'sm': return 'h-4 w-4 [--corner:3px] [--choice-mark:0.625rem]';
    case 'md': return 'h-5 w-5 [--corner:4px] [--choice-mark:0.75rem]';
    case 'lg': return 'h-6 w-6 [--corner:5px] [--choice-mark:0.875rem]';
    default: return 'h-5 w-5 [--corner:4px] [--choice-mark:0.75rem]';
  }
};

export const Checkbox = React.forwardRef<React.ComponentRef<typeof CheckboxPrimitive.Root>, CheckboxProps>(
  ({ className, visualType = 'default', size = 'md', ...props }, ref) => {
    return (
      <CheckboxBase
        ref={ref}
        visualType={visualType}
        size={size}
        className={cn(
          visualType === 'unstyled' ? false : angularFrame(props, className, ['ghost', 'soft', 'subtle'].includes(visualType) ? 0 : 2, visualType === 'disabled' ? 'disabled' : ['solid', 'outline'].includes(visualType) ? 'accent' : 'neutral'),
          visualType === 'unstyled' ? false : angularCorners,
          visualType === 'unstyled' ? false : angularFocus(props),
          visualType === 'unstyled' ? false : '[--cyber-focus-width:3px] data-[invalid]:[--cyber-border-color:var(--ac-destructive,var(--color-destructive))]',
          'peer shrink-0 shadow-sm transition-colors motion-reduce:transition-none disabled:cursor-not-allowed disabled:opacity-50',
          'flex items-center justify-center font-bold',
          getVisualTypeStyles(visualType),
          getSizeStyles(size),
          className
        )}
        {...props}
      >
        {props.asChild ? props.children : <CheckboxIndicatorBase className="group/choice-indicator flex items-center justify-center text-current">
          <Check aria-hidden="true" className="h-[var(--choice-mark)] w-[var(--choice-mark)] stroke-[3px] group-data-[state=indeterminate]/choice-indicator:hidden" />
          <Minus aria-hidden="true" className="hidden h-[var(--choice-mark)] w-[var(--choice-mark)] stroke-[3px] group-data-[state=indeterminate]/choice-indicator:block" />
        </CheckboxIndicatorBase>}
      </CheckboxBase>
    );
  }
);
Checkbox.displayName = 'Checkbox';
