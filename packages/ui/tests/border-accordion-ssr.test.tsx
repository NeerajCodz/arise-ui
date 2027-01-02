import assert from 'node:assert/strict';
import test from 'node:test';
import * as React from 'react';
import { renderToPipeableStream, renderToStaticMarkup } from 'react-dom/server';
import { compile } from 'tailwindcss';
import * as Native from '../../../src/ui/components/border/accordion';
import * as Public from '../../../src/ui/handlers/accordion';
import { createVariantCssVariables, VariantStyleProvider } from '../../../src/ui/core/variant-style-provider';
import { renderPipeableToString } from '../../../src/ui/core/__tests__/render-pipeable';

const opaque=['default','primary','secondary','accent','neutral','inverse','info','success','warning','destructive'] as const;
const backings=['#0a0e14','#1c1c22','#19313b'];
const tag=(html:string,id:string)=>{
  const matches=[...html.matchAll(/<[a-z][^>]*>/gi)].map(x=>x[0]).filter(x=>x.includes('data-border-probe="'+id+'"'));
  assert.equal(matches.length,1,'one native '+id);return matches[0];
};
const attr=(s:string,key:string)=>s.match(new RegExp('(?:^|\\s)'+key+'="([^"]*)"'))?.[1];
const tokens=(s:string)=>(attr(s,'class')??'').replaceAll('&amp;','&').replaceAll('&gt;','>').split(/\s+/).filter(Boolean);
const linked=(html:string,nativeType='button')=>{
  const item=tag(html,'item'),trigger=tag(html,'trigger'),content=tag(html,'content');
  assert.equal(attr(trigger,'type'),nativeType);assert.equal(attr(trigger,'aria-expanded'),'true');
  assert.equal(attr(content,'role'),'region');assert.equal(attr(trigger,'aria-controls'),attr(content,'id'));
  assert.equal(attr(content,'aria-labelledby'),attr(trigger,'id'));assert.ok(attr(trigger,'id'));return {item,trigger,content};
};
const lum=(hex:string)=>{
  assert.match(hex,/^#[0-9a-f]{6}$/i);
  return [1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255).reduce((n,v,i)=>n+[.2126,.7152,.0722][i]*(v<=.04045?v/12.92:((v+.055)/1.055)**2.4),0);
};
const ratio=(x:string,y:string)=>(Math.max(lum(x),lum(y))+.05)/(Math.min(lum(x),lum(y))+.05);
const render=(node:React.ReactNode)=>renderPipeableToString(node,renderToPipeableStream);
const seam='[:where(&)]:border-b-[color:var(--df-ring,var(--br-border-dim))]';
const focus='[:where(&:focus-visible)]:outline-[color:var(--df-ring,var(--br-accent))]';
const indicator='[&[data-state=open]>[data-border-accordion-indicator]]:rotate-180';

const nativeFixture=(options:{variant?:string;effects?:'on'|'off';nativeType?:'button'|'submit'|'reset';item?:object;trigger?:object;content?:object;triggerChild?:React.ReactNode;contentChild?:React.ReactNode}={})=>{
  const {variant='default',effects='off',nativeType='button',item={},trigger={},content={},triggerChild='Core',contentChild='Content'}=options;
  return <Native.Accordion type="single" defaultValue="a" collapsible>
    <Native.AccordionItem value="a" data-border-probe="item" variant={variant} {...item}>
      <Native.AccordionTrigger data-border-probe="trigger" variant={variant} effects={effects} type={nativeType} {...trigger}>{triggerChild}</Native.AccordionTrigger>
      <Native.AccordionContent data-border-probe="content" variant={variant} {...content}>{contentChild}</Native.AccordionContent>
    </Native.AccordionItem>
  </Native.Accordion>;
};
const publicFixture=(options:{variant?:string;uiType?:string;effects?:'on'|'off';nativeType?:'button'|'submit'|'reset';item?:object;trigger?:object;content?:object;triggerChild?:React.ReactNode;contentChild?:React.ReactNode}={})=>{
  const {variant='default',uiType='default',effects='off',nativeType='button',item={},trigger={},content={},triggerChild='Core',contentChild='Content'}=options;
  return <VariantStyleProvider version="border" variant={variant}>
    <Public.Accordion version="border" variant={variant} uiType={uiType} effects={effects} type="single" defaultValue="a" collapsible>
      <Public.AccordionItem value="a" data-border-probe="item" {...item}>
        <Public.AccordionTrigger data-border-probe="trigger" type={nativeType} {...trigger}>{triggerChild}</Public.AccordionTrigger>
        <Public.AccordionContent data-border-probe="content" {...content}>{contentChild}</Public.AccordionContent>
      </Public.AccordionItem>
    </Public.Accordion>
  </VariantStyleProvider>;
};
function stock(html:string,expectHeader:boolean,nativeType='button'){
  const {item,trigger,content}=linked(html,nativeType),it=tokens(item),tr=tokens(trigger),ct=tokens(content);
  assert.equal((html.match(/<h3\b/g)??[]).length,expectHeader?1:0,'preserve actual public/native header cardinality');
  assert.match(item,/data-border-accordion-seam=""/);assert.ok(it.includes('[:where(&)]:border-b')&&it.includes(seam));
  assert.match(trigger,/data-border-accordion-trigger=""/);assert.ok(tr.includes(focus)&&tr.includes(indicator));
  assert.ok(tr.includes('[:where(&:focus-visible)]:outline-2')&&tr.includes('[:where(&:focus-visible)]:outline-offset-[-4px]'));
  assert.ok(tr.includes('[:where(&)]:font-mono')&&tr.includes('[:where(&)]:py-4'));
  assert.match(html,/<svg[^>]*data-border-accordion-indicator=""/);assert.match(html,/<svg[^>]*aria-hidden="true"/);
  assert.match(content,/data-border-accordion-content=""/);assert.ok(ct.includes('overflow-hidden')&&ct.includes('text-sm'));
  assert.match(html,/class="pb-4 pt-0 font-mono text-muted-foreground"/,'preserve original inner text role');
  assert.doesNotMatch([item,trigger,content].join(' '),/transition-all|animate-accordion|transition-transform/);
  return {item,trigger,content};
}
test('actual public Border default and outline restore native authored leaf dispatch and a qualified separator on bundled backings',async()=>{
  for(const variant of opaque)for(const uiType of ['default','outline']){
    stock(await render(publicFixture({variant,uiType})),true);
    const vars=createVariantCssVariables(variant,'border');
    for(const back of backings){
      assert.ok(ratio(vars['--br-border-dim'],back)<3,'old dim separator is unqualified on native known backing');
      assert.ok(ratio(vars['--df-ring'],back)>=3,'existing qualified provider role');
      assert.ok(ratio(vars['--text-primary'],back)>=4.5,'existing authored text');
      assert.ok(ratio('#8895b8',back)>=4.5,'existing authored theme muted-foreground');
    }
  }
});
test('direct Border native stock original header cardinality, explicit native button types, owned finite chevron and preference-static CSS',async()=>{
  for(const [effects,nativeType] of [['on','button'],['off','submit'],['on','reset']] as const){
    const html=renderToStaticMarkup(nativeFixture({effects,nativeType,trigger:{animated:nativeType==='reset'?false:undefined}}));
    const {item,trigger,content}=stock(html,false,nativeType),svg=html.match(/<svg[^>]*data-border-accordion-indicator=""[^>]*>/)?.[0];assert.ok(svg);
    const all=[...new Set([item,trigger,content,svg].flatMap(tokens))];
    const css=(await compile('@theme { --spacing:.25rem; --color-muted-foreground:#8895b8; } @tailwind utilities;')).build(all);
    assert.match(css,/border-bottom-width:\s*1px/);assert.match(css,/border-bottom-color:\s*var\(--df-ring,var\(--br-border-dim\)\)/);
    assert.match(css,/outline-width:\s*2px/);assert.match(css,/outline-offset:\s*-4px/);assert.match(css,/outline-color:\s*Highlight/);
    assert.match(css,/border-bottom-color:\s*CanvasText/);assert.match(css,/rotate:\s*180deg/);
    if(effects==='on'&&nativeType!=='reset'){
      assert.match(css,/transition-property:\s*rotate/);assert.match(css,/transition-duration:\s*200ms/);
      assert.match(css,/prefers-reduced-motion: reduce/);assert.match(css,/forced-colors: active/);
    }else assert.doesNotMatch(css,/transition-property:\s*rotate/);
    assert.doesNotMatch(css,/transition-property:\s*all|transition-property:\s*transform|animation:/);
  }
});
test('Border direct and public native Slot/raw linked leaves preserve caller host without generated SVG/wrapper',async()=>{
  for(const C of ['direct','public'] as const){
    const fixture=C==='direct'?nativeFixture:publicFixture,asHTML=C==='direct'?async(node:React.ReactNode)=>renderToStaticMarkup(node):render;
    const slot=await asHTML(fixture({trigger:{asChild:true},triggerChild:<button data-own-trigger="" type="button">Own</button>,
      content:{asChild:true},contentChild:<section data-own-content="">Own content</section>}));
    const {trigger,content}=linked(slot);assert.match(trigger,/^<button .*data-own-trigger=""/);assert.match(content,/^<section .*data-own-content=""/);
    assert.doesNotMatch(slot,/data-border-accordion-indicator|lucide-chevron-down/);
    const raw=await asHTML(fixture({trigger:{dangerouslySetInnerHTML:{__html:'<i>Raw trigger</i>'}},triggerChild:null,
      content:{dangerouslySetInnerHTML:{__html:'<i>Raw content</i>'}},contentChild:null}));
    linked(raw);assert.match(raw,/<i>Raw trigger<\/i>/);assert.match(raw,/<i>Raw content<\/i>/);assert.doesNotMatch(raw,/data-border-accordion-indicator|lucide-chevron-down/);
  }
});
test('Border public nonstock or caller-owned leaves remain the existing native raw dispatch and direct nonstock stays legacy',async()=>{
  for(const options of [{uiType:'soft'},{uiType:'unstyled'},{variant:'success-soft'},{variant:'operator-custom'}]){
    const raw=await render(publicFixture(options));const {item,trigger,content}=linked(raw);
    assert.doesNotMatch([item,trigger,content].join(' '),/data-border-accordion-|font-mono|border-b/);
    assert.doesNotMatch(raw,/lucide-chevron-down/);
  }
  const custom=await render(publicFixture({item:{className:'own-item'},trigger:{className:'own-trigger',style:{color:'red'}},
    content:{className:'own-content',forceMount:true}})),owned=linked(custom);
  assert.match(owned.item,/class="own-item"/);assert.match(owned.trigger,/class="own-trigger"/);assert.match(owned.trigger,/style="color:red"/);
  assert.match(owned.content,/class="own-content"/);assert.doesNotMatch(custom,/data-border-accordion-|lucide-chevron-down/);
  const direct=renderToStaticMarkup(nativeFixture({variant:'operator-custom',effects:'on'})),legacy=linked(direct);
  assert.match(legacy.item,/border-\[var\(--br-border-dim\)\]/);assert.match(legacy.trigger,/transition-all/);assert.match(legacy.content,/animate-accordion-down/);
  assert.doesNotMatch(direct,/data-border-accordion-/);
});
