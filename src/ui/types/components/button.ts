/**
 * Button Component Type Definitions
 */

import type { Version, Variant, VariantColors, Size } from '../common';
import type React from 'react';
import type { ButtonType as ButtonVisualType } from '../../components/_base/button';
import type { NativeButtonType } from '../../components/_base/button-native-type';

/**
 * All available versions for Button component
 */
export type ButtonVersion = Version;

/**
 * Button variants (color/semantic layer)
 */
export type ButtonVariant = Variant;

/**
 * Button-specific types (visual treatment)
 */
export type ButtonType = 'default' | 'solid' | 'outline' | 'ghost' | 'link' | 'disabled' | 'inverse' | 'contrast' | 'soft';



/**
 * Button component props
 */
export interface ButtonProps extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'type'> {
  /** Design system version to use */
  version?: ButtonVersion;
  /** Color/semantic variant */
  variant?: ButtonVariant;
  /** Visual treatment type (legacy alias for visualType). */
  type?: ButtonType;
  /** Explicit visual treatment, independent of native form behavior. */
  visualType?: ButtonVisualType;
  /** Native HTML button type; actual button elements default to button. Custom Slot targets own their native type. */
  htmlType?: NativeButtonType;
  /** Render a child through Slot; some visual families wrap children and limit this option. */
  asChild?: boolean;
  /** Size of the button */
  size?: Size;
  /** Variant color tokens injected by handlers */
  colors?: VariantColors;
  /** Whether button is in loading state */
  loading?: boolean;
  /** Icon to display before text */
  iconBefore?: React.ReactNode;
  /** Icon to display after text */
  iconAfter?: React.ReactNode;
  /** Whether button should take full width of container */
  fullWidth?: boolean;
  /** Additional CSS classes */
  className?: string;
  /** Inline styles */
  style?: React.CSSProperties;
  /** Child content */
  children?: React.ReactNode;
  /** Visual effects */
  effects?: string;
}

/**
 * Button component ref type
 */
export type ButtonRef = HTMLButtonElement;

/**
 * Button component type with ref forwarding
 */
export type ButtonComponent = React.ForwardRefExoticComponent<
  ButtonProps & React.RefAttributes<ButtonRef>
>;
