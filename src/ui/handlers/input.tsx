'use client';

import * as React from 'react';
import { createHandler } from '../core/create-handler';
import type { HTMLInputType, InputProps } from '../types/components/input';
import type { BaseUIProps } from '../types/common';

// Keep the native lane constrained to the existing advertised Input contract.
// Other HTML controls/actions are not part of that public component API.
const nativeInputTypes: Readonly<Record<HTMLInputType, true>> = {
  text: true,
  password: true,
  email: true,
  number: true,
  tel: true,
  url: true,
  search: true,
  date: true,
  time: true,
  'datetime-local': true,
  month: true,
  week: true,
  color: true,
  file: true,
  range: true,
  hidden: true,
};

function isNativeInputType(value: unknown): value is HTMLInputType {
  return typeof value === 'string' && Object.hasOwn(nativeInputTypes, value);
}

const NativeInput = createHandler<Omit<InputProps, 'type' | 'htmlType'> & BaseUIProps>({
  componentName: 'input',
  exportName: 'Input',
  nativeTypeMatcher: isNativeInputType,
});

const Input = React.forwardRef<HTMLInputElement, InputProps & BaseUIProps>(
  ({ type, htmlType, uiType, ...props }, ref) => {
    // Typed callers select their native control with htmlType. Preserve valid
    // legacy runtime native type values without treating them as visual styles.
    const legacyNative = isNativeInputType(type);
    const nativeType = isNativeInputType(htmlType) ? htmlType : legacyNative ? type : 'text';
    const visualAlias = uiType ?? (legacyNative ? undefined : type);

    // Existing visualType injections in props still keep their precedence
    // inside createHandler. htmlType is never forwarded to family DOM hosts.
    return <NativeInput {...props} ref={ref} type={nativeType} uiType={visualAlias} />;
  }
);

Input.displayName = 'InputHandler';
export default Input;

export type { InputProps };
