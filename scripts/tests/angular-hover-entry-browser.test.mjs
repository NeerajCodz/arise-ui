import assert from 'node:assert/strict';
import test from 'node:test';
import {verifyAngularHoverFrame,verifyAngularHoverTrace,angularHoverFramePoints,verifyAngularHoverPixels} from '../angular-hover-entry-browser.mjs';

const dark=[28,28,34,255],back=[25,49,59,255],role=[185,195,210,255],accent=[6,182,212,255],white=[255,255,255,255],black=[0,0,0,255];
function fixture({width=1440,effects=true,forced=false,reduced=false,method='pointer'}={}){
  const settings={width,effects,forced,reduced,method,triggerId:1},pulses=effects&&!forced&&!reduced,ink=forced?black:role,bg=forced?white:dark,exterior=forced?white:back;
  const clip='polygon(10px 0px, calc(100% - 10px) 0px, 100% 10px)',rim='polygon(evenodd, 10px 0px, 100% 10px, 10.4142px 1px)';
  const s={width,height:900,page:width,dpr:1,forced,reduced,effects,
    trigger:{id:1,tag:'BUTTON',type:'button',ref:'BUTTON',state:'open',focused:method==='keyboard',focusVisible:method==='keyboard',hit:true,box:[140,70,200,96]},
    panel:{id:2,tag:'DIV',ref:'DIV',role:null,state:'open',side:'bottom',align:'center',box:[40,100,296,180],hit:true,
      text:'@username User profile information appears here on hover.',children:1,marker:effects?'on':'off',placed:true,host:['1','none','none',clip],
      cuts:Array(4).fill('10px'),thickness:'1px',background:bg,ink:forced?black:white,accent,system:{Canvas:white,CanvasText:black},
      rim:{content:'""',pointer:'none',clip:rim,color:ink},
      entry:{content:'""',pointer:'none',clip:rim,color:accent,opacity:0,duration:pulses?'0.16s':'0s',property:pulses?'opacity':'none'}},trace:[],input:[]};
  const points=angularHoverFramePoints(s),p={edges:points.edges.map(edge=>edge.map(row=>({
    samples:row.samples.map((_,i)=>i===0?ink:bg),backings:[bg,exterior]}))),corners:points.corners.map(()=>[exterior,exterior])};
  s.input=method==='pointer'?[{type:'pointerover',trusted:true,target:'trigger',key:null}]:[{type:'keydown',key:'Tab',trusted:true,target:'other'},{type:'focusin',trusted:true,target:'trigger',key:null}];
  if(pulses)s.trace=['transitionrun','transitionstart','transitionend'].map((type,i)=>({type,name:'opacity',pseudo:'::after',trusted:true,elapsed:i===2?.16:0,id:2,state:'open',opacity:i===2?0:.6,duration:'0.16s',placed:true}));
  return structuredClone({s,p,settings,before:{trace:[],input:[]},pulses});
}
test('Angular HoverCard eight original cut sides and quiet corners retain actual role/contrast under native pointer, Tab, Effects and preference states',()=>{
  for(const modes of [{},{effects:false,method:'keyboard'},{width:320,method:'keyboard'},{width:320,reduced:true,method:'keyboard'},{width:320,forced:true,reduced:true,method:'keyboard'}]){
    const f=fixture(modes);verifyAngularHoverFrame(f.s,f.settings);
    assert.equal(verifyAngularHoverTrace(f.before,f.s,f.settings.method,f.pulses),f.pulses?3:0);
    const receipt=verifyAngularHoverPixels(f.s,f.p);assert.ok(receipt.edge>=3);assert.equal(receipt.sides.length,8);assert.equal(receipt.corners.length,4);
    if(modes.forced)assert.equal(receipt.edge,21);
  }
});
test('Angular native HoverCard rejects substituted caller/ref, cut, clip, role, geometry, host animation and media',()=>{
  const forced=fixture({width:320,forced:true,reduced:true,method:'keyboard'});
  for(const mutate of [
    s=>s.trigger.id=9,s=>s.trigger.ref='DIV',s=>s.trigger.type='submit',s=>s.trigger.focused=false,s=>s.trigger.state='closed',
    s=>s.panel.ref='SPAN',s=>s.panel.role='dialog',s=>s.panel.id=1,s=>s.panel.hit=false,s=>s.panel.placed=false,
    s=>s.panel.box[0]-=20,s=>s.panel.children=2,s=>s.panel.marker='off',s=>s.panel.side='top',
    s=>s.panel.cuts[0]='0px',s=>s.panel.thickness='2px',s=>s.panel.host[0]='.8',s=>s.panel.host[1]='matrix(1,0,0,1,0,1)',
    s=>s.panel.host[2]='fade',s=>s.panel.rim.pointer='auto',s=>s.panel.entry.pointer='auto',s=>s.panel.entry.clip='none',s=>s.panel.entry.opacity=.2,
    s=>s.panel.rim.color=accent,s=>s.panel.entry.duration='0.16s',s=>s.dpr=2,s=>s.page=321
  ]){const bad=structuredClone(forced.s);mutate(bad);assert.throws(()=>verifyAngularHoverFrame(bad,forced.settings));}
});
test('Angular original physical ring rejects a missing diagonal or role, low contrast or leaked cut corner',()=>{
  for(const [i,j] of [[0,0],[1,1],[2,2],[3,0],[4,1],[5,2],[6,0],[7,1]]){
    const f=fixture();f.p.edges[i][j].samples.fill(dark);assert.throws(()=>verifyAngularHoverPixels(f.s,f.p),/physical Angular HoverCard edge/);
  }
  for(const mutate of [
    f=>f.p.edges[1][0].samples.fill([255,0,255,255]),
    f=>f.p.edges[2][1].backings=[role,role],
    f=>f.p.edges[3][0].samples[0]=[0,0,0,0],
    f=>f.p.corners[0][0]=role,
    f=>f.p.corners[1][1]=white,
  ]){const f=fixture();mutate(f);assert.throws(()=>verifyAngularHoverPixels(f.s,f.p));}
  const forced=fixture({forced:true,reduced:true});forced.p.edges[4][1].samples.fill(white);assert.throws(()=>verifyAngularHoverPixels(forced.s,forced.p),/physical Angular HoverCard edge/);
});
test('Angular owned opacity entry rejects absent, synthetic, offscreen, retained or replayed motion and nonnative activation',()=>{
  const f=fixture();
  for(const mutate of [
    s=>s.trace=[],s=>s.trace[0].trusted=false,s=>s.trace[1].pseudo='::before',s=>s.trace[2].elapsed=.4,
    s=>s.trace[1].id=7,s=>s.trace[2].opacity=.3,s=>s.trace.slice(0,2).forEach(e=>e.placed=false),
    s=>s.trace.push(s.trace[0]),s=>s.input[0].trusted=false
  ]){const bad=structuredClone(f.s);mutate(bad);assert.throws(()=>verifyAngularHoverTrace(f.before,bad,'pointer',true));}
  const off=fixture({effects:false});off.s.trace=f.s.trace;assert.throws(()=>verifyAngularHoverTrace(off.before,off.s,'pointer',false));
  const keys=fixture({method:'keyboard'});keys.s.input.reverse();assert.throws(()=>verifyAngularHoverTrace(keys.before,keys.s,'keyboard',true));
});

