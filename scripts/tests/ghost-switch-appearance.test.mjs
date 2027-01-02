import assert from 'node:assert/strict';
import test from 'node:test';
import { ghostSwitchPoints, verifyGhostSwitchPaint, verifyGhostActivation } from '../ghost-switch-browser.mjs';

const background=[28,28,34,255],white=[255,255,255,255],black=[0,0,0,255],highlight=[5,0,72,204];
const over=(source,back)=>[...back.slice(0,3).map((n,i)=>Math.round((source[i]*source[3]+n*(255-source[3]))/255)),255];

function fixture({checked=false,width=1440,variant='default',focused=true,reduced=false,forced=false,fractional=false}={}){
  const inverse=variant==='inverse',state=checked?'checked':'unchecked',system={Canvas:white,ButtonFace:white,ButtonText:black,Highlight:highlight};
  const roles=inverse?{surface:[248,250,252,255],quiet:[248,250,252,128],reveal:[255,255,255,13],text:[15,23,42,255],revealInk:[250,250,250,255],edge:[110,128,152,255]}:
    {surface:[30,41,59,255],quiet:[30,41,59,128],reveal:[255,255,255,13],text:[226,232,240,255],revealInk:[250,250,250,255],edge:[148,163,184,255]};
  const track=forced?white:checked?roles.reveal:roles.quiet,ink=forced?black:checked&&inverse?roles.revealInk:roles.text;
  const edge=forced?black:roles.edge,focusInk=forced?highlight:roles.edge,back=forced?white:background;
  const l=40+(fractional?.25:0),t=100+(fractional?.59375:0);
  const s={same:true,native:['BUTTON','button','switch','BUTTON',0,'auto',false,'SPAN'],form:[true,true,true,checked,'ghost-signal','enabled','true'],
    data:checked?[['ghost-signal','enabled']]:[],checked:String(checked),state:[state,state],variant,explicitType:inverse?'button':'omitted',
    palette:[inverse?'inverse':'gallery','SELECT','Ghost switch palette',true,['gallery','inverse']],effects:false,width,height:900,dpr:1,page:width,
    box:[l,t,l+44,t+24],thumbBox:[l+(checked?22:2),t+2,l+(checked?42:22),t+22],hit:true,focus:focused,direction:'ltr',
    border:Array.from({length:4},()=>['2px','solid',edge]),radius:Array(8).fill(9999),outline:focused?['solid','2px','2px']:['none','0px','0px'],focusInk,
    track,ink,roles,system,forced,reduced,transition:forced||reduced?['none','none']:['background-color, border-color','transform, translate'],
    duration:forced||reduced?['0s','0s']:['0.15s','0.15s'],pending:false,adjust:forced?'none':'auto',shadow:['none','none'],events:[]};
  const group=ghostSwitchPoints(s),fill=(key,value)=>group[key].map(()=>[...value]);
  const p={thumb:fill('thumb',ink),track:fill('track',over(track,back)),trackBacking:fill('trackBacking',back),edges:fill('edges',edge),outside:fill('outside',back),
    focus:fill('focus',focused?over(focusInk,back):back),gap:fill('gap',back),corners:fill('corners',back),cornerBacking:fill('cornerBacking',back)};
  return {s,p,settings:{checked,width,variant,reduced,forced,focused}};
}

