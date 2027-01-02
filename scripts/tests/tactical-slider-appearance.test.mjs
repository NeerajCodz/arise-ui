import assert from 'node:assert/strict';
import test from 'node:test';
import { tacticalSliderPoints, verifyTacticalSliderState, verifyTacticalSliderPaint, verifyTacticalArrow, verifyTacticalSingle, verifyTacticalSecondThumbTransition } from '../tactical-slider-browser.mjs';
import * as focusDiagnostic from '../tactical-slider-browser.mjs';

const white=[255,255,255,255],black=[0,0,0,255],highlight=[5,0,72,204],green=[0,255,170,255],pip=[0,204,136,255],dark=[28,28,34,255];
const over=(a,b)=>[...b.slice(0,3).map((n,i)=>Math.round((a[i]*a[3]+n*(255-a[3]))/255)),255];
const sizes=(corner,pip)=>[...Array.from({length:8},()=>[corner,corner]),...Array.from({length:4},()=>[pip,pip])];

function fixture({width=1440,values=[25,75],orientation='horizontal',direction='ltr',variant='default',focused=0,reduced=false,forced=false,fractional=false}={}){
  const inverse=variant==='inverse',vertical=orientation==='vertical',reverse=vertical||direction==='rtl';
  const base=inverse?[248,250,252,255]:[30,41,59,255],text=inverse?[15,23,42,255]:[226,232,240,255],pair=inverse?black:white,ring=inverse?[110,128,152,255]:[148,163,184,255];
  const r={base,surface:base,accent:inverse?base:[100,116,139,255],text,pair,ring,bracket:green,pip,quiet:[...base.slice(0,3),128]};
  const system={Canvas:white,ButtonFace:white,ButtonText:black,Highlight:highlight};
  const l=40+(fractional?.25:0),t=100+(fractional?.59375:0),length=vertical?128:200;
  const trackBox=vertical?[l,t,l+8,t+length]:[l,t,l+length,t+8];
  const start=reverse?1-values[1]/100:values[0]/100,end=reverse?1-values[0]/100:values[1]/100;
  const rangeBox=vertical?[l,t+length*start,l+8,t+length*end]:[l+length*start,t,l+length*end,t+8];
  const track={box:trackBox,background:forced?white:r.quiet,bracket:inverse?text:green,pip:inverse?text:pip,sizes:sizes(2,4),layers:12,
    outline:forced?['solid',1,-1]:['none',0,0],outlineInk:forced?black:text,border:Array.from({length:4},()=>[0,text]),radii:[0,0,0,0],adjust:'auto',transition:'all',pending:false,hit:true};
  const range={...track,box:rangeBox,background:forced?highlight:text,adjust:forced?'none':'auto'};
  const thumbs=values.map((value,i)=>{
    const position=10+(length-20)*(reverse?1-value/100:value/100);
    const box=vertical?[l-6,t+position-10,l+14,t+position+10]:[l+position-10,t-6,l+position+10,t+14];
    return {tag:'SPAN',role:'slider',label:i===0?'Minimum':'Maximum',min:'0',max:'100',value:String(value),orientation,tab:0,focus:i===focused,
      paint:{box,background:forced?white:base,bracket:inverse?pair:green,pip,sizes:sizes(4,0),layers:12,
        outline:i===focused?['solid',2,2]:['none',0,0],outlineInk:forced?highlight:ring,
        border:Array.from({length:4},()=>[forced?2:0,forced?black:text]),radii:[0,0,0,0],adjust:'auto',
        transition:reduced||forced?'none':'background-color, border-color',pending:false,hit:true}};
  });
  const s={sameRoot:true,sameParts:true,sameThumbs:true,sameFirst:true,sameInputs:true,priorDisconnected:false,rootLabel:'Tactical HUD range',native:['SPAN','SPAN',orientation,direction],variant,mode:['true','button'],controls:[direction,inverse?'inverse':'gallery'],
    thumbs,inputs:values.map(v=>['INPUT','hud-range[]',String(v),true,'none']),data:values.map(v=>['hud-range[]',String(v)]),peers:22,width,height:900,dpr:1,page:width,forced,reduced,track,range,
    rootBox:trackBox,roles:r,system,events:[]};
  const settings={width,values,orientation,direction,variant,focused,reduced,forced},points=tacticalSliderPoints(s),back=forced?white:dark,quiet=over(track.background,back);
  const fill=(k,c)=>points[k].map(()=>[...c]);
  const pixels={quiet:fill('quiet',quiet),backing:fill('backing',back),range:fill('range',over(range.background,quiet)),pips:fill('pips',track.pip),guards:fill('guards',quiet)};
  for(let i=0;i<8;i++)pixels['trackArm'+i]=fill('trackArm'+i,track.bracket);
  for(let i=0;i<4;i++)pixels['trackEdge'+i]=fill('trackEdge'+i,forced?black:quiet);
  for(const [i,t] of thumbs.entries()){
    pixels['thumbFill'+i]=fill('thumbFill'+i,t.paint.background);
    pixels['thumbMids'+i]=fill('thumbMids'+i,forced?black:t.paint.background);
    pixels['thumbArms'+i]=fill('thumbArms'+i,t.paint.bracket);
    if(t.focus){pixels.focus=fill('focus',over(t.paint.outlineInk,back));pixels.gap=fill('gap',back);pixels.outside=fill('outside',back);}
  }
  return {s,settings,pixels};
}

