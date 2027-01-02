import assert from 'node:assert/strict';
import test from 'node:test';
import React from 'react';
import { renderToStaticMarkup, renderToPipeableStream } from 'react-dom/server';
import { compile } from 'tailwindcss';
import * as Honey from '../../../src/ui/components/honey-comb/tabs';
import * as Public from '../../../src/ui/handlers/tabs';
import { VariantStyleProvider, createVariantCssVariables } from '../../../src/ui/core/variant-style-provider';
import { renderPipeableToString } from '../../../src/ui/core/__tests__/render-pipeable';
import { VARIANTS, VERSIONS } from '../../../src/ui/types/common';

const h=React.createElement;
const opaque=['default','primary','secondary','accent','neutral','inverse','info','success','warning','destructive'];
const weak=['primary','secondary','accent','neutral','inverse','destructive'];
const stockTokens=[
 'text-[var(--hc-tabs-inactive-ink,var(--hc-text-secondary))]',
 'hover:text-[var(--hc-tabs-hover-ink,var(--hc-accent))]',
 'data-[state=active]:text-[var(--hc-tabs-selected-ink,#000000)]',
 '[--cyber-focus-color:var(--hc-tabs-inactive-focus,var(--hc-accent-bright))]',
 'data-[state=active]:[--cyber-focus-color:var(--hc-tabs-active-focus,var(--hc-bg))]',
 'data-[state=active]:[--cyber-border-width:var(--hc-tabs-selected-width,0px)]',
 'data-[state=active]:[--cyber-border-color:var(--hc-tabs-selected-frame,var(--hc-border))]',
 'forced-colors:data-[state=active]:[--cyber-border-width:var(--hc-tabs-selected-forced-width,1px)]',
];
const attr=(tag:string|undefined,name:string)=>tag?.match(new RegExp('(?:^|\\s)'+name+'="([^"]*)"'))?.[1];
const classes=(tag:string|undefined)=>(attr(tag,'class')??'').replaceAll('&gt;','>').replaceAll('&lt;','<').replaceAll('&amp;','&').split(/\s+/);
const tag=(html:string,id:string)=>html.match(new RegExp('<[a-z][^>]*data-honey-tab="'+id+'"[^>]*>'))?.[0];
const rgba=(p:string)=>{
 const hex=/^#([0-9a-f]{6})$/i.exec(p);
 if(hex)return [0,2,4].map(i=>parseInt(hex[1].slice(i,i+2),16)).concat(1);
 const rgb=/^rgba\(\s*(\d+),\s*(\d+),\s*(\d+),\s*([\d.]+)\s*\)$/.exec(p);
 assert(rgb,'unmodeled stock color '+p);return rgb.slice(1).map(Number);
};
const lum=(c:number[])=>c.slice(0,3).reduce((a,n,i)=>{const v=n/255;return a+[.2126,.7152,.0722][i]*(v<=.04045?v/12.92:((v+.055)/1.055)**2.4)},0);
const contrast=(ink:string,back:string)=>{
 const c=rgba(ink),b=rgba(back);assert.equal(b[3],1);
 const a=lum(c.slice(0,3).map((n,i)=>Math.round(n*c[3]+b[i]*(1-c[3])))),d=lum(b);
 return (Math.max(a,d)+.05)/(Math.min(a,d)+.05);
};
type Family=typeof Honey|typeof Public;
async function render(C:Family,mode:string,variant:string,options:{root?:object;list?:object;trigger?:object;child?:React.ReactNode;effects?:string}={}){
 const props=mode==='public'?{version:'honey-comb',variant,effects:options.effects??'on'}:{variant,effects:options.effects??'on'};
 const {root={},list={},trigger={},child='Core'}=options;
 const node=h(VariantStyleProvider as React.ElementType,{version:'honey-comb',variant},h('form',{id:'honey-form'},
  h(C.Tabs as React.ElementType,{defaultValue:'a',activationMode:'manual',...props,...root},
   h(C.TabsList as React.ElementType,{'data-honey-tab':'list',...list},
    h(C.TabsTrigger as React.ElementType,{value:'a','data-honey-tab':'a',...trigger},child),
    h(C.TabsTrigger as React.ElementType,{value:'disabled','data-honey-tab':'disabled',disabled:true},'Locked'),
    h(C.TabsTrigger as React.ElementType,{value:'b','data-honey-tab':'b'},'Log')),
   h(C.TabsContent as React.ElementType,{value:'a','data-honey-tab':'panel-a'},'Core body'),
   h(C.TabsContent as React.ElementType,{value:'b','data-honey-tab':'panel-b'},'Log body'))));
 return mode==='direct'?renderToStaticMarkup(node):renderPipeableToString(node,renderToPipeableStream,15000,'Honey Comb Tabs');
}
const cases=[['direct',Honey],['public',Public]] as const;

