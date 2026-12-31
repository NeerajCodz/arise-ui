import assert from 'node:assert/strict';
import test from 'node:test';
import React from 'react';
import {renderToPipeableStream} from 'react-dom/server';
import PublicCarousel from '../../../src/ui/handlers/carousel';
import {Carousel,CarouselContent,CarouselItem,CarouselPrevious,CarouselNext} from '../../../src/ui/components/compact/carousel';
import {renderPipeableToString} from '../../../src/ui/core/__tests__/render-pipeable';

const attr=(tag:string,name:string)=>tag.match(new RegExp('\\s'+name+'="([^"]*)"'))?.[1];
const render=(node:React.ReactNode)=>renderPipeableToString(node,renderToPipeableStream,30_000,'Compact native Carousel SSR timeout');
const byId=(markup:string,id:string)=>{
  const tag=[...markup.matchAll(/<[a-z][\w-]*\b[^>]*>/gi)].find(match=>attr(match[0],'id')===id)?.[0];
  assert.ok(tag,id+': original DOM host');return tag;
};

test('actual public Compact Carousel preserves its square native controls and only its inner track takes caller props',async()=>{
  let apiCalls=0;
  const markup=await render(<PublicCarousel version="compact" id="caller-root" aria-label="Media" animated={false}
    setApi={()=>{apiCalls++;}}>
    <PublicCarousel.Content id="caller-track" className="caller-track" aria-label="Media track" style={{outlineOffset:7}}>
      <PublicCarousel.Item id="first-slide"><input aria-label="Caller text field" defaultValue="native" /></PublicCarousel.Item>
      <PublicCarousel.Item id="second-slide">Second caller slide</PublicCarousel.Item>
      <PublicCarousel.Item id="third-slide">Third caller slide</PublicCarousel.Item>
    </PublicCarousel.Content>
    <PublicCarousel.Previous id="previous-control" aria-label="Earlier" />
    <PublicCarousel.Next id="next-control" aria-label="Later" />
  </PublicCarousel>);
  assert.doesNotMatch(markup,/Failed to load carousel|arise-handler-loading|<template|\sanimated=/);
  const root=byId(markup,'caller-root'),track=byId(markup,'caller-track');
  assert.deepEqual([attr(root,'role'),attr(root,'aria-roledescription'),attr(root,'aria-label')],['region','carousel','Media']);
  assert.ok(markup.includes('<div class="overflow-hidden">'+track),'original plain outer viewport directly wraps caller track');
  assert.deepEqual([attr(track,'class')?.includes('flex -ml-4 caller-track'),attr(track,'aria-label'),attr(track,'style')],
    [true,'Media track','outline-offset:7px'],'caller attributes, class and styles stay on inner track');
  for(const id of ['first-slide','second-slide','third-slide']){
    const slide=byId(markup,id);
    assert.deepEqual([attr(slide,'role'),attr(slide,'aria-roledescription')],['group','slide']);
  }
  assert.match(markup,/aria-label="Caller text field"[^>]*value="native"/);
  for(const [id,label] of [['previous-control','Earlier'],['next-control','Later']]){
    const button=byId(markup,id),classes=attr(button,'class')?.split(' ');
    assert.match(button,/^<button\b/);
    assert.deepEqual([attr(button,'type'),attr(button,'data-type'),attr(button,'aria-label')],['button','default',label]);
    for(const name of ['font-mono','rounded-none','duration-75','arise-forced-focus','border-[var(--cp-border)]','text-[var(--cp-text)]','focus-visible:ring-[var(--cp-accent)]']){
      assert.ok(classes?.includes(name),'original Compact Button class: '+name);
    }
    assert.match(button,/\sdisabled(?:=""|\s|>)/,'uninitialized actual controls are disabled');
  }
  assert.equal(apiCalls,0,'SSR never reports a fake API');
  assert.equal(attr(root,'data-arise-compact-carousel-root'),'');
  assert.equal(attr(byId(markup,'previous-control'),'data-arise-compact-carousel-nav'),'previous');
  assert.equal(attr(byId(markup,'next-control'),'data-arise-compact-carousel-nav'),'next');
});

test('direct vertical Compact preserves original track layout and outline native controls',async()=>{
  const markup=await render(<Carousel id="vertical" orientation="vertical">
    <CarouselContent id="track"><CarouselItem id="slide">Slide</CarouselItem></CarouselContent>
    <CarouselPrevious id="previous" /><CarouselNext id="next" />
  </Carousel>);
  assert.match(byId(markup,'track'),/flex -mt-4 flex-col/);
  assert.match(byId(markup,'slide'),/pt-4/);
  for(const [id,position,nav] of [['previous','-top-12','previous'],['next','-bottom-12','next']]){
    const button=byId(markup,id),classes=attr(button,'class')?.split(' ')??[];
    assert.equal(attr(button,'data-type'),'outline');
    for(const name of [position,'rounded-none','border-[var(--cp-accent)]','text-[var(--cp-accent)]'])assert.ok(classes.includes(name));
    assert.equal(attr(button,'data-arise-compact-carousel-nav'),nav);
  }
});
