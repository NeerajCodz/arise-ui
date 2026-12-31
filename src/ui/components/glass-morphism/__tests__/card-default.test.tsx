import assert from 'node:assert/strict';
import test from 'node:test';
import * as React from 'react';
import { renderToPipeableStream, renderToStaticMarkup } from 'react-dom/server';
import { compile } from 'tailwindcss';
import { existsSync, readFileSync } from 'node:fs';
import PublicCard from '../../../handlers/card';
import { renderPipeableToString } from '../../../core/__tests__/render-pipeable';
import { createVariantCssVariables } from '../../../core/variant-style-provider';
import { Card } from '../card';
import { glassEffectsClass, type GlassEffects } from '../_effects';
import { cn } from '@/lib/utils';

const native='rounded-xl text-[var(--df-text)] font-sans overflow-hidden shadow-sm';
const body=<><input type="text" defaultValue="native"/><button type="button">Action</button></>;
const classes=(html:string)=>html.match(/\bclass="([^"]*)"/)?.[1]??'';

// Exact previous direct nondefault implementation, not a generic mock. The
// proposed default-only repair must not change its native output or effects.
const Legacy=React.forwardRef<HTMLDivElement,React.HTMLAttributes<HTMLDivElement>&{effects?:GlassEffects}>(
  ({className,effects='on',...props},ref)=><div ref={ref} className={cn(native,glassEffectsClass(effects),className)} {...props}/>);

test('ordinary default Glass Card keeps its native glass backing and edge class when effects are off',()=>{
  for(const effects of ['on','off'] as const){
    const html=renderToStaticMarkup(<Card effects={effects} data-owner="native">{body}</Card>);
    assert.match(html,/^<div\b/);assert.match(html,/data-owner="native"/);
    assert.ok(classes(html).split(' ').includes('arise-glass-card-default'),'default Glass surface must exist independently of effects');
    assert.equal(classes(html).split(' ').includes('arise-glass-card-frost'),effects==='on');
    assert.match(html,/<input type="text" value="native"\/>/);assert.match(html,/<button type="button">Action<\/button>/);
    assert.equal((html.match(/<div\b/g)||[]).length,1,'Glass native host must not gain a wrapper or decorative child');
  }
});

test('actual public default Glass Card uses the same static surface on and off with original native content',async()=>{
  for(const effects of ['on','off'] as const){
    const html=await renderPipeableToString(<PublicCard version="glass-morphism" type="default" effects={effects} data-original="caller">{body}</PublicCard>,renderToPipeableStream);
    assert.ok(classes(html).split(' ').includes('arise-glass-card-default'),'public default Glass Card must have persistent native backing');
    assert.equal(classes(html).split(' ').includes('arise-glass-card-frost'),effects==='on');
    assert.match(html,/type="default"/);assert.match(html,/data-original="caller"/);assert.match(html,/<button type="button">Action<\/button>/);
    assert.doesNotMatch(html,/Failed to load card/);
  }
});

test('all existing nondefault Glass Card outputs retain exact old direct SSR bytes and public legacy classes',async()=>{
  for(const type of ['solid','outline','ghost','elevated','flat','inverse','contrast','soft'] as const)for(const effects of ['on','off'] as const){
    // The actual public handler forwards canonical type to the historical
    // direct native DIV. Structural spread preserves that runtime shape
    // without pretending the direct family API already declared type.
    const actual={type,effects,className:'caller-class','data-owner':'caller',style:{backgroundColor:'pink',borderWidth:4}};
    assert.equal(renderToStaticMarkup(<Card {...actual}>{body}</Card>),renderToStaticMarkup(<Legacy {...actual}>{body}</Legacy>));
    const html=await renderPipeableToString(<PublicCard version="glass-morphism" type={type} effects={effects} className="caller-class">{body}</PublicCard>,renderToPipeableStream);
    assert.equal(classes(html),classes(renderToStaticMarkup(<Legacy {...{type,effects,className:'caller-class'}}>{body}</Legacy>)));
    assert.match(html,new RegExp('type="'+type+'"'));
    assert.doesNotMatch(html,/arise-glass-card-default|arise-glass-card-frost/);
  }
});

