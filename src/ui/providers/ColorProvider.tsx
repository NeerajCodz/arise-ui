/**
 * ColorProvider Component
 * Loads colors.json, manages color themes, and injects CSS variables
 * Source: dynamic_theme.md - Provider architecture pattern
 */

import React, { createContext, useCallback, useEffect, useMemo, useState } from 'react';
import type { ColorContextValue, ColorsConfigFile, ColorVariables, ThemeColors } from '../types/colors.d.js';
import colorsConfig from '../config/colors.json';
import { generateSemanticCssVariables, toHslColor } from '../../../packages/tokens/src/index.ts';
import { getVersionCssVariables, getVersionTokenPrefix } from '../core/version-token-loader';
import { VERSIONS } from '../types/common.ts';

/**
 * Color Context - Provides color data and setters to entire app
 */
export const ColorContext = createContext<ColorContextValue | null>(null);

interface ColorProviderProps {
  children: React.ReactNode;
  defaultTheme?: string;
}

// The built-in theme config contains raw HSL channels. Unknown CSS color
// forms keep their declared candidate; no contrast guarantee is made on
// caller-defined colors or backgrounds outside these known palette roles.
function hslLuminance(color: string): number | undefined {
  const parts = /^(-?\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)%\s+(\d+(?:\.\d+)?)%$/.exec(color.trim());
  if (!parts) return undefined;
  const [h, s, l] = parts.slice(1).map(Number);
  if (s > 100 || l > 100) return undefined;
  const hue = ((h % 360) + 360) % 360 / 60;
  const saturation = s / 100;
  const light = l / 100;
  const c = (1 - Math.abs(2 * light - 1)) * saturation;
  const x = c * (1 - Math.abs(hue % 2 - 1));
  const m = light - c / 2;
  const rgb = hue < 1 ? [c,x,0] : hue < 2 ? [x,c,0] : hue < 3 ? [0,c,x] :
    hue < 4 ? [0,x,c] : hue < 5 ? [x,0,c] : [c,0,x];
  const linear = (value: number) => {
    const channel = value + m;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * linear(rgb[0]) + 0.7152 * linear(rgb[1]) + 0.0722 * linear(rgb[2]);
}

function selectPalettePaint(candidates: readonly string[], backgrounds: readonly string[], minimum: number): string {
  const known = backgrounds.map(hslLuminance).filter((value): value is number => value !== undefined);
  if (!known.length || known.length !== backgrounds.length) return candidates[0];
  let best = candidates[0];
  let bestRatio = -Infinity;
  // Prefer a declared palette shade that satisfies all known adjacent
  // backgrounds. Solid white/black are last resorts for a readable role.
  for (const candidate of [...candidates, '0 0% 0%', '0 0% 100%']) {
    const value = hslLuminance(candidate);
    if (value === undefined) continue;
    const ratio = Math.min(...known.map(background =>
      (Math.max(value, background) + 0.05) / (Math.min(value, background) + 0.05)));
    if (ratio >= minimum) return candidate;
    if (ratio > bestRatio) { best = candidate; bestRatio = ratio; }
  }
  return best;
}

/** Compose the selected palette independently from the visual-family tokens. */
function generateColorVariables(themeColors: ThemeColors): ColorVariables {
  const vars: ColorVariables = {};

  // Preserve each actual family-specific namespace (including Pill's
  // Angular prefix) and the default family's structural fallback tokens.
  // Foreign --df-* and unprefixed legacy aliases belong to family scopes,
  // never to the selected document palette.
  for (const version of VERSIONS) {
    const prefix = `--${getVersionTokenPrefix(version)}-`;
    for (const [name, value] of Object.entries(getVersionCssVariables(version))) {
      if (name.startsWith(prefix)) vars[name] = value;
    }
  }

  // Raw channel compatibility: consumers may wrap these in hsl().
  const colorTypes = ['primary', 'secondary', 'accent', 'muted', 'solid', 'input', 'surface', 'container'] as const;
  const states = ['base', 'background', 'foreground', 'hover', 'border', 'ring', 'active'] as const;
  for (const type of colorTypes) {
    for (const state of states) vars[`--${type}-${state}`] = themeColors[type][state];
  }
  // Keep the effective color format of the legacy shared aliases previously
  // inherited from Ghost and Border. Direct var(--text-*) component paint
  // needs a complete CSS color, while typed per-state channels remain raw.
  vars['--background'] = toHslColor(themeColors.surface.background);
  vars['--foreground'] = toHslColor(themeColors.surface.foreground);
  vars['--text-primary'] = toHslColor(themeColors.text.roles.primary);
  vars['--text-secondary'] = toHslColor(themeColors.text.roles.secondary);
  vars['--text-base'] = themeColors.surface.foreground;
  vars['--border-base'] = themeColors.surface.border;

  const surface = themeColors.container.background || themeColors.surface.background;
  const adjacentSurfaces = [
    themeColors.surface.background, surface, themeColors.muted.background, themeColors.input.background,
  ];
  const paint = (candidates: readonly string[], backgrounds: readonly string[], minimum: number) =>
    toHslColor(selectPalettePaint(candidates, backgrounds, minimum));
  const solidInk = (type: 'primary' | 'secondary') => paint(
    [themeColors[type].foreground, themeColors.text.inverse.heading, themeColors.surface.foreground],
    [themeColors[type].base, themeColors[type].hover, themeColors[type].active], 4.5);

  // All default semantic aliases are complete CSS colors and belong to the
  // selected palette, not whichever visual family happens to load last.
  vars['--df-bg'] = toHslColor(themeColors.surface.background);
  vars['--df-background'] = vars['--df-bg'];
  vars['--df-surface'] = toHslColor(surface);
  vars['--df-text'] = toHslColor(themeColors.surface.foreground);
  vars['--df-foreground'] = vars['--df-text'];
  vars['--df-card'] = vars['--df-surface'];
  vars['--df-card-foreground'] = toHslColor(themeColors.container.foreground);
  vars['--df-popover'] = vars['--df-surface'];
  vars['--df-popover-foreground'] = vars['--df-card-foreground'];
  vars['--df-primary'] = toHslColor(themeColors.primary.base);
  vars['--df-primary-foreground'] = solidInk('primary');
  vars['--df-secondary'] = toHslColor(themeColors.secondary.base);
  vars['--df-secondary-foreground'] = solidInk('secondary');
  vars['--df-accent'] = toHslColor(themeColors.accent.base);
  vars['--df-accent-hover'] = toHslColor(themeColors.accent.hover);
  // Several direct family controls also use this generic foreground over
  // their own accent, not just the selected document accent. Keep neutral
  // filled ink rather than tinting it and breaking those existing roles.
  vars['--df-accent-foreground'] = paint(
    ['0 0% 0%', '0 0% 100%'],
    [themeColors.accent.base, themeColors.accent.hover, themeColors.accent.active], 4.5);
  vars['--df-muted'] = toHslColor(themeColors.muted.background);
  vars['--df-muted-text'] = paint(
    [themeColors.text.roles.secondary, themeColors.muted.foreground, themeColors.surface.foreground],
    adjacentSurfaces.slice(0, 3), 4.5);
  vars['--df-muted-foreground'] = vars['--df-muted-text'];
  vars['--text-muted'] = paint(
    [themeColors.muted.foreground, themeColors.text.roles.secondary, themeColors.surface.foreground],
    adjacentSurfaces, 4.5);
  // The generic border identifies controls as well as panels. The raw
  // surface.border above remains available for subtler decorative edges.
  vars['--df-border'] = paint(
    [themeColors.surface.border, themeColors.input.border, themeColors.surface.ring, themeColors.surface.foreground],
    adjacentSurfaces, 3);
  vars['--df-input'] = paint(
    [themeColors.input.border, themeColors.input.ring, themeColors.input.foreground],
    adjacentSurfaces, 3);
  vars['--df-ring'] = paint(
    [themeColors.primary.ring, themeColors.input.ring, themeColors.accent.ring, themeColors.accent.base, themeColors.surface.foreground],
    adjacentSurfaces, 3);

  vars['--df-success'] = toHslColor('142 70% 50%');
  vars['--df-warning'] = toHslColor('41 100% 55%');
  vars['--df-destructive'] = toHslColor('0 100% 60%');
  vars['--df-error'] = vars['--df-destructive'];
  // Shared semantic colors retain ownership after the selected palette and
  // family namespaces; their solid destructive ink uses the same contrast rule.
  const semantic = generateSemanticCssVariables();
  vars['--df-destructive-foreground'] = paint(
    [themeColors.text.inverse.heading, themeColors.surface.foreground],
    [semantic['--destructive-base'], semantic['--destructive-hover'], semantic['--destructive-active']]
      .filter(Boolean), 4.5);
  Object.assign(vars, semantic);

  return vars;
}

/**
 * Inject CSS variables into document root
 */
function injectCSSVariables(variables: ColorVariables) {
  const root = document.documentElement;
  
  Object.entries(variables).forEach(([varName, hslValue]) => {
    root.style.setProperty(varName, hslValue);
  });
}

/**
 * ColorProvider - Manages color theme configuration
 */
export const ColorProvider: React.FC<ColorProviderProps> = ({ 
  children, 
  defaultTheme = 'cyan' 
}) => {
  const config = colorsConfig as ColorsConfigFile;
  const [currentTheme, setCurrentTheme] = useState(defaultTheme);
  // The first server/client render and subsequent theme changes have one
  // coherent context value. Updating the root remains a client-only effect.
  const colors = useMemo<ThemeColors | null>(() =>
    config.themes.find(theme => theme.id === currentTheme)?.colors?.[0] ?? null,
    [currentTheme, config]);
  const variables = useMemo<ColorVariables>(() => colors ? generateColorVariables(colors) : {}, [colors]);

  useEffect(() => {
    if (!colors) return;
    injectCSSVariables(variables);
    localStorage.setItem('color-theme', currentTheme);
  }, [colors, variables, currentTheme]);

  const handleSetTheme = useCallback((themeId: string) => {
    const exists = config.themes.some(t => t.id === themeId && t.enabled);
    if (exists) {
      setCurrentTheme(themeId);
    }
  }, [config]);

  const value = useMemo(() => ({
    colors,
    variables,
    currentTheme,
    setTheme: handleSetTheme,
    config,
  }), [colors, variables, currentTheme, handleSetTheme, config]);

  return (
    <ColorContext.Provider value={value}>
      {children}
    </ColorContext.Provider>
  );
};

export default ColorProvider;
