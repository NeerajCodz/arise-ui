'use client';

/**
 * Button Handler
 * 
 * Dynamically loads button component based on version, variant, and type.
 * NO hardcoded colors, styles, or variants
 */

import { createHandler } from '../core/create-handler';
import { isNativeButtonType } from '../components/_base/button-native-type';
import type { ButtonProps } from '../types/components/button';
import type { BaseUIProps } from '../types/common';

export const Button = createHandler<ButtonProps & BaseUIProps>({
  componentName: 'button',
  exportName: 'Button',
  // Visual aliases never reach the DOM type attribute. Recognize valid native
  // values injected by composing primitives such as a Radix Dialog trigger.
  nativeTypeMatcher: isNativeButtonType
});

Button.displayName = 'Button';

export default Button;

export type { ButtonProps };
