import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { normalizeColorValue } from '../../../core/color-token-resolver.ts';

const read = (path) => readFileSync(new URL(path, import.meta.url),'utf8');
const part = (path) => read(`../../${path}`);
const palette = (variant) => {
  const cfg = normalizeColorValue(JSON.parse(read(`../../../config/variants/${variant}.json`)));
  const c = cfg.colors;
  const accent = cfg.accent || { primary: c.base ?? c.foreground, secondary: c.border };
  return {
    surface: c.background ?? c.base,
    ink: c.foreground ?? c.text,
    accent: accent.primary,
    solid: accent.secondary ?? c.border,
  };
};
function hex(v) { return [1,3,5].map((i)=>parseInt(v.slice(i,i+2),16)/255); }
function hsl(v) {
  const [h,s,l] = v.match(/[\d.]+/g).map(Number);
  const c=(1-Math.abs(2*l/100-1))*s/100;
  const x=c*(1-Math.abs(h/60%2-1));
  const rgb=h<60?[c,x,0]:h<120?[x,c,0]:h<180?[0,c,x]:h<240?[0,x,c]:h<300?[x,0,c]:[c,0,x];
  return rgb.map(k=>k+l/100-c/2);
}
function mix(a,b,t){return a.map((x,i)=>x*(1-t)+b[i]*t);}
function lum(a){return a.reduce((sum,c,i)=>sum+[.2126,.7152,.0722][i]*(c<=.04045?c/12.92:((c+.055)/1.055)**2.4),0);}
function contrast(a,b){const [lo,hi]=[lum(a),lum(b)].sort((x,y)=>x-y);return(hi+.05)/(lo+.05);}

test('outline and solid edge paint passes 3:1 on the actual default/neutral showcase surfaces', () => {
  const themes=JSON.parse(read('../../../config/colors.json'));
  const cyan=themes.themes.find(t=>t.id==='cyan').colors[0];
  const docsCss=read('../../../../../apps/ui/src/gallery-chrome.css');
  assert.match(docsCss,/--docs-surface: hsl\(var\(--container-background,/);
  assert.match(docsCss,/var\(--docs-accent\) 6%, transparent/);
  const gallery=mix(hsl(cyan.container.background),hsl(cyan.accent.base),1-.94*.94);
  for (const v of ['default','neutral']) {
    const p=palette(v);
    const edge=mix(hex(p.accent),hex(p.ink),.6);
    assert.ok(contrast(edge,gallery)>=3,`${v} outline on grid intersection`);
    assert.ok(contrast(edge,hex(p.solid))>=3,`${v} solid edge`);
    assert.ok(contrast(hex(p.ink),mix(hex(p.surface),hex(p.accent),.1))>=3,`${v} selected edge`);
    if(v==='neutral')assert.ok(contrast(hex(p.accent),gallery)<3,'former accent-only edge');
  }
  const accentEdge='color-mix(in_srgb,var(--ac-accent)_40%,var(--ac-text,var(--ac-edge-light)))';
  for(const family of ['angular-corner','pill'])for(const name of ['card','badge']){
    const code=part(`${family}/${name}.tsx`);
    for(const type of ['outline','solid']){
      const arm=new RegExp(`case '${type}':\\s*return '([^']+)'`).exec(code);
      assert.ok(arm?.[1].includes(accentEdge),`${family} ${name} ${type}`);
    }
  }
  assert.match(part('honey-comb/badge.tsx'),/outline: "[^"]*color-mix\(in_srgb,var\(--hc-accent\)_40%,var\(--hc-text,var\(--hc-accent-bright\)\)\)/);
});

test('selected cards own a thicker readable edge without competing against the hover utility',()=>{
  for(const [family,width] of [['angular-corner',3],['quantum-gate',2]]){
    const code=part(`${family}/card.tsx`);
    assert.match(code,new RegExp(`type !== 'unstyled' && type !== 'link' && type !== 'flat' && 'data-\\[selected\\]:\\[--cyber-border-width:${width}px\\] data-\\[selected\\]:\\[--cyber-border-color:currentColor\\] data-\\[selected\\]:hover:\\[--cyber-border-color:currentColor\\]'`));
  }
  assert.match(part('pill/card.tsx'),/type !== 'unstyled' && type !== 'link' && type !== 'flat' && 'data-\[selected\]:outline-solid data-\[selected\]:outline-2 data-\[selected\]:outline-offset-\[-2px\] data-\[selected\]:outline-current data-\[selected\]:focus-visible:outline-4'/);
});

test('selected Item states no longer rely on a zero-width/tinted edge, and unstyled opts out',()=>{
  const frame=part('angular-corner/item.tsx');
  const pill=part('pill/item.tsx');
  assert.match(frame,/type !== 'unstyled' && 'data-\[selected\]:\[--cyber-border-width:2px\]/);
  assert.match(frame,/data-\[selected\]:hover:\[--cyber-border-color:var\(--ac-text,var\(--ac-edge-light\)\)\]/);
  assert.match(pill,/type !== 'unstyled' && 'data-\[selected\]:outline-solid data-\[selected\]:outline-2/);
  assert.match(pill,/data-\[selected\]:focus-visible:outline-4/);
  for(const code of [frame,pill]){
    const state=/selected:\s*\{\s*true: "([^"]+)"/.exec(code)[1];
    assert.doesNotMatch(state,/border(?:-color)?:?\[?var\(--ac-accent\)/);
  }
});
