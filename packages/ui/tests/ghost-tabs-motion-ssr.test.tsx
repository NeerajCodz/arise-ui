import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import * as React from 'react';
import { renderToPipeableStream, renderToStaticMarkup } from 'react-dom/server';
import { compile } from 'tailwindcss';
import * as Native from '../../../src/ui/components/ghost/tabs';
import * as Public from '../../../src/ui/handlers/tabs';
import { renderPipeableToString } from '../../../src/ui/core/__tests__/render-pipeable';

const direct=(effects:'on'|'off',override?:'on'|'off',owned=false)=>React.createElement(Native.Tabs,
  {defaultValue:'a',activationMode:'manual',orientation:'vertical',effects,className:'caller-root'} as React.ComponentProps<typeof Native.Tabs>,
  React.createElement(Native.TabsList,{...(override?{effects:override}:{})} as React.ComponentProps<typeof Native.TabsList>,
    React.createElement(Native.TabsTrigger,{value:'a',...(override?{effects:override}:{}),...(owned?{className:'transition-none duration-75 caller-trigger',style:{transition:'opacity 800ms linear'}}:{})} as React.ComponentProps<typeof Native.TabsTrigger>,'First'),
    React.createElement(Native.TabsTrigger,{value:'b',disabled:true},'Locked'),
    React.createElement(Native.TabsTrigger,{value:'c'},'Third')),
  React.createElement(Native.TabsContent,{value:'a',...(override?{effects:override}:{})} as React.ComponentProps<typeof Native.TabsContent>,'Panel one'),
  React.createElement(Native.TabsContent,{value:'c'},'Panel three'));
const publicNode=(effects:'on'|'off',owned=false)=><Public.Tabs version="ghost" variant="default" effects={effects}
  defaultValue="a" activationMode="manual" orientation="vertical" className="caller-root">
  <Public.TabsList>
    <Public.TabsTrigger value="a" {...(owned?{className:'transition-none duration-75 caller-trigger',style:{transition:'opacity 800ms linear'}}:{})}>First</Public.TabsTrigger>
    <Public.TabsTrigger value="b" disabled>Locked</Public.TabsTrigger>
    <Public.TabsTrigger value="c">Third</Public.TabsTrigger>
  </Public.TabsList>
  <Public.TabsContent value="a">Panel one</Public.TabsContent>
  <Public.TabsContent value="c">Panel three</Public.TabsContent>
