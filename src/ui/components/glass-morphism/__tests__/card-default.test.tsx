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
  assert.match(compiled,/@media \(forced-colors:\s*active\)/);assert.match(compiled,/backdrop-filter:\s*none/);assert.match(compiled,/content:\s*none/);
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