import * as placement from '../angular-hover-entry-browser.mjs';

const ambientFilter='drop-shadow(rgba(34, 211, 238, 0.35) 0px 0px 12px)';
function placementFixture(modes={}){
  const f=fixture(modes),s=f.s;
  s.panel.box=[11,524,267,624];s.trigger.box=[80,492,198.53125,520];
  const hidden={box:[48,406,294.59375,606],overflow:['hidden','hidden'],filter:'none',backdropFilter:'none'};
  s.placement={nativeFixedWrapper:true,triggerOutsidePopup:true,reachedDocument:true,
    ancestors:[{box:[80,492,262.59375,520],overflow:['visible','visible'],filter:'none',backdropFilter:'none'},hidden],hidden,
    triggerFilter:s.effects&&!s.forced?ambientFilter:'none',
    nativeHits:[{point:[12.5,574],hit:true},{point:[139,622.5],hit:true}]};
  return f;
}

test('Angular actual fixed HoverCard placement keeps trigger-only ambient and both original protruding native edges hit-testable',()=>{
  assert.equal(typeof placement.verifyAngularHoverPlacement,'function','missing strict Angular native popup placement oracle');
  for(const modes of [{},{effects:false,method:'keyboard'},{width:320,method:'keyboard'},{width:320,reduced:true,method:'keyboard'},{width:320,reduced:true,forced:true,method:'keyboard'}]){
    const f=placementFixture(modes),receipt=placement.verifyAngularHoverPlacement(f.s,f.settings);
    assert.equal(receipt.filteredAncestors,0);assert.equal(receipt.triggerFilter,f.s.placement.triggerFilter);
    assert.deepEqual(receipt.hiddenBox,f.s.placement.hidden.box);assert.deepEqual(receipt.nativeHits,f.s.placement.nativeHits);
  }
});