test('Ghost original capsule oracle requires actual native identity, translucent face, independent rim/focus and both media endpoints',()=>{
  for(const settings of [{focused:false},{},{checked:true},{checked:true,variant:'inverse'},{checked:true,width:320,variant:'inverse',reduced:true,fractional:true},
    {width:320,variant:'inverse',reduced:true},{width:320,variant:'inverse',reduced:true,forced:true},{width:320,checked:true,variant:'inverse',reduced:true,forced:true}]){
    const {s,p,settings:args}=fixture(settings),evidence=verifyGhostSwitchPaint(s,p,structuredClone(s),args);
    assert.ok(evidence.thumbContrast>=3&&evidence.edgeContrast>=3);
    if(args.focused)assert.ok(evidence.focusContrast>=3);else assert.equal(evidence.focusContrast,null);
    if(args.forced)assert.ok(Math.abs(evidence.focusContrast-11.31)<.001);
  }
  const {s,p,settings}=fixture({checked:true,variant:'inverse'});
  for(const mutate of [
    x=>{x.same=false;},x=>{x.native[0]='SPAN';},x=>{x.native[1]='submit';},x=>{x.native[4]=-1;},x=>{x.form[2]=false;},x=>{x.form[3]=false;},x=>{x.data=[];},
    x=>{x.explicitType='omitted';},x=>{x.palette[0]='gallery';},x=>{x.effects=true;},x=>{x.pending=true;},x=>{x.radius[0]=0;},x=>{x.border[0][0]='1px';},
    x=>{x.ink=[15,23,42,255];},x=>{x.track=[248,250,252,255];},x=>{x.outline=['none','2px','2px'];},x=>{x.thumbBox[0]-=20;},x=>{x.transition[0]='all';x.duration[0]='0.4s';},
  ]){const bad=structuredClone(s);mutate(bad);assert.throws(()=>verifyGhostSwitchPaint(bad,p,structuredClone(bad),settings),{code:'ERR_ASSERTION'});}
  const late=structuredClone(s);late.same=false;assert.throws(()=>verifyGhostSwitchPaint(s,p,late,settings),/identical full native/);
  for(const mutate of [
    x=>{x.thumb[0]=x.track[0];},x=>{x.track[0]=white;},x=>{x.trackBacking[0]=white;},x=>{x.edges[0]=x.outside[0];},x=>{x.outside[1]=x.edges[1];},
    x=>{x.focus[2]=x.gap[2];},x=>{x.gap[3]=x.focus[3];},x=>{x.edges.pop();},x=>{x.focus[0][3]=200;},
  ]){const bad=structuredClone(p);mutate(bad);assert.throws(()=>verifyGhostSwitchPaint(s,bad,structuredClone(s),settings),{code:'ERR_ASSERTION'});}
  const rest=fixture({focused:false}),corner=structuredClone(rest.p);corner.corners[2]=rest.s.roles.edge;
  assert.throws(()=>verifyGhostSwitchPaint(rest.s,corner,structuredClone(rest.s),rest.settings),/corner quiet/);
  const system=fixture({width:320,checked:true,variant:'inverse',reduced:true,forced:true}),uncomposited=structuredClone(system.p);
  uncomposited.focus[0]=[5,0,72,255];assert.throws(()=>verifyGhostSwitchPaint(system.s,uncomposited,structuredClone(system.s),system.settings),/outline role/);
  const wrong=structuredClone(system.s);wrong.adjust='auto';assert.throws(()=>verifyGhostSwitchPaint(wrong,system.p,structuredClone(wrong),system.settings),/independent system thumb/);
});

test('Ghost trusted native Space and exact functional finite thumb transition cannot be replaced by fabricated activity',()=>{
  const before=fixture().s,after=fixture({checked:true}).s;
  after.events=[['keydown','Space',true,0],['click',null,true,0],['transitionrun','translate',true,0],['transitionstart','translate',true,0],['transitionend','translate',true,.15]];
  verifyGhostActivation(before,after,false);
  const staticAfter={...after,events:after.events.slice(0,2)};verifyGhostActivation(before,staticAfter,true);
  for(const mutate of [
    x=>{x.events[0][2]=false;},x=>{x.events[1][3]=1;},x=>{x.events[4][3]=.3;},x=>{x.events[3][1]='opacity';},x=>{x.events.splice(3,1);},x=>{x.checked='false';},
  ]){const bad=structuredClone(after);mutate(bad);assert.throws(()=>verifyGhostActivation(before,bad,false),{code:'ERR_ASSERTION'});}
  assert.throws(()=>verifyGhostActivation(before,after,true),/immediately static/);
});

import * as rimDiagnostic from '../ghost-switch-browser.mjs';

test('Ghost failure-only rim receipt preserves the exact original error and reads only bounded original-PNG midpoint depth',async()=>{
  const {s,p,settings}=fixture({focused:false,fractional:true});
  const points=ghostSwitchPoints(s),broken=structuredClone(p);
  broken.edges[1]=broken.outside[1];
  let original;try{verifyGhostSwitchPaint(s,broken,structuredClone(s),settings);}catch(error){original=error;}
  assert.ok(original instanceof assert.AssertionError);
  assert.deepEqual([original.code,original.operator,original.actual,original.expected,original.message.split('\n')[0]],
    ['ERR_ASSERTION','==',false,true,'Ghost Switch default/1440/false four actual physical capsule rim sides against adjacent paint']);
  assert.equal(typeof rimDiagnostic.rethrowGhostRimFailure,'function','actual bounded failure-only diagnostic is exported for independent contract checks');
  const before=structuredClone({s,broken,points,settings}),calls=[],logs=[];
  const vectors=[[0,1],[-1,0],[0,-1],[1,0]],keys=['top','right','bottom','left'];
  const depths=[-3,-2,-1,0,1,2,3,4];
  const read=async groups=>{
    calls.push(structuredClone(groups));
    return Object.fromEntries(keys.map((side,i)=>[side,groups[side].map((_,j)=>[10+i,j,20,255])]));
  };
  await assert.rejects(rimDiagnostic.rethrowGhostRimFailure(original,s,broken,points,settings,read,logs.push.bind(logs)),error=>error===original);
  assert.deepEqual({s,broken,points,settings},before,'diagnostic never mutates original capture state or pixels');
  assert.equal(calls.length,1,'one additional read of the same supplied PNG, no screenshot call');
  const exact=Object.fromEntries(keys.map((side,i)=>[side,depths.map(d=>points.edges[i].map((n,j)=>n+d*vectors[i][j]))]));
  assert.deepEqual(calls[0],exact,'predetermined bounded cardinal inward profile at each original rim sample');
  assert.ok(Object.values(calls[0]).flat().every(([x,y])=>x>=0&&x<s.width&&y>=0&&y<s.height));
  assert.equal(logs.length,1);const prefix='Ghost Switch rim failure original PNG ';
  assert.ok(logs[0].startsWith(prefix));const receipt=JSON.parse(logs[0].slice(prefix.length));
  assert.deepEqual(receipt.box,s.box);assert.deepEqual(receipt.thumbBox,s.thumbBox);assert.deepEqual(receipt.radius,s.radius);
  assert.deepEqual(receipt.border,s.border);assert.deepEqual(receipt.expectedEdge,s.roles.edge);
  assert.equal(receipt.original.length,4);assert.equal(receipt.original[1].qualified,false);assert.equal(receipt.original[1].nearRole,false);assert.equal(receipt.original[1].contrast,1);
  for(const [i,pair] of receipt.original.entries()){
    assert.deepEqual([pair.side,pair.edge.point,pair.edge.rgba,pair.outside.point,pair.outside.rgba],[keys[i],points.edges[i],broken.edges[i],points.outside[i],broken.outside[i]]);
    assert.equal(pair.qualified,i!==1);
  }
  assert.equal(receipt.depthError,null);assert.equal(receipt.depth.length,4);
  for(const [i,row] of receipt.depth.entries()){
    assert.equal(row.side,keys[i]);assert.deepEqual(row.samples.map(p=>p.offset),depths);
    assert.deepEqual(row.samples.map(p=>p.point),exact[keys[i]]);
    assert.deepEqual(row.samples.map(p=>p.rgba),exact[keys[i]].map((_,j)=>[10+i,j,20,255]));
  }
});