test('Tactical native two-thumb receipt preserves actual range geometry, RTL, vertical, original brackets and forced roles',()=>{
  for(const options of [{},{values:[30,75]},{width:320,variant:'inverse',direction:'rtl',values:[30,75],reduced:true,fractional:true},
    {width:320,orientation:'vertical',variant:'inverse',reduced:true},{width:320,orientation:'vertical',variant:'inverse',reduced:true,forced:true,values:[30,75]}]){
    const {s,settings,pixels}=fixture(options);const measured=verifyTacticalSliderPaint(s,pixels,structuredClone(s),settings);
    assert.ok(measured.rangeContrast>=3&&measured.markContrast>=3&&measured.focusContrast>=3);
    if(settings.forced)assert.ok(Math.abs(measured.focusContrast-11.31)<.001);
  }
  const {s,settings,pixels}=fixture({width:320,variant:'inverse',direction:'rtl',reduced:true});
  for(const mutate of [
    n=>{n.sameThumbs=false;},n=>{n.sameInputs=false;},n=>{n.native[3]='ltr';},n=>{n.peers=21;},n=>{n.inputs[1][2]='25';},n=>{n.data=[];},
    n=>{n.range.box[2]-=20;},n=>{n.thumbs[0].paint.box[0]-=10;},n=>{n.thumbs[0].role='button';},n=>{n.thumbs[0].focus=false;},
    n=>{n.track.sizes[0]=[15,15];},n=>{n.thumbs[0].paint.sizes[8]=[4,4];},n=>{n.track.bracket=green;},n=>{n.range.background=n.roles.accent;},
    n=>{n.thumbs[0].paint.bracket=green;},n=>{n.thumbs[0].paint.outline=['none',2,2];},n=>{n.thumbs[0].paint.transition='all';},
  ]){const damaged=structuredClone(s);mutate(damaged);assert.throws(()=>verifyTacticalSliderState(damaged,settings),{code:'ERR_ASSERTION'});}
  for(const mutate of [
    p=>{p.range[0]=p.quiet[0];},p=>{p.trackArm0=p.trackArm0.map(()=>p.quiet[0]);},p=>{p.pips[0]=p.quiet[0];},
    p=>{p.guards[1]=s.track.bracket;},p=>{p.thumbArms0[1]=p.thumbFill0[0];},p=>{p.thumbMids1[1]=s.thumbs[1].paint.bracket;},
    p=>{p.focus[0]=p.gap[0];},p=>{p.gap[1]=p.focus[1];},p=>{p.thumbArms0.pop();},
  ]){const damaged=structuredClone(pixels);mutate(damaged);assert.throws(()=>verifyTacticalSliderPaint(s,damaged,structuredClone(s),settings),{code:'ERR_ASSERTION'});}
  const late=structuredClone(s);late.sameRoot=false;assert.throws(()=>verifyTacticalSliderPaint(s,pixels,late,settings),/same full native/);
  const f=fixture({width:320,variant:'inverse',orientation:'vertical',reduced:true,forced:true});const missing=structuredClone(f.pixels);
  missing.trackEdge2=missing.trackEdge2.map(()=>white);assert.throws(()=>verifyTacticalSliderPaint(f.s,missing,structuredClone(f.s),f.settings),/forced rail edge/);
  const wrong=structuredClone(f.pixels);wrong.focus[1]=[5,0,72,255];assert.throws(()=>verifyTacticalSliderPaint(f.s,wrong,structuredClone(f.s),f.settings),/independent focused native/);
});

