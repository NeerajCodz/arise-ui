import assert from 'node:assert/strict';
import test from 'node:test';
import React from 'react';
import {renderToPipeableStream} from 'react-dom/server';
import Carousel from '../../../src/ui/handlers/carousel';
import {renderPipeableToString} from '../../../src/ui/core/__tests__/render-pipeable';

const attr=(tag:string,name:string)=>tag.match(new RegExp(`\\s${name}="([^"]*)"`))?.[1];
const render=(node:React.ReactNode)=>renderPipeableToString(node,renderToPipeableStream,30_000,'Tactical HUD native public Carousel SSR timeout');
const byId=(markup:string,id:string)=>{
  const tag=[...markup.matchAll(/<[a-z][\w-]*\b[^>]*>/gi)].find(match=>attr(match[0],'id')===id)?.[0];
  assert.ok(tag,id+': actual DOM host');return tag;
};

test('actual public Tactical HUD Carousel retains the original unclipped viewport, caller track and native bracket Buttons',async()=>{
  let apiCalls=0;
  const markup=await render(<Carousel version="tactical-hud" id="caller-root" aria-label="Media" animated={false}
    setApi={()=>{apiCalls++;}}>
    <Carousel.Content id="caller-track" className="caller-track" aria-label="Media track" style={{outlineOffset:7}}>
      <Carousel.Item id="first-slide"><input aria-label="Caller text field" defaultValue="native" /></Carousel.Item>
      <Carousel.Item id="second-slide">Second caller slide</Carousel.Item>
      <Carousel.Item id="third-slide">Third caller slide</Carousel.Item>
    </Carousel.Content>
    <Carousel.Previous id="previous-control" aria-label="Earlier" />
    <Carousel.Next id="next-control" aria-label="Later" />
  </Carousel>);
  assert.doesNotMatch(markup,/Failed to load carousel|arise-handler-loading|<template|\sanimated=/);
  const root=byId(markup,'caller-root'),track=byId(markup,'caller-track');
  assert.deepEqual([attr(root,'role'),attr(root,'aria-roledescription'),attr(root,'aria-label')],['region','carousel','Media']);
  const viewport='<div class="overflow-hidden" style="--corner:16px">';
  assert.ok(markup.includes(viewport+track),'original unclipped overflow DIV directly wraps the existing track');
  assert.deepEqual([attr(track,'class')?.includes('flex -ml-4 caller-track'),attr(track,'aria-label'),attr(track,'style')],
    [true,'Media track','outline-offset:7px'],'caller ID, class, attributes and style stay on the inner DIV');
  for(const id of ['first-slide','second-slide','third-slide']){
    const slide=byId(markup,id);
    assert.deepEqual([attr(slide,'role'),attr(slide,'aria-roledescription')],['group','slide']);
  }
  assert.match(markup,/aria-label="Caller text field"[^>]*value="native"/);
  for(const [id,label] of [['previous-control','Earlier'],['next-control','Later']]){
    const button=byId(markup,id);
    assert.match(button,/^<button\b/);
    assert.deepEqual([attr(button,'type'),attr(button,'data-type'),attr(button,'aria-label')],['button','default',label]);
    const classes=attr(button,'class')?.split(' ');
    for(const name of ['arise-forced-focus','bg-[var(--th-surface)]/80','text-[var(--th-primary)]','before:bg-[length:100%_4px]']){
      assert.ok(classes?.includes(name),'original Tactical HUD button class: '+name);
    }
    assert.equal((attr(button,'style')?.match(/linear-gradient\(/g)??[]).length,12,'original eight L-bracket strokes and four pips');
    assert.match(button,/\sdisabled(?:=""|\s|>)/,'uninitialized real native control disabled');
  }
  assert.equal(apiCalls,0,'no fake API on SSR');
  assert.equal(attr(root,'data-arise-tactical-carousel-root'),'');
  assert.equal(attr(byId(markup,'previous-control'),'data-arise-tactical-carousel-nav'),'previous');
  assert.equal(attr(byId(markup,'next-control'),'data-arise-tactical-carousel-nav'),'next');
});
