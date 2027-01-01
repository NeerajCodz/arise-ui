import assert from 'node:assert/strict';
import test from 'node:test';
import * as React from 'react';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { renderToStaticMarkup, renderToPipeableStream } from 'react-dom/server';
import { compile } from 'tailwindcss';
import { Slider } from '../../../src/ui/components/pill/slider';
import { SliderPrimitive } from '../../../src/ui/components/_base/slider';
import { createVariantCssVariables, VariantStyleProvider } from '../../../src/ui/core/variant-style-provider';
import { renderPipeableToString } from '../../../src/ui/core/__tests__/render-pipeable';
import PublicSlider from '../../../src/ui/handlers/slider';

const requireTheme = createRequire(import.meta.url);
const theme = readFileSync(requireTheme.resolve('tailwindcss/theme.css'), 'utf8');
const gallery = readFileSync(new URL('../../../src/index.css', import.meta.url), 'utf8').match(/@theme\s*\{[^}]*\}/)?.[0];
assert.ok(gallery);
const cssFor = async (tokens:string[]) => (await compile(theme+'\n'+gallery+'\n@tailwind utilities;')).build([...new Set(tokens)]);
const tags = (html:string) => Array.from(html.matchAll(/<span\b[^>]*>/g), m=>m[0]);
const attr = (tag:string,name:string) => tag.match(new RegExp('\\s'+name+'="([^"]*)"'))?.[1];
const classes = (tag:string) => (attr(tag,'class')??'').replaceAll('&amp;','&').split(/\s+/);
const parts = (html:string) => {
  const all=tags(html),track=all.find(t=>classes(t).includes('overflow-hidden')),range=all.find(t=>classes(t).includes('absolute')&&classes(t).includes('h-full')),
    thumbs=all.filter(t=>attr(t,'role')==='slider');
  assert.ok(track&&range&&thumbs.length);
  return {track:classes(track),range:classes(range),thumbs:thumbs.map(classes),root:classes(all[0])};
};
const rgb = (hex:string) => {assert.match(hex,/^#[\da-f]{6}$/i);return [1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));};
const luminance = (hex:string) => rgb(hex).map(n=>n/255).reduce((s,c,i)=>s+[.2126,.7152,.0722][i]*(c<=.04045?c/12.92:((c+.055)/1.055)**2.4),0);
const ratio = (a:string,b:string) => (Math.max(luminance(a),luminance(b))+.05)/(Math.min(luminance(a),luminance(b))+.05);
function role(tokens:string[],utility:'bg'|'border',vars:Record<string,string>){
  const token=tokens.find(t=>t.startsWith(utility+'-['));
  const key=token?.match(/var\((--[\w-]+)/)?.[1];assert.ok(key,utility+' actual rendered paint role');
  return vars[key];
}

test('Pill native selected interval and capsule/round thumb retain contrast across ten bundled opaque palettes',async()=>{
  const names=['primary','secondary','accent','neutral','inverse','destructive','default','info','success','warning'] as const;
  const qualifiedBackings=['#19313b','#1c1c22','#0a0e14'];
  for(const variant of names){
    const markup=renderToStaticMarkup(<Slider variant={variant} defaultValue={[25,75]}/>);
    const p=parts(markup),vars=createVariantCssVariables(variant,'pill');
    const empty=role(p.track,'bg',vars),selected=role(p.range,'bg',vars),edge=role(p.track,'border',vars),face=role(p.thumbs[0],'bg',vars),rim=role(p.thumbs[0],'border',vars);
    assert.ok(ratio(empty,selected)>=3,variant+' real range/track '+ratio(empty,selected).toFixed(3));
    assert.ok(qualifiedBackings.every(b=>ratio(edge,b)>=3&&ratio(rim,b)>=3),variant+' physical role against bundled gallery backings');
    assert.ok([empty,selected].every(b=>Math.max(ratio(rim,b),ratio(face,b))>=3),variant+' two-color round thumb distinct from each rail');
    assert.equal(p.thumbs.length,2);
    assert.ok(p.track.includes('h-2')&&p.track.includes('rounded-full')&&p.track.includes('border'));
    assert.ok(p.thumbs.every(t=>t.includes('h-5')&&t.includes('w-5')&&t.includes('rounded-full')&&t.includes('border-2')));
    const expected=['primary','secondary','accent','neutral','inverse'].includes(variant)?vars['--df-accent-foreground']:variant==='destructive'?vars['--ac-text']:vars['--ac-accent'];
    assert.deepEqual([empty,selected],[vars['--ac-bg'],expected],variant+' original surface and only necessary qualified stock range role');
    const css=await cssFor([...p.track,...p.range,...p.thumbs[0]]);
    assert.ok(css.includes('var(--df-ring,var(--ac-border))')||css.includes('var(--df-ring, var(--ac-border))'));
  }
});

test('Pill stock native focus and quiet media compile without polygon or global paint; caller root utilities own layout',async()=>{
  const p=parts(renderToStaticMarkup(<Slider variant="primary" orientation="vertical" defaultValue={[25,75]} className="w-12 block" style={{height:144}}/>));
  assert.ok(p.root.includes('w-12')&&p.root.includes('block'));
  assert.ok(!p.root.includes('w-full')&&!p.root.includes('flex')&&p.root.some(v=>v.startsWith('[:where(&[data-orientation=vertical])]')));
  assert.ok(p.thumbs.every(t=>t.includes('focus-visible:outline-solid')&&t.includes('focus-visible:outline-2')&&t.includes('focus-visible:outline-offset-2')&&t.includes('motion-reduce:transition-none')&&t.includes('forced-colors:transition-none')));
  assert.ok([p.track,p.range,...p.thumbs].every(t=>!t.some(c=>/clip-path|cyber-shape/.test(c))));
  const css=await cssFor([...p.root,...p.track,...p.range,...p.thumbs[0]]);
  assert.match(css,/outline-style:\s*solid/);assert.match(css,/outline-width:\s*2px/);assert.match(css,/outline-offset:\s*2px/);
  assert.match(css,/@media \(forced-colors: active\)/);assert.match(css,/@media \(prefers-reduced-motion: reduce\)/);
  for(const pattern of [/background-color:\s*ButtonFace/,/background-color:\s*ButtonText/,/border-color:\s*ButtonText/,/outline-color:\s*Highlight/,/transition-property:\s*none/,/:where\(&\[data-orientation/])assert.match(css,pattern);
  assert.ok(!p.root.some(c=>c.includes('forced-color-adjust')),'only generated stock pieces own explicit forced roles');
});

test('Pill native Slot keeps a sole caller host and caller-owned Track/Thumb collection instead of injecting stock children',()=>{
  const html=renderToStaticMarkup(<Slider asChild defaultValue={[25,75]} name="slot-range" className="w-12" style={{height:144}}>
    <section id="caller-slider" className="block w-20" style={{height:160}} aria-label="Caller range">
      <SliderPrimitive.Track data-owned-track=""><SliderPrimitive.Range data-owned-range=""/></SliderPrimitive.Track>
      <SliderPrimitive.Thumb data-owned-thumb="one"/><SliderPrimitive.Thumb data-owned-thumb="two"/>
    </section>
  </Slider>);
  assert.match(html,/<section\b[^>]*id="caller-slider"/);assert.match(html,/height:160px/);assert.match(html,/block w-20/);
  assert.equal((html.match(/data-owned-thumb=/g)??[]).length,2);
  assert.equal((html.match(/role="slider"/g)??[]).length,2);
  assert.doesNotMatch(html,/data-pill-slider-track|data-pill-slider-range|border-2/);
});

test('Pill raw and nonstock controls keep the preexisting structure and visual utilities',()=>{
  for(const style of ['unstyled','outline','ghost']){
    const markup=renderToStaticMarkup(<Slider uiType={style} defaultValue={[20,80]} orientation="vertical"/>),p=parts(markup);
    assert.ok(p.root.includes('w-full')&&p.root.includes('data-[orientation=vertical]:w-8'));
    assert.ok(p.track.includes('border-[var(--ac-border)]')&&p.range.includes('bg-[var(--ac-accent)]'));
    assert.ok(p.thumbs.every(t=>t.includes('border-[var(--ac-accent)]')&&t.includes('bg-[var(--ac-surface)]')));
    assert.doesNotMatch(markup,/data-pill-slider-track|data-pill-slider-range|forced-colors:/);
  }
});

test('actual public Pill dispatcher retains the native two-thumb collection and scoped paired stock role',async()=>{
  const html=await renderPipeableToString(<VariantStyleProvider variant="primary" version="pill"><form>
    <PublicSlider version="pill" variant="primary" defaultValue={[25,75]} name="pill-range" orientation="vertical" className="h-32" />
  </form></VariantStyleProvider>,renderToPipeableStream);
  assert.match(html,/data-pill-slider-track=""/);assert.match(html,/data-pill-slider-range=""/);
  assert.match(html,/--ac-bg:#06b6d4/);
  assert.equal((html.match(/role="slider"/g)??[]).length,2);
  const p=parts(html);
  assert.ok(p.range.includes('bg-[color:var(--df-accent-foreground,var(--ac-accent))]'));
  assert.ok(p.thumbs.every(t=>t.includes('bg-[color:var(--df-accent-foreground,var(--ac-surface))]')));
});