test('Tactical native keyboard receipt rejects fabricated events, wrong indexed value and replaced form fields',()=>{
 const before=fixture().s,after=fixture({values:[30,75]}).s;after.events=[['keydown','ArrowRight',true,0]];
 verifyTacticalArrow(before,after,'ArrowRight',0,[30,75]);
 for(const mutate of [s=>{s.events[0][2]=false;},s=>{s.events[0][3]=1;},s=>{s.thumbs[0].value='25';},s=>{s.data=[];},s=>{s.sameInputs=false;}]){
  const bad=structuredClone(after);mutate(bad);assert.throws(()=>verifyTacticalArrow(before,bad,'ArrowRight',0,[30,75]),{code:'ERR_ASSERTION'});
 }
});

test('Tactical original single native form and independent second-thumb Tab/step/restoration must retain actual role, identity and form values',()=>{
 const single=fixture().s;single.mode=['false','button'];single.peers=21;
 single.thumbs=[{...single.thumbs[0],label:null,value:'50',focus:false}];
 single.inputs=[['INPUT','hud-range','50',true,'none']];single.data=[['hud-range','50']];
 verifyTacticalSingle(single);
 for(const mutate of [
   s=>{s.sameInputs=false;},s=>{s.peers=22;},s=>{s.rootLabel=null;},s=>{s.thumbs[0].role='button';},s=>{s.thumbs[0].value='25';},
   s=>{s.inputs[0][1]='hud-range[]';},s=>{s.inputs[0][3]=false;},s=>{s.data=[];},
 ]){const bad=structuredClone(single);mutate(bad);assert.throws(()=>verifyTacticalSingle(bad),{code:'ERR_ASSERTION'});}
 const before=fixture({values:[30,75]}).s,tabbed=fixture({values:[30,75],focused:1}).s,
   moved=fixture({values:[30,80],focused:1}).s,restored=fixture({values:[30,75],focused:1}).s;
 before.events=[['keydown','ArrowRight',true,0]];
 tabbed.events=[...before.events,['keydown','Tab',true,0]];
 moved.events=[...tabbed.events,['keydown','ArrowRight',true,1]];
 restored.events=[...moved.events,['keydown','ArrowLeft',true,1]];
 const stages=[before,tabbed,moved,restored];
 verifyTacticalSecondThumbTransition(...stages);
 for(const mutate of [
   s=>{s[1].events[1][2]=false;},s=>{s[1].events[1][3]=1;},s=>{s[1].thumbs[1].focus=false;},
   s=>{s[2].events[2][3]=0;},s=>{s[2].thumbs[1].value='75';},s=>{s[2].data[1][1]='75';},
   s=>{s[2].sameInputs=false;},s=>{s[3].events[3][1]='ArrowRight';},s=>{s[3].inputs[1][2]='80';},s=>{s[3].sameThumbs=false;},
 ]){const damaged=structuredClone(stages);mutate(damaged);assert.throws(()=>verifyTacticalSecondThumbTransition(...damaged),{code:'ERR_ASSERTION'});}
});