test('Honey opaque provider roles qualify labels, hover, active and inactive focus, and only weak surfaces need the selected frame',()=>{
 for(const v of opaque){
  const r=createVariantCssVariables(v,'honey-comb'),fill=r['--hc-bg'],selected=r['--hc-accent'];
  assert.equal(r['--hc-tabs-selected-ink'],r['--df-accent-foreground'],v+' paired selection');
  assert(contrast(r['--hc-tabs-selected-ink'],selected)>=4.5,v+' selected label');
  assert(contrast(r['--hc-tabs-inactive-ink'],fill)>=4.5,v+' inactive label');
  assert(contrast(r['--hc-tabs-hover-ink'],fill)>=4.5,v+' inactive hover');
  assert(contrast(r['--hc-tabs-inactive-focus'],fill)>=3,v+' inactive focus');
  assert(contrast(r['--hc-tabs-active-focus'],selected)>=3,v+' active focus');
  assert.equal(r['--hc-tabs-selected-width'],weak.includes(v)?'1px':'0px',v);
  assert.equal(r['--hc-tabs-selected-forced-width'],'1px',v);
  if(weak.includes(v)){
   assert(contrast(r['--hc-tabs-selected-frame'],selected)>=3,v+' selected marker interior');
   assert(contrast(r['--hc-tabs-selected-frame'],fill)>=3,v+' selected marker neighbor');
  }else assert(contrast(selected,fill)>=3,v+' selected face');
  if(contrast(r['--hc-text-secondary'],fill)>=4.5)assert.equal(r['--hc-tabs-inactive-ink'],r['--hc-text-secondary']);
  else if(contrast(r['--hc-text-primary'],fill)>=4.5)assert.equal(r['--hc-tabs-inactive-ink'],r['--hc-text-primary']);
  if(contrast(r['--hc-accent-bright'],fill)>=3)assert.equal(r['--hc-tabs-inactive-focus'],r['--hc-accent-bright']);
  if(contrast(fill,selected)>=3)assert.equal(r['--hc-tabs-active-focus'],fill);
 }
 for(const v of VARIANTS.filter(v=>!opaque.includes(v))){
  const r=createVariantCssVariables(v,'honey-comb');
  assert.equal(r['--hc-tabs-selected-width'],'0px');assert.equal(r['--hc-tabs-selected-forced-width'],'0px');
  for(const name of ['inactive-ink','hover-ink','selected-ink','inactive-focus','active-focus','selected-frame'])
   assert.equal(r['--hc-tabs-'+name],'initial',v+' unqualified translucent fallback');
 }
 for(const family of VERSIONS.filter(v=>v!=='honey-comb'))for(const variant of VARIANTS)
  assert(Object.keys(createVariantCssVariables(variant,family)).every(k=>!k.startsWith('--hc-tabs-')));
});

test('actual native direct and public Honey Trigger preserve linked tabs and compile the independent selected/focus contour',async()=>{
 for(const [mode,C] of cases)for(const v of opaque)for(const effects of ['on','off']){
  const html=await render(C,mode,v,{effects}),a=tag(html,'a'),b=tag(html,'b'),d=tag(html,'disabled'),l=tag(html,'list'),panel=tag(html,'panel-a');
  assert.equal(attr(a,'role'),'tab');assert.equal(attr(a,'type'),'button');
  assert.equal(attr(a,'aria-selected'),'true');assert.equal(attr(b,'aria-selected'),'false');
  assert.match(d??'',/disabled=""/);assert.equal(attr(l,'role'),'tablist');
  assert.equal(attr(panel,'role'),'tabpanel');assert.equal(attr(a,'aria-controls'),attr(panel,'id'));assert.equal(attr(panel,'aria-labelledby'),attr(a,'id'));
  for(const t of ['cyber-shape-frame','[--cyber-cut-tl:5px]','[--cyber-cut-tr:0px]','[--cyber-cut-br:5px]','[--cyber-cut-bl:0px]','[--cyber-border-width:0px]','[--cyber-focus-width:3px]',...stockTokens])
   assert(classes(a).includes(t),mode+' '+v+' '+t);
  for(const t of ['cyber-shape-frame','[--cyber-cut-tl:10px]','[--cyber-cut-tr:0px]','[--cyber-cut-br:10px]','[--cyber-cut-bl:0px]','[--cyber-border-width:1px]'])assert(classes(l).includes(t));
  assert(!classes(a).includes('data-[state=active]:text-black'));
  assert(!html.includes('__ariseHoneyTabStockTrigger'));
 }
 const css=(await compile('@tailwind utilities;')).build(stockTokens);
 for(const name of ['inactive-ink','hover-ink','selected-ink','inactive-focus','active-focus','selected-width','selected-frame','selected-forced-width'])assert(css.includes('--hc-tabs-'+name),name);
 assert.match(css,/@media\s*\(forced-colors:\s*active\)/);
 assert.match(css,/color:\s*var\(--hc-tabs-inactive-ink,\s*var\(--hc-text-secondary\)\);/);
 assert.match(css,/--cyber-border-color:\s*var\(--hc-tabs-selected-frame,\s*var\(--hc-border\)\);/);
 assert(css.indexOf('--cyber-focus-color: var(--hc-tabs-active-focus')>css.indexOf('--cyber-focus-color: var(--hc-tabs-inactive-focus'),'active focus role must win base focus');
 assert(css.indexOf('--cyber-border-width: var(--hc-tabs-selected-forced-width')>css.indexOf('--cyber-border-width: var(--hc-tabs-selected-width'),'forced selected marker must win ordinary width');
 assert(css.indexOf('color: var(--hc-tabs-selected-ink')>css.indexOf('color: var(--hc-tabs-hover-ink'),'active label must win hover');
});

