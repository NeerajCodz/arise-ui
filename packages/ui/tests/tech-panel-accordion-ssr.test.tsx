import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import * as React from 'react';
import {renderToPipeableStream,renderToStaticMarkup} from 'react-dom/server';
import {compile} from 'tailwindcss';
import {Accordion as Public} from '../../../src/ui/handlers/accordion';
import * as Panel from '../../../src/ui/components/tech-panel/accordion';
import {renderPipeableToString} from '../../../src/ui/core/__tests__/render-pipeable';

const render=(node:React.ReactNode)=>renderPipeableToString(node,renderToPipeableStream);
const part=(markup:string,id:string)=>{
  const found=[...markup.matchAll(/<[a-z][^>]*>/gi)].map(x=>x[0]).find(tag=>tag.includes('data-tech-accordion-probe="'+id+'"'));
  assert.ok(found,'native part '+id);
  return found;
};
const attr=(tag:string,name:string)=>tag.match(new RegExp('(?:^|\\s)'+name+'="([^"]*)"'))?.[1];
const classes=(tag:string)=>new Set((attr(tag,'class')??'').replaceAll('&gt;','>').replaceAll('&amp;','&').split(/\s+/).filter(Boolean));
const marker=(html:string)=>html.match(/<svg[^>]*data-tech-accordion-indicator[^>]*>/)?.[0];
const theme=JSON.parse(readFileSync(new URL('../../../src/ui/config/components/tech-panel.json',import.meta.url),'utf8')).theme;
function rgb(token:string){
  const [h,s0,l0]=theme[token].split(' ').map((component:string)=>parseFloat(component));
  const s=s0/100,l=l0/100,a=s*Math.min(l,1-l);
  return [0,8,4].map(n=>{const k=(n+h/30)%12;return l-a*Math.max(-1,Math.min(k-3,9-k,1));});
}
function ratio(a:number[],b:number[]){
  const luminance=(values:number[])=>values.reduce((value,c,i)=>
    value+[.2126,.7152,.0722][i]*(c<=.04045?c/12.92:((c+.055)/1.055)**2.4),0);
  const x=luminance(a),y=luminance(b);
  return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);
}
function ordinary(effects:'on'|'off'){
  return <Public version="tech-panel" defaultValue="first" collapsible effects={effects}>
    <Public.Item data-tech-accordion-probe="item" value="first" className="caller-edge border-red-500" style={{marginInlineStart:2}}>
      <Public.Trigger data-tech-accordion-probe="trigger" className="caller-trigger" aria-label="Readings">
        Channel <svg data-caller-icon="" aria-hidden="true" />
      </Public.Trigger>
      <Public.Content data-tech-accordion-probe="region" className="caller-region"><p>Stabilized</p></Public.Content>
    </Public.Item>
    <Public.Item value="disabled" disabled><Public.Trigger data-tech-accordion-probe="disabled">Locked</Public.Trigger>
      <Public.Content>Unread</Public.Content>
    </Public.Item>
  </Public>;
}