test('Tactical failure-only focus receipt preserves the exact original error, both perpendicular focus/gap/outside predicates and same-PNG depth',async()=>{
 const {s,settings,pixels}=fixture({fractional:true}),points=tacticalSliderPoints(s),broken=structuredClone(pixels);
 broken.focus[0]=broken.outside[0];broken.gap[1]=[40,40,46,255];
 let original;try{verifyTacticalSliderPaint(s,broken,structuredClone(s),settings);}catch(error){original=error;}
 assert.ok(original instanceof assert.AssertionError);
 assert.deepEqual([original.code,original.operator,original.actual,original.expected,original.message.split('\n')[0]],
   ['ERR_ASSERTION','==',false,true,'actual independent focused native thumb outline and quiet gap on both perpendicular sides']);
 assert.equal(typeof focusDiagnostic.rethrowTacticalFocusFailure,'function','actual failure-only focus diagnostic');
 const before=structuredClone({s,broken,points,settings}),calls=[],logs=[];
 const specs=[['top',[0,1]],['bottom',[0,-1]]],offsets=[-5,-4,-3,-2,-1,0,1,2,3,4,5];
 const read=async groups=>{calls.push(structuredClone(groups));return Object.fromEntries(specs.map(([side],i)=>[side,groups[side].map((_,j)=>[11+i,j,20,255])]));};
 await assert.rejects(focusDiagnostic.rethrowTacticalFocusFailure(original,s,broken,points,settings,read,logs.push.bind(logs)),error=>error===original);
 assert.deepEqual({s,broken,points,settings},before,'original capture inputs never mutated');
 assert.equal(calls.length,1,'only one additional bounded decode of supplied original PNG');
 const exactGroups=Object.fromEntries(specs.map(([side,direction],i)=>[side,offsets.map(offset=>points.focus[i].map((n,j)=>n+offset*direction[j]))]));
 assert.deepEqual(calls[0],exactGroups,'exact predetermined perpendicular cells at original focus samples');
 const prefix='Tactical Slider focus failure original PNG ';assert.equal(logs.length,1);assert.ok(logs[0].startsWith(prefix));
 const receipt=JSON.parse(logs[0].slice(prefix.length));
 assert.deepEqual([receipt.rootBox,receipt.track,receipt.range,receipt.thumbs,receipt.focusedIndex,receipt.role,receipt.native,receipt.inputs,receipt.data],
   [s.rootBox,s.track,s.range,s.thumbs,0,s.thumbs[0].paint.outlineInk,s.native,s.inputs,s.data]);
 assert.deepEqual(receipt.original.map(row=>row.qualified),[false,false]);
 assert.deepEqual([receipt.original[0].nearRole,receipt.original[0].gapContrast,receipt.original[0].outsideContrast,receipt.original[0].clearGap],[false,1,1,true]);
 assert.ok(receipt.original[1].nearRole&&receipt.original[1].gapContrast>=3&&receipt.original[1].outsideContrast>=3&&!receipt.original[1].clearGap);
 for(const [i,row] of receipt.original.entries()){
   assert.deepEqual([row.side,row.focus.point,row.focus.rgba,row.gap.point,row.gap.rgba,row.outside.point,row.outside.rgba,row.composed],
     [specs[i][0],points.focus[i],broken.focus[i],points.gap[i],broken.gap[i],points.outside[i],broken.outside[i],s.thumbs[0].paint.outlineInk]);
 }
 assert.equal(receipt.depthError,null);assert.equal(receipt.depth.length,2);
 for(const [i,row] of receipt.depth.entries()){
   assert.equal(row.side,specs[i][0]);assert.deepEqual(row.samples.map(x=>x.offset),offsets);
   assert.deepEqual(row.samples.map(x=>x.point),exactGroups[row.side]);
   assert.deepEqual(row.samples.map(x=>x.rgba),exactGroups[row.side].map((_,j)=>[11+i,j,20,255]));
 }
});