test('Angular placement rejects the previously filtered/clipped native region, misplaced probes and altered trigger ambient paint',()=>{
  assert.equal(typeof placement.verifyAngularHoverPlacement,'function','missing strict Angular native popup placement oracle');
  const invalid=[
    s=>{s.placement.ancestors[0].filter=ambientFilter;},s=>{s.placement.ancestors[0].backdropFilter='blur(4px)';},
    s=>{s.placement.nativeFixedWrapper=false;},s=>{s.placement.triggerOutsidePopup=false;},s=>{s.placement.reachedDocument=false;},
    s=>{s.placement.hidden.overflow[1]='visible';},s=>{s.placement.hidden.box[0]=0;},s=>{s.placement.hidden.box[3]=660;},
    s=>{s.placement.hidden=null;},s=>{s.placement.hidden={...s.placement.hidden,box:[48,406,300,615]};},
    s=>{s.placement.nativeHits[0].hit=false;},s=>{s.placement.nativeHits[1].hit=false;},s=>{s.placement.nativeHits[1].point[1]-=12;},
    s=>{s.placement.triggerFilter='none';},s=>{s.placement.triggerFilter=ambientFilter.replace('12px','5px');},
    s=>{s.placement.triggerFilter=ambientFilter+' '+ambientFilter;},s=>{s.placement.triggerFilter=ambientFilter.replace('0.35','0.75');}
  ];
  for(const mutate of invalid){const f=placementFixture();mutate(f.s);assert.throws(()=>placement.verifyAngularHoverPlacement(f.s,f.settings));}
  for(const modes of [{effects:false,method:'keyboard'},{width:320,reduced:true,forced:true,method:'keyboard'}]){
    const f=placementFixture(modes);f.s.placement.triggerFilter=ambientFilter;
    assert.throws(()=>placement.verifyAngularHoverPlacement(f.s,f.settings));
  }
});

test('Angular measured narrow flush placement rejects before PNG; four-pixel inset preserves every original geometry probe',()=>{
  const f=fixture({width:320,method:'keyboard'}),s=f.s;
  // Actual native rects from normal PR 118 run 53241242914. The proposed
  // four-pixel rect below is a model only, not another browser receipt.
  s.page=305;s.trigger.box=[28,508.09375,146.53125,536.09375];s.panel.box=[0,540,256,640];
  assert.throws(()=>verifyAngularHoverFrame(s,f.settings),/actual full angular preview fits/);
  assert.throws(()=>angularHoverFramePoints(s),/original angular geometry probes within viewport/);
  s.panel.box=[4,540,260,640];verifyAngularHoverFrame(s,f.settings);
  const points=angularHoverFramePoints(s);
  const all=[...points.edges.flatMap(edge=>edge.flatMap(row=>[...row.samples,...row.backings])),...points.corners.flat()];
  assert.deepEqual([points.edges.length,points.edges.flat().length,points.corners.length],[8,24,4]);
  assert.deepEqual([Math.min(...all.map(p=>p[0])),Math.max(...all.map(p=>p[0]))],[1,263]);
  for(const x of [0,1,2,3]){const bad=structuredClone(s);bad.panel.box=[x,540,x+256,640];assert.throws(()=>verifyAngularHoverFrame(bad,f.settings),/actual full angular preview fits/);}
});
