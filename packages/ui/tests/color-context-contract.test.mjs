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

test('real ColorProvider and useColors expose the selected palette on first render, not the last component family', async () => {
  const React = (await import('react')).default;
  const { renderToStaticMarkup } = await import('react-dom/server');
  // This existing CI entry uses native Node; use the already locked tsx
  // loader to exercise the actual public provider/hook and JSX implementation.
  const { register } = await import('tsx/esm/api');
  const loader = register({ namespace: 'arise-color-provider-contract' });
  try {
    const { ColorProvider } = await loader.import('../../../src/ui/providers/ColorProvider.tsx', import.meta.url);
    const { useColors } = await loader.import('../../../src/ui/hooks/useColorTheme.ts', import.meta.url);
    const { getVersionCssVariables, getVersionTokenPrefix } = await loader.import('../../../src/ui/core/version-token-loader.ts', import.meta.url);
    const { VERSIONS } = await loader.import('../../../packages/core/src/versions.ts', import.meta.url);
    const { generateSemanticCssVariables } = await loader.import('../../../packages/tokens/src/index.ts', import.meta.url);
    const hsl = value => 'hsl(' + value + ')';
    for (const theme of colorConfig().themes.filter(theme => theme.enabled)) {
      const expected = theme.colors[0];
      let observed;
      function Consumer() {
        observed = useColors();
        return React.createElement('output', { 'data-theme': observed.currentTheme }, observed.variables['--df-accent']);
      }
      const render = () => renderToStaticMarkup(React.createElement(ColorProvider, { defaultTheme: theme.id }, React.createElement(Consumer)));
      const markup = render();
      assert.equal(observed.currentTheme, theme.id);
      assert.deepEqual(observed.colors, expected, 'selected theme is available on the deterministic first render');
      const vars = observed.variables;
      const aliases = {
        '--df-bg': expected.surface.background,
        '--df-background': expected.surface.background,
        '--df-foreground': expected.surface.foreground,
        '--df-text': expected.surface.foreground,
        '--df-surface': expected.container.background,
        '--df-card': expected.container.background,
        '--df-card-foreground': expected.container.foreground,
        '--df-popover': expected.container.background,
        '--df-popover-foreground': expected.container.foreground,
        '--df-primary': expected.primary.base,
        '--df-secondary': expected.secondary.base,
        '--df-muted': expected.muted.background,
        '--df-accent': expected.accent.base,
        '--df-accent-hover': expected.accent.hover,
      };
      for (const [name, value] of Object.entries(aliases)) assert.equal(vars[name], hsl(value), theme.id + ' selected ' + name);
      assert.equal(vars['--background'], hsl(expected.surface.background));
      assert.equal(vars['--foreground'], hsl(expected.surface.foreground));
      assert.equal(vars['--text-primary'], hsl(expected.text.roles.primary));
      assert.equal(vars['--text-secondary'], hsl(expected.text.roles.secondary));
      assert.equal(vars['--text-base'], expected.surface.foreground);
      assert.equal(vars['--border-base'], expected.surface.border);
      for (const type of ['primary','secondary','accent','muted','solid','input','surface','container']) {
        for (const [state, value] of Object.entries(expected[type])) assert.equal(vars['--' + type + '-' + state], value, theme.id + ' raw palette channel');
      }
      // Non-default namespaces and the historical Pill alias remain source
      // faithful for every canonical family, but foreign --df-* aliases must
      // not override the global selected palette.
      assert.equal(VERSIONS.length, 21);
      for (const version of VERSIONS.filter(version => version !== 'default')) {
        const prefix = '--' + getVersionTokenPrefix(version) + '-';
        const entries = Object.entries(getVersionCssVariables(version)).filter(([name]) => name.startsWith(prefix));
        assert.ok(entries.length > 0, version + ' must keep its actual namespace');
        for (const [name, value] of entries) assert.equal(vars[name], value, version + ' preserved namespace ' + name);
      }
      assert.equal(vars['--df-radius'], getVersionCssVariables('default')['--df-radius']);
      for (const [name, value] of Object.entries(generateSemanticCssVariables())) assert.equal(vars[name], value, theme.id + ' shared semantic role ' + name);

      for (const [role, backgrounds] of [
        ['--df-primary-foreground', [expected.primary.base, expected.primary.hover, expected.primary.active]],
        ['--df-secondary-foreground', [expected.secondary.base, expected.secondary.hover, expected.secondary.active]],
        ['--df-accent-foreground', [expected.accent.base, expected.accent.hover, expected.accent.active]],
        ['--df-destructive-foreground', [vars['--destructive-base'], vars['--destructive-hover'], vars['--destructive-active']]],
      ]) {
        for (const background of backgrounds) assertContrast(vars[role], background, 4.5, theme.id + ' solid state ' + role);
      }
      for (const background of [vars['--df-bg'], vars['--df-surface'], vars['--df-muted'], hsl(expected.input.background)]) {
        assertContrast(vars['--df-ring'], background, 3, theme.id + ' focus on declared surface');
        assertContrast(vars['--df-border'], background, 3, theme.id + ' visible generic boundary');
      }
      for (const background of [vars['--df-bg'],vars['--df-surface'],vars['--df-muted']]) {
        assertContrast(vars['--df-muted-text'], background, 4.5, theme.id + ' muted text');
        assertContrast(vars['--text-muted'], background, 4.5, theme.id + ' complete legacy muted ink');
        assertContrast(vars['--text-primary'], background, 4.5, theme.id + ' complete legacy primary ink');
        assertContrast(vars['--text-secondary'], background, 4.5, theme.id + ' complete legacy secondary ink');
      }
      assert.equal(vars['--df-muted-foreground'], vars['--df-muted-text']);
      assertContrast(vars['--df-input'], expected.input.background, 3, theme.id + ' input edge');
      // Compact and DataPanel switches consume the shared accent ink on
      // their own family fills. Keep previously readable direct family
      // colors readable when the document's selected palette changes.
      for (const [family, token] of [
        ['compact','--cp-accent'], ['data-panel','--dp-accent'], ['energy-shield','--es-plasma-1'],
      ]) assertContrast(vars['--df-accent-foreground'],
        getVersionCssVariables(family)[token], 4.5, theme.id + ' shared ink on ' + family);
      // Both current bundled solid palettes are bright. Preserve the
      // effective neutral shared ink, previously provided by Terminal.
      // Quantum's dark iris historically gives black only about 3:1;
      // preserving black does not claim that arbitrary family pair passes.
      assert.equal(vars['--df-accent-foreground'],
        getVersionCssVariables('terminal-window')['--df-accent-foreground'],
        theme.id + ' no degradation of the historical neutral shared ink');
      const oldQuantumInk = getVersionCssVariables('quantum-gate')['--df-accent-foreground'];
      assert.equal(vars['--df-accent-foreground'], oldQuantumInk,
        'Quantum historical generic ink unchanged; dark iris needs a family-owned contrast role');
      assert.ok(markup.includes(hsl(expected.accent.base)), 'SSR output should show the actual selected accent');
      assert.equal(render(), markup, 'same props must render the same initial palette without DOM effects');
    }
  } finally {
    await loader.unregister();
  }
});

