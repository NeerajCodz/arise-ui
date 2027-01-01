import assert from 'node:assert/strict';
import test from 'node:test';
import { verifyLargeRail, largeRailPoints, verifyLargeRailPixels } from '../large-progress-browser.mjs';

function fixture({forced=false,reduced=false,sample='13'}={}) {
  const unknown=sample==='unknown',value=unknown?0:Number(sample),offset=198*(value/20-1);
  const normalAccent=[100,116,139,255],background=[71,85,105,255],neutral=[255,255,255,255],normalEdge=[148,163,184,255];
  const track=forced?[255,255,255,255]:[227,230,233,255],fill=forced?[5,0,72,204]:normalAccent,edge=forced?[0,0,0,255]:normalEdge;
  const state=unknown?'indeterminate':value===20?'complete':'loading';
  const s={
    width:320,height:900,dpr:1,scrollWidth:315,forced,reduced,variant:'default',variantOptions:['default','primary','secondary','success','warning','destructive','info','neutral'],
    sample,sampleOptions:['0','13','20','unknown'],select:['SELECT','Large objective state',0],same:true,events:sample==='13'?[]:[[sample,true]],
    native:['DIV','DIV','progressbar',-1,true,'DIV'],counts:[1,1,false],
    aria:['large objective progress','0','20',unknown?null:sample,unknown?null:sample+' of 20 objectives'],
    state:[state,state],bounds:[40,50,240,74],fillBounds:[41+offset,51,239+offset,73],offset,
    edges:Array.from({length:4},()=>[1,'solid',edge]),radii:[9999,9999,9999,9999],overflow:'hidden',
    track,fill,fillVisibility:unknown?'hidden':'visible',transition:unknown||forced||reduced?'none':'transform',
    duration:unknown||forced||reduced?'0s':'0.15s',adjust:forced?'none':'auto',pending:false,
    roles:{accent:normalAccent,bg:background,neutral,edge:normalEdge},
    system:{Canvas:[255,255,255,255],CanvasText:[0,0,0,255],Highlight:[5,0,72,204]},
  };
  const points=largeRailPoints(s),quiet=track.slice(0,3),full=forced?[55,51,109]:normalAccent.slice(0,3),outside=forced?quiet:[25,49,59];
  const pixels=[[sample==='13'||sample==='20'?full:quiet,sample==='20'?full:quiet],...points.slice(1,5).map(group=>[...group.slice(0,-1).map(()=>edge.slice(0,3)),outside]),...points.slice(5).map(()=>[outside,outside])];
  return {s,pixels,options:{width:320,variant:'default',sample,forced,reduced,changed:sample!=='13'}};
}

