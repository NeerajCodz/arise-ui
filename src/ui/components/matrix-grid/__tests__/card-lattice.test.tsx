import assert from 'node:assert/strict';
import test from 'node:test';
import * as React from 'react';
import { renderToPipeableStream, renderToStaticMarkup } from 'react-dom/server';
import { compile } from 'tailwindcss';
import { createVariantCssVariables, VariantStyleProvider } from '../../../core/variant-style-provider';
import { renderPipeableToString } from '../../../core/__tests__/render-pipeable';
import PublicCard from '../../../handlers/card';
import { Card } from '../card';

const safeVariants=['default','secondary','info','success','warning','destructive','neutral','inverse'] as const;
const conservativeVariants=['primary','accent','danger-soft','success-soft','warning-soft'] as const;
const child=<button type="button" data-caller-button="yes">Inspect cell</button>;

function host(html:string, id='lattice-panel') {
  const match=html.match(new RegExp('<div\\b[^>]*id="'+id+'"[^>]*>'));
  assert.ok(match,html);
  return match[0];
}
function classes(markup:string) {
  const match=markup.match(/class="([^"]*)"/);
  assert.ok(match,markup);
  return match[1].split(/\s+/);
}
function assertLattice(markup:string) {
  const tokens=classes(markup);
  const grid=tokens.find(c=>c.startsWith('before:bg-[linear-gradient('));
  assert.ok(grid,markup);
  const expected='var(--mg-grid-bright)_0_1px,transparent_1px_20px,var(--mg-grid)_20px_21px,transparent_21px_40px,var(--mg-grid)_40px_41px,transparent_41px_60px,var(--mg-grid)_60px_61px,transparent_61px_80px';
  assert.ok(grid.includes('linear-gradient(to_right,'+expected+')'),grid);
  assert.ok(grid.includes('linear-gradient(to_bottom,'+expected+')'),grid);
  assert.ok(tokens.includes('before:bg-[size:80px_80px]'),markup);
  assert.ok(tokens.includes('before:opacity-[.08]'),markup);
  assert.ok(tokens.includes('before:pointer-events-none'),markup);
  assert.ok(tokens.includes('isolate')&&tokens.includes('before:z-[-1]'),markup);
  assert.ok(tokens.includes('forced-colors:before:hidden'),markup);
  assert.ok(tokens.includes('border')&&tokens.includes('border-[var(--mg-border)]'),markup);
  assert.ok(!tokens.some(c=>/clip-path|cyber-shape-frame/.test(c)),markup);
  return tokens;
}

test('native Matrix Card retains one noninteractive hierarchical lattice, continuous border and unchanged caller background', () => {
  const style={backgroundImage:'linear-gradient(red,blue)',backgroundSize:'17px 19px',backgroundPosition:'1px 3px',backgroundRepeat:'repeat-x'};
  const html=renderToStaticMarkup(<Card id="lattice-panel" className="pr-2 pr-5 caller-painted" style={style}>{child}</Card>);
  const tokens=assertLattice(host(html));
  assert.ok(tokens.join(' ').endsWith('pr-2 pr-5 caller-painted'),html);
  assert.match(html,/style="background-image:linear-gradient\(red,blue\);background-size:17px 19px;background-position:1px 3px;background-repeat:repeat-x"/);
  assert.ok(html.endsWith('<button type="button" data-caller-button="yes">Inspect cell</button></div>'),html);
  assert.ok(!tokens.some(c=>c.includes('@container_style')),html);
  assert.doesNotMatch(html,/--arise-matrix-lattice-surface/);
  // Native callers without an explicit, verifiable palette stay conservative.
  const direct=renderToStaticMarkup(<Card id="lattice-panel">{child}</Card>);
  assertLattice(host(direct));
  assert.doesNotMatch(direct,/@container_style|--arise-matrix-lattice-surface/);
});

test('public Matrix Card keeps the structural lattice on and off; only safe explicit profiles request a token-guarded upgrade', {timeout:30_000}, async () => {
  for(const variant of [...safeVariants,...conservativeVariants]) {
    const expected=createVariantCssVariables(variant,'matrix-grid');
    for(const effects of ['on','off'] as const) {
      const html=await renderPipeableToString(
        <VariantStyleProvider variant={variant} version="matrix-grid">
          <PublicCard id="lattice-panel" version="matrix-grid" variant={variant} effects={effects}
            className="w-full max-w-64 min-w-0">{child}</PublicCard>
        </VariantStyleProvider>,renderToPipeableStream,
      );
      const panel=host(html);
      const tokens=assertLattice(panel);
      assert.match(panel,new RegExp('variant="'+variant+'"'));
      assert.match(html,/<button type="button" data-caller-button="yes">Inspect cell<\/button>/);
      assert.doesNotMatch(html,/Failed to load card/);
      if((safeVariants as readonly string[]).includes(variant)) {
        for(const [name,value] of [['surface',expected['--mg-surface']],['ink',expected['--mg-text']],['grid',expected['--mg-grid']],['grid-bright',expected['--mg-grid-bright']]]) {
          assert.ok(panel.includes('--arise-matrix-lattice-'+name+':'+value),panel);
        }
        assert.ok(tokens.some(c=>c.includes('@container_style')&&c.endsWith(':before:opacity-20')),panel);
      } else {
        assert.doesNotMatch(panel,/@container_style|--arise-matrix-lattice-surface/);
      }
    }
  }
  // Explicit paint or unknown application styles are not established backings.
  for(const props of [{className:'caller-paint'},{style:{backgroundColor:'white'}},{style:{color:'black'}}]) {
    const html=await renderPipeableToString(
      <PublicCard id="lattice-panel" version="matrix-grid" variant="default" {...props}>{child}</PublicCard>,renderToPipeableStream,
    );
    assertLattice(host(html));
    assert.doesNotMatch(host(html),/@container_style|--arise-matrix-lattice-surface/);
  }
});

