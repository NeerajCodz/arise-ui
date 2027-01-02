
import assert from 'node:assert/strict';
import test from 'node:test';
import * as React from 'react';
import { renderToStaticMarkup, renderToPipeableStream } from 'react-dom/server';
import { compile } from 'tailwindcss';
import { Switch as Native } from '../../../src/ui/components/ghost/switch';
import Public from '../../../src/ui/handlers/switch';
import { VariantStyleProvider, createVariantCssVariables } from '../../../src/ui/core/variant-style-provider';
import { renderPipeableToString } from '../../../src/ui/core/__tests__/render-pipeable';
import { VersionContext } from '../../../src/ui/core/version-context';
type Inputs = Record<string,unknown>;
const variants=['default','primary','secondary','accent','neutral','inverse','success','warning','destructive','info'] as const;
const attr=(html:string,name:string)=>html.match(new RegExp('\\s'+name+'="([^"]*)"'))?.[1];
const classes=(html:string)=>(attr(html,'class')??'').replaceAll('&amp;','&').split(/\s+/).filter(Boolean);
const css=async (html:string)=>(await compile('@theme { --spacing:.25rem; --color-ring:#a0b0c0; --radius-sm:.25rem; } @tailwind utilities;')).build([...new Set(classes(html))]);
const native=(props:Inputs={})=>renderToStaticMarkup(<Native aria-label="Ghost control" name="ghost" value="enabled" {...props}/>);
const pub=(props:Inputs={})=>renderPipeableToString(<VariantStyleProvider version="ghost" variant={(props.variant??'default') as any}><Public version="ghost" aria-label="Ghost control" name="ghost" value="enabled" {...props}/></VariantStyleProvider>,renderToPipeableStream,15000,'Ghost native public SSR');
const parts=(markup:string)=>{
 const root=[...markup.matchAll(/<button\b[^>]*>/g)].map(m=>m[0]).filter(t=>attr(t,'aria-label')==='Ghost control');
 assert.equal(root.length,1,'one actual native Ghost switch BUTTON');const span=markup.slice(markup.indexOf(root[0])+root[0].length).match(/^<span\b[^>]*>/)?.[0];
 const input=[...markup.matchAll(/<input\b[^>]*>/g)].map(m=>m[0]).filter(t=>attr(t,'name')==='ghost');
 assert.equal(input.length,1,'one actual native Radix proxy');return {root:root[0],thumb:span,input:input[0]};
};
const color=(s:string)=>{const m=/^#([0-9a-f]{6})$/i.exec(s);assert.ok(m,s);return [0,2,4].map(i=>parseInt(m[1].slice(i,i+2),16));};
const blend=(a:number[],b:number[],alpha:number)=>a.map((v,i)=>Math.round(v*alpha+b[i]*(1-alpha)));
const l=(a:number[])=>a.reduce((s,v,i)=>{const n=v/255;return s+[.2126,.7152,.0722][i]*(n<=.04045?n/12.92:((n+.055)/1.055)**2.4)},0);
const ratio=(a:number[],b:number[])=>Math.max(l(a)+.05,l(b)+.05)/Math.min(l(a)+.05,l(b)+.05);
const backings=[[10,14,20],[28,28,34],[25,49,59]];
test('Ghost actual stock native checked and unchecked keep readable authored translucent tracks and a visible independent outline',async()=>{
 const result=[];
 for(const variant of variants)for(const checked of [false,true])for(const render of [native,pub]){
  const {root,thumb}=parts(await render({variant,checked,effects:'off'}));assert.ok(thumb);const rootCss=await css(root),thumbCss=await css(thumb);
  assert.match(rootCss,/background-color: var\(--gh-surface\);/);assert.match(rootCss,/color-mix\(in oklab, var\(--gh-surface\) 50%, transparent\)/);
  assert.match(rootCss,/background-color: var\(--gh-surface-hover\);/);
  const p=createVariantCssVariables(variant,'ghost'),track=backings.map(b=>checked?blend([255,255,255],b,.05):blend(color(p['--gh-surface']),b,.5));
  const thumbRole=checked&&thumbCss.includes('background-color: var(--gh-text-hover);')?[250,250,250]:color(p['--gh-text']);
  const edgeRole=rootCss.includes('border-color: var(--df-ring,var(--gh-border));')?color(p['--df-ring']):null;
  result.push([variant,checked,Math.min(...track.map(b=>ratio(thumbRole,b))),edgeRole?Math.min(...backings.map(b=>ratio(edgeRole,b))):1]);
 }
 console.log('Ghost actual minimum thumb/edge '+JSON.stringify(result.filter(r=>Number(r[2])<3||Number(r[3])<3)));
 assert.ok(result.every(r=>Number(r[2])>=3&&Number(r[3])>=3),'actual native thumb/rim contrast minimum3');
});
test('Ghost direct and public caller Slot host and raw HTML retain the original native identity and content',async()=>{
 for(const render of [native,pub]){
  const slotted=await render({asChild:true,checked:true,children:<button id="caller" className="caller-owned" style={{color:'rebeccapurple'}}><span>Native caller</span></button>});
  const {root,thumb,input}=parts(slotted);assert.equal(attr(root,'id'),'caller');assert.match(root,/caller-owned/);assert.match(root,/color:rebeccapurple/);assert.match(slotted,/<span>Native caller<\/span>/);assert.doesNotMatch(slotted,/transition-transform|data-arise-switch-motion/);assert.equal(attr(root,'aria-checked'),'true');assert.match(input,/ checked=""/);
  const raw=await render({checked:true,dangerouslySetInnerHTML:{__html:'<i>Native raw</i>'}});assert.match(raw,/<i>Native raw<\/i>/);assert.doesNotMatch(raw,/transition-transform|data-arise-switch-motion/);
 }
});
test('Ghost ordinary native stock semantics, capsule geometry, proxy and exact functional cadence persist',async()=>{
 for(const render of [native,pub])for(const checked of [false,true]){
  const {root,thumb,input}=parts(await render({variant:'default',checked,effects:'on'}));assert.ok(thumb);
  assert.deepEqual(['type','role','aria-checked','data-state'].map(n=>attr(root,n)),['button','switch',String(checked),checked?'checked':'unchecked']);
  assert.equal(attr(thumb,'data-state'),checked?'checked':'unchecked');assert.equal(/ checked=""/.test(input),checked);
  for(const c of ['h-6','w-11','transition-colors'])assert.ok(classes(root).includes(c));for(const c of ['h-5','w-5','rounded-full','transition-transform','data-[state=checked]:translate-x-5','data-[state=unchecked]:translate-x-0'])assert.ok(classes(thumb).includes(c));
 }
});
test('Ghost stock native focus has its own qualified 2px outline and static real system roles, not an erased outline',async()=>{
 const {root,thumb}=parts(await pub({variant:'inverse',checked:true,animated:false,effects:'off'}));assert.ok(thumb);const rootCss=await css(root),thumbCss=await css(thumb);
 assert.equal(attr(root,'data-arise-switch-motion'),'static');assert.match(rootCss,/outline-width: 2px;/);assert.match(rootCss,/outline-offset: 2px;/);assert.match(rootCss,/outline-color: var\(--df-ring,var\(--gh-border\)\);/);
 assert.match(rootCss,/@media \(forced-colors: active\)[\s\S]*outline-color: Highlight;/);assert.match(rootCss,/@media \(forced-colors: active\)[\s\S]*background-color: ButtonFace;/);assert.match(rootCss,/@media \(forced-colors: active\)[\s\S]*border-color: ButtonText;/);
 assert.match(thumbCss,/@media \(forced-colors: active\)[\s\S]*background-color: ButtonText;/);assert.match(thumbCss,/@media \(prefers-reduced-motion: reduce\)[\s\S]*transition-property: none;/);
});

test('Ghost stock public implicit visual default accepts explicit native button types, but exact explicit visual aliases remain legacy',async()=>{
 for(const type of ['button','submit','reset']){
  for(const render of [native,pub]){
   const {root}=parts(await render({type,variant:'primary',checked:true}));assert.equal(attr(root,'type'),type);
   assert.match(await css(root),/border-color: var\(--df-ring,var\(--gh-border\)\);/);assert.doesNotMatch(root,/__ariseGhostNativeTypeDefault/i);
  }
  const {root}=parts(await pub({type,uiType:'default',checked:true}));assert.equal(attr(root,'type'),type);assert.match(await css(root),/border-color: var\(--df-ring,var\(--gh-border\)\);/);
  for(const visual of [{uiType:type},{visualType:'outline'},{uiType:'unstyled'}]){
   const {root:legacy}=parts(await pub({type,checked:true,...visual}));assert.equal(attr(legacy,'type'),type);
   assert.ok(classes(legacy).includes('border-transparent'));assert.ok(classes(legacy).includes('focus-visible:outline-none'));assert.doesNotMatch(legacy,/--df-ring|__ariseGhostNativeTypeDefault/i);
  }
 }
 for(const variant of ['success-soft','warning-soft','danger-soft','operator-custom']){
  const {root}=parts(await pub({variant,checked:true}));assert.ok(classes(root).includes('border-transparent'));assert.doesNotMatch(root,/--df-ring|__ariseGhostNativeTypeDefault/i);
 }
});

test('Ghost stock caller utility and inline paint win and ordinary functional motion is not an all-property effect',async()=>{
 for(const render of [native,pub]){
  const {root,thumb}=parts(await render({variant:'primary',checked:true,effects:'on',
    className:'h-8 w-14 rounded-none bg-[#123456] border-[#abcdef] focus-visible:outline-4 caller-owned',
    style:{backgroundColor:'#112233',height:32}}));assert.ok(thumb);
  assert.match(root,/h-8 w-14 rounded-none bg-\[#123456\] border-\[#abcdef\] focus-visible:outline-4 caller-owned/);
  assert.doesNotMatch(root,/\bh-6\b|\bw-11\b|\btransition-all\b/);
  assert.match(root,/style="background-color:#112233;height:32px"/);
  const compiled=await css(root);assert.match(compiled,/:where\(&\[data-state="?checked"?\]\)/);assert.match(compiled,/background-color: #123456;/);
  assert.match(compiled,/border-color: #abcdef;/);assert.match(compiled,/outline-width: 4px;/);assert.doesNotMatch(compiled,/!important/);
  assert.match(thumb,/\btransition-transform\b/);
 }
 const inherited=await renderPipeableToString(
  <VersionContext.Provider value={{version:'ghost',setVersion:()=>{}}}><Public type="submit" checked name="ghost" value="enabled" aria-label="Ghost control"/></VersionContext.Provider>,
  renderToPipeableStream,15000,'actual inherited Ghost native type');
 const {root}=parts(inherited);assert.equal(attr(root,'type'),'submit');assert.match(await css(root),/border-color: var\(--df-ring,var\(--gh-border\)\);/);
 assert.doesNotMatch(root,/__ariseGhostNativeTypeDefault/i);
});
