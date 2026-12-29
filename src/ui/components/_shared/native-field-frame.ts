import type { CSSProperties } from 'react';

/** Native fields paint their cut perimeter with background-image layers.
 * Preserve caller-owned paint, borders and clip geometry by leaving the
 * underlying native border/focus outline active instead of conflicting. */
export function nativeFieldFallbackClass(style?: CSSProperties): string {
  const properties = Object.entries(style ?? {}).filter(([, value]) => value != null && value !== '');
  const clip = properties.filter(([key]) => key === 'clipPath' || key === 'WebkitClipPath');
  const native = clip.length > 0 || properties.some(([key]) =>
    key.startsWith('border') || (key.startsWith('background') && key !== 'backgroundColor')
  );
  if (!native) return '';
  const clipped = clip.some(([, value]) => String(value).trim().toLowerCase() !== 'none');
  return clipped ? 'arise-angular-field--native arise-angular-field--native-clipped' : 'arise-angular-field--native';
}