test('Tactical forced vertical second-thumb failure records exact source-over and bounded left/right rows; unavailable or unrelated diagnostic never replaces original throw',async()=>{
 const {s,settings,pixels}=fixture({width:320,variant:'inverse',orientation:'vertical',focused:1,reduced:true,forced:true,fractional:true});
 const points=tacticalSliderPoints(s),broken=structuredClone(pixels);broken.focus[0]=[5,0,72,255];
 let original;try{verifyTacticalSliderPaint(s,broken,structuredClone(s),settings);}catch(error){original=error;}
 assert.ok(original);assert.equal(typeof focusDiagnostic.rethrowTacticalFocusFailure,'function');
 let calls=0,writes=0;const read=async()=>{calls++;throw Error('original Tactical focus decoder unavailable');},log=()=>{writes++;};
 for(const error of [Error(original.message),new assert.AssertionError({message:original.message,actual:false,expected:true,operator:'==='}),
   new assert.AssertionError({message:'other native focus failure',actual:false,expected:true,operator:'=='})]){
   await assert.rejects(focusDiagnostic.rethrowTacticalFocusFailure(error,s,broken,points,settings,read,log),e=>e===error);
 }
 assert.deepEqual([calls,writes],[0,0],'no unrelated diagnostic work');
 const prefix='Tactical Slider focus failure original PNG ',logs=[];
 await assert.rejects(focusDiagnostic.rethrowTacticalFocusFailure(original,s,broken,points,settings,read,logs.push.bind(logs)),e=>e===original);
 assert.equal(calls,1);const receipt=JSON.parse(logs[0].slice(prefix.length));
 assert.deepEqual(receipt.role,s.system.Highlight);assert.equal(receipt.focusedIndex,1);
 assert.deepEqual(receipt.original.map(row=>row.side),['left','right']);
 assert.deepEqual(receipt.original[0].composed,over(s.system.Highlight,white));
 assert.equal(receipt.original[0].nearRole,false);assert.equal(receipt.original[0].qualified,false);assert.equal(receipt.original[1].qualified,true);
 assert.equal(receipt.depth,null);assert.match(receipt.depthError,/Tactical focus decoder unavailable/);
 const offsets=[-5,-4,-3,-2,-1,0,1,2,3,4,5],validReads=[];
 const valid=async groups=>{validReads.push(structuredClone(groups));return Object.fromEntries(Object.entries(groups).map(([k,rows])=>[k,rows.map(()=>white)]));};
 const validLogs=[];
 await assert.rejects(focusDiagnostic.rethrowTacticalFocusFailure(original,s,broken,points,settings,valid,validLogs.push.bind(validLogs)),e=>e===original);
 assert.deepEqual(validReads,[{left:offsets.map(n=>[points.focus[0][0]+n,points.focus[0][1]]),right:offsets.map(n=>[points.focus[1][0]-n,points.focus[1][1]])}]);
 const validReceipt=JSON.parse(validLogs[0].slice(prefix.length));
 assert.deepEqual(validReceipt.depth.map(row=>row.side),['left','right']);
 await assert.rejects(focusDiagnostic.rethrowTacticalFocusFailure(original,s,broken,points,settings,read,()=>{throw Error('logger failed');}),e=>e===original);
 assert.equal(calls,2);
 const outside=structuredClone(points);outside.focus[0]=[0,points.focus[0][1]];const bounded=[];
 await assert.rejects(focusDiagnostic.rethrowTacticalFocusFailure(original,s,broken,outside,settings,read,bounded.push.bind(bounded)),e=>e===original);
 assert.equal(calls,2,'out of viewport depth never read');assert.match(JSON.parse(bounded[0].slice(prefix.length)).depthError,/outside original viewport/);
 const malformed=async groups=>Object.fromEntries(Object.keys(groups).map(side=>[side,[[30,30,30,255]]]));
 const incomplete=[];await assert.rejects(focusDiagnostic.rethrowTacticalFocusFailure(original,s,broken,points,settings,malformed,incomplete.push.bind(incomplete)),e=>e===original);
 assert.match(JSON.parse(incomplete[0].slice(prefix.length)).depthError,/incomplete original Tactical Slider PNG/);
});

