import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import type { Variant } from '../../types/common';
import { VARIANT_OPTIONS } from '../../config/variants';

import { getVariantColors } from '../handler-factory';
import { VariantStyleProvider, createVariantCssVariables } from '../variant-style-provider';
import { normalizeVariantColors, resolveColorToken } from '../color-token-resolver';
import { getVersionCssVariables } from '../version-token-loader';
import './default-field-placeholder.test';
import './default-checkbox-mark.test';
import './terminal-muted-foreground.test';
import './neon-choice-ink.test';
import '../../components/holo-frame/__tests__/badge-solid-ink.test';

test('resolveColorToken maps known palette tokens to hex colors', () => {
  assert.equal(resolveColorToken('var(--green-500)'), '#22c55e');
  assert.equal(resolveColorToken('var(--slate-800)'), '#1e293b');
  assert.equal(resolveColorToken('var(--cyan-500)'), '#06b6d4');
});

test('resolveColorToken uses fallback when token is unknown', () => {
  assert.equal(resolveColorToken('var(--unknown-token, #123456)'), '#123456');
});

test('normalizeVariantColors resolves nested color token objects', () => {
  const normalized = normalizeVariantColors({
    background: 'var(--emerald-900)',
    border: 'var(--green-600)',
    icon: {
      color: 'var(--green-400)',
      colorHover: 'var(--green-300)',
    },
    accent: {
      primary: 'var(--green-500)',
      secondary: 'var(--emerald-600)',
      glow: 'var(--green-400)',
    },
  });

  assert.equal(normalized.background, '#064e3b');
  assert.equal(normalized.border, '#16a34a');
  assert.equal(normalized.icon?.color, '#4ade80');
  assert.equal(normalized.accent?.primary, '#22c55e');
});

test('all variant json colors are normalized to concrete values', () => {
  const variantsDir = path.resolve(process.cwd(), 'src', 'ui', 'config', 'variants');
  const files = fs.readdirSync(variantsDir).filter((name) => name.endsWith('.json'));

  for (const file of files) {
    const raw = fs.readFileSync(path.join(variantsDir, file), 'utf8');
    const json = JSON.parse(raw) as { colors?: Record<string, unknown> };
    const normalized = normalizeVariantColors(json.colors ?? {});

    const serialized = JSON.stringify(normalized);
    assert.equal(
      serialized.includes('var(--'),
      false,
      `variant ${file} still contains unresolved CSS var token after normalization`
    );
  }
});

test('getVariantColors returns normalized values for semantic variants', () => {
  const variants = ['default', 'success', 'warning', 'destructive', 'info'] as const;

  for (const variant of variants) {
    const colors = getVariantColors(variant);
    const serialized = JSON.stringify(colors);
    assert.equal(
      serialized.includes('var(--'),
      false,
      `getVariantColors(${variant}) returned unresolved token`
    );
  }
});

