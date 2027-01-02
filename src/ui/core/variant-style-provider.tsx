/**
 * Variant CSS Provider
 * Injects variant colors as CSS custom properties so components can use them
 */

import React, { useEffect, useMemo } from 'react';
import { Variant, Version } from '../types/common';
import { getVariantColors } from '../core/handler-factory';
import { getVersionCssVariables, getVersionTokenPrefix } from './version-token-loader';

interface VariantStyleProviderProps {
  variant: Variant;
  version?: Version;
  children: React.ReactNode;
}

const outerFocusBackdropLuminance = luminanceOfOpaqueHex('#19313b')!;

function luminanceOfOpaqueHex(color: string): number | undefined {
  const hex = color.trim().replace(/^#/, '');
  if (!/^[0-9a-f]{6}$/i.test(hex)) return undefined;
  const linear = (start: number) => {
    const value = parseInt(hex.slice(start, start + 2), 16) / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * linear(0) + 0.7152 * linear(2) + 0.0722 * linear(4);
}

function contrastRatio(a: number, b: number): number {
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

function accentInk(color: string): string {
  const luminance = luminanceOfOpaqueHex(color);
  // Unknown and translucent colors keep the previous fallback. Their contrast
  // depends on the background, which this provider does not own.
  if (luminance === undefined) return '#ffffff';
  return contrastRatio(luminance, 0) >= contrastRatio(luminance, 1) ? '#000000' : '#ffffff';
}

// The Neon choice controls have a known opaque list/fill in the opaque
// showcase variants. Keep an already-readable authored label; choose the
// established neutral foreground only when its actual surface requires it.
function neonChoiceSurfaceInk(surface: string, preferred: string): string {
  const backing = luminanceOfOpaqueHex(surface);
  const ink = luminanceOfOpaqueHex(preferred);
  if (backing === undefined) return preferred;
  if (ink !== undefined && contrastRatio(backing, ink) >= 4.5) return preferred;
  return accentInk(surface);
}

// Honey's Trigger frame is drawn inside its native fill. Preserve the authored
// amber roles wherever readable; a paired role is needed on the bright palettes.
// The selected marker is only needed when the two opaque surfaces are too close.
function honeyTabColors(surface: string, accent: string, paired: string, text: string,
  secondary: string, primary: string, bright: string) {
  const fallback = {
    '--hc-tabs-inactive-ink': 'initial', '--hc-tabs-hover-ink': 'initial',
    '--hc-tabs-selected-ink': 'initial', '--hc-tabs-inactive-focus': 'initial',
    '--hc-tabs-active-focus': 'initial', '--hc-tabs-selected-frame': 'initial',
    '--hc-tabs-selected-width': '0px', '--hc-tabs-selected-forced-width': '0px',
  };
  const backing = luminanceOfOpaqueHex(surface), selected = luminanceOfOpaqueHex(accent);
  if (backing === undefined || selected === undefined) return fallback;
  const on = (paint: string, background: string, luminance: number) => {
    let ink = luminanceOfOpaqueHex(paint);
    const rgba = /^rgba\(\s*(\d+),\s*(\d+),\s*(\d+),\s*([\d.]+)\s*\)$/.exec(paint);
    if (ink === undefined && rgba) {
      const [r, g, b, alpha] = rgba.slice(1).map(Number);
      if ([r, g, b].every(n => n >= 0 && n <= 255) && alpha >= 0 && alpha <= 1) {
        const rgb = [1, 3, 5].map((i, c) =>
          Math.round([r, g, b][c] * alpha + parseInt(background.slice(i, i + 2), 16) * (1 - alpha)));
        ink = luminanceOfOpaqueHex('#' + rgb.map(n => n.toString(16).padStart(2, '0')).join(''));
      }
    }
    return ink === undefined ? 0 : contrastRatio(ink, luminance);
  };
  const listContrast = (paint: string) => on(paint, surface, backing);
  const selectedContrast = (paint: string) => on(paint, accent, selected);
  const inactive = [secondary, primary, text].find(paint => listContrast(paint) >= 4.5) ?? accentInk(surface);
  const hover = [accent, bright, inactive].find(paint => listContrast(paint) >= 4.5) ?? inactive;
  const inactiveFocus = [bright, inactive].find(paint => listContrast(paint) >= 3) ?? inactive;
  const weak = contrastRatio(backing, selected) < 3;
  const marker = [paired, text].find(paint =>
    listContrast(paint) >= 3 && selectedContrast(paint) >= 3) ?? paired;
  const activeFocus = [surface, marker, paired].find(paint => selectedContrast(paint) >= 3) ?? paired;
  return {
    '--hc-tabs-inactive-ink': inactive, '--hc-tabs-hover-ink': hover,
    '--hc-tabs-selected-ink': paired, '--hc-tabs-inactive-focus': inactiveFocus,
    '--hc-tabs-active-focus': activeFocus, '--hc-tabs-selected-frame': marker,
    '--hc-tabs-selected-width': weak ? '1px' : '0px',
    '--hc-tabs-selected-forced-width': '1px',
  };
}

// Tactical default Cards own an 80% surface, not the entire document. These
// samples are the bundled dark canvas, plain gallery and brightest cyan grid
// crossing. Do not infer contrast on arbitrary or translucent backings.
const tacticalCardBackings = [[10, 14, 20], [28, 28, 34], [25, 49, 59]] as const;

function tacticalCardRgbHex(rgb: readonly number[]): string {
  return '#' + rgb.map(value => Math.round(value).toString(16).padStart(2, '0')).join('');
}

function tacticalCardMarkHex(value: string): string | undefined {
  if (luminanceOfOpaqueHex(value) !== undefined) return value;
  // The existing family markers are stored as normalized opaque HSL tokens.
  const match = /^hsl\(([\d.]+) ([\d.]+)% ([\d.]+)%\)$/.exec(value);
  if (!match) return undefined;
  const [, hue, saturation, lightness] = match.map(Number);
  const s = saturation / 100, l = lightness / 100;
  if (s > 1 || l > 1) return undefined;
  const a = s * Math.min(l, 1 - l);
  const channel = (n: number) => {
    const k = (n + hue / 30) % 12;
    return 255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)));
  };
  return tacticalCardRgbHex([channel(0), channel(8), channel(4)]);
}

