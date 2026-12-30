import assert from 'node:assert/strict';
import test from 'node:test';
import * as React from 'react';
import { renderToStaticMarkup, renderToPipeableStream } from 'react-dom/server';
import { compile } from 'tailwindcss';
import { createVariantCssVariables } from '../../../core/variant-style-provider';
import { renderPipeableToString } from '../../../core/__tests__/render-pipeable';
import PublicCard from '../../../handlers/card';
import { Card } from '../card';

const plasma = /shadow-\[[^"\s]*var\(--es-plasma-1\)[^"\s]*var\(--es-plasma-2\)[^"\s]*\]/;
const forced = /\bforced-colors:shadow-none\b/;
const child = <button type="button">Inspect shield</button>;
const variants = [
  'default', 'primary', 'info', 'success', 'warning', 'destructive',
  'secondary', 'accent', 'neutral', 'inverse', 'danger-soft', 'warning-soft', 'success-soft',
] as const;

function classes(html: string): string[] {
  const match = html.match(/class="([^"]*)"/);
  assert.ok(match, html);
  return match[1].split(/\s+/);
}

test('body-size Energy Shield default, outline and solid remain native rectangular hosts with distinct optional plasma layers', () => {
  const shadows = new Set<string>();
  for (const type of ['default', 'outline', 'solid'] as const) {
    const on = renderToStaticMarkup(<Card type={type} effects="on">{child}</Card>);
    const off = renderToStaticMarkup(<Card type={type} effects="off">{child}</Card>);
    assert.match(on, new RegExp(`data-type="${type}"`));
    assert.match(on, /\bborder\b/);
    assert.match(off, /\bborder\b/);
    assert.match(on, plasma);
    assert.match(on, forced);
    assert.doesNotMatch(off, plasma);
    assert.ok(on.endsWith('<button type="button">Inspect shield</button></div>'), on);
    assert.ok(off.endsWith('<button type="button">Inspect shield</button></div>'), off);
    assert.doesNotMatch(on, /clip-path|cyber-shape-frame|\bafter:|\bbefore:/);
    assert.doesNotMatch(on, /\bbeffects=/);
    const selected = classes(on).find(name => plasma.test(name));
    assert.ok(selected);
    shadows.add(selected);
    if (type === 'outline') assert.doesNotMatch(selected, /inset_/);
    else assert.match(selected, /inset_/);
    if (type === 'default') {
      assert.doesNotMatch(on, /\bshadow-sm\b/);
      assert.match(off, /\bshadow-sm\b/);
    }
  }
  assert.equal(shadows.size, 3, 'normal, outline and solid must not share identical effect profiles');
});

test('Energy Shield respects caller shadow and native Slot hosts, and off suppresses optional clickable glow', () => {
  const custom = renderToStaticMarkup(
    <Card type="default" effects="on" className="shadow-none" style={{ boxShadow: 'none' }}>{child}</Card>,
  );
  assert.doesNotMatch(custom, plasma);
  assert.match(custom, /\bshadow-none\b/);
  assert.match(custom, /style="box-shadow:none"/);
  const callerUtilities = 'pr-2 pr-5 shadow-[0_1px_2px_black] relative focus-visible:ring-2';
  for(const effects of ['on','off'] as const) {
    const customUtility = renderToStaticMarkup(
      <Card type="default" effects={effects} clickable className={callerUtilities}>{child}</Card>,
    );
    assert.ok(customUtility.includes(callerUtilities), 'preserve all non-shadow caller utility tokens and their ordering');
    assert.doesNotMatch(customUtility, plasma);
    assert.doesNotMatch(customUtility, /\bshadow-sm\b/);
    assert.match(customUtility, /role="button" tabindex="0"/);
  }
  const slot = renderToStaticMarkup(
    <Card asChild type="outline" effects="on">
      <section aria-label="Caller shield">{child}</section>
    </Card>,
  );
  assert.match(slot, /^<section\b/);
  assert.match(slot, /aria-label="Caller shield"/);
  assert.match(slot, plasma);
  assert.ok(slot.endsWith('<button type="button">Inspect shield</button></section>'));
  const quiet = renderToStaticMarkup(<Card type="default" clickable effects="off">{child}</Card>);
  assert.doesNotMatch(quiet, /hover:shadow-\[|shadow-\[[^"\s]*--es-plasma/);
  for (const type of ['ghost', 'flat', 'link', 'unstyled'] as const) {
    assert.doesNotMatch(renderToStaticMarkup(<Card type={type} effects="on">{child}</Card>), plasma);
  }
});

type RGB = [number, number, number];
function hslToRgb(source: string): RGB {
  const match = source.match(/^hsl\((-?\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)%\s+(\d+(?:\.\d+)?)%\)$/);
  assert.ok(match, 'expected concrete family HSL: '+source);
  const [h,s,l] = match.slice(1).map(Number);
  const a=s/100*Math.min(l/100,1-l/100);
  return [0,8,4].map(n => {
    const k=((n+h/30)%12+12)%12;
    return l/100-a*Math.max(-1,Math.min(k-3,9-k,1));
  }) as RGB;
}
function contrast(a: RGB,b: RGB): number {
  const lum=(rgb: RGB)=>rgb.reduce((sum,c,i)=>sum+(c<=.04045?c/12.92:((c+.055)/1.055)**2.4)*[.2126,.7152,.0722][i],0);
  const x=lum(a),y=lum(b);
  return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);
}

test('Energy Shield solid normal text contrasts at least 4.5:1 with its actual opaque fill for all resolved provider variants', () => {
  // Derive the fill formula and ink from actual rendered classes, not a second
  // copy of the expected colors. The original code used the same token twice.
  const html=renderToStaticMarkup(<Card type="solid" effects="off">{child}</Card>);
  const fill=classes(html).find(c=>c.startsWith('bg-['))?.match(/^bg-\[color:color-mix\(in_srgb,black_(\d+)%,var\((--[\w-]+)\)\)\]$/);
  const ink=classes(html).find(c=>c.startsWith('text-[var('))?.match(/^text-\[var\((--[\w-]+)\)\]$/);
  assert.ok(fill&&ink, 'solid paint must identify an opaque mixed background and existing plasma ink: '+html);
  const weight=1-Number(fill[1])/100;
  for(const variant of variants) {
    const css=createVariantCssVariables(variant,'energy-shield');
    const backing=hslToRgb(css[fill[2]]).map(c=>c*weight) as RGB;
    const text=hslToRgb(css[ink[1]]);
    assert.ok(contrast(backing,text)>=4.5, variant+' has insufficient solid text contrast');
  }
  const css=createVariantCssVariables('default','energy-shield');
  const outlineInk=hslToRgb(css['--es-plasma-1']);
  const surface=css['--es-surface'].slice(1).match(/../g)?.map(c=>parseInt(c,16)/255) as RGB;
  assert.ok(surface && contrast(outlineInk,surface)>=4.5, 'outline on the default provider backing');
});

test('public Energy Shield Card dispatcher renders the chosen solid type with native caller content and effect opt-out', { timeout: 30_000 }, async () => {
  for(const effects of ['on','off'] as const) {
    const html=await renderPipeableToString(
      <PublicCard version="energy-shield" type="solid" effects={effects}>{child}</PublicCard>,
      renderToPipeableStream,
    );
    assert.match(html,/data-type="solid"/);
    assert.match(html,/bg-\[color:color-mix\(in_srgb,black_85%,var\(--es-plasma-1\)\)\]/);
    assert.match(html,/<button type="button">Inspect shield<\/button>/);
    assert.doesNotMatch(html,/Failed to load card/);
    if(effects==='on') assert.match(html,plasma);
    else assert.doesNotMatch(html,plasma);
  }
});

test('Tailwind compiles the actual Card shadow, solid fill and forced-color utilities with a dark fill fallback', async () => {
  const candidates=new Set<string>();
  for(const type of ['default','outline','solid'] as const) {
    for(const utility of classes(renderToStaticMarkup(<Card type={type} effects="on">{child}</Card>))) {
      if(plasma.test(utility)||utility.startsWith('bg-[color:color-mix(')||forced.test(utility)) candidates.add(utility);
    }
  }
  const compiler=await compile('@tailwind utilities;');
  const css=compiler.build([...candidates]);
  assert.match(css,/background-color: (?:black|#000);/,'older color-mix fallback must stay dark');
  assert.match(css,/background-color: color-mix\(in srgb/);
  assert.match(css,/--tw-shadow: inset 0 0 10px/);
  assert.match(css,/--tw-shadow: inset 0 0 16px/);
  assert.match(css,/--tw-shadow: 0 0 8px/);
  assert.match(css,/@media \(forced-colors: active\)/);
  assert.match(css,/--tw-shadow: 0 0 #0000;/);
  assert.match(css,/box-shadow: [^;]*var\(--tw-ring-shadow\), var\(--tw-shadow\);/);
});
