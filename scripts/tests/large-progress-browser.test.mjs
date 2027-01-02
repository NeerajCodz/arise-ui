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


// Failure-only backing investigation; these deterministic simulated captures
// test transaction integrity, never substitute for actual native browser PNGs.
test('Large backing probe retains original physical error, exact original A/A-prime, and refuses malformed diagnostics',async()=>{
  const {s,pixels,options}=fixture(),points=largeRailPoints(s);
  const hidden={...structuredClone(s),fillVisibility:'hidden',native:['DIV','DIV','progressbar',-1,false,'DIV']};
  let edgeError,cornerError,otherError;
  const malformed=structuredClone(pixels);malformed[2][0]=malformed[2].at(-1);
  try{verifyLargeRailPixels(s,malformed);}catch(error){edgeError=error;}
  const cornerBad=structuredClone(pixels);cornerBad[5][0]=[148,163,184];
  try{verifyLargeRailPixels(s,cornerBad);}catch(error){cornerError=error;}
  const wrongRange=structuredClone(pixels);wrongRange[0][0]=wrongRange[0][1];
  try{verifyLargeRailPixels(s,wrongRange);}catch(error){otherError=error;}
  assert.equal(typeof receiptBrowser.rethrowLargeBackingOnFailure,'function');
  const make=(mode='good',received=malformed)=>{
    let hiddenNow=false,hideCalls=0,restoreCalls=0,captureCount=0,reads=0,report,failure;
    const callbacks={
      state:structuredClone(s),pixels:structuredClone(received),points,originalPng:'A',settings:options,
      read:async()=>{reads++;const v=structuredClone(hiddenNow?hidden:s);if(mode==='hidden-geometry'&&hiddenNow)v.bounds[2]+=1;
        if(mode==='restored-identity'&&!hiddenNow&&restoreCalls)v.same=false;return v;},
      decode:async(data,groups)=>{
        const values=groups.map((group,index)=>group.map((_point,i)=>index<points.length?structuredClone(received[index][i]):[25,49,59]));
        if(data==='B'){const backing=values.map(group=>group.map(()=>[25,49,59]));if(mode==='missing-hidden')backing.pop();return backing;}
        if(mode==='original-mismatch'&&data==='A')values[0][0]=[8,8,8];
        if(mode==='restored-pixel'&&data==='A-prime')values.at(-1)[0]=[8,8,8];
        if(mode==='restored-side-drift'&&data==='A-prime'){
          values[2][0]=[145,158,177];values[4][0]=[145,158,178];
        }
        return values;
      },
      capture:async()=>{captureCount++;if(mode==='capture-fails'&&hiddenNow)throw Error('capture failure');return hiddenNow?'B':'A-prime';},
      hide:async()=>{hideCalls++;hiddenNow=true;if(mode==='hide-fails')throw Error('hide failure');},
      restore:async()=>{restoreCalls++;hiddenNow=false;if(mode==='restore-fails')throw Error('restore failure');},
      settle:async()=>{},
    };
    return {callbacks,report:value=>{report=value;},failure:value=>{failure=value;},status:()=>({hiddenNow,hideCalls,restoreCalls,captureCount,reads,report,failure})};
  };
  const good=make();
  await assert.rejects(receiptBrowser.rethrowLargeBackingOnFailure(edgeError,good.callbacks,good.report,good.failure),error=>error===edgeError);
  const receipt=good.status();
  assert.equal(receipt.hideCalls,1);assert.equal(receipt.restoreCalls,1);assert.equal(receipt.hiddenNow,false);assert.equal(receipt.captureCount,2);
  assert.ok(receipt.report&&!receipt.failure);
  assert.deepEqual(receipt.report.original,receipt.report.restored);assert.deepEqual(receipt.report.original.slice(0,points.length),malformed);
  assert.deepEqual(receipt.report.before,s);assert.deepEqual(receipt.report.after,s);
  assert.equal(receipt.report.cornerGroups.length,4);assert.equal(receipt.report.cornerGroups[0].length,5);
  assert.deepEqual(receipt.report.sideGroups.map(group=>group.length),[21,21]);
  for(const [i,index] of [2,4].entries()){
    const [x,y]=points[index][0],expected=[];
    for(let dy=-3;dy<=3;dy++)for(let dx=-1;dx<=1;dx++)expected.push([x+dx,y+dy]);
    assert.deepEqual(receipt.report.sideGroups[i],expected);
  }
  for(const mode of ['hidden-geometry','restored-identity','original-mismatch','restored-pixel','capture-fails','hide-fails','missing-hidden','restore-fails']){
    const bad=make(mode);
    await assert.rejects(receiptBrowser.rethrowLargeBackingOnFailure(edgeError,bad.callbacks,bad.report,bad.failure),error=>error===edgeError);
    const outcome=bad.status();assert.equal(outcome.hiddenNow,false,mode);assert.ok(!outcome.report&&outcome.failure,mode);
    if(mode!=='original-mismatch')assert.equal(outcome.restoreCalls,1,mode);
    if(mode==='restored-pixel'){
      assert.equal(outcome.failure.restorationExact,false);
      const attempt=outcome.failure.attemptedReceipt;
      assert.deepEqual(attempt.before,s);assert.deepEqual(attempt.after,s);
      assert.deepEqual(attempt.hiddenState,hidden);
      assert.deepEqual(attempt.original.slice(0,points.length),malformed);
      assert.deepEqual(attempt.hidden.at(-1)[0],[25,49,59]);
      assert.deepEqual(attempt.restored.at(-1)[0],[8,8,8]);
      assert.notDeepEqual(attempt.original,attempt.restored);
    }else{
      assert.equal(outcome.failure.attemptedReceipt,undefined,mode);
      assert.equal(outcome.failure.restorationExact,undefined,mode);
    }
  }
  // Exact RGB change from the failed ordinary job 164436573309. These
  // numbers are exercised on controlled fixture geometry and synthetic B;
  // only a new hosted PNG transaction can reveal the actual B.
  const drift=structuredClone(pixels);drift[2][0]=[144,158,178];drift[4][0]=[145,159,178];
  let driftError;try{verifyLargeRailPixels(s,drift);}catch(error){driftError=error;}
  assert.match(driftError.message,/physical capsule edge 1/);
  const driftCase=make('restored-side-drift',drift);
  await assert.rejects(receiptBrowser.rethrowLargeBackingOnFailure(driftError,driftCase.callbacks,driftCase.report,driftCase.failure),error=>error===driftError);
  const failed=driftCase.status(),attempt=failed.failure.attemptedReceipt;
  assert.equal(failed.hiddenNow,false);assert.equal(failed.restoreCalls,1);assert.equal(failed.captureCount,2);assert.ok(!failed.report);
  assert.equal(failed.failure.restorationExact,false);assert.match(failed.failure.diagnostic,/exact original A\/A-prime physical sample restoration/);
  assert.deepEqual(attempt.original[2][0],[144,158,178]);assert.deepEqual(attempt.restored[2][0],[145,158,177]);
  assert.deepEqual(attempt.original[4][0],[145,159,178]);assert.deepEqual(attempt.restored[4][0],[145,158,178]);
  assert.deepEqual(attempt.hidden[2][0],[25,49,59]);assert.deepEqual(attempt.hidden[4][0],[25,49,59]);
  assert.deepEqual(attempt.points,points);assert.equal(attempt.cornerGroups.length,4);assert.deepEqual(attempt.sideGroups,receipt.report.sideGroups);
  assert.deepEqual(attempt.before,s);assert.deepEqual(attempt.hiddenState,hidden);assert.deepEqual(attempt.after,s);
  assert.notDeepEqual(attempt.original,attempt.restored);
  const corner=make('good',cornerBad);
  await assert.rejects(receiptBrowser.rethrowLargeBackingOnFailure(cornerError,corner.callbacks,corner.report,corner.failure),error=>error===cornerError);
  assert.ok(corner.status().report&&!corner.status().failure);
  assert.deepEqual(corner.status().report.original.slice(0,points.length),cornerBad);
  const unrelated=make();
  await assert.rejects(receiptBrowser.rethrowLargeBackingOnFailure(otherError,unrelated.callbacks,unrelated.report,unrelated.failure),error=>error===otherError);
  assert.equal(unrelated.status().hideCalls,0);assert.equal(unrelated.status().captureCount,0);assert.ok(!unrelated.status().report);
  // Even a failed diagnostic output cannot replace the original error.
  const logger=make();
  await assert.rejects(receiptBrowser.rethrowLargeBackingOnFailure(edgeError,logger.callbacks,()=>{throw Error('logger failed');},()=>{throw Error('logger failed again');}),error=>error===edgeError);
  assert.equal(logger.status().restoreCalls,1);
});


