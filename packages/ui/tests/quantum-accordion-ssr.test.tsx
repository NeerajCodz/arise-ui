import assert from 'node:assert/strict';
import test from 'node:test';
import * as React from 'react';
import { renderToPipeableStream } from 'react-dom/server';
import { compile } from 'tailwindcss';
import { Accordion } from '../../../src/ui/handlers/accordion';
import { renderPipeableToString } from '../../../src/ui/core/__tests__/render-pipeable';

const render=(node:React.ReactNode)=>renderPipeableToString(node,renderToPipeableStream);
const find=(html:string, marker:string)=> {
  const found=[...html.matchAll(/<[a-z][^>]*>/gi)].map(x=>x[0]).filter(tag=>tag.includes('data-quantum-test="'+marker+'"'));
  assert.equal(found.length,1,marker+' must be one native host');return found[0];
};
const attr=(tag:string,name:string)=>tag.match(new RegExp('\\s'+name+'="([^"]*)"'))?.[1];

test('public Quantum Gate disclosure uses its two-fold 12px/1px frame with linked native owners and independent indicator',async()=>{
  const html=await render(<Accordion version="quantum-gate" defaultValue="gate" collapsible>
    <Accordion.Item value="gate" data-quantum-test="item" className="caller-item" style={{marginInlineStart:2}}>
      <Accordion.Trigger data-quantum-test="trigger" className="caller-trigger" aria-label="Channel">
        <svg data-caller-ink="" aria-hidden="true" />Channel
      </Accordion.Trigger>
      <Accordion.Content data-quantum-test="panel" className="caller-panel"><p>Telemetry</p></Accordion.Content>
    </Accordion.Item>
  </Accordion>);
  const item=find(html,'item'),trigger=find(html,'trigger'),panel=find(html,'panel');
  assert.match(item,/^<div /);assert.match(item,/cyber-shape-frame-after/);
  assert.match(item,/\[--cyber-cut-tl:var\(--fold\)\] \[--cyber-cut-tr:0px\] \[--cyber-cut-br:var\(--fold\)\] \[--cyber-cut-bl:0px\]/);
  assert.match(item,/\[--cyber-border-width:1px\]/);assert.match(item,/--fold:12px/);
  assert.match(item,/data-\[state=open\]:\[--cyber-border-color:var\(--qg-iris-1\)\]/);
  assert.match(item,/caller-item/);assert.match(item,/margin-inline-start:2px/);
  assert.equal((html.match(/<h3\b/g)??[]).length,1);
  assert.match(trigger,/^<button /);assert.match(trigger,/type="button"/);assert.match(trigger,/caller-trigger/);
  assert.match(trigger,/focus-visible:outline-2/);assert.match(trigger,/focus-visible:outline-offset-\[-9px\]/);
  assert.equal(attr(trigger,'aria-expanded'),'true');
  assert.match(panel,/^<div /);assert.match(panel,/overflow-hidden/);assert.match(panel,/caller-panel/);assert.match(panel,/role="region"/);
  assert.equal(attr(trigger,'aria-controls'),attr(panel,'id'));assert.equal(attr(trigger,'id'),attr(panel,'aria-labelledby'));
  const marker=html.match(/<svg[^>]*data-quantum-accordion-indicator="[^"]*"[^>]*>/)?.[0];
  assert.ok(marker);assert.equal(attr(marker,'aria-hidden'),'true');assert.equal(attr(marker,'focusable'),'false');
  assert.equal((html.match(/data-caller-ink/g)??[]).length,1);assert.match(html,/<p>Telemetry<\/p>/);
  const classes=attr(trigger,'class')?.replaceAll('&amp;','&').replaceAll('&gt;','>').split(/\s+/)??[];
  const css=(await compile('@tailwind utilities;')).build(classes);
  assert.match(css,/&\[data-state=open\]>\[data-quantum-accordion-indicator\]\s*\{\s*rotate: 180deg;/);
  assert.doesNotMatch(css,/&\[data-state=open\]>svg/);
  assert.match(css,/@media \(forced-colors: active\)\s*\{\s*&:focus-visible\s*\{\s*outline-color: Highlight;/);
});

test('Quantum Gate respects caller fold/style overrides and effects-off without changing native disabled semantics',async()=>{
  const html=await render(<Accordion version="quantum-gate" effects="off" defaultValue="custom">
    <Accordion.Item value="custom" data-quantum-test="item" disabled style={{'--fold':'15px',paddingInline:3} as React.CSSProperties}>
      <Accordion.Trigger data-quantum-test="trigger">Custom</Accordion.Trigger>
      <Accordion.Content data-quantum-test="panel">Telemetry</Accordion.Content>
    </Accordion.Item>
  </Accordion>);
  const item=find(html,'item'),trigger=find(html,'trigger'),panel=find(html,'panel');
  assert.match(item,/--fold:15px/);assert.match(item,/padding-inline:3px/);
  assert.match(item,/before:!hidden/);assert.match(item,/!animate-none/);
  assert.match(trigger,/!animate-none/);assert.match(trigger,/\sdisabled=""/);
  assert.match(panel,/!animate-none/);assert.equal(attr(trigger,'aria-controls'),attr(panel,'id'));
});

test('Quantum Gate public caller-owned Slot and raw content preserve exact plain native fallback and markup',async()=>{
  const html=await render(<Accordion version="quantum-gate" type="multiple" defaultValue={['slot','raw']}>
    <Accordion.Item value="slot" asChild><article data-quantum-test="slot-item">
      <Accordion.Trigger asChild data-quantum-test="slot-trigger"><button className="caller-native" aria-label="Stored channel">Custom</button></Accordion.Trigger>
      <Accordion.Content asChild><section data-quantum-test="slot-panel" className="caller-panel">Caller content</section></Accordion.Content>
    </article></Accordion.Item>
    <Accordion.Item value="raw"><Accordion.Trigger data-quantum-test="raw-trigger" dangerouslySetInnerHTML={{__html:'<i data-quantum-raw="">Raw</i>'}} />
      <Accordion.Content data-quantum-test="raw-panel" dangerouslySetInnerHTML={{__html:'<p data-quantum-panel="">Own panel</p>'}} />
    </Accordion.Item>
  </Accordion>);
  const slot=find(html,'slot-item'),trigger=find(html,'slot-trigger'),pane=find(html,'slot-panel');
  assert.match(slot,/^<article /);assert.doesNotMatch(slot,/cyber-shape-frame-after|--fold/);
  assert.match(trigger,/^<button /);assert.match(trigger,/caller-native/);assert.match(pane,/^<section /);
  assert.equal(attr(trigger,'aria-controls'),attr(pane,'id'));assert.equal(attr(trigger,'aria-expanded'),'true');
  assert.ok(attr(trigger,'id'));assert.equal(attr(pane,'aria-labelledby'),attr(trigger,'id'));
  assert.equal((html.match(/<button\b/g)??[]).length,2);assert.equal((html.match(/<h3\b/g)??[]).length,2);
  assert.doesNotMatch(html,/data-quantum-accordion-indicator/);
  assert.match(html,/<i data-quantum-raw="">Raw<\/i>/);assert.match(html,/<p data-quantum-panel="">Own panel<\/p>/);
});