test('Large rail rejects false native state and real-paint receipt substitutes', () => {
  for(const options of [{},{reduced:true},{forced:true,reduced:true},{sample:'0'},{sample:'20'},{sample:'unknown'}]){
    const {s,pixels,options:args}=fixture(options);
    verifyLargeRail(s,args);const measured=verifyLargeRailPixels(s,pixels);
    if(args.sample==='13')assert.ok(measured.ratio>=3);
    assert.deepEqual(measured.cornerDeltas,[0,0,0,0]);
    if(args.forced)assert.ok(Math.abs(measured.ratio-11.309774587)<.0001);
  }
  const {s,pixels,options}=fixture();
  for(const mutate of [
    x=>{x.same=false;},x=>{x.native[3]=0;},x=>{x.counts[0]=2;},x=>{x.aria[3]='20';},
    x=>{x.fillBounds[2]-=12;},x=>{x.radii[2]=4;},x=>{x.edges[0][0]=0;},x=>{x.pending=true;},
    x=>{x.track=[100,116,139,255];},x=>{x.fill=[100,116,139,204];},x=>{x.transition='all';},
  ]){const bad=structuredClone(s);mutate(bad);assert.throws(()=>verifyLargeRail(bad,options),{code:'ERR_ASSERTION'});}
  for(const mutate of [
    p=>{p[0][0]=p[0][1];},p=>{p[0][1]=p[0][0];},p=>{p[1][0]=p[1].at(-1);},p=>{p[2][0]=[1,2,3];},
    p=>{p[3][p[3].length-1]=p[3][0];},p=>{p[4].pop();},p=>{p[0][0]=[100,116,139.5];},
    p=>{p[5][0]=[148,163,184];},p=>{p[6][1]=[148,163,184];},p=>{p[7].pop();},p=>{p[8][0]=[120,120,120];},
  ]){const bad=structuredClone(pixels);mutate(bad);assert.throws(()=>verifyLargeRailPixels(s,bad),{code:'ERR_ASSERTION'});}
  const forced=fixture({forced:true,reduced:true});
  for(const mutate of [
    x=>{x.fill=[5,0,73,204];},x=>{x.track=[0,0,0,255];},x=>{x.fill=[5,0,72,0];},
  ]){const bad=structuredClone(forced.s);mutate(bad);assert.throws(()=>verifyLargeRail(bad,forced.options),{code:'ERR_ASSERTION'});}
  const uncomposited=structuredClone(forced.pixels);uncomposited[0][0]=[5,0,72];
  assert.throws(()=>verifyLargeRailPixels(forced.s,uncomposited),/physical range/);
  const untrusted=fixture({sample:'20'});untrusted.s.events[0][1]=false;
  assert.throws(()=>verifyLargeRail(untrusted.s,untrusted.options),/native trusted/);
  const missing=fixture({sample:'0'});missing.s.events=[];
  assert.throws(()=>verifyLargeRail(missing.s,missing.options),/native select delivered/);
  const unknown=fixture({sample:'unknown'});unknown.s.fillVisibility='visible';
  assert.throws(()=>verifyLargeRail(unknown.s,unknown.options),{code:'ERR_ASSERTION'});
});


import * as receiptBrowser from '../large-progress-browser.mjs';

test('Large physical midpoint failure reports actual original edge receipt without changing strict acceptance',()=>{
  const {s,pixels,options}=fixture();
  const actualPoints=largeRailPoints(s),after=structuredClone(s);
  assert.equal(typeof receiptBrowser.verifyLargeRailPixelsWithReceipt,'function');
  let calls=0;
  const good=receiptBrowser.verifyLargeRailPixelsWithReceipt(s,pixels,actualPoints,after,options,()=>{calls++;});
  assert.deepEqual(good,verifyLargeRailPixels(s,pixels));assert.equal(calls,0);
  const bad=structuredClone(pixels);bad[2][0]=bad[2].at(-1);
  let captured,logged;
  assert.throws(()=>receiptBrowser.verifyLargeRailPixelsWithReceipt(s,bad,actualPoints,after,options,(report,error)=>{
    logged=report;captured=error;
  }),error=>error===captured&&/physical capsule edge 1 against actual adjacent backing/.test(error.message));
  assert.deepEqual([logged.before,logged.after,logged.points,logged.pixels,logged.settings],[s,after,actualPoints,bad,options]);
  const right=logged.edgeReports[1],point=actualPoints[2][0];
  assert.equal(right.side,'right');assert.deepEqual(right.interval,[239,240]);assert.deepEqual(right.exterior,{point:actualPoints[2].at(-1),rgb:bad[2].at(-1)});
  assert.deepEqual(right.candidates[0].point,point);assert.deepEqual(right.candidates[0].rgb,bad[2][0]);assert.equal(right.candidates[0].normalCellOverlap,1);assert.equal(right.candidates[0].ratio,1);
  assert.equal(logged.edgeReports.length,4);
  let loggerFault;
  assert.throws(()=>receiptBrowser.verifyLargeRailPixelsWithReceipt(s,bad,actualPoints,after,options,(_report,error)=>{
    loggerFault=error;throw Error('diagnostic output unavailable');
  }),error=>error===loggerFault&&/physical capsule edge 1/.test(error.message));
  const nonEdge=structuredClone(pixels);nonEdge[0][0]=nonEdge[0][1];
  assert.throws(()=>receiptBrowser.verifyLargeRailPixelsWithReceipt(s,nonEdge,actualPoints,after,options,()=>{calls++;}),/physical range/);
  assert.equal(calls,0);
});
