import assert from 'node:assert/strict';
import test from 'node:test';
import {assertDefaultCarouselSample, assertDefaultCarouselMovement, assertNoCarouselMovement} from '../default-carousel-browser.mjs';

// Characterize the oracle independently. These are not browser/product
// receipts; the normal System and consumer jobs supply actual geometry.
const row=index=>({
  name:'normal',connected:true,same:true,rootTag:'DIV',viewportTag:'DIV',trackTag:'DIV',rootRole:'region',rootDescription:'carousel',
  prevTag:'BUTTON',nextTag:'BUTTON',prevType:'button',nextType:'button',prevLabel:'Previous slide',nextLabel:'Next slide',
  width:240,height:110,x:-16-index*256,physical:index,prevDisabled:index===0,nextDisabled:index===2,viewportRef:'DIV',
  slides:[0,1,2].map(i=>({tag:'DIV',role:'group',description:'slide',visible:i===index?240:0})),
  api:{viewport:true,track:true,root:true,rootTag:'DIV',count:3,selected:index,duration:35,prev:index>0,next:index<2},
});
const input=(overrides={})=>({type:'click',nav:'next',key:null,root:false,trusted:true,prevented:false,...overrides});
const trace=(points,events=[input()])=>({samples:points.map((x,i)=>({x,after:i>0})),events});

test('Default Carousel oracle requires real physical native slide identity and agrees with actual caller API/ref',()=>{
  assert.doesNotThrow(()=>assertDefaultCarouselSample(row(1),1,{packed:true,duration:35}));
  for(const changed of [
    {same:false},{rootRole:'group'},{trackTag:'SECTION'},{nextTag:'DIV'},
    {physical:0},{nextDisabled:true},{viewportRef:'SPAN'},
    {api:{...row(1).api,viewport:false}},{api:{...row(1).api,selected:0}},
    {api:{...row(1).api,duration:0}},{slides:[...row(1).slides.slice(0,1),{...row(1).slides[1],visible:80},row(1).slides[2]]},
  ]) assert.throws(()=>assertDefaultCarouselSample({...row(1),...changed},1,{packed:true,duration:35}));
});

test('Default Carousel oracle rejects synthetic controls, fake final movement, and traces missing normal intermediate motion',()=>{
  const before=row(0),after=row(1),normal={immediate:false,type:'click',nav:'next'};
  assert.doesNotThrow(()=>assertDefaultCarouselMovement(before,after,trace([-16,-40,-160,-272]),normal));
  for(const events of [[input({trusted:false})],[input({nav:'previous'})],[input(),input()],[]]){
    assert.throws(()=>assertDefaultCarouselMovement(before,after,trace([-16,-40,-272],events),normal));
  }
  assert.throws(()=>assertDefaultCarouselMovement(before,after,trace([-16,-272]),normal),/intermediate/);
  assert.throws(()=>assertDefaultCarouselMovement(before,{...after,x:-16},trace([-16,-272]),normal),/travelled/);
  assert.throws(()=>assertDefaultCarouselMovement(before,after,trace([-16,-40]),normal),/ends/);
  assert.doesNotThrow(()=>assertDefaultCarouselMovement(before,after,trace([-16,-272,-272]),{...normal,immediate:true}));
  assert.throws(()=>assertDefaultCarouselMovement(before,after,trace([-16,-40,-272]),{...normal,immediate:true}),/no intermediate/);
});

test('Default Carousel oracle requires owned trusted native navigation keys and leaves caller editable/root keys untouched',()=>{
  const before=row(0),after=row(1);
  const owned=input({type:'keydown',key:'ArrowRight',nav:null,root:true,prevented:true});
  const navigation={type:'keydown',key:'ArrowRight',root:true,immediate:false};
  assert.doesNotThrow(()=>assertDefaultCarouselMovement(before,after,trace([-16,-40,-272],[owned]),navigation));
  assert.throws(()=>assertDefaultCarouselMovement(before,after,trace([-16,-40,-272],[{...owned,prevented:false}]),navigation),/owned navigation/);
  const editable=input({type:'keydown',key:'ArrowLeft',nav:null,target:'editable'});
  const untouched={key:'ArrowLeft',target:'editable'};
  assert.doesNotThrow(()=>assertNoCarouselMovement(before,before,trace([-16,-16],[editable]),untouched));
  assert.throws(()=>assertNoCarouselMovement(before,before,trace([-16,-16],[{...editable,prevented:true}]),untouched));
  assert.throws(()=>assertNoCarouselMovement(before,after,trace([-16,-272],[editable]),untouched));
  assert.throws(()=>assertNoCarouselMovement(before,before,trace([-16,-20,-16],[editable]),untouched));
});

test('Angular native Carousel oracle requires the existing eight-point 16px viewport and both themed Button frames',()=>{
  const angular={...row(1),marker:'angular',corner:'16px',previousFrame:true,nextFrame:true,
    clipPath:'polygon(16px 0%, calc(100% - 16px) 0%, 100% 16px, 100% calc(100% - 16px), calc(100% - 16px) 100%, 16px 100%, 0% calc(100% - 16px), 0% 16px)'};
  assert.doesNotThrow(()=>assertDefaultCarouselSample(angular,1,{packed:true,duration:35}));
  for(const changed of [{clipPath:'none'},{corner:'8px'},{previousFrame:false},{nextFrame:false}]){
    assert.throws(()=>assertDefaultCarouselSample({...angular,...changed},1,{packed:true,duration:35}));
  }
  assert.doesNotThrow(()=>assertDefaultCarouselSample({...angular,clipPath:angular.clipPath.replace(/(?<!\d)0%/g,'0px')},1,{packed:true,duration:35}));
});

