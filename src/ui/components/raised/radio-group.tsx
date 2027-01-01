import * as React from 'react';
import { RadioGroupPrimitive } from '../_base/radio-group';
import { Circle } from 'lucide-react';
import { cn } from '@/lib/utils';

const RadioGroup = React.forwardRef<
  React.ComponentRef<typeof RadioGroupPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof RadioGroupPrimitive.Root>
>(({ className, ...props }, ref) => {
  return (
    <RadioGroupPrimitive.Root
      className={cn('grid gap-2', className)}
      {...props}
      ref={ref}
    />
  );
});
RadioGroup.displayName = RadioGroupPrimitive.Root.displayName;

// Keep the original accent face and raised depth. Stock opaque choices use
// the existing paired ink and qualified outer-edge role; other visual modes
// and caller-owned Slot content retain their original skin.
const legacyRadioSkin = 'aspect-square h-5 w-5 rounded-[4px] border-2 border-[var(--ra-border)] text-[var(--ra-accent)] ring-offset-[var(--ra-bg)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ra-accent)] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 shadow-[2px_2px_0_var(--ra-shadow)] active:translate-x-[1px] active:translate-y-[1px] active:shadow-[1px_1px_0_var(--ra-shadow)] data-[state=checked]:bg-[var(--ra-accent)] data-[state=checked]:border-[var(--ra-accent)] data-[state=checked]:text-white';

const stockRadioSkin = cn(
  '[:where(&)]:inline-grid [:where(&)]:place-items-center [:where(&)]:aspect-square [:where(&)]:h-5 [:where(&)]:w-5 [:where(&)]:rounded-[4px] [:where(&)]:border-2 [:where(&)]:border-[var(--df-ring,var(--ra-border))]',
  '[:where(&)]:text-[var(--ra-accent)] [:where(&[data-state=checked])]:bg-[var(--ra-accent)] [:where(&[data-state=checked])]:text-[var(--df-accent-foreground,#ffffff)]',
  '[:where(&)]:shadow-[2px_2px_0_var(--ra-shadow)]',
  '[@media(prefers-reduced-motion:no-preference)_and_(forced-colors:none)]:[:where(&:active)]:translate-x-[1px] [@media(prefers-reduced-motion:no-preference)_and_(forced-colors:none)]:[:where(&:active)]:translate-y-[1px] [@media(prefers-reduced-motion:no-preference)_and_(forced-colors:none)]:[:where(&:active)]:shadow-[1px_1px_0_var(--ra-shadow)]',
  '[:where(&:focus-visible)]:outline-solid [:where(&:focus-visible)]:outline-2 [:where(&:focus-visible)]:outline-offset-2 [:where(&:focus-visible)]:outline-[color:var(--df-ring,var(--ra-accent))] disabled:cursor-not-allowed disabled:opacity-50',
  'forced-colors:[:where(&)]:[forced-color-adjust:none] forced-colors:[:where(&)]:shadow-none forced-colors:[:where(&)]:border-[ButtonText] forced-colors:[:where(&)]:bg-[ButtonFace] forced-colors:[:where(&)]:text-[ButtonText]',
  'forced-colors:[:where(&[data-state=checked])]:bg-[ButtonFace] forced-colors:[:where(&[data-state=checked])]:text-[ButtonText] forced-colors:[:where(&:focus-visible)]:outline-[Highlight]'
);

type RaisedRadioItemProps = React.ComponentPropsWithoutRef<typeof RadioGroupPrimitive.Item> & {
  visualType?: string;
  uiType?: string;
  variant?: string;
  version?: string;
  size?: string;
  effects?: string;
};

const RadioGroupItem = React.forwardRef<
  React.ComponentRef<typeof RadioGroupPrimitive.Item>,
  RaisedRadioItemProps
>(({ className, ...props }, ref) => {
  const { visualType, uiType, variant, version: _version, size: _size, effects: _effects, ...native } = props;
  const structure = visualType ?? uiType;
  const stock = !props.asChild && props.dangerouslySetInnerHTML == null &&
    (structure == null || structure === 'default') && !variant?.endsWith('-soft');
  return (
    <RadioGroupPrimitive.Item
      ref={ref}
      className={cn(stock ? stockRadioSkin : legacyRadioSkin, className)}
      {...(stock ? native : props)}
    >
      {props.asChild ? props.children : props.dangerouslySetInnerHTML != null ? undefined : <RadioGroupPrimitive.Indicator className="flex items-center justify-center">
        <Circle className="h-2.5 w-2.5 fill-current text-current" />
      </RadioGroupPrimitive.Indicator>}
    </RadioGroupPrimitive.Item>
  );
});
RadioGroupItem.displayName = RadioGroupPrimitive.Item.displayName;

export { RadioGroup, RadioGroupItem };