test('Ghost rim diagnostic never runs on unrelated assertions, and unavailable depth or logging never replaces the original throw',async()=>{
  const {s,p,settings}=fixture(),points=ghostSwitchPoints(s),broken=structuredClone(p);broken.edges[0]=broken.outside[0];
  let original;try{verifyGhostSwitchPaint(s,broken,structuredClone(s),settings);}catch(error){original=error;}
  assert.ok(original);assert.equal(typeof rimDiagnostic.rethrowGhostRimFailure,'function');
  let reads=0,writes=0;const decoder=async()=>{reads++;throw Error('depth decoder unavailable');},log=()=>{writes++;};
  for(const error of [Error(original.message),Object.assign(new assert.AssertionError({message:original.message,actual:false,expected:true,operator:'==='}),{code:'ERR_ASSERTION'}),new assert.AssertionError({message:'some other native error',actual:false,expected:true,operator:'=='})]){
    await assert.rejects(rimDiagnostic.rethrowGhostRimFailure(error,s,broken,points,settings,decoder,log),e=>e===error);
  }
  assert.deepEqual([reads,writes],[0,0],'unrelated/native wrong assertion receives no new pixel probe or log');
  const logs=[];await assert.rejects(rimDiagnostic.rethrowGhostRimFailure(original,s,broken,points,settings,decoder,logs.push.bind(logs)),e=>e===original);
  assert.equal(reads,1);const receipt=JSON.parse(logs[0].slice('Ghost Switch rim failure original PNG '.length));
  assert.equal(receipt.depth,null);assert.match(receipt.depthError,/depth decoder unavailable/);assert.equal(receipt.original[0].qualified,false);
  await assert.rejects(rimDiagnostic.rethrowGhostRimFailure(original,s,broken,points,settings,decoder,()=>{throw Error('logger error');}),e=>e===original);
  assert.equal(reads,2);
  const outOfBounds=structuredClone(points);outOfBounds.edges[2]=[outOfBounds.edges[2][0],s.height-1];
  const bounded=[];await assert.rejects(rimDiagnostic.rethrowGhostRimFailure(original,s,broken,outOfBounds,settings,decoder,bounded.push.bind(bounded)),e=>e===original);
  assert.equal(reads,2,'out-of-viewport depth is not decoded');
  assert.match(JSON.parse(bounded[0].slice('Ghost Switch rim failure original PNG '.length)).depthError,/outside original viewport/);
});