test('Glass default native caller styles, raw HTML, original children, and ref remain caller owned',()=>{
  const style={backgroundColor:'pink',borderWidth:4,borderStyle:'double',backdropFilter:'none',position:'static'} as const;
  const utilities='bg-transparent border-0 backdrop-filter-none before:content-none caller-class';
  for(const effects of ['on','off'] as const){
    const html=renderToStaticMarkup(<Card effects={effects} className={utilities} style={style} role="group" tabIndex={0}>{body}</Card>);
    assert.match(html,/^<div\b/);assert.ok(classes(html).includes(utilities));
    assert.match(html,/style="background-color:pink;border-width:4px;border-style:double;backdrop-filter:none;position:static"/);
    assert.match(html,/role="group" tabindex="0"/);assert.match(html,/<button type="button">Action<\/button>/);
  }
  const raw=renderToStaticMarkup(<Card effects="on" dangerouslySetInnerHTML={{__html:'<p>Raw native markup</p>'}}/>);
  assert.match(raw,/<p>Raw native markup<\/p>/);
  const ref=React.createRef<HTMLDivElement>();
  type NativeProps={ref:React.Ref<HTMLDivElement>;children:React.ReactNode;style:React.CSSProperties;className:string};
  const render=(Card as unknown as {render(props:React.ComponentProps<typeof Card>,ref:React.ForwardedRef<HTMLDivElement>):React.ReactElement<NativeProps>}).render;
  for(const effects of ['on','off'] as const){const element=render({effects,style,children:body,className:utilities},ref);
    assert.equal(element.type,'div');assert.equal(element.props.ref,ref);assert.equal(element.props.children,body);assert.equal(element.props.style,style);}
});

