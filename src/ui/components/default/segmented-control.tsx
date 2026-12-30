'use client';

import { useLayoutEffect, useMemo, useRef, type ComponentPropsWithRef } from 'react';
import {
  composeSegmentedIndicatorRef, reconcileSegmentedIndicatorOwner,
  type SegmentedIndicatorOwner, type SegmentedIndicatorRefSlot,
} from './segmented-indicator-motion';
import {
  SegmentedControl as VendorSegmentedControl,
  SegmentedControlIndicator as VendorSegmentedControlIndicator,
  SegmentedControlItem as VendorSegmentedControlItem,
} from '@ui-sdk/react/segmented-control';

export type SegmentedControlChangeReason =
  | 'item-press'
  | 'list-navigation'
  | 'reset'
  | 'restore'
  | 'imperative';

/** Stable Arise surface; the vendor's internal change object is not exposed. */
export interface SegmentedControlChangeDetails {
  readonly reason: SegmentedControlChangeReason;
  cancel(): void;
}

type RootHostProps = Omit<ComponentPropsWithRef<'div'>,
  'role' | 'tabIndex' | 'aria-orientation' | 'aria-disabled' | 'aria-readonly' |
  'aria-required' | 'defaultValue' | 'onChange' | 'onSelect'>;

export type SegmentedControlProps<Value extends string = string> = RootHostProps & {
  value?: Value | null;
  defaultValue?: Value | null;
  onValueChange?: (value: Value | null, details: SegmentedControlChangeDetails) => void;
  disabled?: boolean;
  readOnly?: boolean;
  required?: boolean;
  name?: string;
  form?: string;
  orientation?: 'horizontal' | 'vertical';
  loop?: boolean;
};

export type SegmentedControlItemProps = Omit<ComponentPropsWithRef<'button'>,
  'role' | 'type' | 'aria-checked' | 'aria-disabled' | 'tabIndex' | 'value' |
  'name' | 'form' | 'formAction' | 'formEncType' | 'formMethod' | 'formNoValidate' | 'formTarget'> & {
  value: string;
};

export type SegmentedControlIndicatorProps = Omit<ComponentPropsWithRef<'span'>,
  'children' | 'role' | 'aria-hidden' | 'tabIndex'>;

function classes(base: string, extra?: string) {
  return extra ? base + ' ' + extra : base;
}

function SegmentedControlRoot<Value extends string = string>({
  className, onValueChange, ...props
}: SegmentedControlProps<Value>) {
  return (
    <VendorSegmentedControl<Value>
      {...props}
      className={classes('arise-segmented-control', className)}
      onValueChange={onValueChange && ((value, details) => onValueChange(value, {
        reason: details.reason,
        cancel: () => details.cancel(),
      }))}
    />
  );
}

/** An actual radio button with the vendor's native form-associated input. */
export function SegmentedControlItem({ className, ...props }: SegmentedControlItemProps) {
  return <VendorSegmentedControlItem
    {...props}
    type="button"
    className={classes('arise-segmented-control__item', className)}
  />;
}

/** Decorative only; the checked radio remains the accessible selection. */
export function SegmentedControlIndicator({ className, ref, ...props }: SegmentedControlIndicatorProps) {
  const slot = useRef<SegmentedIndicatorRefSlot>({ current: null, attachment: null, forwarded: undefined });
  const owner = useRef<SegmentedIndicatorOwner | null>(null);
  const hostRef = useMemo(() => composeSegmentedIndicatorRef(slot.current, ref), [ref]);
  useLayoutEffect(() => {
    owner.current = reconcileSegmentedIndicatorOwner(owner.current, slot.current.current);
  });
  useLayoutEffect(() => () => {
    owner.current?.dispose();
    owner.current = null;
  }, []);
  return <VendorSegmentedControlIndicator
    {...props}
    ref={hostRef}
    aria-hidden={true}
    className={classes('arise-segmented-control__indicator cyber-shape-frame', className)}
  />;
}

/** Default-only web segmented control, intentionally separate from ToggleGroup. */
export const SegmentedControl = Object.assign(SegmentedControlRoot, {
  Item: SegmentedControlItem,
  Indicator: SegmentedControlIndicator,
});
