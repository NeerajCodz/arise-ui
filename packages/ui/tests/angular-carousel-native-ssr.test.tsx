import assert from 'node:assert/strict';
import test from 'node:test';
import React from 'react';
import {renderToPipeableStream} from 'react-dom/server';
import Carousel from '../../../src/ui/handlers/carousel';
import {renderPipeableToString} from '../../../src/ui/core/__tests__/render-pipeable';

const attr=(tag:string,name:string)=>tag.match(new RegExp(`\\s${name}="([^"]*)"`))?.[1];
const render=(node:React.ReactNode)=>renderPipeableToString(node,renderToPipeableStream,30_000,'Angular Corner native public Carousel SSR timeout');
const byId=(markup:string,id:string)=>{
  const tag=[...markup.matchAll(/<[a-z][\w-]*\b[^>]*>/gi)].find(match=>attr(match[0],'id')===id)?.[0];
  assert.ok(tag,id+': actual DOM host');return tag;
};

test('actual public Angular Corner compound retains caller track/root/slide markup and generated native controls before Embla attaches',async t=>{
  const errors:string[]=[];
  const existingError=console.error;
  t.mock.method(console,'error',(...args:unknown[])=>{
    errors.push(args.map(String).join(' '));
    existingError.apply(console,args);
  });
  let apiCalls=0;
  const markup=await render(<Carousel version="angular-corner" id="caller-root" aria-label="Media" animated={false}
    setApi={()=>{apiCalls++;}}>
    <Carousel.Content id="caller-track" className="caller-track" aria-label="Media track">
      <Carousel.Item id="first-slide"><input aria-label="Caller text field" defaultValue="native" /></Carousel.Item>
      <Carousel.Item id="second-slide">Second caller slide</Carousel.Item>
      <Carousel.Item id="third-slide">Third caller slide</Carousel.Item>
    </Carousel.Content>
    <Carousel.Previous id="previous-control" aria-label="Earlier" />
    <Carousel.Next id="next-control" aria-label="Later" />
  </Carousel>);
  assert.doesNotMatch(markup,/Failed to load carousel|arise-handler-loading|<template|\sanimated=/);
  assert.ok(!errors.some(error=>/animated/.test(error)),'existing animated policy prop must not leak to the native root');
  const root=byId(markup,'caller-root'),track=byId(markup,'caller-track');
  assert.deepEqual([attr(root,'role'),attr(root,'aria-roledescription'),attr(root,'aria-label')],['region','carousel','Media']);
  const viewport=[...markup.matchAll(/<div class="overflow-hidden"[^>]*>/g)][0]?.[0];
  assert.ok(viewport && viewport.includes("clip-path:polygon(") && viewport.includes("--corner:16px"), "original native cut-corner viewport and 16px token");
  assert.match(track,/caller-track/);assert.equal(attr(track,'aria-label'),'Media track');
  for(const id of ['first-slide','second-slide','third-slide']){
    const slide=byId(markup,id);
    assert.deepEqual([attr(slide,'role'),attr(slide,'aria-roledescription')],['group','slide']);
  }
  assert.match(markup,/aria-label="Caller text field"[^>]*value="native"/);
  for(const [id,label] of [['previous-control','Earlier'],['next-control','Later']]){
    const button=byId(markup,id);assert.match(button,/^<button\b/);assert.equal(attr(button,'type'),'button');
    assert.match(button,/arise-angular-button[^\s]*|cyber-shape-frame/,'original Angular Corner Button frame');
    assert.equal(attr(button,'aria-label'),label);assert.match(button,/\sdisabled(?:=""|\s|>)/,'uninitialized real native control disabled');
  }
  assert.equal(apiCalls,0,'no fake API on SSR');
  assert.equal(attr(root,'data-arise-angular-carousel-root'),'');
  assert.equal(attr(byId(markup,'previous-control'),'data-arise-angular-carousel-nav'),'previous');
  assert.equal(attr(byId(markup,'next-control'),'data-arise-angular-carousel-nav'),'next');
});