test('ordinary public Tech Panel routes to a contrast-qualified native rack and one motion-owned chevron',async()=>{
  const markup=await render(ordinary('on')), item=part(markup,'item'), trigger=part(markup,'trigger'), region=part(markup,'region');
  const itemClasses=classes(item), triggerClasses=classes(trigger), regionClasses=classes(region);
  assert.match(item,/data-tech-accordion-item=""/,'Tech Panel items must use the scoped native rack leaf');
  assert.match(trigger,/^<button\b[^>]* type="button"/);
  assert.equal(attr(trigger,'aria-expanded'),'true');
  assert.equal(attr(trigger,'aria-controls'),attr(region,'id'));
  assert.equal(attr(region,'aria-labelledby'),attr(trigger,'id'));
  assert.equal(attr(region,'role'),'region');
  assert.match(part(markup,'disabled'),/ disabled=""/);
  assert.equal((markup.match(/<h3\b/g)??[]).length,2);
  assert.equal((markup.match(/data-caller-icon=/g)??[]).length,1);
  assert.match(markup,/<p>Stabilized<\/p>/);
  assert.ok(itemClasses.has('border-red-500')&&itemClasses.has('caller-edge'));
  assert.match(item,/margin-inline-start:2px/);
  assert.ok(triggerClasses.has('caller-trigger')&&regionClasses.has('caller-region'));
  assert.ok(![...regionClasses].some(x=>x.includes('animate-accordion')),'Radix owns unretained closing');
  const chev=marker(markup);
  assert.ok(chev,'owned decorative SVG exists');
  assert.match(chev,/aria-hidden="true"/);
  assert.match(chev,/focusable="false"/);
  assert.ok(classes(chev).has('duration-160'));
  const compiled=(await compile('@theme { --color-red-500: #ef4444; } @tailwind utilities;')).build(
    [...new Set([...itemClasses,...triggerClasses,...classes(chev)])],
  );
  assert.match(compiled,/:where\(&\)\s*\{[^}]*border-color:\s*color-mix\(in srgb,\s*var\(--tp-accent\) 86%,\s*var\(--tp-border-outer\)\)/s);
  assert.match(compiled,/border-color:\s*var\(--color-red-500\)/);
  assert.match(compiled,/&\[data-state=open\]\s*>\s*\[data-tech-accordion-indicator\]\s*\{\s*rotate: 180deg/);
  assert.match(compiled,/transition-property:\s*rotate;/);
  assert.match(compiled,/transition-duration:\s*160ms/);
  for(const mode of ['prefers-reduced-motion: reduce','forced-colors: active']) assert.ok(compiled.includes(mode),mode);
  assert.match(compiled,/outline-color:\s*Highlight/);
  const blue=rgb('--tp-accent'),metal=rgb('--tp-border-outer'),edge=blue.map((value,i)=>value*.86+metal[i]*.14);
  for(const backing of [rgb('--tp-panel'),rgb('--tp-inset'),[25/255,49/255,59/255]]){
    assert.ok(ratio(edge,backing)>=3,'stock resting edge is at least 3:1 on measured test backings');
    assert.ok(ratio(blue,backing)>=3,'stock focus is at least 3:1 on measured test backings');
  }
  const still=await render(ordinary('off')), quiet=marker(still);
  assert.ok(quiet);
  assert.ok(!classes(quiet).has('transition-[rotate]'),'Effects Off removes owned motion');
  assert.match(part(still,'trigger').replaceAll('&gt;','>'),/\[data-tech-accordion-indicator\].*rotate-180/,'rotated endpoint remains');
});

test('Tech Panel keeps raw public and direct leaf native Slot hosts with no generated decoration',async()=>{
  const fixture=(Root:typeof Public, Item:typeof Public.Item, Trigger:typeof Public.Trigger, Content:typeof Public.Content)=>(
    <Root version="tech-panel" type="multiple" defaultValue={['custom','raw']} effects="off">
      <Item value="custom" asChild><article data-tech-accordion-probe="slot-item">
        <Trigger asChild data-tech-accordion-probe="slot-trigger">
          <button type="button" style={{border:'3px solid red'}}><b>Native channel</b></button>
        </Trigger>
        <Content asChild><section data-tech-accordion-probe="slot-region">Native body</section></Content>
      </article></Item>
      <Item value="raw">
        <Trigger data-tech-accordion-probe="raw-trigger" dangerouslySetInnerHTML={{__html:'<i>Own text</i>'}} />
        <Content data-tech-accordion-probe="raw-region" dangerouslySetInnerHTML={{__html:'<p>Own body</p>'}} />
      </Item>
    </Root>
  );
  const direct=<Panel.Accordion type="single" defaultValue="direct">
    <Panel.AccordionItem value="direct">
      <Panel.AccordionTrigger asChild><button data-tech-accordion-probe="direct-trigger">Direct native</button></Panel.AccordionTrigger>
      <Panel.AccordionContent asChild><section data-tech-accordion-probe="direct-region">Direct body</section></Panel.AccordionContent>
    </Panel.AccordionItem>
  </Panel.Accordion>;
  const markup=await render(fixture(Public,Public.Item,Public.Trigger,Public.Content));
  const directMarkup=renderToStaticMarkup(direct);
  assert.match(part(markup,'slot-item'),/^<article /);
  assert.match(part(markup,'slot-trigger'),/^<button .*border:3px solid red/);
  assert.match(part(markup,'slot-region'),/^<section /);
  assert.match(markup,/<b>Native channel<\/b>/);
  assert.match(markup,/<i>Own text<\/i>/);
  assert.match(markup,/<p>Own body<\/p>/);
  assert.match(part(directMarkup,'direct-trigger'),/^<button /);
  assert.match(part(directMarkup,'direct-region'),/^<section /);
  assert.doesNotMatch(markup+directMarkup,/data-tech-accordion-indicator=/);
  for(const [text,kind,region] of [[markup,'slot-trigger','slot-region'],[markup,'raw-trigger','raw-region'],[directMarkup,'direct-trigger','direct-region']]){
    assert.equal(attr(part(text,kind),'aria-controls'),attr(part(text,region),'id'));
    assert.equal(attr(part(text,region),'aria-labelledby'),attr(part(text,kind),'id'));
  }
});