type RGB=[number,number,number];
function rgb(value:string):RGB {
  assert.match(value,/^#[0-9a-f]{6}$/i);
  return [1,3,5].map(start=>parseInt(value.slice(start,start+2),16)/255) as RGB;
}
function rgba(value:string) {
  const m=value.match(/^rgba\((\d+),\s*(\d+),\s*(\d+),\s*([.\d]+)\)$/);
  assert.ok(m,value);
  return {channels:m.slice(1,4).map(v=>Number(v)/255) as RGB, alpha:Number(m[4])};
}
const lum=(c:RGB)=>c.reduce((sum,v,i)=>sum+[.2126,.7152,.0722][i]*(v<=.04045?v/12.92:((v+.055)/1.055)**2.4),0);
const contrast=(a:RGB,b:RGB)=>{const x=lum(a),y=lum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);};
const composite=(base:RGB,paint:RGB,alpha:number)=>base.map((v,i)=>v*(1-alpha)+paint[i]*alpha) as RGB;

test('compiled Matrix lattice has exact 20/80px stops, real token-agreement guard and forced color opt out', {timeout:30_000}, async () => {
  const html=await renderPipeableToString(
    <PublicCard id="lattice-panel" version="matrix-grid" variant="default" effects="off">{child}</PublicCard>,renderToPipeableStream,
  );
  const candidates=assertLattice(host(html)).filter(c=>c.includes('before:')||c==='isolate');
  const css=(await compile('@theme { --spacing: 0.25rem; } @tailwind utilities;')).build(candidates);
  assert.match(css,/background-size: 80px 80px;/);
  for(const axis of ['right','bottom']) {
    const value='linear-gradient(to '+axis+', var(--mg-grid-bright) 0 1px, transparent 1px 20px, var(--mg-grid) 20px 21px, transparent 21px 40px, var(--mg-grid) 40px 41px, transparent 41px 60px, var(--mg-grid) 60px 61px, transparent 61px 80px)';
    assert.ok(css.replace(/,\s*/g,',').includes(value.replace(/,\s*/g,',')),css);
  }
  assert.match(css,/opacity: \.08;/);
  assert.match(css,/@container style\(--mg-surface: var\(--arise-matrix-lattice-surface\)\) and style\(--mg-text: var\(--arise-matrix-lattice-ink\)\) and style\(--mg-grid: var\(--arise-matrix-lattice-grid\)\) and style\(--mg-grid-bright: var\(--arise-matrix-lattice-grid-bright\)\)/);
  assert.match(css,/opacity: 20%;/);
  assert.ok(css.indexOf('opacity: 20%;')>css.indexOf('opacity: .08;'),css);
  assert.match(css,/pointer-events: none;/);
  assert.match(css,/isolation: isolate;/);
  assert.match(css,/z-index: -1;/);
  assert.match(css,/position: absolute;/);
  assert.match(css,/inset: calc\(var\(--spacing\) \* 0\);/);
  assert.match(css,/@media \(forced-colors: active\)\s*\{\s*&::before\s*\{[^}]*display: none;/);
});

test('known Matrix provider pairs keep 4.5:1 even at the brightest crossing; conservative coverage never exceeds old grid', () => {
  const t=createVariantCssVariables('default','matrix-grid');
  const minor=rgba(t['--mg-grid']),major=rgba(t['--mg-grid-bright']);
  assert.deepEqual(minor.channels,major.channels);
  const oldPeak=.20*(1-(1-minor.alpha)**2);
  const newConservativePeak=.08*(1-(1-major.alpha)**2);
  assert.ok(newConservativePeak<=oldPeak);
  const normalPeak=.20*(1-(1-major.alpha)**2);
  for(const variant of safeVariants) {
    const tokens=createVariantCssVariables(variant,'matrix-grid');
    const surface=rgb(tokens['--mg-surface']),ink=rgb(tokens['--mg-text']);
    for(const alpha of [0,.20*minor.alpha,.20*major.alpha,.20*(1-(1-major.alpha)*(1-minor.alpha)),normalPeak]) {
      const backing=composite(surface,major.channels,alpha);
      // Be conservative: account for a layer crossing both paint and text.
      assert.ok(contrast(backing,composite(ink,major.channels,alpha))>=4.5,variant+' '+alpha);
      assert.ok(contrast(backing,ink)>=4.5,variant+' '+alpha);
    }
  }
  const surface=rgb(t['--mg-surface']);
  const minorPixel=composite(surface,minor.channels,.20*minor.alpha).map(v=>Math.round(v*255));
  const majorPixel=composite(surface,major.channels,.20*major.alpha).map(v=>Math.round(v*255));
  const plainPixel=surface.map(v=>Math.round(v*255));
  assert.ok(minorPixel[1]-plainPixel[1]>=2);
  assert.ok(majorPixel[1]-minorPixel[1]>=3);
});
