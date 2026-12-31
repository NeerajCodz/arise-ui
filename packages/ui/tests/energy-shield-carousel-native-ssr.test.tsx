import assert from 'node:assert/strict';
import test from 'node:test';
import React from 'react';
import {renderToPipeableStream} from 'react-dom/server';
import {compile} from 'tailwindcss';
import PublicCarousel from '../../../src/ui/handlers/carousel';
import {Carousel,CarouselContent,CarouselItem,CarouselPrevious,CarouselNext} from '../../../src/ui/components/energy-shield/carousel';
import {renderPipeableToString} from '../../../src/ui/core/__tests__/render-pipeable';

const attr=(tag:string,name:string)=>tag.match(new RegExp('\\s'+name+'="([^"]*)"'))?.[1];
const render=(node:React.ReactNode)=>renderPipeableToString(node,renderToPipeableStream,30_000,'Energy Shield native Carousel SSR timeout');
const byId=(markup:string,id:string)=>{
  const tag=[...markup.matchAll(/<[a-z][\w-]*\b[^>]*>/gi)].find(match=>attr(match[0],'id')===id)?.[0];
  assert.ok(tag,id+': original DOM host');return tag;
};
const classes=(tag:string)=>attr(tag,'class')?.replaceAll('&amp;','&').split(/\s+/)??[];

test('Energy Shield public Carousel retains plain viewport and pointed native Buttons through actual Effects changes',async()=>{
  for(const effects of ['on','off'] as const){
    let apiCalls=0;
    const markup=(await render(<PublicCarousel version="energy-shield" effects={effects} id="caller-root" aria-label="Media"
      setApi={()=>{apiCalls++;}}>
      <PublicCarousel.Content id="caller-track" className="caller-track" aria-label="Media track" style={{outlineOffset:7}}>
        <PublicCarousel.Item id="first-slide"><input aria-label="Caller text field" defaultValue="native" /></PublicCarousel.Item>
        <PublicCarousel.Item id="second-slide">Second caller slide</PublicCarousel.Item>
        <PublicCarousel.Item id="third-slide">Third caller slide</PublicCarousel.Item>
      </PublicCarousel.Content>
      <PublicCarousel.Previous id="previous" aria-label="Earlier" />
      <PublicCarousel.Next id="next" aria-label="Later" style={{outlineOffset:9}} />
    </PublicCarousel>)).replaceAll(/<!--[^>]*-->/g,'');
    const root=byId(markup,'caller-root'),track=byId(markup,'caller-track');
    assert.deepEqual([attr(root,'role'),attr(root,'aria-roledescription'),attr(root,'aria-label')],['region','carousel','Media']);
    assert.ok(markup.includes(root+'<div class="overflow-hidden" style="--corner:16px">'+track),'original rectangular viewport directly wraps caller track');
    assert.deepEqual([attr(track,'class')?.includes('flex -ml-4 caller-track'),attr(track,'aria-label'),attr(track,'style')],
      [true,'Media track','outline-offset:7px']);
    for(const id of ['first-slide','second-slide','third-slide']){
      const slide=byId(markup,id);
      assert.deepEqual([attr(slide,'role'),attr(slide,'aria-roledescription')],['group','slide']);
    }
    assert.match(markup,/aria-label="Caller text field"[^>]*value="native"/);
    for(const [id,label] of [['previous','Earlier'],['next','Later']]){
      const button=byId(markup,id),tokens=classes(button);
      assert.match(button,/^<button\b/);assert.match(button,/\sdisabled(?:=""|\s|>)/);
      assert.deepEqual([attr(button,'type'),attr(button,'data-type'),attr(button,'aria-label')],['button','default',label]);
      for(const name of ['font-bold','uppercase','duration-400','motion-reduce:transition-none','rounded',
        'arise-energy-button','cyber-shape-frame','cyber-shape-hex-pointed','bg-[var(--es-surface)]','text-[var(--text-primary)]'])
        assert.ok(tokens.includes(name),name+' original Energy Shield Button class');
      assert.equal(tokens.includes('!filter-none'),effects==='off');
      if(effects==='on')assert.ok(tokens.includes('[filter:drop-shadow(0_0_4px_var(--es-plasma-1))]'));
    }
    assert.equal(attr(byId(markup,'next'),'style'),'outline-offset:9px');
    assert.equal(apiCalls,0,'SSR never reports a fake API');
  }
});

test('direct vertical Energy Shield retains outline Buttons and native caller-owned geometry',async()=>{
  const markup=await render(<Carousel id="vertical" orientation="vertical" effects="off">
    <CarouselContent id="track" effects="off"><CarouselItem id="slide">Slide</CarouselItem></CarouselContent>
    <CarouselPrevious id="previous" effects="off" /><CarouselNext id="next" effects="off" />
  </Carousel>);
  assert.match(byId(markup,'track'),/flex -mt-4 flex-col/);
  assert.match(byId(markup,'slide'),/pt-4/);
  for(const [id,position] of [['previous','-top-12'],['next','-bottom-12']]){
    const button=byId(markup,id),tokens=classes(button);
    assert.equal(attr(button,'data-type'),'outline');
    for(const name of [position,'arise-energy-button--accent','cyber-shape-frame','cyber-shape-hex-pointed','!filter-none'])
      assert.ok(tokens.includes(name),name);
  }
  const compiler=await compile('@tailwind utilities;');
  const css=compiler.build(['!filter-none','[filter:drop-shadow(0_0_4px_var(--es-plasma-1))]','[&_*]:!filter-none']);
  assert.match(css,/filter:\s*none\s*!important/,'actual locked Tailwind suppression beats optional plasma glow');
  assert.match(css,/filter:\s*drop-shadow\(0 0 4px var\(--es-plasma-1\)\);/);
});

test('public Energy Shield owns its native root and nav witness and consumes animation preference',async()=>{
  const markup=await render(<PublicCarousel version="energy-shield" id="root" animated={false}>
    <PublicCarousel.Content><PublicCarousel.Item>Slide</PublicCarousel.Item></PublicCarousel.Content>
    <PublicCarousel.Previous id="prev" /><PublicCarousel.Next id="next" />
  </PublicCarousel>);
  assert.equal(attr(byId(markup,'root'),'data-arise-energy-carousel-root'),'');
  assert.equal(attr(byId(markup,'prev'),'data-arise-energy-carousel-nav'),'previous');
  assert.equal(attr(byId(markup,'next'),'data-arise-energy-carousel-nav'),'next');
  assert.doesNotMatch(markup,/\sanimated=/);
});
