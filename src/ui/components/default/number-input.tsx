'use client';

import {
  createContext, useCallback, useContext, useLayoutEffect, useRef, useState,
  type ComponentPropsWithRef,
} from 'react';
import {
  NumberInput as VendorNumberInput,
  NumberInputControl as VendorControl,
  NumberInputDecrement as VendorDecrement,
  NumberInputGroup as VendorGroup,
  NumberInputIncrement as VendorIncrement,
  createNumberInputController,
} from '@ui-sdk/react/number-input';
import { isNumberInputReading, reconcileNumberInputReading } from './number-input-range';

const fixedHostKeys = [
  'render', 'class', 'role', 'tabIndex', 'tabindex', 'contentEditable', 'contenteditable',
  'dangerouslySetInnerHTML', 'data-slot', 'data-disabled', 'data-readonly', 'data-required', 'data-scrubbing',
] as const;

const fixedPartKeys = {
  root: ['defaultValue', 'wheel', 'controller', 'largeStep', 'smallStep', 'debug'],
  group: [],
  control: [
    'id', 'name', 'form', 'type', 'value', 'defaultValue', 'disabled', 'readOnly', 'required',
    'inputMode', 'autoComplete', 'autoCorrect', 'spellCheck', 'children', 'aria-disabled',
    'aria-readonly', 'aria-required',
  ],
  button: [
    'type', 'name', 'form', 'value', 'defaultValue', 'formAction', 'formEncType', 'formMethod',
    'formNoValidate', 'formTarget', 'aria-controls', 'aria-disabled', 'data-at-bound',
  ],
} as const;

type Part = keyof typeof fixedPartKeys;
type FixedKeys<P extends Part> = typeof fixedHostKeys[number] | typeof fixedPartKeys[P][number];
type FixedHost<Tag extends 'div' | 'input' | 'button', P extends Part> =
  Omit<ComponentPropsWithRef<Tag>, FixedKeys<P>> & { [K in FixedKeys<P>]?: never };

type VendorProps = ComponentPropsWithRef<typeof VendorNumberInput>;
type Options = Pick<VendorProps,
  'value' | 'defaultValue' | 'onValueChange' | 'onValueCommit' | 'min' | 'max' | 'step' |
  'locale' | 'format' | 'name' | 'form' | 'disabled' | 'readOnly' | 'required'
>;

export type NumberInputProps = Omit<FixedHost<'div', 'root'>, keyof Options> & Options;
export type NumberInputGroupProps = FixedHost<'div', 'group'>;
export type NumberInputControlProps = FixedHost<'input', 'control'>;
export type NumberInputStepProps = FixedHost<'button', 'button'>;

const NumberInputForm = createContext<string | undefined>(undefined);
const hostKeys = new Set<string>(fixedHostKeys.map(key => key.toLowerCase()));
const partKeys: Record<Part, Set<string>> = {
  root: new Set([...fixedPartKeys.root, 'value', 'name', 'form', 'min', 'max', 'step', 'locale',
    'format', 'disabled', 'readOnly', 'required'].map(key => key.toLowerCase())),
  group: new Set(fixedPartKeys.group),
  control: new Set(fixedPartKeys.control.map(key => key.toLowerCase())),
  button: new Set(fixedPartKeys.button.map(key => key.toLowerCase())),
};
const canonicalAttributes = new Set([
  'style', 'id', 'aria-label', 'aria-labelledby', 'aria-description', 'aria-describedby', 'disabled',
]);

function nativeProps<T extends object>(props: T, part: Part): T {
  // The first case-insensitive attribute wins in parsed SSR. Keep normal React
  // names/styles, but prevent their raw aliases from preceding vendor state.
  for (const key of Object.keys(props)) {
    const attribute = key.toLowerCase();
    if (hostKeys.has(attribute) || partKeys[part].has(attribute) ||
      (key !== attribute && canonicalAttributes.has(attribute))) delete props[key as keyof T];
  }
  return props;
}

function skin(base: string, className?: string) {
  return className ? base + ' ' + className : base;
}

function assertRange({ min, max, step, value, defaultValue }: Options) {
  if ((min !== undefined && !Number.isFinite(min)) || (max !== undefined && !Number.isFinite(max)) ||
    (min !== undefined && max !== undefined && (max < min || !Number.isFinite(max - min))) ||
    (step !== undefined && (!Number.isFinite(step) || step <= 0))) {
    throw new RangeError('NumberInput requires finite ordered bounds and a finite positive step');
  }
  for (const reading of [value, defaultValue]) {
    if (!isNumberInputReading(reading, { min, max })) {
      throw new RangeError('NumberInput readings must be null or finite and within the supplied bounds');
    }
  }
}

function NumberInputRoot({
  value, defaultValue, min, max, step, locale, format, onValueChange, onValueCommit, name,
  form, required, disabled, readOnly, className, children, ...props
}: NumberInputProps) {
  assertRange({ min, max, step, value, defaultValue });
  const [controller] = useState(createNumberInputController);
  const reconciling = useRef(false);
  const liveBounds = useRef({ min, max });

  const change = useCallback<NonNullable<Options['onValueChange']>>((next, details) => {
    if (!isNumberInputReading(next, { min, max })) {
      details.cancel();
      return;
    }
    if (reconciling.current) return;
    onValueChange?.(next, details);
    // A caller can synchronously tighten bounds in its callback.
    if (!isNumberInputReading(next, liveBounds.current)) details.cancel();
  }, [min, max, onValueChange]);

  useLayoutEffect(() => {
    liveBounds.current = { min, max };
    if (value !== undefined) return; // The caller remains the controlled owner.
    reconciling.current = true;
    try {
      // Runs after the vendor has applied the limits to the same native owner.
      // This repairs raw form state, without inventing a caller edit or commit.
      reconcileNumberInputReading(controller, liveBounds.current);
    } finally {
      reconciling.current = false;
    }
  }, [controller, min, max, value]);

  return <NumberInputForm.Provider value={form}>
    <VendorNumberInput {...nativeProps(props, 'root')}
      className={skin('arise-number-input', className)} value={value} defaultValue={defaultValue}
      min={min} max={max} step={step} locale={locale} format={format} controller={controller} onValueChange={change}
      onValueCommit={onValueCommit} name={name} form={form} required={required} disabled={disabled}
      readOnly={readOnly}>
      {children}
    </VendorNumberInput>
  </NumberInputForm.Provider>;
}

export function NumberInputGroup({ className, ...props }: NumberInputGroupProps) {
  return <VendorGroup {...nativeProps(props, 'group')} className={skin('arise-number-input__group', className)} />;
}

/** Locale-formatted text control. Name/form belong to the root, which submits one raw number. */
export function NumberInputControl({ className, ...props }: NumberInputControlProps) {
  return <VendorControl {...nativeProps(props, 'control')} form={useContext(NumberInputForm)}
    className={skin('arise-number-input__control', className)} />;
}

export function NumberInputDecrement({ className, ...props }: NumberInputStepProps) {
  return <VendorDecrement {...nativeProps(props, 'button')}
    className={skin('arise-number-input__step arise-number-input__step--decrement', className)} />;
}

export function NumberInputIncrement({ className, ...props }: NumberInputStepProps) {
  return <VendorIncrement {...nativeProps(props, 'button')}
    className={skin('arise-number-input__step arise-number-input__step--increment', className)} />;
}

export const NumberInput = Object.assign(NumberInputRoot, {
  Group: NumberInputGroup, Control: NumberInputControl, Decrement: NumberInputDecrement, Increment: NumberInputIncrement,
});