test('mounted palette witness rejects stale family globals, wrong paint, incomplete focus or changed mode', async () => {
  const { assertConsumerSelectedPalette } = await import('../../../scripts/sdk-consumer-browser-smoke.mjs');
  const surface = [28,28,34], text = [204,247,255], ring = [0,170,204], border = [69,146,161], accent = [0,212,255];
  const baseline = { mode: 'cyan', documentMode: 'cyan', modeStorage: 'cyan', family: { angular: 'hsl(193 100% 50%)', border: '#6c8eff' } };
  const good = {
    theme: 'cyan', paletteStorage: 'cyan', ...baseline, selected: 'cyan',
    contextAccent: 'hsl(190 100% 50%)',
    root: { bg:'hsl(240 10% 8%)', surface:'hsl(240 10% 12%)', text:'hsl(190 100% 90%)',
      accent:'hsl(190 100% 50%)', accentInk:'hsl(0 0% 0%)', rawAccent:'190 100% 50%', oldBackground:'hsl(240 10% 8%)',
      oldForeground:'hsl(190 100% 90%)', oldMuted:'hsl(240 5% 64.9%)' },
    paints: { bg: [18,18,22], surface, text, accent, accentInk:[0,0,0], ring, border, muted:[161,161,170] },
    button: { background:surface, border },
    thumb: { background:surface, border:accent, ring, focus:true, focusVisible:true, shadow:'rgb(0, 170, 204) 0px 0px 0px 4px', value:'20' },
  };
  assert.doesNotThrow(() => assertConsumerSelectedPalette(good,'cyan',baseline));
  for (const bad of [
    { ...good, root:{ ...good.root, accent:'hsl(135 100% 60%)' } },
    { ...good, root:{ ...good.root, accentInk:'hsl(190 100% 15%)' } },
    { ...good, root:{ ...good.root, oldMuted:'240 5% 64.9%' } },
    { ...good, paletteStorage:'dark' }, { ...good, contextAccent:'hsl(135 100% 60%)' },
    { ...good, family:{ ...baseline.family, angular:'hsl(0 0% 80%)' } },
    { ...good, mode:'dark' }, { ...good, documentMode:'dark' }, { ...good, modeStorage:'dark' },
    { ...good, button:{...good.button,background:[0,0,0]} },
    { ...good, thumb:{...good.thumb,focus:false} }, { ...good, thumb:{...good.thumb,ring:[0,0,0]} },
    { ...good, paints:{...good.paints,ring:[28,28,34]}, thumb:{...good.thumb,ring:[28,28,34]} },
    { ...good, thumb:{...good.thumb,shadow:'none'} }, { ...good, thumb:{...good.thumb,value:'25'} },
  ]) assert.throws(() => assertConsumerSelectedPalette(bad,'cyan',baseline), /palette/i);
});
