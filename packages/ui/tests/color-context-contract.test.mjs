import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const source = path => readFileSync(new URL(`../../../${path}`, import.meta.url), 'utf8');

test('public color context declares the actual nullable theme data and configuration', () => {
  const declaration = source('src/ui/types/colors.d.ts').match(/export interface ColorContextValue\s*\{([^}]+)\}/s)?.[1];
  assert.ok(declaration, 'missing public ColorContextValue declaration');
  assert.match(declaration, /\bcolors:\s*ThemeColors\s*\|\s*null\s*;/, 'color data is nullable theme colors, not another context');
  assert.match(declaration, /\bconfig:\s*ColorsConfigFile\s*;/, 'the provider also exposes its configuration');
});

test('provider uses the exported context contract as its context type', () => {
  const provider = source('src/ui/providers/ColorProvider.tsx');
  assert.match(provider, /import type\s*\{[^}]*\bColorContextValue\b[^}]*\}\s*from\s*['"][^'"]+colors\.d\.js['"]/);
  assert.match(provider, /createContext<ColorContextValue\s*\|\s*null>\(null\)/);
});

const colorConfig = () => JSON.parse(source('src/ui/config/colors.json'));

// Independent CSS HSL conversion: evaluate the three phase-shifted triangular
// wave channels, then linearize sRGB for relative luminance.
function luminance(color) {
  const raw = color.trim().replace(/^hsl\((.*)\)$/i, '$1');
  const parsed = /^(-?\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)%\s+(\d+(?:\.\d+)?)%$/.exec(raw);
  assert.ok(parsed, 'expected a concrete HSL color: ' + color);
  const [h, s, l] = parsed.slice(1).map(Number);
  const sat = s / 100, light = l / 100;
  assert.ok(sat >= 0 && sat <= 1 && light >= 0 && light <= 1);
  const a = sat * Math.min(light, 1 - light);
  const rgb = [0, 8, 4].map(n => {
    const k = ((n + h / 30) % 12 + 12) % 12;
    return light - a * Math.max(-1, Math.min(k - 3, 9 - k, 1));
  });
  return rgb.reduce((sum, channel, index) => sum +
    [0.2126, 0.7152, 0.0722][index] * (channel <= 0.04045 ?
      channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4), 0);
}

function assertContrast(paint, background, minimum, label) {
  const a = luminance(paint), b = luminance(background);
  const actual = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
  assert.ok(actual >= minimum, label + ': ' + actual.toFixed(2) + ':1 < ' + minimum);
}

test('Dark stays genuinely monochrome and dark, with readable text across its resting surfaces', () => {
  const config = colorConfig();
  assert.deepEqual(config.themes.filter(theme => theme.enabled).map(theme => theme.id), ['cyan', 'dark']);
  const dark = config.themes.find(theme => theme.id === 'dark').colors[0];
  const surfaces = [dark.surface.background, dark.container.background];
  assert.ok(luminance(surfaces[0]) < 0.06, 'Dark document surface must actually be dark');
  assert.ok(luminance(surfaces[1]) > luminance(surfaces[0]) && luminance(surfaces[1]) < 0.1,
    'Dark container should be subtly raised, not light');
  for (const surface of surfaces) {
    for (const [role, color] of Object.entries(dark.text.heading)) assertContrast(color, surface, 4.5, 'dark heading ' + role);
    for (const [role, color] of Object.entries(dark.text.roles)) {
      if (!['disabled', 'placeholder'].includes(role)) assertContrast(color, surface, 4.5, 'dark text ' + role);
    }
    for (const [role, color] of Object.entries(dark.text.link)) {
      if (role !== 'disabled') assertContrast(color, surface, 4.5, 'dark link ' + role);
    }
  }
  for (const type of ['primary','secondary','accent','muted','solid','input','surface','container']) {
    for (const color of Object.values(dark[type])) assert.match(color, /^0 0% \d+(?:\.\d+)?%$/, 'Dark palette must remain achromatic');
  }
});

test('Dark interactive fills preserve text, field edges, and focus contrast through hover and active states', () => {
  const dark = colorConfig().themes.find(theme => theme.id === 'dark').colors[0];
  for (const type of ['primary','secondary','accent','solid']) {
    for (const state of ['base','hover','active']) {
      assertContrast(dark[type].foreground, dark[type][state], 4.5, 'dark ' + type + ' ' + state + ' ink');
    }
  }
  for (const type of ['muted','input','surface','container']) {
    for (const state of ['background','hover','active']) {
      assertContrast(dark[type].foreground, dark[type][state], 4.5, 'dark ' + type + ' ' + state + ' ink');
    }
  }
  assertContrast(dark.text.roles.placeholder, dark.input.background, 4.5, 'dark placeholder');
  assertContrast(dark.input.border, dark.input.background, 3, 'dark input boundary');
  assertContrast(dark.surface.border, dark.surface.background, 3, 'dark canvas boundary');
  assertContrast(dark.container.border, dark.container.background, 3, 'dark container boundary');
  for (const background of [dark.surface.background,dark.container.background,dark.input.background]) {
    assertContrast(dark.primary.ring, background, 3, 'dark primary focus on adjacent surface');
    assertContrast(dark.input.ring, background, 3, 'dark input focus on adjacent surface');
  }
});
