import assert from 'node:assert/strict';
import test from 'node:test';
import {createContext,runInContext} from 'node:vm';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import * as preview from '../showcase-preview-motion-browser.mjs';
import {assertPackedDefaultTooltip,verifyTooltipOwnership,verifyTooltipGalleryMediaGeometry} from '../default-tooltip-browser.mjs';

const start={type:'animationstart',pseudo:'::after',trusted:true,seconds:0,duration:'0.16s',pointer:'none'};
const end={...start,type:'animationend',seconds:.16};
const opts={tag:'DIV',caller:'owned',ref:'DIV',opacity:'0.72',transform:'scale(1)',requireClass:true};
const fixture=()=>({width:320,height:900,scroll:320,
  t:{tag:'BUTTON',focus:true,id:'owned-hint',box:[120,160,72,30]},
  c:{tag:'DIV',state:'instant-open',side:'bottom',box:[118,194,77,24],marker:false,effects:false,caller:'owned',ref:'DIV',opacity:'0.72',transform:'scale(1)',callerClass:true},
  role:'tooltip',owned:true,events:[start,end]});

test('normal Default Tooltip witness accepts only one real owned pseudo-native entry',()=>{
  assert.doesNotThrow(()=>verifyTooltipOwnership(fixture(),'normal','good',opts));
  for (const [name,events] of [
    ['fake',[{...start,trusted:false},end]],
    ['root',[{...start,pseudo:''},end]],
    ['wrong duration',[{...start,duration:'0.32s'},end]],
    ['hit blocking',[{...start,pointer:'auto'},end]],
    ['replay',[start,end,start,end]],
    ['truncated',[start]],
  ]) assert.throws(()=>verifyTooltipOwnership({...fixture(),events},'normal',name,opts));
});
test('quiet Tooltip witness rejects replay, stale ownership and native admission regressions',()=>{
  const quiet={...fixture(),events:[]};
  assert.doesNotThrow(()=>verifyTooltipOwnership(quiet,'quiet','quiet',opts));
  for(const x of [{...quiet,owned:false},{...quiet,events:[start]},{...quiet,c:{...quiet.c,marker:true}},{...quiet,c:{...quiet.c,effects:true}},{...quiet,c:{...quiet.c,box:[290,194,77,24]}},{...quiet,c:{...quiet.c,transform:''}},{...quiet,c:{...quiet.c,callerClass:false}}]){
    assert.throws(()=>verifyTooltipOwnership(x,'quiet','bad fixture',opts));
  }
});

test('native Tooltip keyboard disclosure waits out its own pending ancestor scroll', async()=>{
  const stop=new Error('settled native Tab boundary');
  let width=1440, pendingScroll=false, tabs=0, instantCenters=0;
  const document={activeElement:null, querySelector(selector){
    if(selector==='#consumer-tooltip-trigger')return trigger;
    if(selector==='#consumer-tooltip-effects')return effects;
    throw Error('unexpected selector '+selector);
  },querySelectorAll(){return [prior,trigger];}};
  const effects={getAttribute:()=> 'true'};
  const prior={tabIndex:0,getClientRects:()=>[{}],focus(options){
    assert.equal(options.preventScroll,true);
    document.activeElement=prior;
  }};
  const trigger={tabIndex:0,getClientRects:()=>[{}],scrollIntoView(options){
    assert.equal(options.behavior,'instant');assert.equal(options.block,'center');
    instantCenters++;pendingScroll=true;
  }};
  const window={scrollTo(){}};
  const page=createContext({
    document, window, scrollX:0, scrollY:0, innerWidth:width,
    matchMedia:()=>({matches:false}),
    requestAnimationFrame:callback=>setImmediate(()=>{
      // Rendering runs queued scroll events before animation frame callbacks.
      pendingScroll=false;callback();
    }),
  });
  const api={
    viewport:async next=>{width=next;page.innerWidth=next;},
    evaluate:async source=>source.startsWith('(function setupTooltipProbe')?true:await runInContext(source,page),
    send:async (method,params)=>{
      if(method==='Emulation.setEmulatedMedia')return;
      assert.equal(method,'Input.dispatchKeyEvent');
      assert.deepEqual([params.type,params.key,params.windowsVirtualKeyCode],['keyDown','Tab',9]);
      tabs++;assert.equal(document.activeElement,prior);
      assert.equal(pendingScroll,false,'trusted Tab must follow the rendering turn that dispatches queued ancestor scroll');
      throw stop;
    },
  };
  await assert.rejects(assertPackedDefaultTooltip(api),error=>{
    if(error===stop)return true;
    throw error;
  });
  assert.equal(tabs,1);assert.equal(instantCenters,1);
});