test('Ghost 2px native rim uses the predefined nearest snapped inner cardinal cells, not outer AA or a searched match',()=>{
  for(const [fraction,expected] of [
    [0,[[62,101],[82,112],[62,122],[41,112]]],
    [.1875,[[62,101],[82,112],[62,122],[41,112]]],
    [.5,[[62,102],[83,112],[62,123],[42,112]]],
    [.59375,[[62,102],[83,112],[62,123],[42,112]]],
  ]){
    const {s}=fixture();s.box=[40+fraction,100+fraction,84+fraction,124+fraction];s.thumbBox=[42+fraction,102+fraction,62+fraction,122+fraction];
    const points=ghostSwitchPoints(s);assert.deepEqual(points.edges,expected,'exact snapped native geometry at fraction '+fraction);
    const [l,t,r,b]=s.box,x=Math.floor((l+r)/2),y=Math.floor((t+b)/2),[L,T,R,B]=s.box.map(Math.round);
    const outer=[[x,T],[R-1,y],[x,B-1],[L,y]],beyond=[[x,T+2],[R-3,y],[x,B-3],[L+2,y]];
    for(const [i,p] of points.edges.entries()){assert.notDeepEqual(p,outer[i],'no outer antialiased cell');assert.notDeepEqual(p,beyond[i],'no cell beyond 2px rim');}
    const {edges,focus,gap,...unchanged}=points,[pl,pt,pr,pb]=s.thumbBox;
    // Preserve every probe group other than the separately tested rim,
    // focus and gap cardinal cells; the physical oracle stays unchanged.
    const expectedOther={thumb:[[Math.floor((pl+pr)/2),Math.floor((pt+pb)/2)]],track:[[Math.floor((pr+r)/2),y]],
      trackBacking:[[Math.floor((pr+r)/2),Math.floor(t)-7]],outside:[[x,Math.floor(t)-7],[Math.ceil(r)+7,y],[x,Math.ceil(b)+7],[Math.floor(l)-7,y]],
      corners:[[Math.floor(l)+1,Math.floor(t)+1],[Math.ceil(r)-2,Math.floor(t)+1],[Math.ceil(r)-2,Math.ceil(b)-2],[Math.floor(l)+1,Math.ceil(b)-2]],
      cornerBacking:[[Math.floor(l)-2,Math.floor(t)+1],[Math.ceil(r)+1,Math.floor(t)+1],[Math.ceil(r)+1,Math.ceil(b)-2],[Math.floor(l)-2,Math.ceil(b)-2]]};
    assert.deepEqual(unchanged,expectedOther,'all non-rim/focus/gap groups preserved');
  }
});

test('Ghost measured original rim depth accepts its true inner cell but rejects outer/inside alternatives with the unchanged physical role criterion',()=>{
  // Exact cardinal/depth pixels from original PNG diagnostic run
  // 53253040074/job164914498345, native box as recorded. Other fixture groups
  // are synthetic controls; this is not represented as a new browser capture.
  const actual={"box":[621.1875,494,665.1875,518],"thumbBox":[623.1875,496,643.1875,516],"expectedEdge":[148,163,184,255],"original":[{"edge":{"point":[643,495],"rgba":[148,163,184,255]},"outside":{"point":[643,487],"rgba":[28,28,34,255]}},{"edge":{"point":[664,506],"rgba":[142,156,176,255]},"outside":{"point":[673,506],"rgba":[28,28,34,255]}},{"edge":{"point":[643,516],"rgba":[148,163,184,255]},"outside":{"point":[643,525],"rgba":[28,28,34,255]}},{"edge":{"point":[622,506],"rgba":[148,163,184,255]},"outside":{"point":[614,506],"rgba":[28,28,34,255]}}],"pixels":[["643,495",[148,163,184,255]],["664,506",[142,156,176,255]],["643,516",[148,163,184,255]],["622,506",[148,163,184,255]],["643,487",[28,28,34,255]],["673,506",[28,28,34,255]],["643,525",[28,28,34,255]],["614,506",[28,28,34,255]],["643,492",[26,38,47,255]],["643,493",[28,28,34,255]],["643,494",[148,163,184,255]],["643,496",[29,35,47,255]],["643,497",[29,35,47,255]],["643,498",[29,35,47,255]],["643,499",[29,35,47,255]],["667,506",[28,28,34,255]],["666,506",[28,28,34,255]],["665,506",[28,28,34,255]],["663,506",[148,163,184,255]],["662,506",[39,46,59,255]],["661,506",[29,35,47,255]],["660,506",[29,35,47,255]],["643,519",[28,28,34,255]],["643,518",[28,28,34,255]],["643,517",[148,163,184,255]],["643,515",[29,35,47,255]],["643,514",[29,35,47,255]],["643,513",[29,35,47,255]],["643,512",[28,40,53,255]],["619,506",[28,28,34,255]],["620,506",[28,28,34,255]],["621,506",[142,156,177,255]],["623,506",[208,215,223,255]],["624,506",[226,232,240,255]],["625,506",[226,232,240,255]],["626,506",[226,232,240,255]]]};
  const f=fixture({focused:false});f.s.box=actual.box;f.s.thumbBox=actual.thumbBox;
  const points=ghostSwitchPoints(f.s);assert.deepEqual(points.edges,[[643,495],[663,506],[643,516],[622,506]]);
  const map=new Map(actual.pixels);const read=point=>{const value=map.get(point.join(','));assert.ok(value,'measured same-original pixel');return value;};
  assert.deepEqual(points.outside,actual.original.map(p=>p.outside.point),'identical original outside coordinates');
  f.p.edges=points.edges.map(read);f.p.outside=points.outside.map(read);
  assert.ok(f.p.edges.every(p=>JSON.stringify(p)===JSON.stringify(actual.expectedEdge)));
  const measured=verifyGhostSwitchPaint(f.s,f.p,structuredClone(f.s),f.settings);
  assert.equal(measured.edgeContrast,6.613,'all four actual inner-role pairs preserve the exact original comparator');
  for(const coordinate of [[664,506],[662,506]]){
    const wrong=structuredClone(f.p);wrong.edges[1]=read(coordinate);
    assert.throws(()=>verifyGhostSwitchPaint(f.s,wrong,structuredClone(f.s),f.settings),/four actual physical capsule rim sides/);
  }
  // A qualifying pixel in a different neighbouring cell cannot repair or
  // substitute a wrong sampled candidate: no search or tolerance relaxation.
  const shifted=structuredClone(f.p);shifted.edges[1]=read([664,506]);
  assert.throws(()=>verifyGhostSwitchPaint(f.s,shifted,structuredClone(f.s),f.settings),/four actual physical capsule rim sides/);
});

