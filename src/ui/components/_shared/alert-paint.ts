import type { AlertType, AlertVariant } from '../_base/alert';

// Angular and Pill share the AC palette, not the same geometry.
const tones: Record<AlertVariant, string> = {
  default: '[--alert-tone:color-mix(in_srgb,var(--ac-border)_40%,var(--ac-text,var(--ac-edge-light)))]',
  info: '[--alert-tone:var(--ac-accent)]',
  success: '[--alert-tone:var(--color-success)]',
  warning: '[--alert-tone:var(--color-warning)]',
  destructive: '[--alert-tone:var(--ac-danger)]',
};

const surfaces: Record<AlertType, string> = {
  default: 'bg-[var(--ac-surface)]',
  outline: 'bg-transparent',
  solid: 'bg-[var(--alert-tone)]',
  soft: 'bg-[color-mix(in_oklab,var(--alert-tone)_10%,var(--ac-surface))]',
  tinted: 'bg-[color-mix(in_oklab,var(--alert-tone)_20%,var(--ac-surface))]',
  subtle: 'bg-[var(--ac-surface)]/60',
  elevated: 'bg-[var(--ac-surface)] shadow-lg',
};

export function alertPaint(variant: AlertVariant, type: AlertType) {
  const solid = type === 'solid' && variant !== 'default';
  return [
    tones[variant] ?? tones.default,
    type === 'solid' && variant === 'default' ? surfaces.default : (surfaces[type] ?? surfaces.default),
    type === 'soft' || type === 'subtle' ? '[--alert-stroke:0px]' : '[--alert-stroke:2px]',
    solid ? 'text-black' : 'text-[var(--ac-text,var(--text-primary,var(--color-foreground)))]',
  ].join(' ');
}