const noticeCSS=()=>readFileSync(new URL('../../src/pages/showcases/_components/showcase-preview-motion.css',import.meta.url),'utf8');

function assertNoticeReservationRules(css){
  const ordinary='.arise-docs-showcase-controls [data-preview-motion-notice]';
  const reserved='[data-reserve-preview-motion-notice] '+ordinary;
  const media=css.match(/@media \(prefers-reduced-motion: reduce\), \(forced-colors: active\)\s*\{([\s\S]*?)(?=\[data-showcase-motion-grid\])/);
  assert.ok(media,'existing media guard');
  const before=css.slice(0,media.index);
  const rule=(source,selector)=>{
    const escaped=selector.replace(/[.*+?^$(){}|[\]\\]/g,'\\$&');
    return source.match(new RegExp('(?:^|[}\\n])\\s*'+escaped+'\\s*\\{([^}]+)\\}'))?.[1];
  };
  const genericNormal=rule(before,ordinary),genericActive=rule(media[1],ordinary);
  assert.ok(genericNormal&&genericActive,'generic gallery keeps its own display rules');
  assert.match(genericNormal,/display:\s*none/,'unreserved Card/Input notice must not reserve normal line boxes');
  assert.match(genericActive,/display:\s*block/);
  assert.doesNotMatch(genericNormal,/visibility:\s*hidden/);
  const reservedNormal=rule(before,reserved),reservedActive=rule(media[1],reserved);
  assert.ok(reservedNormal&&reservedActive,'only explicit native Tooltip notice reservation can override generic layout');
  assert.match(reservedNormal,/display:\s*block/);
  assert.match(reservedNormal,/visibility:\s*hidden/);
  assert.match(reservedActive,/visibility:\s*visible/);
  assert.doesNotMatch(reservedActive,/display:\s*none/);
  // At the gallery's 16px root, stock 12px × 1.375 is one 16.5px line.
  const contribution=(declarations,lines)=>/display:\s*none/.test(declarations)?0:lines*16.5;
  assert.deepEqual([1,2,3].map(lines=>[contribution(genericNormal,lines),contribution(genericActive,lines)]),[[0,16.5],[0,33],[0,49.5]]);
  assert.deepEqual([1,2,3].map(lines=>[contribution(reservedNormal,lines),contribution(reservedActive,lines)]),
    [[16.5,16.5],[33,33],[49.5,49.5]],'only the Tooltip opt-in contributes the same wrapped line boxes before and after media changes');
}

test('gallery preference notice source preserves other galleries and reserves only explicit Tooltip layout',()=>{
  assertNoticeReservationRules(noticeCSS());
  const template=readFileSync(new URL('../../src/pages/showcases/_components/ShowcaseTemplate.tsx',import.meta.url),'utf8');
  const tooltip=readFileSync(new URL('../../src/pages/showcases/overlays/TooltipShowcase.tsx',import.meta.url),'utf8');
  assert.match(template,/reservePreviewMotionNotice\?: boolean/);
  assert.match(template,/reservePreviewMotionNotice\s*=\s*false/,'other showcase callers must default to unreserved layout');
  assert.match(template,/data-reserve-preview-motion-notice=\{reservePreviewMotionNotice\s*\?\s*''\s*:\s*undefined\}/);
  assert.match(tooltip,/<ShowcaseTemplate[\s\S]*?\breservePreviewMotionNotice\b[\s\S]*?\/>/,'native Tooltip gallery explicitly opts in');
});

test('compiled gallery preference CSS preserves both ordinary and reserved line-box behavior',async()=>{
  const {compile}=await import('@tailwindcss/node');
  const compiler=await compile('@import "tailwindcss";\n'+noticeCSS(),{
    base:fileURLToPath(new URL('../../',import.meta.url)),onDependency:()=>{},
  });
  const css=compiler.build(['text-xs','leading-snug','space-y-2']);
  assert.match(css,/--text-xs:\s*0?\.75rem/);
  assert.match(css,/--leading-snug:\s*1\.375/);
  assertNoticeReservationRules(css);
});

test('unreserved gallery notice witness rejects the shared visibility-only regression',()=>{
  assert.equal(typeof preview.verifyUnreservedPreviewNotice,'function','a real computed unreserved receipt verifier is required');
  const quiet={display:'none',visibility:'visible',reserved:false,box:[0,0,0,0]};
  const active={display:'block',visibility:'visible',reserved:false,box:[12,10,180,16.5]};
  assert.doesNotThrow(()=>preview.verifyUnreservedPreviewNotice(quiet,false));
  assert.doesNotThrow(()=>preview.verifyUnreservedPreviewNotice(active,true));
  for(const [receipt,visible] of [
    [{...quiet,display:'block',visibility:'hidden',box:[12,10,180,16.5]},false],
    [{...quiet,reserved:true},false],[{...quiet,box:[12,10,180,16.5]},false],
    [{...active,visibility:'hidden'},true],[{...active,reserved:true},true],[{...active,box:[0,0,0,0]},true],
  ]) assert.throws(()=>preview.verifyUnreservedPreviewNotice(receipt,visible),{code:'ERR_ASSERTION'});
});

test('actual preference notice AX oracle distinguishes hidden and native paragraph',async()=>{
  assert.equal(typeof preview.assertPreviewNoticeAccessibility,'function','same real CDP verifier must serve Input and Tooltip');
  const ignored={ignored:true},paragraph={ignored:false,role:{value:'paragraph'}};
  const sendFor=nodes=>async(method,params)=>{
    if(method==='DOM.getDocument'){assert.deepEqual(params,{depth:0});return {root:{nodeId:1}};}
    if(method==='DOM.querySelector'){assert.deepEqual(params,{nodeId:1,selector:'[data-preview-motion-notice]'});return {nodeId:7};}
    assert.equal(method,'Accessibility.getPartialAXTree');assert.deepEqual(params,{nodeId:7,fetchRelatives:false});return {nodes};
  };
  await preview.assertPreviewNoticeAccessibility(sendFor([ignored]),false);
  await preview.assertPreviewNoticeAccessibility(sendFor([]),false);
  await preview.assertPreviewNoticeAccessibility(sendFor([paragraph]),true);
  await assert.rejects(preview.assertPreviewNoticeAccessibility(sendFor([paragraph]),false),{code:'ERR_ASSERTION'});
  await assert.rejects(preview.assertPreviewNoticeAccessibility(sendFor([ignored]),true),{code:'ERR_ASSERTION'});
  await assert.rejects(preview.assertPreviewNoticeAccessibility(sendFor([{ignored:false,role:{value:'generic'}}]),true),{code:'ERR_ASSERTION'});
});

test('native Tooltip gallery receipt rejects unreserved notice, scroll anchoring and displaced native hosts',()=>{
  const geometry={scroll:[0,319],notice:[228,164,180,33],grid:[0,207,318,775],trigger:[80,492,54,28],content:[80,462,94,24]};
  const normal={noticeReserved:true,noticeDisplay:'block',noticeVisibility:'hidden',geometry};
  const suppressed={noticeReserved:true,noticeDisplay:'block',noticeVisibility:'visible',geometry};
  assert.doesNotThrow(()=>verifyTooltipGalleryMediaGeometry(normal,suppressed));
  const changes=[
    {...suppressed,noticeVisibility:'hidden'},
    {...suppressed,noticeReserved:false},
    {...suppressed,noticeDisplay:'none'},
    {...suppressed,geometry:{...geometry,notice:[0,0,0,0]}},
    {...suppressed,geometry:{...geometry,scroll:[0,336]}},
    {...suppressed,geometry:{...geometry,grid:[0,224,318,775]}},
    {...suppressed,geometry:{...geometry,trigger:[80,509,54,28]}},
    {...suppressed,geometry:{...geometry,content:null}},
  ];
  for(const state of changes)assert.throws(()=>verifyTooltipGalleryMediaGeometry(normal,state),{code:'ERR_ASSERTION'});
  assert.throws(()=>verifyTooltipGalleryMediaGeometry(normal,suppressed,{...normal,geometry:{...geometry,scroll:[0,336]}}),
    {code:'ERR_ASSERTION'});
});