test('Ghost original focus failure receipt preserves exact error, all four focus/gap/outside predicates and bounded same-PNG radial samples',async()=>{
  const {s,p,settings}=fixture({focused:true,fractional:true});
  const points=ghostSwitchPoints(s),broken=structuredClone(p);broken.focus[1]=broken.outside[1];broken.gap[3]=[40,40,46,255];
  let original;try{verifyGhostSwitchPaint(s,broken,structuredClone(s),settings);}catch(error){original=error;}
  assert.ok(original instanceof assert.AssertionError);
  assert.deepEqual([original.code,original.operator,original.actual,original.expected,original.message.split('\n')[0]],
    ['ERR_ASSERTION','==',false,true,'Ghost Switch default/1440/false actual independent outline role at all four sides and clear exterior gap']);
  assert.equal(typeof rimDiagnostic.rethrowGhostFocusFailure,'function','actual bounded failure-only focus diagnostic');
  const before=structuredClone({s,broken,points,settings}),calls=[],logs=[];
  const vectors=[[0,1],[-1,0],[0,-1],[1,0]],keys=['top','right','bottom','left'],offsets=[-5,-4,-3,-2,-1,0,1,2,3,4,5];
  const read=async groups=>{calls.push(structuredClone(groups));return Object.fromEntries(keys.map((side,i)=>[side,groups[side].map((_,j)=>[11+i,j,20,255])]));};
  await assert.rejects(rimDiagnostic.rethrowGhostFocusFailure(original,s,broken,points,settings,read,logs.push.bind(logs)),error=>error===original);
  assert.deepEqual({s,broken,points,settings},before,'no mutation to original capture state or pixels');
  assert.equal(calls.length,1,'one bounded additional read of supplied original PNG, no new screenshot');
  const exactGroups=Object.fromEntries(keys.map((side,i)=>[side,offsets.map(offset=>points.focus[i].map((n,j)=>n+offset*vectors[i][j]))]));
  assert.deepEqual(calls[0],exactGroups,'exact predetermined radial profile around each ORIGINAL focus cell');
  assert.equal(logs.length,1);const prefix='Ghost Switch focus failure original PNG ';assert.ok(logs[0].startsWith(prefix));
  const receipt=JSON.parse(logs[0].slice(prefix.length));
  assert.deepEqual([receipt.box,receipt.thumbBox,receipt.outline,receipt.focusInk,receipt.expectedFocus,receipt.native,receipt.form],
    [s.box,s.thumbBox,s.outline,s.focusInk,s.roles.edge,s.native,s.form]);
  assert.deepEqual(receipt.original.map(row=>row.qualified),[true,false,true,false]);
  assert.deepEqual([receipt.original[1].nearRole,receipt.original[1].gapContrast,receipt.original[1].outsideContrast,receipt.original[1].clearGap],[false,1,1,true]);
  assert.ok(receipt.original[3].nearRole&&receipt.original[3].gapContrast>=3&&receipt.original[3].outsideContrast>=3&&!receipt.original[3].clearGap);
  for(const [i,row] of receipt.original.entries()){
    assert.deepEqual([row.side,row.focus.point,row.focus.rgba,row.gap.point,row.gap.rgba,row.outside.point,row.outside.rgba,row.composed],
      [keys[i],points.focus[i],broken.focus[i],points.gap[i],broken.gap[i],points.outside[i],broken.outside[i],s.roles.edge]);
  }
  assert.equal(receipt.depthError,null);assert.equal(receipt.depth.length,4);
  for(const [i,row] of receipt.depth.entries()){
    assert.equal(row.side,keys[i]);assert.deepEqual(row.samples.map(x=>x.offset),offsets);
    assert.deepEqual(row.samples.map(x=>x.point),exactGroups[keys[i]]);
    assert.deepEqual(row.samples.map(x=>x.rgba),exactGroups[keys[i]].map((_,j)=>[11+i,j,20,255]));
  }
});