test('Large corner comparison uses the same-row fully exterior backing measured in the original failed Archive job',()=>{
  // The original and hidden/restored PNGs in job 164851535271 agreed at
  // all four corner cells and their side neighbors. The two old top
  // exterior cells were a different existing gallery grid row. Isolate
  // ONLY the corner predicate with controlled exact-role side witnesses;
  // the actual measured side colors below must still fail the full oracle.
  const {s,pixels}=fixture();
  s.width=1440;s.height=900;s.bounds=[982,494,1238,518];
  const points=largeRailPoints(s);
  const cornerPoints=[[983,495],[1236,495],[1236,516],[983,516]],
    outsidePoints=[[981,495],[1238,495],[1238,516],[981,516]];
  assert.deepEqual(points.slice(5),cornerPoints.map((point,i)=>[point,outsidePoints[i]]));
  const actualCorner=[28,28,34],oldExterior=[[26,39,47],[26,38,47],[28,28,34],[28,28,34]];
  const original=structuredClone(pixels);
  original.splice(5,4,...oldExterior.map(backing=>[actualCorner,backing]));
  assert.throws(()=>verifyLargeRailPixels(s,original),/physical capsule clipping corner 0 against actual exterior/);
  const corrected=structuredClone(pixels);
  corrected.splice(5,4,...outsidePoints.map(()=>[actualCorner,actualCorner]));
  assert.deepEqual(verifyLargeRailPixels(s,corrected).cornerDeltas,[0,0,0,0]);
  const actualSides=structuredClone(corrected);
  actualSides[2][0]=[144,158,178];actualSides[4][0]=[145,159,178];
  assert.throws(()=>verifyLargeRailPixels(s,actualSides),/physical capsule edge 1 against actual adjacent backing/);
  for(let i=0;i<4;i++)for(const change of [
    p=>{p[5+i][0]=[148,163,184];}, // actual leaked native rim
    p=>{p[5+i][1]=[26,39,47];}, // unrelated backing
    p=>{p[5+i]=[[148,163,184],[148,163,184]];}, // flooded corner, no edge contrast
  ]){
    const bad=structuredClone(corrected);change(bad);
    assert.throws(()=>verifyLargeRailPixels(s,bad),new RegExp('physical capsule clipping corner '+i+' against actual exterior'));
  }
  // Geometry remains relative to the real bounds, including noninteger
  // positions. The whole exterior cell is outside the native rail.
  for(const bounds of [[982,494,1238,518],[982.5,494.25,1238.25,518.25],[40.25,50.25,240.5,74.25]]){
    const [l,t,r,b]=bounds,probe=largeRailPoints({...s,bounds});
    assert.deepEqual(probe.slice(5).map(g=>g[0]),[[Math.floor(l)+1,Math.floor(t)+1],[Math.ceil(r)-2,Math.floor(t)+1],[Math.ceil(r)-2,Math.ceil(b)-2],[Math.floor(l)+1,Math.ceil(b)-2]]);
    for(const [i,[corner,exterior]] of probe.slice(5).entries()){
      assert.equal(exterior[1],corner[1]);
      assert.ok(i===0||i===3?exterior[0]+1<=l:exterior[0]>=r);
    }
  }
});