test('Pill Carousel oracle requires its original rounded outline, not an Angular cut or an unthemed control',()=>{
  const control={visualType:'default',utilities:[true,true,true,true],borderWidths:['2px','2px','2px','2px']};
  const pill={...row(1),marker:'pill',clipPath:'none',rootRem:16,cornerRadii:['28px','28px','28px','28px'],pillThemedControls:[control,control]};
  assert.doesNotThrow(()=>assertDefaultCarouselSample(pill,1,{packed:true,duration:35}));
  for(const changes of [
    {clipPath:'polygon(0 0,100% 0,100% 100%,0 100%)'},
    {cornerRadii:['28px','0px','28px','28px']},
    {cornerRadii:['16px','16px','16px','16px']},
    {pillThemedControls:[control,{...control,visualType:'outline'}]},
    {pillThemedControls:[control,{...control,utilities:[true,true,false,true]}]},
    {pillThemedControls:[control,{...control,utilities:[true,true,true,false]}]},
    {pillThemedControls:[control,{...control,borderWidths:['2px','1px','2px','2px']}]},
    {rootRem:0},
  ]) assert.throws(()=>assertDefaultCarouselSample({...pill,...changes},1,{packed:true,duration:35}));
  assert.doesNotThrow(()=>assertDefaultCarouselSample({...pill,rootRem:20,cornerRadii:['35px','35px','35px','35px']},1,{packed:true,duration:35}));
});

test('Tactical HUD Carousel oracle preserves the original unclipped viewport, inner track ownership and actual bracket controls',()=>{
  const control={visualType:'default',utilities:[true,true,true,true],brackets:12,renderedBrackets:12,scanline:true};
  const tactical={...row(1),marker:'tactical',clipPath:'none',corner:'16px',overflow:['hidden','hidden'],viewportRef:undefined,
    trackRef:'DIV',tacticalCallerTrack:true,forced:false,tacticalEffects:'true',tacticalThemedControls:[control,control]};
  assert.doesNotThrow(()=>assertDefaultCarouselSample(tactical,1,{packed:true,duration:35}));
  for(const changes of [
    {clipPath:'polygon(0 0,100% 0,100% 100%,0 100%)'},{corner:'0px'},{overflow:['visible','hidden']},
    {viewportRef:'DIV'},{trackRef:'SPAN'},{tacticalCallerTrack:false},{tacticalEffects:'false'},
    {tacticalThemedControls:[control,{...control,visualType:'outline'}]},
    {tacticalThemedControls:[control,{...control,brackets:4}]},
    {tacticalThemedControls:[control,{...control,renderedBrackets:0}]},
    {tacticalThemedControls:[control,{...control,scanline:false}]},
    {tacticalThemedControls:[control,{...control,utilities:[true,true,false,true]}]},
  ]) assert.throws(()=>assertDefaultCarouselSample({...tactical,...changes},1,{packed:true,duration:35}));
  const quiet={...control,utilities:[true,true,true,false],scanline:false};
  const gallery={...tactical,tacticalEffects:'false',tacticalThemedControls:[quiet,quiet]};
  assert.doesNotThrow(()=>assertDefaultCarouselSample(gallery,1));
  assert.throws(()=>assertDefaultCarouselSample({...gallery,tacticalThemedControls:[quiet,control]},1),/Effects-controlled/);
  assert.throws(()=>assertDefaultCarouselSample({...gallery,tacticalThemedControls:[quiet,{...quiet,scanline:true}]},1),/follows Effects/);
  const forced={...control,renderedBrackets:0};
  assert.doesNotThrow(()=>assertDefaultCarouselSample({...tactical,forced:true,tacticalThemedControls:[forced,forced]},1,{packed:true,duration:35}));
});

test('Compact Carousel oracle rejects a clipped or rounded viewport, moved caller ownership and non-Compact controls',()=>{
  const control={visualType:'default',utilities:[true,true,true,true,true,true,true],radii:['0px','0px','0px','0px'],
    borderWidths:['1px','1px','1px','1px']};
  const compact={...row(1),marker:'compact',clipPath:'none',corner:'',overflow:['hidden','hidden'],
    compactViewportRadii:['0px','0px','0px','0px'],compactCallerTrack:true,compactThemedControls:[control,control]};
  assert.doesNotThrow(()=>assertDefaultCarouselSample(compact,1,{packed:true,duration:35}));
  for(const changed of [
    {clipPath:'polygon(0 0,100% 0,100% 100%,0 100%)'},{corner:'16px'},{overflow:['visible','hidden']},
    {viewportRef:undefined},{compactViewportRadii:['4px','0px','0px','0px']},{compactCallerTrack:false},
    {compactThemedControls:[control,{...control,visualType:'outline'}]},
    {compactThemedControls:[control,{...control,utilities:[true,true,true,true,false,true,true]}]},
    {compactThemedControls:[control,{...control,radii:['4px','4px','4px','4px']}]},
    {compactThemedControls:[control,{...control,borderWidths:['0px','0px','0px','0px']}]},
  ]) assert.throws(()=>assertDefaultCarouselSample({...compact,...changed},1,{packed:true,duration:35}));
});