test('Tactical focus failure records only original physical coordinate native backing/hit-stack evidence and preserves the original error',async()=>{
 const {s,settings,pixels}=fixture({fractional:true});const points=tacticalSliderPoints(s);
 const broken=structuredClone(pixels);broken.gap[1]=[40,40,46,255];
 let original;try{verifyTacticalSliderPaint(s,broken,structuredClone(s),settings);}catch(error){original=error;}
 assert.ok(original instanceof assert.AssertionError);
 const before=structuredClone({s,broken,points,settings}),logs=[],calls=[];
 const depth=async groups=>Object.fromEntries(Object.entries(groups).map(([k,v])=>[k,v.map(()=>[28,28,34,255])]));
 const exact={focus:points.focus,gap:points.gap,outside:points.outside};
 const make=groups=>({identity:{same:true},nodes:[{tag:'DIV',box:[0,0,300,200],backgroundImage:'linear-gradient(90deg, transparent, rgb(26,39,47))'}],
   hits:Object.fromEntries(Object.entries(groups).map(([k,v])=>[k,v.map(([x,y])=>({point:[x,y],hitAt:[x+.5,y+.5],top:0,stack:[0],truncated:false}))])),ancestors:[0],related:[0]});
 const read=async groups=>{calls.push(structuredClone(groups));return make(groups);};
 await assert.rejects(focusDiagnostic.rethrowTacticalFocusFailure(original,s,broken,points,settings,depth,logs.push.bind(logs),read),e=>e===original);
 assert.deepEqual(calls,[exact],'only original focus, gap and outside cells are inspected once');
 assert.deepEqual({s,broken,points,settings},before,'original captured state and coordinates never mutated');
 const prefix="Tactical Slider focus failure original PNG ",receipt=JSON.parse(logs[0].slice(prefix.length));
 assert.deepEqual(receipt.layout,make(exact));assert.equal(receipt.layoutError,null);assert(receipt.original.some(row=>!row.clearGap));
 const logError=[];await assert.rejects(focusDiagnostic.rethrowTacticalFocusFailure(original,s,broken,points,settings,depth,logError.push.bind(logError),async()=>{throw Error('passive backing unavailable');}),e=>e===original);
 const unavailable=JSON.parse(logError[0].slice(prefix.length));assert.equal(unavailable.layout,null);assert.match(unavailable.layoutError,/passive backing unavailable/);
 const wrong=structuredClone(exact);wrong.gap[0][0]++;
 const malformed=[];await assert.rejects(focusDiagnostic.rethrowTacticalFocusFailure(original,s,broken,points,settings,depth,malformed.push.bind(malformed),async()=>make(wrong)),e=>e===original);
 assert.equal(JSON.parse(malformed[0].slice(prefix.length)).layout,null);assert.match(JSON.parse(malformed[0].slice(prefix.length)).layoutError,/original coordinate/);
 const changed=[];await assert.rejects(focusDiagnostic.rethrowTacticalFocusFailure(original,s,broken,points,settings,depth,changed.push.bind(changed),async groups=>{groups.gap[0][0]++;return make(groups);}),e=>e===original);
 assert.equal(JSON.parse(changed[0].slice(prefix.length)).layout,null);assert.match(JSON.parse(changed[0].slice(prefix.length)).layoutError,/original coordinate/);
 assert.deepEqual({s,broken,points,settings},before,'even a faulty callback may not rewrite original acceptance coordinates');

 const invalid=structuredClone(points);invalid.outside[0]=[-1,0];const bounded=[];
 await assert.rejects(focusDiagnostic.rethrowTacticalFocusFailure(original,s,broken,invalid,settings,depth,bounded.push.bind(bounded),read),e=>e===original);
 assert.equal(calls.length,1,'out-of-viewport layout points never read');assert.match(JSON.parse(bounded[0].slice(prefix.length)).layoutError,/outside original viewport/);
 const unrelated=new assert.AssertionError({message:'other native focus failure',actual:false,expected:true,operator:'=='});
 await assert.rejects(focusDiagnostic.rethrowTacticalFocusFailure(unrelated,s,broken,points,settings,depth,()=>{throw Error('unexpected log');},read),e=>e===unrelated);
 assert.equal(calls.length,1,'no passive layout read for unrelated assertion');
 await assert.rejects(focusDiagnostic.rethrowTacticalFocusFailure(original,s,broken,points,settings,depth,()=>{throw Error('logger fails');},read),e=>e===original);
 assert.equal(calls.length,2,'secondary logger failure never replaces original error');
});

