import assert from "node:assert/strict";
import { test } from "node:test";
import React from "react";
import { renderToPipeableStream } from "react-dom/server";
import { compile } from "tailwindcss";
import { Accordion as Public } from "../../../src/ui/handlers/accordion";
import * as native from "../../../src/ui/components/pill/accordion";
import { renderPipeableToString } from "../../../src/ui/core/__tests__/render-pipeable.ts";
const render=(node:React.ReactNode)=>renderPipeableToString(node,renderToPipeableStream);
const part=(html,name)=>{
  const rows=[...html.matchAll(/<[a-z][^>]*>/gi)].map(x=>x[0]).filter(x=>x.includes('data-pill-probe="'+name+'"'));
  assert.equal(rows.length,1,name+" needs one native host");
  return rows[0];
};
const attr=(t,k)=>t.match(new RegExp("\\s"+k+'="([^"]*)"'))?.[1];
const classes=t=>(attr(t,"class")??"").replaceAll("&amp;","&").replaceAll("&gt;",">").split(/\s+/).filter(Boolean);
const checkLink=(html,trigger="trigger",panel="panel")=>{
  const button=part(html,trigger),region=part(html,panel);
  assert.match(button,/^<button /);assert.equal(attr(button,"type"),"button");
  assert.equal(attr(button,"aria-expanded"),"true");assert.equal(attr(region,"role"),"region");
  assert.ok(attr(button,"id"));assert.equal(attr(button,"aria-controls"),attr(region,"id"));
  assert.equal(attr(region,"aria-labelledby"),attr(button,"id"));
};
const main=async(isPublic)=>{
  const A=isPublic?Public:native.Accordion;
  const Item=isPublic?Public.Item:native.AccordionItem;
  const Trigger=isPublic?Public.Trigger:native.AccordionTrigger;
  const Content=isPublic?Public.Content:native.AccordionContent;
  return render(<A {...(isPublic?{version:'pill',uiType:'outline'}:{})} type="single" defaultValue="open" collapsible>
    <Item value="open" data-pill-probe="open" className="caller-item" style={{marginInlineStart:2}}>
      <Trigger data-pill-probe="trigger"><svg data-caller-svg="" aria-hidden="true" />Gate status</Trigger>
      <Content data-pill-probe="panel"><em>Pressure nominal</em></Content>
    </Item>
    <Item value="closed" data-pill-probe="closed" disabled>
      <Trigger data-pill-probe="disabled">Secured</Trigger><Content>Disabled body</Content>
    </Item>
  </A>);
};
const checkCapsule=async(html)=>{
  checkLink(html);
  assert.equal(attr(part(html,"open"),"data-state"),"open");
  assert.equal(attr(part(html,"closed"),"data-state"),"closed");
  assert.match(part(html,"disabled"),/\sdisabled=""/);
  const item=part(html,"open"), trigger=part(html,"trigger");
  assert.match(item,/\bcaller-item\b/);assert.match(item,/margin-inline-start:2px/);
  assert.doesNotMatch(item,/cyber-shape-frame|\[--cyber-cut/);
  assert.ok(classes(item).includes("rounded-[1.75rem]"),"ordinary open Pill must carry its native 1.75rem shoulder");
  const css=(await compile("@tailwind utilities;")).build([...classes(item),...classes(trigger)]);
  assert.match(css,/border-radius: 1\.75rem/);
  assert.match(css,/&\[data-state="closed"\]\s*\{\s*border-radius: calc\(infinity \* 1px\)/);
  assert.match(css,/border-width: 2px/);
  assert.match(css,/outline-offset: -4px/);
  assert.match(css,/forced-colors: active[\s\S]*?outline-color: Highlight/);
};
test("direct Pill component has its real capsule/28px shoulder, native 2px border and focus contract",async()=>checkCapsule(await main(false)));
test("public Pill compound restores the native capsule and focus while retaining linked semantics",async()=>checkCapsule(await main(true)));
test("public Pill rotates only its own hidden chevron; caller SVG is not animated",async()=>{
  const out=await main(true);
  assert.equal((out.match(/data-caller-svg/g)??[]).length,1);
  const marker=out.match(/<svg[^>]*data-pill-accordion-indicator[^>]*>/)?.[0];
  assert.ok(marker,"ordinary public Pill must render its identifiable native chevron");
  assert.equal(attr(marker,"aria-hidden"),"true");assert.equal(attr(marker,"focusable"),"false");
  const css=(await compile("@tailwind utilities;")).build(classes(part(out,"trigger")));
  assert.match(css,/&\[data-state=open\]>\[data-pill-accordion-indicator\]\s*\{\s*rotate: 180deg/);
  assert.doesNotMatch(css,/&\[data-state=open\]>svg/);
});
test("public Pill caller Slot and raw remain the sole native owners",async()=>{
  const out=await render(<Public version="pill" type="multiple" defaultValue={['slot','raw']}>
    <Public.Item value="slot" asChild><article data-pill-probe="slot-item">
      <Public.Trigger asChild><button data-pill-probe="slot-trigger" className="caller-button">Slot</button></Public.Trigger>
      <Public.Content asChild><section data-pill-probe="slot-panel">Caller panel</section></Public.Content>
    </article></Public.Item>
    <Public.Item value="raw">
      <Public.Trigger data-pill-probe="raw-trigger" dangerouslySetInnerHTML={{__html:'<i>Raw label</i>'}} />
      <Public.Content data-pill-probe="raw-panel" dangerouslySetInnerHTML={{__html:'<p>Raw body</p>'}} />
    </Public.Item>
  </Public>);
  assert.match(part(out,"slot-item"),/^<article /);assert.match(part(out,"slot-panel"),/^<section /);
  assert.match(part(out,"slot-trigger"),/caller-button/);checkLink(out,"slot-trigger","slot-panel");checkLink(out,"raw-trigger","raw-panel");
  assert.match(out,/<i>Raw label<\/i>/);assert.match(out,/<p>Raw body<\/p>/);assert.doesNotMatch(out,/data-pill-accordion-indicator/);
});