test('Ghost focus receipt retains forced Highlight source-over and never changes original throw when unrelated or unavailable',async()=>{
  const {s,p,settings}=fixture({focused:true,width:320,reduced:true,forced:true,variant:'inverse'}),points=ghostSwitchPoints(s),broken=structuredClone(p);
  broken.focus[0]=[5,0,72,255];
  let original;try{verifyGhostSwitchPaint(s,broken,structuredClone(s),settings);}catch(error){original=error;}
  assert.ok(original);assert.equal(typeof rimDiagnostic.rethrowGhostFocusFailure,'function');
  let reads=0,writes=0;const read=async()=>{reads++;throw Error('original focus depth decoder unavailable');},log=()=>{writes++;};
  for(const error of [Error(original.message),new assert.AssertionError({message:original.message,actual:false,expected:true,operator:'==='}),
    new assert.AssertionError({message:'some other native focus error',actual:false,expected:true,operator:'=='})]){
    await assert.rejects(rimDiagnostic.rethrowGhostFocusFailure(error,s,broken,points,settings,read,log),e=>e===error);
  }
  await assert.rejects(rimDiagnostic.rethrowGhostFocusFailure(original,s,broken,points,{...settings,focused:false},read,log),e=>e===original);
  assert.deepEqual([reads,writes],[0,0],'no unrelated/non-focus diagnostic work');
  const logs=[];await assert.rejects(rimDiagnostic.rethrowGhostFocusFailure(original,s,broken,points,settings,read,logs.push.bind(logs)),e=>e===original);
  assert.equal(reads,1);const prefix='Ghost Switch focus failure original PNG ',receipt=JSON.parse(logs[0].slice(prefix.length));
  assert.deepEqual(receipt.expectedFocus,s.system.Highlight);assert.deepEqual(receipt.original[0].composed,over(s.system.Highlight,white));
  assert.equal(receipt.original[0].nearRole,false);assert.equal(receipt.original[0].qualified,false);
  assert.deepEqual(receipt.original.slice(1).map(row=>row.qualified),[true,true,true]);
  assert.equal(receipt.depth,null);assert.match(receipt.depthError,/focus depth decoder unavailable/);
  await assert.rejects(rimDiagnostic.rethrowGhostFocusFailure(original,s,broken,points,settings,read,()=>{throw Error('logger error');}),e=>e===original);
  assert.equal(reads,2);
  const out=structuredClone(points);out.focus[1]=[s.width-1,50];
  const bounded=[];await assert.rejects(rimDiagnostic.rethrowGhostFocusFailure(original,s,broken,out,settings,read,bounded.push.bind(bounded)),e=>e===original);
  assert.equal(reads,2,'out-of-viewport radial group is never decoded');assert.match(JSON.parse(bounded[0].slice(prefix.length)).depthError,/outside original viewport/);
  const malformed=async groups=>Object.fromEntries(Object.keys(groups).map(side=>[side,[[20,20,20,255]]]));
  const incomplete=[];await assert.rejects(rimDiagnostic.rethrowGhostFocusFailure(original,s,broken,points,settings,malformed,incomplete.push.bind(incomplete)),e=>e===original);
  assert.match(JSON.parse(incomplete[0].slice(prefix.length)).depthError,/incomplete original PNG/);
});

test('Ghost native 2px outline/2px gap use the predetermined nearest snapped inner cells, not outer AA or beyond-role pixels',()=>{
  for(const [fraction,expectedFocus,expectedGap] of [
    [0,[[62,97],[86,112],[62,126],[37,112]],[[62,99],[84,112],[62,124],[39,112]]],
    [.1875,[[62,97],[86,112],[62,126],[37,112]],[[62,99],[84,112],[62,124],[39,112]]],
    [.5,[[62,98],[87,112],[62,127],[38,112]],[[62,100],[85,112],[62,125],[40,112]]],
    [.59375,[[62,98],[87,112],[62,127],[38,112]],[[62,100],[85,112],[62,125],[40,112]]],
  ]){
    const {s}=fixture();s.box=[40+fraction,100+fraction,84+fraction,124+fraction];s.thumbBox=[42+fraction,102+fraction,62+fraction,122+fraction];
    const points=ghostSwitchPoints(s);assert.deepEqual(points.focus,expectedFocus,'predefined actual native inner outline geometry at '+fraction);
    assert.deepEqual(points.gap,expectedGap,'predefined actual native inner gap geometry at '+fraction);
    const [l,t,r,b]=s.box,x=Math.floor((l+r)/2),y=Math.floor((t+b)/2),[L,T,R,B]=s.box.map(Math.round);
    const focusOuter=[[x,T-4],[R+3,y],[x,B+3],[L-4,y]],focusBeyond=[[x,T-5],[R+4,y],[x,B+4],[L-5,y]],
      gapOuter=[[x,T-2],[R+1,y],[x,B+1],[L-2,y]],gapBeyond=[[x,T],[R-1,y],[x,B-1],[L,y]];
    for(const [i,p] of points.focus.entries()){
      assert.notDeepEqual(p,focusOuter[i],'never choose the outer outline cell');assert.notDeepEqual(p,focusBeyond[i],'never choose exterior beyond outline');
      assert.notDeepEqual(points.gap[i],gapOuter[i],'never choose outer gap cell');assert.notDeepEqual(points.gap[i],gapBeyond[i],'never choose native rim as gap');
    }
    assert.deepEqual(points.edges,[[x,T+1],[R-2,y],[x,B-2],[L+1,y]],'previous corrected native rim stays exact');
    assert.deepEqual(points.outside,[[x,Math.floor(t)-7],[Math.ceil(r)+7,y],[x,Math.ceil(b)+7],[Math.floor(l)-7,y]],'all previous exterior coordinates stay exact');
  }
});

