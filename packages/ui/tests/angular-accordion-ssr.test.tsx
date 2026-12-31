import assert from 'node:assert/strict';
import test from 'node:test';
import * as React from 'react';
import { renderToPipeableStream } from 'react-dom/server';
import { compile } from 'tailwindcss';
import { Accordion } from '../../../src/ui/handlers/accordion';
import { renderPipeableToString } from '../../../src/ui/core/__tests__/render-pipeable';

const render=(node:React.ReactNode)=>renderPipeableToString(node,renderToPipeableStream);
const find=(html:string, marker:string)=> {
  const found=[...html.matchAll(/<[a-z][^>]*>/gi)].map(x=>x[0]).filter(tag=>tag.includes('data-accordion-test="'+marker+'"'));
  assert.equal(found.length,1,marker+' must be one native host');return found[0];
};
const attr=(tag:string,name:string)=>tag.match(new RegExp('\\s'+name+'="([^"]*)"'))?.[1];

test('the public Angular disclosure keeps its existing 8px cut 2px ring and both linked native hosts',async()=>{
  const html=await render(<Accordion version="angular-corner" defaultValue="wire" collapsible>
    <Accordion.Item value="wire" data-accordion-test="item" className="caller-item" style={{marginInlineStart:2}}>
      <Accordion.Trigger data-accordion-test="trigger" className="caller-trigger" aria-label="Channel">
        <svg data-caller-ink="" aria-hidden="true" />Channel
      </Accordion.Trigger>
      <Accordion.Content data-accordion-test="panel" className="caller-panel"><p>Telemetry</p></Accordion.Content>
    </Accordion.Item>
  </Accordion>);
  const item=find(html,'item'),trigger=find(html,'trigger'),panel=find(html,'panel');
  assert.match(item,/^<div /);assert.match(item, /cyber-shape-frame-after/);
  assert.match(item,/\[--corner:8px\].*data-\[state=open\]/);
  assert.match(item,/\[--cyber-border-width:2px\]/);
  assert.match(item,/caller-item/);assert.match(item,/margin-inline-start:2px/);
  assert.equal((html.match(/<h3\b/g)??[]).length,1);
  assert.match(trigger,/^<button /);assert.match(trigger,/type="button"/);assert.match(trigger,/caller-trigger/);
  assert.match(trigger,/focus-visible:outline-2/);assert.equal(attr(trigger,'aria-expanded'),'true');
  assert.match(panel,/^<div /);assert.match(panel,/overflow-hidden/);assert.match(panel,/caller-panel/);assert.match(panel,/role="region"/);
  assert.equal(attr(trigger,'aria-controls'),attr(panel,'id'));
  assert.equal(attr(trigger,'id'),attr(panel,'aria-labelledby'));
  assert.match(html,/<svg[^>]*data-angular-accordion-indicator="[^"]*"[^>]*>/);
  const marker=html.match(/<svg[^>]*data-angular-accordion-indicator="[^"]*"[^>]*>/)?.[0];
  assert.ok(marker);assert.equal(attr(marker,'aria-hidden'),'true');assert.equal(attr(marker,'focusable'),'false');
  assert.match(trigger,/\[data-angular-accordion-indicator\]/);assert.doesNotMatch(trigger,/gt;svg/);
  assert.equal((html.match(/data-caller-ink/g)??[]).length,1);assert.match(html,/<p>Telemetry<\/p>/);
  const classes=attr(trigger,'class')?.replaceAll('&amp;','&').replaceAll('&gt;','>').split(/\s+/)??[];
  const css=(await compile('@tailwind utilities;')).build(classes);
  assert.match(css,/&\[data-state=open\]>\[data-angular-accordion-indicator\]\s*\{\s*rotate: 180deg;/);
  assert.match(css,/@media \(forced-colors: active\)\s*\{\s*&:focus-visible\s*\{\s*outline-color: Highlight;/);
});

test('Angular public caller-owned Slot and raw native content remain single native owners without generated children',async()=>{
  const html=await render(<Accordion version="angular-corner" type="multiple" defaultValue={['slot','raw']}>
    <Accordion.Item value="slot" asChild><article data-accordion-test="slot-item">
      <Accordion.Trigger asChild data-accordion-test="slot-trigger"><button className="caller-native" aria-label="Stored channel">Custom</button></Accordion.Trigger>
      <Accordion.Content asChild><section data-accordion-test="slot-panel" className="caller-panel">Caller content</section></Accordion.Content>
    </article></Accordion.Item>
    <Accordion.Item value="raw"><Accordion.Trigger data-accordion-test="raw-trigger" dangerouslySetInnerHTML={{__html:'<i data-raw-trigger="">Raw</i>'}} />
      <Accordion.Content data-accordion-test="raw-panel" dangerouslySetInnerHTML={{__html:'<p data-raw-panel="">Own panel</p>'}} />
    </Accordion.Item>
  </Accordion>);
  assert.match(find(html,'slot-item'),/^<article /);const trigger=find(html,'slot-trigger'),pane=find(html,'slot-panel');
  assert.match(trigger,/^<button /);assert.match(trigger,/caller-native/);assert.match(pane,/^<section /);
  assert.equal(attr(trigger,'aria-controls'),attr(pane,'id'));assert.equal(attr(trigger,'aria-expanded'),'true');
  assert.ok(attr(trigger,'id'));assert.equal(attr(pane,'aria-labelledby'),attr(trigger,'id'));
  assert.equal((html.match(/<button\b/g)??[]).length,2);assert.equal((html.match(/<h3\b/g)??[]).length,2);
  assert.doesNotMatch(html,/data-angular-accordion-indicator/);
  assert.match(html,/<i data-raw-trigger="">Raw<\/i>/);assert.match(html,/<p data-raw-panel="">Own panel<\/p>/);
});

test('other public Accordion families retain their existing ordinary native compound route',async()=>{
  for(const version of ['default','padding'] as const){
    const html=await render(<Accordion version={version} defaultValue="wire">
      <Accordion.Item value="wire" data-accordion-test="item"><Accordion.Trigger data-accordion-test="trigger">Channel</Accordion.Trigger><Accordion.Content data-accordion-test="panel">Telemetry</Accordion.Content></Accordion.Item>
    </Accordion>);
    assert.doesNotMatch(find(html,'item'),/cyber-shape-frame-after/);
    assert.doesNotMatch(find(html,'trigger'),/focus-visible:outline-2/);
    assert.doesNotMatch(html,/data-angular-accordion-indicator/);
    assert.equal(attr(find(html,'trigger'),'aria-controls'),attr(find(html,'panel'),'id'));
  }
});
