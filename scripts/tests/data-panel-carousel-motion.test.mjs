import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {assertDefaultCarouselSample} from '../default-carousel-browser.mjs';
const read=path=>readFileSync(new URL('../../'+path,import.meta.url),'utf8');
const file='src/ui/components/data-panel/carousel.tsx';

test('Data Panel attaches the existing outer native viewport to Embla independently of the caller ref',()=>{
  const source=read(file);
  assert.match(source,/const \[carouselRef, api\] = useEmblaCarousel/,'Data Panel must retain the real viewport ref');
  assert.match(source,/DataPanelViewportContext\.Provider value=\{carouselRef\}/);
  assert.match(source,/useImperativeHandle\(ref, \(\) => viewport\.current!, \[\]\)/);
  assert.match(source,/carouselRef\(viewport\.current\)/);
  assert.match(source,/carouselRef\(null\)/);
  const content=source.slice(source.indexOf('const CarouselContent ='),source.indexOf('CarouselContent.displayName'));
  assert.match(content,/<div ref=\{viewport\} className="overflow-hidden" style=\{\{ '--corner': '16px' \} as React.CSSProperties\}>\s*<div\s+className=\{cn\([\s\S]*?className[\s\S]*?\{\.\.\.props\}/);
  assert.doesNotMatch(content,/clipPath/,'no new viewport clip');
});

test('Data Panel owns only native navigation keys, retaining caller priority and both Embla listener cleanups',()=>{
  const source=read(file);
  assert.match(source,/if \(!api \|\| event\.defaultPrevented\) return/);
  assert.match(source,/target !== event\.currentTarget/);
  assert.match(source,/target\.closest\?\.\('\[data-arise-data-panel-carousel-root\]'\) !== event\.currentTarget/);
  assert.match(source,/onKeyDown=\{handleKeyDown\}[\s\S]*?data-arise-data-panel-carousel-root=""[\s\S]*?\{\.\.\.props\}/);
  assert.match(source,/api\.off\('reInit', onSelect\)/);
  assert.match(source,/api\.off\('select', onSelect\)/);
});

test('Data Panel uses the existing scoped motion policy without rewriting caller options or buttons',()=>{
  const source=read(file);
  assert.match(source,/resolveCarouselMotionOptions\(\{\s*\.\.\.opts,[\s\S]*?\}\),\s*plugins/);
  assert.match(source,/shouldJumpCarousel\([\s\S]*?\[animated, api\]/);
  assert.match(source,/api\?\.scrollTo\(index, jump\(\)\)/);
  assert.match(source,/api\?\.scrollPrev\(jump\(\)\)/);
  assert.match(source,/api\?\.scrollNext\(jump\(\)\)/);
  assert.match(source,/import \{ Button \} from '.\/button'/);
  assert.equal([...source.matchAll(/data-arise-data-panel-carousel-nav="(previous|next)"/g)].length,2);
});

test('Data Panel browser oracle rejects fake shape, themed controls and caller ref placement',()=>{
  const control={visualType:'default',utilities:[true,true,true,true,true,true,true],
    radii:['0px','0px','0px','0px'],borderWidths:['1px','1px','1px','1px']};
  const row={name:'normal',marker:'data-panel',connected:true,same:true,rootTag:'DIV',viewportTag:'DIV',trackTag:'DIV',
    rootRole:'region',rootDescription:'carousel',prevTag:'BUTTON',nextTag:'BUTTON',prevType:'button',nextType:'button',
    prevLabel:'Previous slide',nextLabel:'Next slide',width:240,height:110,physical:1,prevDisabled:false,nextDisabled:false,
    viewportRef:'DIV',clipPath:'none',corner:'16px',dataPanelOverflow:['hidden','hidden'],
    dataPanelViewportRadii:['0px','0px','0px','0px'],dataPanelCallerTrack:true,dataPanelThemedControls:[control,control],
    slides:[0,1,2].map(i=>({tag:'DIV',role:'group',description:'slide',visible:i===1?240:0})),
    api:{viewport:true,track:true,root:true,rootTag:'DIV',count:3,selected:1,duration:35,prev:true,next:true}};
  assert.doesNotThrow(()=>assertDefaultCarouselSample(row,1,{packed:true,duration:35}));
  for(const changed of [
    {clipPath:'polygon(0 0,100% 0,100% 100%,0 100%)'},{corner:'0px'},{dataPanelOverflow:['visible','hidden']},
    {dataPanelViewportRadii:['4px','0px','0px','0px']},{dataPanelCallerTrack:false},{viewportRef:undefined},
    {dataPanelThemedControls:[control,{...control,visualType:'outline'}]},
    {dataPanelThemedControls:[control,{...control,utilities:[true,true,true,true,false,true,true]}]},
    {dataPanelThemedControls:[control,{...control,radii:['4px','4px','4px','4px']}]},
    {dataPanelThemedControls:[control,{...control,borderWidths:['0px','0px','0px','0px']}]},
  ]) assert.throws(()=>assertDefaultCarouselSample({...row,...changed},1,{packed:true,duration:35}));
});
