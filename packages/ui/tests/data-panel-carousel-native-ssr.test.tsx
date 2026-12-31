import assert from 'node:assert/strict';
import test from 'node:test';
import React from 'react';
import {renderToPipeableStream} from 'react-dom/server';
import PublicCarousel from '../../../src/ui/handlers/carousel';
import {Carousel,CarouselContent,CarouselItem,CarouselPrevious,CarouselNext} from '../../../src/ui/components/data-panel/carousel';
import {renderPipeableToString} from '../../../src/ui/core/__tests__/render-pipeable';
import '../../../scripts/tests/data-panel-carousel-motion.test.mjs';

const attr=(tag:string,name:string)=>tag.match(new RegExp('\\s'+name+'="([^"]*)"'))?.[1];
const render=(node:React.ReactNode)=>renderPipeableToString(node,renderToPipeableStream,30_000,'Data Panel native Carousel SSR timeout');
const byId=(markup:string,id:string)=>{
  const tag=[...markup.matchAll(/<[a-z][\w-]*\b[^>]*>/gi)].find(match=>attr(match[0],'id')===id)?.[0];
  assert.ok(tag,id+': original native host');return tag;
};

test('actual public Data Panel Carousel keeps its plain viewport, caller-owned inner track and native controls',async()=>{
  let apiCalls=0;
  const markup=await render(<PublicCarousel version="data-panel" id="caller-root" aria-label="Records" animated={false}
    setApi={()=>{apiCalls++;}}>
    <PublicCarousel.Content id="caller-track" className="caller-track" aria-label="Records track" style={{outlineOffset:7}}>
      <PublicCarousel.Item id="first-slide"><input aria-label="Caller editable record" defaultValue="native" /></PublicCarousel.Item>
      <PublicCarousel.Item id="second-slide">Second caller record</PublicCarousel.Item>
      <PublicCarousel.Item id="third-slide">Third caller record</PublicCarousel.Item>
    </PublicCarousel.Content>
    <PublicCarousel.Previous id="previous-control" aria-label="Earlier" />
    <PublicCarousel.Next id="next-control" aria-label="Later" />
  </PublicCarousel>);
  assert.doesNotMatch(markup,/Failed to load carousel|arise-handler-loading|<template|\sanimated=/);
  const root=byId(markup,'caller-root'),track=byId(markup,'caller-track');
  assert.deepEqual([attr(root,'role'),attr(root,'aria-roledescription'),attr(root,'aria-label')],['region','carousel','Records']);
  assert.ok(markup.includes('<div class="overflow-hidden" style="--corner:16px">'+track),'original unclipped outer DIV');
  assert.deepEqual([attr(track,'class')?.includes('flex -ml-4 caller-track'),attr(track,'aria-label'),attr(track,'style')],
    [true,'Records track','outline-offset:7px'],'caller props stay on the original inner track');
  for(const id of ['first-slide','second-slide','third-slide']){
    const slide=byId(markup,id);
    assert.deepEqual([attr(slide,'role'),attr(slide,'aria-roledescription')],['group','slide']);
  }
  assert.match(markup,/aria-label="Caller editable record"[^>]*value="native"/);
  for(const [id,label] of [['previous-control','Earlier'],['next-control','Later']]){
    const button=byId(markup,id),classes=attr(button,'class')?.split(' ')??[];
    assert.match(button,/^<button\b/);
    assert.deepEqual([attr(button,'type'),attr(button,'data-type'),attr(button,'aria-label')],['button','default',label]);
    for(const name of ['font-mono','rounded-none','duration-300','arise-forced-focus','border-[var(--dp-border)]',
      'text-[var(--dp-data)]','focus-visible:ring-[var(--dp-accent)]'])assert.ok(classes.includes(name),name);
    assert.match(button,/\sdisabled(?:=""|\s|>)/,'native controls start disabled until actual Embla attaches');
  }
  assert.equal(apiCalls,0,'SSR never reports a fake API');
  assert.equal(attr(root,'data-arise-data-panel-carousel-root'),'');
  assert.equal(attr(byId(markup,'previous-control'),'data-arise-data-panel-carousel-nav'),'previous');
  assert.equal(attr(byId(markup,'next-control'),'data-arise-data-panel-carousel-nav'),'next');
});

test('direct vertical Data Panel retains native track layout, caller geometry and outline navigation',async()=>{
  const markup=await render(<Carousel id="vertical" orientation="vertical" animated={false}>
    <CarouselContent id="track"><CarouselItem id="slide">Slide</CarouselItem></CarouselContent>
    <CarouselPrevious id="previous" />
    <CarouselNext id="next" style={{borderRadius:9,outlineOffset:2}} aria-label="Caller next" />
  </Carousel>);
  assert.match(byId(markup,'track'),/flex -mt-4 flex-col/);
  assert.match(byId(markup,'slide'),/pt-4/);
  for(const [id,position] of [['previous','-top-12'],['next','-bottom-12']]){
    const button=byId(markup,id),classes=attr(button,'class')?.split(' ')??[];
    assert.equal(attr(button,'type'),'button');
    assert.equal(attr(button,'data-type'),'outline');
    for(const name of [position,'rounded-none','border-[var(--dp-accent)]','text-[var(--dp-accent)]'])assert.ok(classes.includes(name));
  }
  assert.equal(attr(byId(markup,'next'),'aria-label'),'Caller next');
  assert.equal(attr(byId(markup,'next'),'style'),'border-radius:9px;outline-offset:2px');
  assert.equal(attr(byId(markup,'vertical'),'data-arise-data-panel-carousel-root'),'');
});

test('Data Panel preserves raw caller markup and does not invent content for an opaque native region',async()=>{
  const rawRoot=await render(<Carousel id="raw-root" dangerouslySetInnerHTML={{__html:'<article data-opaque="yes">Owned</article>'}}/>);
  assert.equal((rawRoot.match(/<article data-opaque="yes">Owned<\/article>/g)??[]).length,1);
  assert.doesNotMatch(rawRoot,/overflow-hidden|aria-roledescription="slide"/);
  const rawTrack=await render(<Carousel><CarouselContent id="raw-track" dangerouslySetInnerHTML={{__html:'<section>Owned track</section>'}}/></Carousel>);
  assert.equal((rawTrack.match(/<section>Owned track<\/section>/g)??[]).length,1);
  assert.match(rawTrack,/<div class="overflow-hidden" style="--corner:16px"><div[^>]*id="raw-track"/);
});
