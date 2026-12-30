/**
 * Card Component Type Definitions
 */

import { type Version, type Variant, type VariantColors, type Size, type BaseUIProps, VERSIONS } from '../common';
import type React from 'react';

/**
 * All available versions for Card component (all 21 version names)
 */
export type CardVersion = Version;

/**
 * Card variants (color/semantic layer)
 */
export type CardVariant = Variant;

/**
 * Card-specific types (visual treatment)
 */
export type CardType = 'default' | 'solid' | 'outline' | 'ghost' | 'elevated' | 'flat' | 'inverse' | 'contrast' | 'soft';



/**
 * Card component props
 */
export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Design system version to use */
  version?: CardVersion;
  /** Color/semantic variant */
  variant?: CardVariant;
  /** Visual treatment type */
  type?: CardType;
  /** Variant color tokens injected by handlers */
  colors?: VariantColors;
  /** Size of the card */
  size?: Size;
  /** Whether card is hoverable */
  hoverable?: boolean;
  /** Whether card is clickable */
  clickable?: boolean;
  /** Whether card has padding */
  padded?: boolean;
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
 * The Card families that render the caller's element through CardBase Slot.
 * Ordinary Cards keep accepting the full, open-ended CardVersion.
 */
type CardSlotVersion =
  | 'angular-corner' | 'border' | 'circuit-board' | 'compact' | 'data-panel'
  | 'default' | 'energy-shield' | 'holo-frame' | 'large' | 'pill'
  | 'quantum-gate' | 'raised' | 'tactical-hud' | 'tech-panel' | 'terminal-window';

type CardNativeHostProps =
  | { asChild?: false }
  | { asChild: boolean; children: React.ReactElement };

type CardFamilyHostProps = CardNativeHostProps & (
  | { version?: CardSlotVersion; showLights?: never }
  | { version: 'tech-panel'; showLights?: boolean }
);

/**
 * Props accepted by the public Card component, including family-specific options.
 * Omitted version resolves to default. A slotted Card requires one caller-owned
 * element; Tech Panel's decorative lights are omitted when asChild is true.
 * The public Card ref retains HTMLDivElement for compatibility; attach a
 * specifically typed ref to the caller-owned child for its actual host.
 *
 * CardProps remains the common/extendable interface for ordinary Card callers.
 */
export type CardComponentProps = CardProps & BaseUIProps & (
  | { asChild?: never; showLights?: never }
  | CardFamilyHostProps
);

/**
 * Card header props
 */
export interface CardHeaderProps extends React.HTMLAttributes<HTMLDivElement> {
  version?: CardVersion;
  variant?: CardVariant;
  type?: CardType;
  colors?: VariantColors;
  className?: string;
  children?: React.ReactNode;
}

/**
 * Card content props
 */
export interface CardContentProps extends React.HTMLAttributes<HTMLDivElement> {
  version?: CardVersion;
  variant?: CardVariant;
  type?: CardType;
  colors?: VariantColors;
  className?: string;
  children?: React.ReactNode;
}

/**
 * Card footer props
 */
export interface CardFooterProps extends React.HTMLAttributes<HTMLDivElement> {
  version?: CardVersion;
  variant?: CardVariant;
  type?: CardType;
  colors?: VariantColors;
  className?: string;
  children?: React.ReactNode;
}

/**
 * Card title props
 */
export interface CardTitleProps extends React.HTMLAttributes<HTMLHeadingElement> {
  version?: CardVersion;
  variant?: CardVariant;
  type?: CardType;
  colors?: VariantColors;
  className?: string;
  children?: React.ReactNode;
}

/**
 * Card description props
 */
export interface CardDescriptionProps extends React.HTMLAttributes<HTMLParagraphElement> {
  version?: CardVersion;
  variant?: CardVariant;
  type?: CardType;
  colors?: VariantColors;
  className?: string;
  children?: React.ReactNode;
}

/**
 * Card component ref type
 */
export type CardRef = HTMLDivElement;

/**
 * Card component type with ref forwarding
 */
export interface CardVersionConfig {
  version: CardVersion;
  name: string;
  enabled: boolean;
  description: string;
  features: string[];
}

export const CARD_VERSION_CONFIGS: Record<CardVersion, CardVersionConfig> = {} as any;

VERSIONS.forEach(v => {
  CARD_VERSION_CONFIGS[v] = {
    version: v,
    name: v.split('-').map(s => s.charAt(0).toUpperCase() + s.slice(1)).join(' '),
    enabled: true,
    description: `${v} style card`,
    features: ['responsive', 'thematic']
  };
});

