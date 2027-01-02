import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { VERSIONS } from '../../../src/ui/types/common';
import { resolveShowcaseAmbientEffects, resolveTooltipAmbientEffectsClassName } from '../../../src/pages/showcases/_components/showcase-ambient-effects';
import test from 'node:test';
import * as React from 'react';
import { renderToStaticMarkup, renderToPipeableStream } from 'react-dom/server';
import * as ambientEffects from '../../../src/pages/showcases/_components/showcase-ambient-effects';
import { Button as PublicButton } from '../../../src/ui/handlers/button';
import { renderPipeableToString } from '../../../src/ui/core/__tests__/render-pipeable';
import { compile } from 'tailwindcss';
import { createVariantCssVariables } from '../../../src/ui/core/variant-style-provider';
import { Tooltip, TooltipProvider, TooltipTrigger, TooltipContent } from '../../../src/ui/components/neon/tooltip';

const variants=['primary','secondary','neutral','inverse','accent','default','destructive','success','info','warning'] as const;
const backings=['#0a0e14','#1c1c22','#19313b'];
const tooltip=(props:Record<string,unknown>={})=>renderToStaticMarkup(
  <TooltipProvider delayDuration={75}>
    <Tooltip open>
      <TooltipTrigger asChild><button type="button" data-native-neon-trigger="">Hover</button></TooltipTrigger>
      <TooltipContent forceMount id="neon-tooltip-native" data-native-neon-content="" {...props}>Tooltip content</TooltipContent>
    </Tooltip>
  </TooltipProvider>
);
const host=(html:string)=> {
  const result=html.match(/<div\b[^>]*id="neon-tooltip-native"[^>]*>/)?.[0];
  assert.ok(result,'actual native tooltip DIV '+html);return result;
};
const classes=(html:string)=>(host(html).match(/\bclass="([^"]*)"/)?.[1]??'').replaceAll('&amp;','&').split(/\s+/).filter(Boolean);
const token=(vars:Record<string,string>,name:string):number[]=>{
  const value=vars[name];assert.ok(value,'actual authored role '+name);
  const alias=/^var\((--[\w-]+)\)$/.exec(value);
  if(alias)return token(vars,alias[1]);
  assert.match(value,/^#[a-f0-9]{6}$/i);
  return [1,3,5].map(i=>parseInt(value.slice(i,i+2),16)/255);
};
const lum=(a:number[])=>a.map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4).reduce((a,x,i)=>a+x*[.2126,.7152,.0722][i],0);
const contrast=(a:number[],b:number[])=>(Math.max(lum(a),lum(b))+.05)/(Math.min(lum(a),lum(b))+.05);
const role=(values:string[],property:string)=>values.flatMap(value=>{
  if(value.startsWith('forced-colors:'))return [];
  const match=new RegExp('(?:^|:)'+property+'-\\[(?:color:)?var\\((--[\\w-]+)').exec(value);
  return match?[match[1]]:[];
}).at(-1);
const normalEntry='motion-safe:[@media(forced-colors:none)]:starting:opacity-0';