test('Ghost measured original focus depth accepts exact inner ring and quiet gap cells but rejects either old outer cell independently',()=>{
  // Exact original cardinal/depth pixels from 53256976799/job164927010747.
  // Other fixture groups are synthetic controls, not a new browser capture.
  const actual={"box":[621.1875,494,665.1875,518],"thumbBox":[623.1875,496,643.1875,516],"expectedFocus":[148,163,184,255],"original":[{"focus":{"point":[643,491],"rgba":[148,163,184,255]},"gap":{"point":[643,493],"rgba":[28,28,34,255]},"outside":{"point":[643,487],"rgba":[28,28,34,255]}},{"focus":{"point":[668,506],"rgba":[142,156,177,255]},"gap":{"point":[666,506],"rgba":[33,34,41,255]},"outside":{"point":[673,506],"rgba":[28,28,34,255]}},{"focus":{"point":[643,520],"rgba":[148,163,184,255]},"gap":{"point":[643,518],"rgba":[28,28,34,255]},"outside":{"point":[643,525],"rgba":[28,28,34,255]}},{"focus":{"point":[618,506],"rgba":[148,163,184,255]},"gap":{"point":[620,506],"rgba":[28,28,34,255]},"outside":{"point":[614,506],"rgba":[28,28,34,255]}}],"pixels":[["643,491",[148,163,184,255]],["643,493",[28,28,34,255]],["643,487",[28,28,34,255]],["668,506",[142,156,177,255]],["666,506",[33,34,41,255]],["673,506",[28,28,34,255]],["643,520",[148,163,184,255]],["643,518",[28,28,34,255]],["643,525",[28,28,34,255]],["618,506",[148,163,184,255]],["620,506",[28,28,34,255]],["614,506",[28,28,34,255]],["643,486",[28,28,34,255]],["643,488",[28,28,34,255]],["643,489",[28,28,34,255]],["643,490",[148,163,184,255]],["643,492",[26,38,47,255]],["643,494",[148,163,184,255]],["643,495",[148,163,184,255]],["643,496",[29,35,47,255]],["672,506",[28,28,34,255]],["671,506",[28,28,34,255]],["670,506",[28,28,34,255]],["669,506",[26,38,47,255]],["667,506",[148,163,184,255]],["665,506",[28,28,34,255]],["664,506",[142,156,176,255]],["663,506",[148,163,184,255]],["643,524",[28,28,34,255]],["643,523",[28,28,34,255]],["643,522",[28,28,34,255]],["643,521",[148,163,184,255]],["643,519",[28,28,34,255]],["643,517",[148,163,184,255]],["643,516",[148,163,184,255]],["643,515",[29,35,47,255]],["613,506",[28,28,34,255]],["615,506",[28,28,34,255]],["616,506",[28,28,34,255]],["617,506",[142,156,177,255]],["619,506",[32,33,40,255]],["621,506",[142,156,177,255]],["622,506",[148,163,184,255]],["623,506",[208,215,223,255]]]};
  const f=fixture({focused:true});f.s.box=actual.box;f.s.thumbBox=actual.thumbBox;
  const points=ghostSwitchPoints(f.s);
  assert.deepEqual(points.focus,[[643,491],[667,506],[643,520],[618,506]]);
  assert.deepEqual(points.gap,[[643,493],[665,506],[643,518],[620,506]]);
  assert.deepEqual(points.outside,actual.original.map(p=>p.outside.point),'original exterior samples unchanged');
  const map=new Map(actual.pixels);const read=point=>{const pixel=map.get(point.join(','));assert.ok(pixel,'actual same-original focus pixel');return pixel;};
  f.p.focus=points.focus.map(read);f.p.gap=points.gap.map(read);f.p.outside=points.outside.map(read);
  assert.ok(f.p.focus.every(p=>JSON.stringify(p)===JSON.stringify(actual.expectedFocus)));
  assert.deepEqual(f.p.gap,f.p.outside,'all four measured gap cells exactly quiet');
  const measured=verifyGhostSwitchPaint(f.s,f.p,structuredClone(f.s),f.settings);
  assert.equal(measured.focusContrast,6.613,'all four measured independent focus sides pass the unchanged exact role/contrast/quiet comparator');
  for(const [group,coordinate] of [
    ['focus',[668,506]],['focus',[669,506]],['focus',[665,506]],
    ['gap',[666,506]],['gap',[664,506]],['gap',[663,506]],
  ]){
    const wrong=structuredClone(f.p);wrong[group][1]=read(coordinate);
    assert.throws(()=>verifyGhostSwitchPaint(f.s,wrong,structuredClone(f.s),f.settings),/actual independent outline role at all four sides and clear exterior gap/);
  }
  const old=structuredClone(f.p);old.focus[1]=read(actual.original[1].focus.point);old.gap[1]=read(actual.original[1].gap.point);
  assert.throws(()=>verifyGhostSwitchPaint(f.s,old,structuredClone(f.s),f.settings),/actual independent outline role at all four sides and clear exterior gap/);
});