test('locked Tailwind preserves persistent native Glass paint in a lower-priority component layer and optional frost/shine only',async()=>{
  const cssURL=new URL('../card-default.css',import.meta.url);
  assert.ok(existsSync(cssURL),'default Glass Card needs a separate persistent native paint stylesheet');
  const css=readFileSync(cssURL,'utf8');
  const index=readFileSync(new URL('../../../../index.css',import.meta.url),'utf8');
  assert.equal(index.split('@import "./ui/components/glass-morphism/card-default.css";').length,2);
  const source='@layer theme, base, components, utilities;\n'+css+'\n@tailwind utilities;';
  const compiled=(await compile(source)).build(['bg-transparent','border-0','backdrop-filter-none','before:content-none']).replace(/\s+/g,' ');
  assert.match(compiled,/@layer components\s*\{/);assert.match(compiled,/:where\(\.arise-glass-card-default\)\s*\{/);
  // Tailwind emits nested @supports fallbacks for color-mix; inspect the
  // complete balanced block so assertions cannot accidentally stop early.
  const block=(selector:string)=>{
    const before=compiled.indexOf(selector),start=compiled.indexOf('{',before);assert.ok(before>=0&&start>before);
    let depth=1,end=start+1;while(end<compiled.length&&depth){if(compiled[end]==='{')depth++;if(compiled[end]==='}')depth--;end++;}
    assert.equal(depth,0);return compiled.slice(start+1,end-1);
  };
  const base=block(':where(.arise-glass-card-default)');
  assert.match(base,/background-color:\s*color-mix\(in oklab,\s*var\(--gl-glass-bg\) 80%,\s*transparent\)/);
  assert.match(base,/border:\s*1px solid var\(--gl-glass-border\)/);
  assert.match(base,/border-color:\s*color-mix\(in oklab,\s*var\(--gl-glass-border\) 10%,\s*transparent\)/);
  assert.doesNotMatch(base,/position:|backdrop-filter|animation:|transition:/);
  assert.match(compiled,/:where\(\.arise-glass-card-default\.arise-glass-card-frost\)\s*\{[^}]*position:\s*relative;[^}]*backdrop-filter:\s*blur\(16px\) saturate\(180%\)/);
  const shine=block(':where(.arise-glass-card-default.arise-glass-card-frost)::before');assert.match(shine,/pointer-events:\s*none/);
  assert.match(compiled,/linear-gradient\(to right,\s*transparent,\s*color-mix\(in oklab,\s*var\(--gl-glass-shine\) 20%,\s*transparent\),\s*transparent\)/);
  const forced=block('@media (forced-colors: active)');
  assert.match(forced,/:where\(\.arise-glass-card-default\.arise-glass-card-frost\)\s*\{\s*backdrop-filter:\s*none/);
  assert.match(forced,/:where\(\.arise-glass-card-default\.arise-glass-card-frost\)::before\s*\{\s*content:\s*none;\s*background-image:\s*none/);
  assert.doesNotMatch(forced,/border-width|border-color|background-color/);
  assert.match(compiled,/@layer theme, base, components, utilities;/);
  assert.match(compiled,/\.bg-transparent\s*\{\s*background-color:\s*transparent/);assert.match(compiled,/\.border-0\s*\{/);
  assert.doesNotMatch(css,/!important|animation:|transition:|forced-color-adjust:\s*none/);
});

test('known default Glass text contrast remains readable on the existing 80-percent family surface',()=>{
  const t=createVariantCssVariables('default','glass-morphism');
  assert.equal(t['--gl-glass-bg'],'hsl(225 40% 8%)');assert.equal(t['--gl-glass-border'],'hsl(0 0% 100%)');assert.equal(t['--df-text'],'#e2e8f0');
  const hex=(v:string)=>[1,3,5].map(i=>parseInt(v.slice(i,i+2),16)/255);
  const family=[.048,.064,.112],ink=hex('#e2e8f0');
  const lum=(v:number[])=>v.reduce((sum,x,i)=>sum+[.2126,.7152,.0722][i]*(x<=.04045?x/12.92:((x+.055)/1.055)**2.4),0);
  for(const back of [hex('#19313b'),hex('#ffffff')]){const surface=family.map((v,i)=>v*.8+back[i]*.2),l=[lum(ink),lum(surface)];assert.ok((Math.max(...l)+.05)/(Math.min(...l)+.05)>=4.5);}
  // Existing fixed decorative edge is not a focus indicator and no claim is
  // made for arbitrary semantic/caller inks or backdrops.
});

test('Glass native translucent edge oracle requires actual rounded arcs, full one-pixel thickness, clear surroundings and exact restoration',async()=>{
  const {glassNativeProbes,assertGlassNativePixels,assertGlassFillPixel}=await import('../../../../../scripts/glass-card-default-browser.mjs');
  const probes=glassNativeProbes([20,30,220,130],12),ink=[255,255,255,26],base=[21,26,36],full=ink.slice(0,3).map((v,i)=>Math.round(v*ink[3]/255+base[i]*(1-ink[3]/255)));
  const quiet=probes.map(p=>p.points.map(()=>base.slice()));
  const natural=probes.map(p=>p.points.map((_,j)=>p.kind==='clear'||p.kind==='backing'||(p.kind==='thickness'&&j!==Math.floor(p.points.length/2))?base.slice():full.slice()));
  const result=assertGlassNativePixels(probes,natural,quiet,structuredClone(natural),ink);
  assert.ok(result.arcCount>=20);assert.equal(result.thickness.length,4);assert.deepEqual(result.backing,base);assert.ok(result.minVisibleDelta>=5);
  const arc=probes.findIndex(p=>p.kind==='arc'),gap=structuredClone(natural);gap[arc]=quiet[arc].map(rgb=>rgb.slice());
  assert.throws(()=>assertGlassNativePixels(probes,gap,quiet,structuredClone(gap),ink),/gap/);
  const clear=probes.findIndex(p=>p.kind==='clear'),flood=structuredClone(natural);flood[clear][0]=full.slice();
  assert.throws(()=>assertGlassNativePixels(probes,flood,quiet,structuredClone(flood),ink),/unexpected/);
  const thickness=probes.findIndex(p=>p.kind==='thickness'),wide=structuredClone(natural);wide[thickness][1]=full.slice();
  assert.throws(()=>assertGlassNativePixels(probes,wide,quiet,structuredClone(wide),ink),/thickness/);
  const restored=structuredClone(natural);restored[arc][0][0]++;assert.throws(()=>assertGlassNativePixels(probes,natural,quiet,restored,ink),/restored/);
  const fill=[12,16,28,204],back=[25,49,59],actual=fill.slice(0,3).map((v,i)=>Math.round(v*fill[3]/255+back[i]*(1-fill[3]/255)));
  assert.doesNotThrow(()=>assertGlassFillPixel(actual,back,fill));assert.throws(()=>assertGlassFillPixel(back,back,fill),/actual glass fill/);
});

test('Glass one-pixel shine oracle distinguishes physical equal-alpha paint from hidden natural RGB and requires exact restored pixels',async()=>{
  const {glassShineProbes,assertGlassShinePixels}=await import('../../../../../scripts/glass-card-default-browser.mjs');
  const probes=glassShineProbes([20,30,220,130]),base=[20,25,35];
  const actual=probes.map(p=>p.points.map((_,j)=>p.kind==='shine'&&j===1?[50,55,65]:base.slice()));
  const replacement=probes.map(p=>p.points.map((_,j)=>p.kind==='shine'&&j===1?[12,16,24]:base.slice()));
  const hidden=probes.map(p=>p.points.map(()=>base.slice()));
  assert.doesNotThrow(()=>assertGlassShinePixels(probes,actual,replacement,hidden,structuredClone(actual),[255,255,255,51],[0,0,0,51]));
  const clear=probes.findIndex(p=>p.kind==='clear'),bad=structuredClone(replacement);bad[clear][0][0]+=3;
  assert.throws(()=>assertGlassShinePixels(probes,actual,bad,hidden,structuredClone(actual),[255,255,255,51],[0,0,0,51]),/unexpected/);
  const shine=probes.findIndex(p=>p.kind==='shine'),missing=structuredClone(actual);missing[shine]=hidden[shine].map(v=>v.slice());
  assert.throws(()=>assertGlassShinePixels(probes,missing,replacement,hidden,structuredClone(missing),[255,255,255,51],[0,0,0,51]),/natural shine/);
  assert.throws(()=>assertGlassShinePixels(probes,actual,replacement,hidden,actual,[255,255,255,51],[0,0,0,50]),/alpha/);
  const restored=structuredClone(actual);restored[shine][0][0]++;assert.throws(()=>assertGlassShinePixels(probes,actual,replacement,hidden,restored,[255,255,255,51],[0,0,0,51]),/restored/);
});

test('controlled actual Glass frost oracle demands substantial stripe attenuation and exact restoration',async()=>{
  const {assertGlassControlledFrostPixels}=await import('../../../../../scripts/glass-card-default-browser.mjs');
  const probes=Array.from({length:6},(_,i)=>({kind:'stripe',points:[[20+8*i,45],[24+8*i,45]]}));
  const quiet=probes.map(()=>[[20,25,35],[71,76,86]]),frosted=probes.map(()=>[[45,50,60],[47,52,62]]);
  const result=assertGlassControlledFrostPixels(probes,frosted,quiet,structuredClone(frosted));
  assert.equal(result.minUnfilteredDelta,51);assert.equal(result.maxFilteredDelta,2);
  assert.throws(()=>assertGlassControlledFrostPixels(probes,quiet,quiet,quiet),/attenuation/);
  assert.throws(()=>assertGlassControlledFrostPixels(probes,frosted,frosted,frosted),/unfiltered/);
  const restored=structuredClone(frosted);restored[0][0][0]++;assert.throws(()=>assertGlassControlledFrostPixels(probes,frosted,quiet,restored),/restored/);
});

test('powered Glass native edge retains equal-alpha physical coverage and separates natural decorative visibility from ambient glow',async()=>{
  const {glassNativeProbes,assertGlassPoweredNativePixels}=await import('../../../../../scripts/glass-card-default-browser.mjs');
  const probes=glassNativeProbes([20,30,220,130],12),ink=[255,255,255,26],other=[0,0,0,26],quiet=[21,26,36],ambient=[21,29,40];
  const blend=(c:number[])=>c.slice(0,3).map((v,j)=>Math.round(v*c[3]/255+ambient[j]*(1-c[3]/255)));
  const paint=(c:number[])=>probes.map(p=>p.points.map((_,j)=>p.kind==='clear'||p.kind==='backing'||(p.kind==='thickness'&&j!==Math.floor(p.points.length/2))?ambient.slice():blend(c)));
  const a=paint(ink),b=paint(other),c=probes.map(p=>p.points.map(()=>quiet.slice()));
  const result=assertGlassPoweredNativePixels(probes,a,b,c,structuredClone(a),ink,other);assert.equal(result.physicalClearMax,0);assert.equal(result.ambientClearMax,4);
  const clear=probes.findIndex(p=>p.kind==='clear'),wrong=structuredClone(b);wrong[clear][0][0]+=3;
  assert.throws(()=>assertGlassPoweredNativePixels(probes,a,wrong,c,a,ink,other),/unexpected physical/);
  assert.throws(()=>assertGlassPoweredNativePixels(probes,a,b,c,a,ink,[0,0,0,27]),/alpha/);
});

test('Glass same-host border/fill/shine/frost peers normalize only the measured paint and preserve raw restored caller state',async()=>{
  const {assertGlassPeerState}=await import('../../../../../scripts/glass-card-default-browser.mjs');
  const a={viewport:[1440,900],scroll:[0,900,1425,2800],box:[80,400,336,580],ancestors:[],host:{nodeId:1,fill:'rgba(12,16,28,.8)',fillRGBA:[12,16,28,204],backdrop:'blur(16px) saturate(1.8)'},
    border:{colors:['rgba(255,255,255,.1)'],rgba:[[255,255,255,26]],widths:['1px']},before:{image:'linear-gradient(white, transparent)',visibility:'visible',pointer:'none'},
    content:[{nodeId:2,box:[100,420,300,450]}],controlled:null};
  const border=structuredClone(a);border.border.colors=['transparent'];border.border.rgba=[[0,0,0,0]];
  const fill=structuredClone(a);fill.host.fill='transparent';fill.host.fillRGBA=[0,0,0,0];
  const shine=structuredClone(a);shine.before.image='linear-gradient(black, transparent)';
  const hidden=structuredClone(a);hidden.before.visibility='hidden';
  const frost=structuredClone(a);frost.host.backdrop='none';
  assert.doesNotThrow(()=>assertGlassPeerState(a,border,a,'border'));assert.doesNotThrow(()=>assertGlassPeerState(a,fill,a,'fill'));
  assert.doesNotThrow(()=>assertGlassPeerState(a,shine,a,'shine-color'));assert.doesNotThrow(()=>assertGlassPeerState(a,hidden,a,'shine-hidden'));assert.doesNotThrow(()=>assertGlassPeerState(a,frost,a,'frost'));
  const moved=structuredClone(frost);moved.content[0].box[0]++;assert.throws(()=>assertGlassPeerState(a,moved,a,'frost'),/other local/);
  const wrongBorder=structuredClone(border);wrongBorder.border.widths[0]='0px';assert.throws(()=>assertGlassPeerState(a,wrongBorder,a,'border'),/other local/);
  const stale=structuredClone(a);stale.host.nodeId=99;assert.throws(()=>assertGlassPeerState(a,shine,stale,'shine-color'),/restored local/);
});