test('Neon native stock Tooltip actual opaque surface and small text roles contrast across provider variants',()=>{
  const root=classes(tooltip({effects:'off'}));
  const bg=role(root,'bg'),ink=role(root,'text');
  assert.equal(bg,'--ne-bg','unchanged authored native background');
  assert.ok(ink,'actual authored text role');
  for(const variant of variants){
    const vars=createVariantCssVariables(variant,'neon'),ratio=contrast(token(vars,bg),token(vars,ink));
    assert.ok(ratio>=4.5,variant+' actual opaque tooltip label '+ratio.toFixed(3)+':1');
  }
});
test('Neon stock native Tooltip compiles a square continuous two-pixel tube and qualified edge',async()=>{
  const root=classes(tooltip({effects:'off'}));
  for(const value of ['[:where(&)]:rounded-none','[:where(&)]:border-2','[:where(&)]:border-[var(--df-ring,var(--ne-primary))]','forced-colors:bg-[Canvas]','forced-colors:text-[CanvasText]','forced-colors:border-[CanvasText]'])assert.ok(root.includes(value),value);
  const edge=role(root,'border');assert.equal(edge,'--df-ring');
  for(const variant of variants){
    const vars=createVariantCssVariables(variant,'neon');
    for(const back of backings)assert.ok(contrast(token(vars,edge),[1,3,5].map(i=>parseInt(back.slice(i,i+2),16)/255))>=3,variant+' tube outer edge on '+back);
  }
  const css=(await compile('@theme { --spacing: 0.25rem; } @tailwind utilities;')).build(root);
  for(const pattern of [/border-width:\s*2px/,/border-radius:\s*0/,/:where\(/,/color:\s*var\(--ne-choice-surface-foreground,\s*var\(--ne-text-primary\)\)/,/border-color:\s*var\(--df-ring,\s*var\(--ne-primary\)\)/,/@media \(forced-colors: active\)/,/background-color:\s*Canvas/,/color:\s*CanvasText/])assert.match(css,pattern);
});
test('Neon actual Core emits a native one-shot starting opacity transition only under allowed preferences',async()=>{
  const powered=classes(tooltip({effects:'on'}));
  assert.ok(powered.includes(normalEntry),'actual generated stock entry candidate');
  const css=(await compile('@theme { --spacing: 0.25rem; } @tailwind utilities;')).build(powered);
  for(const pattern of [/@media \(prefers-reduced-motion: no-preference\)/,/@media \(forced-colors:none\)/,/@starting-style/,/opacity:\s*0/,/transition-property:\s*opacity/,/transition-duration:\s*150ms/,/--tw-shadow:\s*0 0 #0000/])assert.match(css,pattern);
  for(const effects of ['off',false]){
    const root=classes(tooltip({effects}));assert.ok(!root.includes(normalEntry));assert.ok(!root.some(c=>c.includes('shadow-[0_0_10px')));
  }
  for(const effects of ['on',true]){
    const root=classes(tooltip({effects}));assert.ok(root.includes(normalEntry));assert.ok(root.some(c=>c.includes('shadow-[0_0_10px')));
  }
  for(const props of [
    {className:'opacity-80'}, {className:'hover:transition-colors'}, {className:'[animation:caller_1s]'},
    {style:{opacity:.72}}, {style:{transitionDuration:'12ms'}}, {style:{animationName:'caller'}}
  ])assert.ok(!classes(tooltip({effects:'on',...props})).includes(normalEntry),'caller owns entry '+JSON.stringify(props));
  assert.doesNotMatch(powered.join(' '),/\banimate-in\b|\banimate-out\b/);
  const legacy=(await compile('@theme { --spacing: 0.25rem; } @tailwind utilities;')).build(['animate-in','fade-in-0','zoom-in-95','data-[state=closed]:animate-out']);
  assert.doesNotMatch(legacy,/\.animate-in|animation:\s*|@keyframes/,'legacy animation candidates do not emit in locked Tailwind Core');
});
test('Neon Tooltip retains actual native description, caller props and unstyled raw host',()=>{
  const html=tooltip({effects:'on',className:'caller-content',style:{opacity:.65,color:'#123456'},'data-caller':'yes'});
  const trigger=html.match(/<button\b[^>]*data-native-neon-trigger=""[^>]*>/)?.[0],info=host(html);
  const description=trigger?.match(/aria-describedby="([^"]+)"/)?.[1];
  assert.ok(description,'actual native trigger description ID');
  assert.ok(html.includes('id="'+description+'" role="tooltip"'),'native accessible description target');
  assert.match(info,/data-caller="yes"/);assert.match(info,/opacity:0\.65;color:#123456/);assert.match(info,/caller-content/);
  assert.doesNotMatch(info,/\beffects="/);
  assert.match(html,/>Tooltip content<span [^>]*role="tooltip"/);
  const raw=tooltip({visualType:'unstyled',effects:'on',className:'caller-raw'});
  assert.deepEqual(classes(raw),['caller-raw']);
});
test('Neon Tooltip stock defaults remain weak and caller utility/inline paint is retained',async()=>{
  const caller='rounded-full border-4 bg-blue-500 text-red-500 py-3';
  const html=tooltip({effects:'off',className:caller,style:{backgroundColor:'#abcdef',color:'#123456'}});
  const root=classes(html);assert.ok(root.join(' ').endsWith(caller));
  assert.ok(!root.includes('py-1.5'),'only displaced ordinary generated utility removed');
  assert.match(host(html),/background-color:#abcdef;color:#123456/);
  const css=(await compile('@theme { --spacing: 0.25rem; --color-blue-500: #3b82f6; --color-red-500: #ef4444; } @tailwind utilities;')).build(root);
  for(const pattern of [/:where\(/,/border-width:\s*4px/,/background-color:\s*var\(--color-blue-500\)/,/color:\s*var\(--color-red-500\)/])assert.match(css,pattern);
});

test('ambient effects keep every original showcase default and scope only powered Neon Tooltip to its trigger',()=>{
  const original='transition-all duration-300 drop-shadow-[0_0_12px_rgba(34,211,238,0.35)]';
  for(const version of VERSIONS){
    assert.equal(resolveShowcaseAmbientEffects(version,false),'');
    assert.equal(resolveShowcaseAmbientEffects(version,true),original);
    assert.equal(resolveShowcaseAmbientEffects(version,false,resolveTooltipAmbientEffectsClassName),'');
    const powered=resolveShowcaseAmbientEffects(version,true,resolveTooltipAmbientEffectsClassName);
    if(version==='neon'){
      assert.ok(powered!==original,'native fixed Tooltip must not have an ambient filtered ancestor');
      assert.ok(powered.includes('[&_[data-neon-tooltip-trigger]]:'),'actual existing trigger receives ambient paint');
    }else assert.equal(powered,original,'all other powered Tooltip families retain exact original wrapper '+version);
  }
});

test('locked Core emits the Neon ambient filter only on its trigger and retains the intrinsic filter chain',async()=>{
  const classes=resolveShowcaseAmbientEffects('neon',true,resolveTooltipAmbientEffectsClassName).split(/\s+/);
  const compiler=await compile('@theme { --spacing: 0.25rem; } @tailwind utilities;');
  const ambient=compiler.build(classes);
  assert.equal([...ambient.matchAll(/^\s*filter:/gm)].length,1,'no independent root filter rule');
  assert.match(ambient,/@media \(forced-colors:none\)\s*\{\s*& \[data-neon-tooltip-trigger\]\s*\{\s*filter:/,'no ambient filter on popup ancestor or under forced colors');
  assert.match(ambient,/filter:\s*var\(--tw-blur,\) var\(--tw-brightness,\) var\(--tw-contrast,\) var\(--tw-grayscale,\) var\(--tw-hue-rotate,\) var\(--tw-invert,\) var\(--tw-saturate,\) var\(--tw-sepia,\) var\(--tw-drop-shadow,\) drop-shadow\(0 0 12px rgba\(34,211,238,0\.35\)\);/);
  assert.doesNotMatch(ambient,/--tw-drop-shadow(?:-size)?:\s*drop-shadow\(/,'ambient must not replace native shadow variables');
  const native=compiler.build([...classes,'drop-shadow-[0_0_5px_var(--ne-primary)]']);
  assert.match(native,/--tw-drop-shadow-size:\s*drop-shadow\(0 0 5px var\(--tw-drop-shadow-color, var\(--ne-primary\)\)\);/,'existing intrinsic Neon trigger utility');
  assert.match(native,/--tw-drop-shadow:\s*var\(--tw-drop-shadow-size\);/);

  const template=readFileSync('src/pages/showcases/_components/ShowcaseTemplate.tsx','utf8');
  const route=readFileSync('src/pages/showcases/overlays/TooltipShowcase.tsx','utf8');
  const grid=readFileSync('src/pages/showcases/_components/VersionGrid.tsx','utf8');
  assert.match(template,/const effectClass = resolveShowcaseAmbientEffects\(version, effectsEnabled, ambientEffectsClassName\);/);
  assert.match(template,/<div className=\{effectClass\}>\{component\}<\/div>/);
  assert.match(template,/\[renderComponent, selectedType, selectedVariant, effectsEnabled, ambientEffectsClassName\]/,'actual scoped resolver changes with gallery state');
  assert.match(route,/ambientEffectsClassName=\{resolveTooltipAmbientEffectsClassName\}/);
  assert.match(route,/data-neon-tooltip-trigger=\{version==='neon'\?'':undefined\}/);
  assert.match(grid,/min-h-\[200px\][^"\n]*overflow-hidden/,'original hidden tile boundary remains');
});

test('powered Neon Tooltip restores the real native semantic Button trigger intrinsic utility without changing the Button API',async()=>{
  const helper=ambientEffects.resolveTooltipTriggerEffectsClassName;
  const intrinsic='drop-shadow-[0_0_5px_var(--ne-primary)]';
  const added=[intrinsic,'motion-reduce:transition-none','forced-colors:transition-none','forced-colors:[filter:none]'];
  async function renderTrigger(variant: (typeof variants)[number], effects: 'on'|'off', scoped: boolean){
    const className=scoped?helper?.('neon',effects):undefined;
    const html=await renderPipeableToString(<TooltipProvider delayDuration={75}><Tooltip open>
      <TooltipTrigger asChild><PublicButton version="neon" variant={variant} effects={effects} uiType="outline" size="sm" className={className} data-neon-tooltip-trigger="">Hover</PublicButton></TooltipTrigger>
      <TooltipContent forceMount effects={effects}>Tooltip content</TooltipContent>
    </Tooltip></TooltipProvider>,renderToPipeableStream,15_000,'Neon actual public trigger SSR');
    const tag=html.match(/<button\b[^>]*data-neon-tooltip-trigger=""[^>]*>/)?.[0];
    assert.ok(tag,'actual same native Button trigger');
    const classValue=tag.match(/\bclass="([^"]*)"/)?.[1];assert.ok(classValue);
    const tokens=classValue.replaceAll('&amp;','&').split(/\s+/).filter(Boolean);
    assert.match(tag,/\btype="button"/);
    const description=tag.match(/aria-describedby="([^"]+)"/)?.[1];assert.ok(description);
    assert.ok(html.includes('id="'+description+'" role="tooltip"'),'actual native linked description');
    return {tag,tokens,withoutClass:tag.replace(/\bclass="[^"]*"/,'')};
  }
  for(const variant of variants){
    const baseline=await renderTrigger(variant,'on',false),powered=await renderTrigger(variant,'on',true);
    assert.ok(!baseline.tokens.includes(intrinsic),variant+' actual generic semantic Button does not supply the direct outline text glow');
    assert.ok(powered.tokens.includes(intrinsic),variant+' actual intrinsic 5px utility on the native powered trigger');
    for(const utility of added)assert.ok(powered.tokens.includes(utility),variant+' '+utility);
    assert.deepEqual(powered.tokens.filter(token=>!added.includes(token)),baseline.tokens,variant+' exact original native Button paint retained beyond scoped utility');
    assert.equal(powered.withoutClass,baseline.withoutClass,variant+' exact native caller/description/DOM attributes');
    const off=await renderTrigger(variant,'off',true),oldOff=await renderTrigger(variant,'off',false);
    assert.deepEqual(off,oldOff,variant+' Effects Off remains exact');
    assert.ok(!off.tokens.includes(intrinsic));
  }
  for(const version of VERSIONS){
    assert.equal(helper?.(version,undefined),undefined,version+' no unspecified Effects');
    assert.equal(helper?.(version,'off'),undefined,version+' Effects Off');
    if(version==='neon')assert.deepEqual(helper?.(version,'on')?.split(/\s+/),added);
    else assert.equal(helper?.(version,'on'),undefined,version+' no other family trigger leakage');
  }
  const actual=helper?.('neon','on')?.split(/\s+/)??[];
  const css=(await compile('@theme { --spacing: 0.25rem; } @tailwind utilities;')).build([...actual,...resolveShowcaseAmbientEffects('neon',true,resolveTooltipAmbientEffectsClassName).split(/\s+/)]);
  assert.match(css,/--tw-drop-shadow-size:\s*drop-shadow\(0 0 5px var\(--tw-drop-shadow-color, var\(--ne-primary\)\)\);/);
  assert.match(css,/--tw-drop-shadow:\s*var\(--tw-drop-shadow-size\);/);
  assert.match(css,/@media \(prefers-reduced-motion: reduce\)[\s\S]*?transition-property:\s*none;/,'static powered glow under reduced motion');
  assert.match(css,/@media \(forced-colors: active\)[\s\S]*?transition-property:\s*none;/);
  assert.match(css,/@media \(forced-colors: active\)[\s\S]*?filter:\s*none;/,'forced colors exclude intrinsic filter on the gallery trigger');
  const route=readFileSync('src/pages/showcases/overlays/TooltipShowcase.tsx','utf8');
  assert.match(route,/className=\{resolveTooltipTriggerEffectsClassName\(version, effects\)\}/,'actual gallery route applies this native trigger class');
});