test('native explicit unaliased button, submit, reset stay stock; explicit aliases, custom painted hosts and Slot/raw stay legacy',async()=>{
 for(const [mode,C] of cases){
  for(const type of ['button','submit','reset']){
   const html=await render(C,mode,'neutral',{trigger:{type}}),a=tag(html,'a');
   assert.equal(attr(a,'type'),type);assert.equal(attr(a,'role'),'tab');
   assert(classes(a).includes(stockTokens[2]),mode+' native '+type);
   assert(!html.includes('__ariseHoneyTabStockTrigger'));
  }
  const good=await render(C,mode,'neutral',{root:{className:'w-full max-w-sm',style:{width:'100%'}},list:{className:'w-full'},trigger:{className:'flex-1 min-w-0',style:{margin:0},title:'Core title','data-extra':'kept'}});
  assert(classes(tag(good,'a')).includes(stockTokens[2]),mode+' layout-only caller');
  for(const options of [
   {trigger:{uiType:'default'}},{trigger:{visualType:'default'}},{trigger:{type:'button',uiType:'ghost'}},{trigger:{type:'submit',visualType:'solid'}},
   {trigger:{className:'text-red-500'}},{trigger:{className:'data-[state=active]:[--cyber-focus-color:purple]'}},
   {trigger:{className:'before:bg-purple-500'}},{trigger:{className:'[&>span]:text-purple-500'}},
   {trigger:{style:{color:'purple'}}},{trigger:{style:{'--hc-accent':'#123456'}}},{trigger:{style:{border:'2px solid purple',clipPath:'none'}}},
   {root:{style:{'--hc-accent':'#123456'}}},{root:{className:'[--hc-tabs-selected-ink:purple]'}},
   {list:{style:{backgroundColor:'purple'}}},{list:{className:'bg-purple-500'}},{list:{style:{clipPath:'none'}}},
   {trigger:{className:'unknown-caller-utility'}},{root:{className:'w-unknown-owner'}},
   {trigger:{className:'forced-colors:focus-visible:[--cyber-focus-color:CanvasText]'}},
  ]){
   const html=await render(C,mode,'neutral',options),a=tag(html,'a');
   assert(!classes(a).some(t=>t.includes('--hc-tabs-')),mode+' caller '+JSON.stringify(options));
   assert(classes(a).includes('data-[state=active]:text-black'),mode+' legacy '+JSON.stringify(options));
  }
  const slot=await render(C,mode,'neutral',{trigger:{asChild:true,className:'caller-slot'},child:h('button',{id:'slot-honey',className:'caller-button',style:{color:'purple'}},'Slot')});
  const s=tag(slot,'a');assert.equal(attr(s,'id'),'slot-honey');assert.equal(attr(s,'role'),'tab');assert(!classes(s).some(t=>t.includes('--hc-tabs-')||t==='cyber-shape-frame'));
  const raw=await render(C,mode,'neutral',{trigger:{dangerouslySetInnerHTML:{__html:'<em>Raw Honey</em>'}},child:null});
  const a=tag(raw,'a');assert(raw.includes('<em>Raw Honey</em>'));assert(!classes(a).some(t=>t.includes('--hc-tabs-')));
  for(const v of ['danger-soft','warning-soft','success-soft','unknown-custom']){
   const a=tag(await render(C,mode,v),'a');assert(classes(a).includes('data-[state=active]:text-black'),mode+' '+v+' legacy');assert(!classes(a).some(t=>t.includes('--hc-tabs-')));
  }
 }
});