test('VariantStyleProvider injects resolved CSS variables used by showcase components', () => {
  const html = renderToStaticMarkup(
    <VariantStyleProvider variant="success">
      <button>Button</button>
    </VariantStyleProvider>
  );

  assert.match(html, /--df-accent:\s*#22c55e/i);
  assert.match(html, /--df-surface:\s*#064e3b/i);
  assert.match(html, /--df-text:\s*#dcfce7/i);
  assert.equal(html.includes('var(--'), false);
});

test('createVariantCssVariables defines full df alias set used by components', () => {
  const vars = createVariantCssVariables('warning');
  const typedVars = vars as Record<string, string>;
  const requiredKeys = [
    '--df-accent',
    '--df-accent-foreground',
    '--df-background',
    '--df-bg',
    '--df-border',
    '--df-destructive',
    '--df-error',
    '--df-foreground',
    '--df-muted',
    '--df-muted-foreground',
    '--df-muted-text',
    '--df-ring',
    '--df-secondary',
    '--df-success',
    '--df-surface',
    '--df-text',
    '--df-warning',
  ];

  for (const key of requiredKeys) {
    assert.ok(typedVars[key], `missing css variable ${key}`);
    assert.equal(
      typedVars[key].includes('var(--'),
      false,
      `${key} should be resolved to concrete color`
    );
  }
});

test('all showcase default variants have full concrete css var map', () => {
  const defaults: Variant[] = [
    'default',
    'primary',
    'secondary',
    'success',
    'warning',
    'destructive',
    'info',
    'neutral',
  ];

  for (const variant of defaults) {
    const vars = createVariantCssVariables(variant) as Record<string, string>;
    assert.equal(
      Object.values(vars).some((value) => value.includes('var(--')),
      false,
      `${variant} produced unresolved token`
    );
    assert.ok(vars['--df-accent'], `${variant} missing --df-accent`);
    assert.ok(vars['--df-text'], `${variant} missing --df-text`);
    assert.ok(vars['--df-border'], `${variant} missing --df-border`);
  }
});

test('global df aliases are present in ColorProvider source', () => {
  const providerPath = path.resolve(process.cwd(), 'src', 'ui', 'providers', 'ColorProvider.tsx');
  const source = fs.readFileSync(providerPath, 'utf8');

  const expectedAliases = [
    '--df-accent',
    '--df-accent-foreground',
    '--df-background',
    '--df-bg',
    '--df-border',
    '--df-destructive',
    '--df-error',
    '--df-foreground',
    '--df-muted',
    '--df-muted-foreground',
    '--df-muted-text',
    '--df-ring',
    '--df-secondary',
    '--df-success',
    '--df-surface',
    '--df-text',
    '--df-warning',
  ];

  for (const alias of expectedAliases) {
    assert.equal(
      source.includes(alias),
      true,
      `ColorProvider missing expected alias ${alias}`
    );
  }
});

test('version token loader provides required namespaced tokens', () => {
  const tech = getVersionCssVariables('tech-panel');
  assert.equal(Boolean(tech['--tp-bg']), true);
  assert.equal(Boolean(tech['--tp-accent']), true);

  const glass = getVersionCssVariables('glass-morphism');
  assert.equal(Boolean(glass['--gl-glass-bg']), true);
  assert.equal(Boolean(glass['--gl-accent']), true);

  const angular = getVersionCssVariables('angular-corner');
  assert.equal(Boolean(angular['--ac-bg']), true);
  assert.equal(Boolean(angular['--ac-accent']), true);
});

test('version token loader maps token-schema configs into namespaced css vars', () => {
  const large = getVersionCssVariables('large');
  assert.equal(Boolean(large['--lg-bg']), true);
  assert.equal(Boolean(large['--lg-surface']), true);
  assert.equal(Boolean(large['--lg-accent']), true);
  assert.equal(Boolean(large['--lg-text']), true);
  assert.equal(Boolean(large['--lg-text-dim']), true);

  const matrix = getVersionCssVariables('matrix-grid');
  assert.equal(Boolean(matrix['--mg-bg']), true);
  assert.equal(Boolean(matrix['--mg-grid']), true);
  assert.equal(Boolean(matrix['--mg-grid-bright']), true);
});

test('VariantStyleProvider outputs both df and version token css vars', () => {
  const html = renderToStaticMarkup(
    <VariantStyleProvider variant="primary" version="tech-panel">
      <button>Button</button>
    </VariantStyleProvider>
  );

  assert.equal(html.includes('--df-accent:'), true);
  assert.equal(html.includes('--tp-bg:'), true);
  assert.equal(html.includes('--tp-accent:'), true);
});

test('actual provider default and neutral aliases support readable panel edge and ink', () => {
  const rgb = (hex: string) => {
    assert.match(hex, /^#[0-9a-f]{6}$/i);
    return [1,3,5].map(i => parseInt(hex.slice(i,i+2),16)/255);
  };
  const mix=(a:number[], b:number[], f:number)=>a.map((v,i)=>v*(1-f)+b[i]*f);
  const light=(c:number[])=>c.reduce((sum,v,i)=>sum+[.2126,.7152,.0722][i]*(v<=.04045?v/12.92:((v+.055)/1.055)**2.4),0);
  const contrast=(a:number[],b:number[])=>{ const [lo,hi]=[light(a),light(b)].sort((x,y)=>x-y); return (hi+.05)/(lo+.05); };
  for(const variant of ['default','neutral'] as const) {
    for(const [version,prefix] of [['angular-corner','ac'],['pill','ac'],['honey-comb','hc']] as const) {
      const vars=createVariantCssVariables(variant,version);
      const surface=rgb(vars[`--${prefix}-surface`]), border=rgb(vars[`--${prefix}-border`]), ink=rgb(vars[`--${prefix}-text`]);
      assert.ok(contrast(mix(border,ink,.60),surface)>=3,`${version}/${variant} edge`);
      assert.ok(contrast(ink,surface)>=4.5,`${version}/${variant} ink`);
      if(version==='honey-comb') {
        const bright=getVersionCssVariables('honey-comb')['--hc-accent-bright'];
        assert.equal(bright,'#ffd040'); assert.equal(vars['--hc-accent-bright'],bright);
        assert.ok(contrast(rgb('#000000'),mix(rgb(vars['--hc-accent']),rgb(bright),.60))>=4.5,`${version}/${variant} filled badge`);
      }
    }
  }
  const danger=createVariantCssVariables('destructive','angular-corner');
  const info=createVariantCssVariables('info','angular-corner');
  assert.ok(contrast(rgb('#000000'),rgb(danger['--ac-danger']))>=4.5);
  assert.ok(contrast(rgb('#000000'),rgb(info['--ac-accent']))>=4.5);
  for(const color of ['#44ff44','#ffaa00','#00ccff','#ff0099']) assert.ok(contrast(rgb('#000000'),rgb(color))>=4.5);
});

test('opaque choice accent ink maximizes actual provider contrast without guessing translucency', () => {
  const lum=(hex:string)=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255).reduce((sum,v,i)=>sum+[.2126,.7152,.0722][i]*(v<=.04045?v/12.92:((v+.055)/1.055)**2.4),0);
  const contrast=(a:string,b:string)=>(Math.max(lum(a),lum(b))+.05)/(Math.min(lum(a),lum(b))+.05);
  for(const v of ['angular-corner','pill','honey-comb','quantum-gate','default'] as const) for(const variant of ['default','primary','secondary','accent','neutral','info','success','warning','destructive','inverse','danger-soft','warning-soft','success-soft'] as const) {
    const vars=createVariantCssVariables(variant,v), bg=vars['--df-accent'], ink=vars['--df-accent-foreground'];
    if (/^#[0-9a-f]{6}$/i.test(bg)) {
      assert.ok(contrast(bg,ink)>=4.5,`${v}/${variant}`);
      assert.equal(contrast(bg,ink),Math.max(contrast(bg,'#000000'),contrast(bg,'#ffffff')));
    } else assert.equal(ink,'#ffffff',`${v}/${variant} unknown/translucent fallback`);
  }
  assert.equal(createVariantCssVariables('primary','honey-comb')['--df-accent-foreground'],'#000000');
  assert.equal(getVersionCssVariables('quantum-gate')['--df-accent-foreground'],'hsl(0 0% 0%)');
});

type TestRgb = readonly [number, number, number];

function focusContrast(paint: TestRgb, adjacent: TestRgb): number {
  const luminance = (rgb: TestRgb) => [0.2126, 0.7152, 0.0722].reduce((sum, weight, i) => {
    const channel = rgb[i] / 255;
    return sum + weight * (channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4);
  }, 0);
  const [dark, light] = [luminance(paint), luminance(adjacent)].sort((a, b) => a - b);
  return (light + 0.05) / (dark + 0.05);
}

function focusTestColor(color: string, backdrop: TestRgb): TestRgb {
  const hex = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(color);
  if (hex) return [parseInt(hex[1], 16), parseInt(hex[2], 16), parseInt(hex[3], 16)];
  const rgba = /^rgba\((\d+), (\d+), (\d+), (0\.\d+)\)$/.exec(color);
  assert.ok(rgba, `expected an actual normalized provider color, got ${color}`);
  const a = Number(rgba[4]);
  return [0, 1, 2].map(i => backdrop[i] * (1 - a) + Number(rgba[i + 1]) * a) as [number, number, number];
}

// Bundled document canvas; default Cyan gallery's version backing, including
// the brighter crossing of its two 6% accent grid lines (gallery-chrome.css).
const focusBacking = [[10, 14, 20], [28, 28, 34], [25, 49, 59]] as const;

test('focus ring remains independently visible outside controls on the bundled dark backing', () => {
  const failures: string[] = [];
  for (const variant of VARIANT_OPTIONS) {
    const ring = createVariantCssVariables(variant)['--df-ring'];
    for (const backing of focusBacking) {
      const ratio = focusContrast(focusTestColor(ring, backing), backing);
      if (ratio < 3) failures.push(`${variant} ${ring} on ${backing}: ${ratio.toFixed(2)}:1`);
    }
  }
  assert.deepEqual(failures, []);
});

test('a ring distinguishes the provider surface and hover fill where one shade can cover both', () => {
  const failures: string[] = [];
  for (const variant of VARIANT_OPTIONS) {
    // Solid cyan and the gallery backing are too close for a single paint to
    // contrast 3:1 with both. Its existing control ring sits outside the fill.
    if (variant === 'primary') continue;
    const vars = createVariantCssVariables(variant);
    for (const role of ['--df-surface', '--df-muted'] as const) {
      for (const backing of focusBacking) {
        const adjacent = focusTestColor(vars[role], backing);
        const ratio = focusContrast(focusTestColor(vars['--df-ring'], adjacent), adjacent);
        if (ratio < 3) failures.push(`${variant} ${role}: ${ratio.toFixed(2)}:1`);
      }
    }
  }
  assert.deepEqual(failures, []);
});