function tacticalDefaultCardColors(surface: string, preferred: string, text: string, bracket: string, pip: string) {
  // A guaranteed-invalid custom-property value delegates to the existing
  // caller-resolvable token in CSS, including when providers change role.
  const inherit = 'initial';
  const stockMarkers = {
    '--_arise-tactical-stock-bracket': bracket,
    '--_arise-tactical-stock-pip': pip,
  };
  if (luminanceOfOpaqueHex(surface) === undefined) return {
    ...stockMarkers,
    '--th-card-default-foreground': inherit,
    '--th-card-default-bracket': inherit,
    '--th-card-default-pip': inherit,
  };
  const hex = surface.trim().replace(/^#/, '');
  const rgb = [0, 2, 4].map(index => parseInt(hex.slice(index, index + 2), 16));
  const fills = tacticalCardBackings.map(back => luminanceOfOpaqueHex(
    tacticalCardRgbHex(rgb.map((channel, index) => channel * .8 + back[index] * .2)),
  )!);
  const minContrast = (paint: string) => {
    const value = luminanceOfOpaqueHex(paint);
    return value === undefined ? 0 : Math.min(...fills.map(fill => contrastRatio(value, fill)));
  };
  const neutral = minContrast('#000000') >= minContrast('#ffffff') ? '#000000' : '#ffffff';
  const ink = [preferred, text].find(paint => minContrast(paint) >= 4.5) ?? neutral;
  const marker = (paint: string) => {
    const known = tacticalCardMarkHex(paint);
    // Keep stock green whenever it already works; only a failed opaque
    // stock marker borrows the proven card foreground, not a broad palette.
    return known && minContrast(known) < 3 ? ink : inherit;
  };
  return {
    ...stockMarkers,
    '--th-card-default-foreground': ink,
    '--th-card-default-bracket': marker(bracket),
    '--th-card-default-pip': marker(pip),
  };
}

function focusRingColor(preferred: readonly (string | undefined)[], adjacentSurfaces: readonly string[]): string {
  const adjacent = adjacentSurfaces
    .map(luminanceOfOpaqueHex)
    .filter((value): value is number => value !== undefined);
  let outsideColor: string | undefined;
  // Check the brightest default gallery backing (including its grid, #19313b),
  // and prefer a role that also works on the opaque variant surface/hover fill.
  // A decorative translucent edge must not become the only focus indicator.
  for (const color of [...preferred, '#6e8098', '#ffffff']) {
    if (!color) continue;
    const luminance = luminanceOfOpaqueHex(color);
    if (luminance === undefined || contrastRatio(luminance, outerFocusBackdropLuminance) < 3) continue;
    outsideColor ??= color;
    if (adjacent.every(surface => contrastRatio(luminance, surface) >= 3)) return color;
  }
  // Some bright fills cannot share a single contrasting shade with the dark
  // backing. Preserve contrast on the backing, where the outer ring is drawn.
  return outsideColor ?? '#ffffff';
}

export function createVariantCssVariables(variant: Variant, version: Version = 'default'): Record<string, string> {
  const colors = getVariantColors(variant);
  const success = getVariantColors('success');
  const warning = getVariantColors('warning');
  const destructive = getVariantColors('destructive');
  const versionVariables = getVersionCssVariables(version);
  const tokenPrefix = getVersionTokenPrefix(version);
  const prefixed = (name: string) => `--${tokenPrefix}-${name}`;

  const accentPrimary = colors.accent?.primary || colors.base || '#06b6d4';
  const accentForeground = accentInk(accentPrimary);

  const surface = colors.background || colors.muted || '#1a1d2e';
  const text = colors.foreground || colors.text || '#ffffff';
  const border = colors.border || '#2a2e4d';
  const muted = colors.muted || colors.backgroundHover || '#2a2e4d';
  const glow = colors.glow || colors.accent?.glow || '#22d3ee';
  const focus = focusRingColor(
    [colors.borderHover || colors.accent?.secondary || border, accentPrimary, glow, text],
    [surface, muted],
  );

  return {
    ...versionVariables,
    // Core vars
    '--df-accent': accentPrimary,
    '--df-accent-hover': colors.accent?.secondary || colors.borderHover || border,
    '--df-accent-foreground': accentForeground,
    '--df-surface': surface,
    '--df-bg': colors.background || '#0a0b14',
    '--df-background': colors.background || '#0a0b14',
    '--df-text': text,
    '--df-foreground': text,
    '--df-border': border,
    '--df-muted': muted,
    '--df-muted-text': colors.textHover || text,
    '--df-muted-foreground': colors.textHover || text,
    '--df-ring': focus,
    '--df-secondary': muted,
    '--df-glow': glow,

    // Semantic aliases used by many components
    '--df-success': success.accent?.primary || success.base || '#22c55e',
    '--df-warning': warning.accent?.primary || warning.base || '#eab308',
    '--df-destructive': destructive.accent?.primary || destructive.base || '#ef4444',
    '--df-error': destructive.accent?.primary || destructive.base || '#ef4444',

    // Mirror semantic tokens into active version namespace so version-scoped
    // components (`--tp-*`, `--mg-*`, etc.) react to variant changes too.
    [prefixed('accent')]: accentPrimary,
    [prefixed('accent-dim')]: colors.accent?.secondary || colors.borderHover || border,
    [prefixed('text')]: text,
    [prefixed('text-dim')]: colors.textHover || text,
    [prefixed('border')]: border,
    [prefixed('surface')]: surface,
    [prefixed('bg')]: colors.background || '#0a0b14',
    [prefixed('primary')]: accentPrimary,
    [prefixed('secondary')]: muted,
    [prefixed('success')]: success.accent?.primary || success.base || '#22c55e',
    [prefixed('warning')]: warning.accent?.primary || warning.base || '#eab308',
    [prefixed('destructive')]: destructive.accent?.primary || destructive.base || '#ef4444',
    [prefixed('danger')]: destructive.accent?.primary || destructive.base || '#ef4444',
    [prefixed('critical')]: destructive.accent?.primary || destructive.base || '#ef4444',
    ...(tokenPrefix === 'hc' ? honeyTabColors(colors.background || '#0a0b14', accentPrimary, accentForeground, text,
      versionVariables['--hc-text-secondary'], versionVariables['--hc-text-primary'], versionVariables['--hc-accent-bright']) : {}),
    ...(tokenPrefix === 'th' ? tacticalDefaultCardColors(surface, accentPrimary, text,
      versionVariables['--th-bracket'], versionVariables['--th-pip']) : {}),
    // Keep the full accent/surface colors and existing aliases untouched:
    // the choice indicator and selected tab text need separate foregrounds.
    // Translucent variants retain their authored text; we do not claim
    // backdrop-independent contrast for those colors.
    ...(tokenPrefix === 'ne' ? {
      '--ne-choice-selected-foreground': luminanceOfOpaqueHex(accentPrimary) === undefined ? text : accentForeground,
      '--ne-choice-surface-foreground': neonChoiceSurfaceInk(colors.background || '#0a0b14', text),
    } : {}),
  };
}

/**
 * Provider that injects variant and version CSS custom properties
 * Maps colors/tokens to the variables that components expect.
 */
export function VariantStyleProvider({ variant, version = 'default', children }: VariantStyleProviderProps) {
  const cssVars = useMemo(() => createVariantCssVariables(variant, version), [variant, version]);

  useEffect(() => {
    if (typeof document === 'undefined') {
      return;
    }

    const root = document.documentElement;
    const previous = new Map<string, string>();
    for (const [name, value] of Object.entries(cssVars)) {
      previous.set(name, root.style.getPropertyValue(name));
      root.style.setProperty(name, value);
    }

    return () => {
      for (const [name, value] of previous.entries()) {
        if (value) {
          root.style.setProperty(name, value);
        } else {
          root.style.removeProperty(name);
        }
      }
    };
  }, [cssVars]);

  return (
    <div style={cssVars as React.CSSProperties} className="w-full h-full">
      {children}
    </div>
  );
}