test('Tactical gallery reserves the measured horizontal 20px thumb plus 2px outline and 2px offset before adjacent controls without moving any original paint point',()=>{
 assert.equal(typeof focusDiagnostic.verifyTacticalHorizontalClearance,'function');
 const f=fixture(),s=f.s;
 // Exact original mounted receipt: the 8px wrapper/root, both native thumbs,
 // and the next control row/Direction Select share the original viewport.
 s.rootBox=[756.5,502,1006.75,510];s.track.box=[...s.rootBox];s.range.box=[819.0625,502,944.1875,510];
 s.thumbs[0].paint.box=[814.0625,496,834.0625,516];s.thumbs[1].paint.box=[929.1875,496,949.1875,516];
 const old={same:true,controlsActual:true,wrapperClass:'w-full flex justify-center',display:'flex',alignItems:'normal',minHeight:0,
   wrapperBox:[756.5,502,1006.75,510],controlsBox:[756.5,518,1006.75,562]};
 s.clearance=old;
 const points=tacticalSliderPoints(s);
 assert.deepEqual(points.focus,[[824,493],[824,518]]);assert.deepEqual(points.gap,[[824,495],[824,516]]);
 assert.deepEqual(points.outside,[[824,490],[824,522]]);
 assert.throws(()=>focusDiagnostic.verifyTacticalHorizontalClearance(s),/gallery horizontal focus clearance/);
 assert(s.thumbs[0].paint.box[3]+4>old.controlsBox[1],'actual previous native outline overlapped control row');
 // The card centers its form. Increasing the centered first wrapper from
 // 8 to 28 shifts its top/bottom by 10, preserves the exact centered root
 // and thumb coordinates, and moves the next row down by 10 with gap 8.
 const proposed={...old,wrapperClass:'w-full flex min-h-7 items-center justify-center',alignItems:'center',minHeight:28,
   wrapperBox:[756.5,492,1006.75,520],controlsBox:[756.5,528,1006.75,572]};
 const fixed={...s,clearance:proposed};
 assert.doesNotThrow(()=>focusDiagnostic.verifyTacticalHorizontalClearance(fixed));
 assert.deepEqual(tacticalSliderPoints(fixed),points,'all original predeclared PNG coordinates unchanged by evidence');
 assert.equal(proposed.controlsBox[1]-proposed.wrapperBox[3],8);
 assert.equal(proposed.controlsBox[1]-points.outside[1][1],6,'predicted room beyond original exterior cell; mounted proof still required');
 for(const mutate of [
   x=>x.clearance.same=false,x=>x.clearance.controlsActual=false,x=>x.clearance.alignItems='normal',x=>x.clearance.minHeight=27,
   x=>x.clearance.wrapperBox[3]--,x=>x.clearance.controlsBox[1]--,x=>x.rootBox[1]++,x=>x.thumbs[1].paint.box[3]++,
   x=>x.clearance.wrapperClass='w-full flex justify-center',
 ]){const wrong=structuredClone(fixed);mutate(wrong);assert.throws(()=>focusDiagnostic.verifyTacticalHorizontalClearance(wrong),/gallery horizontal focus clearance/);}
});
test('Tactical gallery focus clearance validates fractional narrow horizontal cross-axis envelopes and keeps the authored vertical wrapper unchanged',()=>{
 const f=fixture({width:320,direction:'rtl',variant:'inverse',reduced:true,fractional:true}),s=f.s,[l,t,r,b]=s.rootBox;
 s.clearance={same:true,controlsActual:true,wrapperClass:'w-full flex min-h-7 items-center justify-center',display:'flex',alignItems:'center',minHeight:28,
   wrapperBox:[l,t-10,r,b+10],controlsBox:[l,b+18,r,b+98]};
 assert.doesNotThrow(()=>focusDiagnostic.verifyTacticalHorizontalClearance(s));
 const narrow=structuredClone(s);narrow.clearance.controlsBox[1]-=.25;
 assert.throws(()=>focusDiagnostic.verifyTacticalHorizontalClearance(narrow),/gallery horizontal focus clearance/);
 const vertical=fixture({width:320,orientation:'vertical',variant:'inverse',reduced:true}).s;
 vertical.clearance={same:true,controlsActual:true,wrapperClass:'w-full flex justify-center',display:'flex',alignItems:'normal',minHeight:0,
   wrapperBox:[0,100,280,228],controlsBox:[0,236,280,316]};
 assert.doesNotThrow(()=>focusDiagnostic.verifyTacticalHorizontalClearance(vertical));
 vertical.clearance.wrapperClass='w-full flex min-h-7 items-center justify-center';
 assert.throws(()=>focusDiagnostic.verifyTacticalHorizontalClearance(vertical),/gallery vertical wrapper unchanged/);
});