test('Ghost focus failure records only original physical coordinate native backing/hit-stack evidence and preserves the original error',async()=>{
 const {s,p:pixels,settings}=fixture({focused:true});const points=ghostSwitchPoints(s);
 const broken=structuredClone(pixels);broken.gap[1]=[40,40,46,255];
 let original;try{verifyGhostSwitchPaint(s,broken,structuredClone(s),settings);}catch(error){original=error;}
 assert.ok(original instanceof assert.AssertionError);
 const before=structuredClone({s,broken,points,settings}),logs=[],calls=[];
 const depth=async groups=>Object.fromEntries(Object.entries(groups).map(([k,v])=>[k,v.map(()=>[28,28,34,255])]));
 const exact={focus:points.focus,gap:points.gap,outside:points.outside};
 const make=groups=>({identity:{same:true},nodes:[{tag:'DIV',box:[0,0,300,200],backgroundImage:'linear-gradient(90deg, transparent, rgb(26,39,47))'}],
   hits:Object.fromEntries(Object.entries(groups).map(([k,v])=>[k,v.map(([x,y])=>({point:[x,y],hitAt:[x+.5,y+.5],top:0,stack:[0],truncated:false}))])),ancestors:[0],related:[0]});
 const read=async groups=>{calls.push(structuredClone(groups));return make(groups);};
 await assert.rejects(rimDiagnostic.rethrowGhostFocusFailure(original,s,broken,points,settings,depth,logs.push.bind(logs),read),e=>e===original);
 assert.deepEqual(calls,[exact],'only original focus, gap and outside cells are inspected once');
 assert.deepEqual({s,broken,points,settings},before,'original captured state and coordinates never mutated');
 const prefix="Ghost Switch focus failure original PNG ",receipt=JSON.parse(logs[0].slice(prefix.length));
 assert.deepEqual(receipt.layout,make(exact));assert.equal(receipt.layoutError,null);assert(receipt.original.some(row=>!row.clearGap));
 const logError=[];await assert.rejects(rimDiagnostic.rethrowGhostFocusFailure(original,s,broken,points,settings,depth,logError.push.bind(logError),async()=>{throw Error('passive backing unavailable');}),e=>e===original);
 const unavailable=JSON.parse(logError[0].slice(prefix.length));assert.equal(unavailable.layout,null);assert.match(unavailable.layoutError,/passive backing unavailable/);
 const wrong=structuredClone(exact);wrong.gap[0][0]++;
 const malformed=[];await assert.rejects(rimDiagnostic.rethrowGhostFocusFailure(original,s,broken,points,settings,depth,malformed.push.bind(malformed),async()=>make(wrong)),e=>e===original);
 assert.equal(JSON.parse(malformed[0].slice(prefix.length)).layout,null);assert.match(JSON.parse(malformed[0].slice(prefix.length)).layoutError,/original coordinate/);
 const changed=[];await assert.rejects(rimDiagnostic.rethrowGhostFocusFailure(original,s,broken,points,settings,depth,changed.push.bind(changed),async groups=>{groups.gap[0][0]++;return make(groups);}),e=>e===original);
 assert.equal(JSON.parse(changed[0].slice(prefix.length)).layout,null);assert.match(JSON.parse(changed[0].slice(prefix.length)).layoutError,/original coordinate/);
 assert.deepEqual({s,broken,points,settings},before,'even a faulty callback may not rewrite original acceptance coordinates');

 const invalid=structuredClone(points);invalid.outside[0]=[-1,0];const bounded=[];
 await assert.rejects(rimDiagnostic.rethrowGhostFocusFailure(original,s,broken,invalid,settings,depth,bounded.push.bind(bounded),read),e=>e===original);
 assert.equal(calls.length,1,'out-of-viewport layout points never read');assert.match(JSON.parse(bounded[0].slice(prefix.length)).layoutError,/outside original viewport/);
 const unrelated=new assert.AssertionError({message:'other native focus failure',actual:false,expected:true,operator:'=='});
 await assert.rejects(rimDiagnostic.rethrowGhostFocusFailure(unrelated,s,broken,points,settings,depth,()=>{throw Error('unexpected log');},read),e=>e===unrelated);
 assert.equal(calls.length,1,'no passive layout read for unrelated assertion');
 await assert.rejects(rimDiagnostic.rethrowGhostFocusFailure(original,s,broken,points,settings,depth,()=>{throw Error('logger fails');},read),e=>e===original);
 assert.equal(calls.length,2,'secondary logger failure never replaces original error');
});
