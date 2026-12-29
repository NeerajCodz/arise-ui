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