</Public.Tabs>;
const both=(effects:'on'|'off',owned=false)=>Promise.all([
  Promise.resolve().then(()=>renderToStaticMarkup(direct(effects,undefined,owned))),
  renderPipeableToString(publicNode(effects,owned),renderToPipeableStream,30_000,'actual Ghost Tabs lazy SSR'),
]);
const attr=(tag:string,key:string)=>tag.match(new RegExp('(?:^|\\s)'+key+'="([^"]*)"'))?.[1];
const classes=(tag:string)=>(attr(tag,'class')??'').replaceAll('&amp;','&').replaceAll('&gt;','>').split(/\s+/).filter(Boolean);
const nativeParts=(html:string)=>{
  const list=html.match(/<div\b[^>]*role="tablist"[^>]*>/)?.[0],tabs=[...html.matchAll(/<button\b[^>]*role="tab"[^>]*>/g)].map(x=>x[0]),
    panels=[...html.matchAll(/<div\b[^>]*role="tabpanel"[^>]*>/g)].map(x=>x[0]);
  assert.ok(list&&tabs.length===3&&panels.length===2,'actual native Radix tablist, three buttons, two linked panels');
  assert.equal(attr(list,'aria-orientation'),'vertical');
  assert.deepEqual(tabs.map(tag=>[attr(tag,'type'),attr(tag,'aria-selected'),attr(tag,'data-state')]),[['button','true','active'],['button','false','inactive'],['button','false','inactive']]);
  assert.match(tabs[1],/\sdisabled=""/);
  for(const [i,tab] of [[0,tabs[0]],[1,tabs[2]]] as const){
    const panel=panels[i];
    assert.equal(attr(tab,'aria-controls'),attr(panel,'id'));
    assert.equal(attr(panel,'aria-labelledby'),attr(tab,'id'));
  }
  assert.match(html,/Panel one/);assert.ok(attr(panels[1],'hidden')!==undefined);
  assert.doesNotMatch(html,/\seffects="/i,'Effects prop owned by Ghost, not native DOM');
  return {list,tabs,panels};
};
const generated=(tag:string)=>classes(tag).filter(c=>c.includes(':where(&)')&&/transition-\[|duration-150|ease-\[/.test(c));
const normalGate='[@media(prefers-reduced-motion:no-preference)_and_(forced-colors:none)]';
const stockVisuals=(list:string,tabs:string[])=>{
  assert.ok(['inline-flex','h-10','items-center','justify-center','rounded-sm','bg-transparent','p-1','text-muted-foreground'].every(c=>classes(list).includes(c)));
  for(const t of tabs)assert.ok(['rounded-sm','px-3','py-1.5','text-sm','font-medium','arise-forced-focus','focus-visible:ring-2',
    'data-[state=active]:bg-[var(--gh-surface-hover)]','data-[state=active]:text-[var(--gh-text-hover)]','data-[state=active]:shadow-sm','hover:text-[var(--gh-text-hover)]'].every(c=>classes(t).includes(c)));
};

test('actual Ghost native/public tabs own no generated motion when Effects are Off, and preserve native linked panels',async()=>{
  for(const [i,html] of (await both('off')).entries()){
    const {list,tabs}=nativeParts(html);stockVisuals(list,tabs);
    assert.ok([list,...tabs].every(t=>!classes(t).includes('transition-all')&&generated(t).length===0));
    assert.equal(classes(list).includes('hover:bg-[rgba(255,255,255,0.05)]'),i===0,'direct root motion opt-out preserves implicit old List visuals; public Effects-off retains explicit visual branch');
  }
});
test('actual Ghost native/public owned color, surface and shadow motion is gated to ordinary Effects On only',async()=>{
  for(const html of await both('on')){
    const {list,tabs}=nativeParts(html);stockVisuals(list,tabs);
    assert.ok(classes(list).includes('hover:bg-[rgba(255,255,255,0.05)]')&&classes(list).includes('hover:border-[rgba(255,255,255,0.15)]'),'original powered visual branch unchanged');
    assert.ok(generated(list).some(c=>c.includes('transition-[background-color,border-color]')));
    assert.ok(generated(tabs[0]).some(c=>c.includes('transition-[color,background-color,box-shadow]')));
    assert.ok([list,...tabs].every(t=>!classes(t).includes('transition-all')&&generated(t).every(c=>c.startsWith(normalGate))));
  }
  const leafOff=nativeParts(renderToStaticMarkup(direct('on','off')));
  assert.equal(generated(leafOff.list).length,0);assert.equal(generated(leafOff.tabs[0]).length,0);
  assert.ok(!classes(leafOff.list).includes('hover:bg-[rgba(255,255,255,0.05)]'),'explicit List Off owns unchanged visual branch');
  assert.ok(generated(leafOff.tabs[2]).length>0,'explicit leaf override does not disable sibling inherited Effects');
});
test('Ghost caller transition utilities and inline paint retain ownership through direct and lazy public Effects',async()=>{
  for(const effects of ['on','off'] as const)for(const html of await both(effects,true)){
    const {tabs}=nativeParts(html),t=tabs[0],tokens=classes(t);
    assert.ok(['transition-none','duration-75','caller-trigger'].every(c=>tokens.includes(c)));
    assert.match(attr(t,'style')!,/transition:opacity 800ms linear/);
  }
});
test('locked actual Ghost CSS compiles weak ordinary-only motion, no generated transition in reduced/forced, and caller utilities',async()=>{
  const html=(await both('on',true))[0],{list,tabs}=nativeParts(html),tokens=[...new Set([...classes(list),...classes(tabs[0]),'transition-transform','duration-75'])];
  const req=createRequire(import.meta.url),css=(await compile(readFileSync(req.resolve('tailwindcss/theme.css'),'utf8')+'\n@tailwind utilities;')).build(tokens);
  assert.match(css,/@media \(prefers-reduced-motion:\s*no-preference\) and \(forced-colors:\s*none\)\s*\{\s*:where\(&\)\s*\{\s*transition-property:\s*background-color,border-color/);
  assert.match(css,/@media \(prefers-reduced-motion:\s*no-preference\) and \(forced-colors:\s*none\)\s*\{\s*:where\(&\)\s*\{\s*transition-property:\s*color,background-color,box-shadow/);
  assert.match(css,/\.transition-none\s*\{\s*transition-property:\s*none/);
  assert.match(css,/\.transition-transform\s*\{\s*transition-property:\s*transform/);
  assert.match(css,/\.duration-75\s*\{/);
  assert.doesNotMatch(css,/transition-property:\s*all/);
});

test('actual Ghost native and public Slot/raw ownership retains the caller-selected hosts and payload',async()=>{
  const slotted=(Root:typeof Native.Tabs,List:typeof Native.TabsList,Trigger:typeof Native.TabsTrigger,Content:typeof Native.TabsContent,extra:object)=>
    React.createElement(Root,{...extra,asChild:true,defaultValue:'one',effects:'off'},
      React.createElement('section',{'data-slot-root':'caller'},
        React.createElement(List,{asChild:true},React.createElement('div',{'data-slot-list':'caller'},
          React.createElement(Trigger,{asChild:true,value:'one'},React.createElement('a',{href:'#caller',className:'caller-slot'},'Slot trigger')))),
        React.createElement(Content,{asChild:true,value:'one'},React.createElement('article',{'data-slot-panel':'caller'},'Slot panel'))));
  const raw=(Root:typeof Native.Tabs,Content:typeof Native.TabsContent,extra:object)=>
    React.createElement(Root,{...extra,defaultValue:'one',effects:'off'},
      React.createElement(Content,{value:'one',dangerouslySetInnerHTML:{__html:'<strong data-raw="caller">Raw panel</strong>'}}));
  for(const html of [
    renderToStaticMarkup(slotted(Native.Tabs,Native.TabsList,Native.TabsTrigger,Native.TabsContent,{})),
    await renderPipeableToString(slotted(Public.Tabs as unknown as typeof Native.Tabs,Public.TabsList as unknown as typeof Native.TabsList,
      Public.TabsTrigger as unknown as typeof Native.TabsTrigger,Public.TabsContent as unknown as typeof Native.TabsContent,{version:'ghost'}),renderToPipeableStream,30_000,'actual Ghost Slotted lazy SSR'),
  ]){
    assert.match(html,/<section\b[^>]*data-slot-root="caller"/);
    const slotList=html.match(/<div\b[^>]*role="tablist"[^>]*>/)?.[0];assert.ok(slotList);assert.equal(attr(slotList,"data-slot-list"),"caller");
    const a=html.match(/<a\b[^>]+>/)?.[0],p=html.match(/<article\b[^>]+>/)?.[0];
    assert.ok(a&&p);assert.equal(attr(a,'role'),'tab');assert.equal(attr(a,'href'),'#caller');
    assert.equal(attr(a,'aria-controls'),attr(p,'id'));assert.equal(attr(p,'aria-labelledby'),attr(a,'id'));
    assert.ok(classes(a).includes('caller-slot'));
    assert.doesNotMatch(html,/\seffects="/i);
  }
  for(const html of [
    renderToStaticMarkup(raw(Native.Tabs,Native.TabsContent,{})),
    await renderPipeableToString(raw(Public.Tabs as unknown as typeof Native.Tabs,Public.TabsContent as unknown as typeof Native.TabsContent,{version:'ghost'}),
      renderToPipeableStream,30_000,'actual Ghost raw lazy SSR'),
  ]){
    assert.match(html,/<strong data-raw="caller">Raw panel<\/strong>/);
    assert.doesNotMatch(html,/\seffects="/i);
  }
});
