import assert from 'node:assert/strict';
import test from 'node:test';
import {runInNewContext} from 'node:vm';
import {pillSliderPoints,verifyPillSliderState,verifyPillSliderPaint,reportPillFailure,setPillOutlineBacking} from '../pill-slider-browser.mjs';
import * as pillBrowser from '../pill-slider-browser.mjs';

const white=[255,255,255,255],black=[0,0,0,255],highlight=[5,0,72,204],composited=[55,51,109,255],back=[25,49,59,255];
function fixture({forced=false,vertical=false,rtl=false,variant='primary'}={}){
  const width=variant==='default'?1440:320,reduced=width===320;
  const tokens=variant==='default'?{empty:[30,41,59,255],accent:[100,116,139,255],surface:[30,41,59,255],paired:white,ring:[148,163,184,255]}:
    {empty:[6,182,212,255],accent:[6,182,212,255],surface:[6,182,212,255],paired:black,ring:[8,145,178,255]};
  const ink=forced?black:tokens.ring,empty=forced?white:tokens.empty,selected=forced?black:variant==='primary'?tokens.paired:tokens.accent,face=forced?white:variant==='primary'?tokens.paired:tokens.surface;
  const orientation=vertical?'vertical':'horizontal';
  const make=(box,bg,border,active=false)=>({tag:'SPAN',orientation,box,hit:true,background:bg,borders:Array(4).fill([border+'px','solid',ink]),radii:Array(4).fill(9999),active,focus:active,
    outline:active?['solid','2px','2px',forced?highlight:tokens.ring]:['none','0px','0px',ink],transition:reduced||forced?'none':'background-color, color',adjust:forced?'none':'auto',pending:false});
  const track=vertical?[201,200,209,328]:[100,300,300,308],range=vertical?[202,233,208,295]:[151,301,249,307],
    round=vertical?[[195,281,215,301],[195,227,215,247]]:rtl?[[235,294,255,314],[145,294,165,314]]:[[145,294,165,314],[235,294,255,314]];
  const s={same:true,viewport:[width,900,1,width],root:['SPAN','SPAN',orientation,rtl?'rtl':'ltr'],box:vertical?[189,200,221,328]:track,
    variant,rtl,rootAdjust:'auto',track:make(track,empty,1),range:make(range,selected,0),
    thumbs:round.map((b,i)=>({...make(b,face,2,i===0),native:['slider',i===0?'Minimum':'Maximum','0','100',orientation],value:[25,75][i]})),
    inputs:[['pill-range[]','25',true],['pill-range[]','75',true]],data:[['pill-range[]','25'],['pill-range[]','75']],roles:{ButtonFace:white,ButtonText:black,Highlight:highlight},tokens,events:[],forced,reduced};
  return [s,{width,variant,forced,reduced,vertical,rtl}];
}
function pixels(s,settings){
  const groups=pillSliderPoints(s,settings.vertical),ink=s.forced?black:s.tokens.ring,b=s.forced?white:back,focus=s.forced?composited:ink;
  return Object.fromEntries(Object.entries(groups).map(([k,coords])=>[k,k==='empty'?[s.track.background]:k==='selected'?[s.range.background]:k.startsWith('face')?[s.thumbs[0].background]:
    k.startsWith('focus')?[focus,focus,b,b,b,b,ink,ink]:
    coords.map((_,i)=>i===0?ink:b)]));
}

test('native Pill witness requires actual round track/arc pixels, paired range, two native focus pixels, and form-backed two thumbs',()=>{
  for(const options of [{variant:'default'},{rtl:true},{rtl:true,forced:true},{vertical:true}]){
    const [s,settings]=fixture(options),good=verifyPillSliderPaint(s,pixels(s,settings),settings);
    assert.ok(good.trackContrast>=3&&good.edgeContrast>=3&&good.focusContrast>=3);assert.equal(good.perimeter.length,8);
    if(options.forced)assert.ok(good.focusContrast>11.3);
  }
  const [s,settings]=fixture({rtl:true,forced:true});
  for(const corrupt of [
    t=>t.same=false,t=>t.rootAdjust='none',t=>t.root[1]='DIV',t=>t.root[3]='ltr',t=>t.data.pop(),t=>t.inputs[0][2]=false,
    t=>t.thumbs[1].native[1]='Minimum',t=>t.thumbs[0].value=26,t=>t.thumbs[0].active=false,t=>t.thumbs[0].focus=false,t=>t.thumbs[1].hit=false,t=>t.thumbs[0].pending=true,
    t=>t.track.radii[0]=0,t=>t.thumbs.pop(),t=>t.thumbs[1].radii[0]=0,t=>t.track.background=black,t=>t.range.background=white,
    t=>t.thumbs[0].outline[3]=black,t=>t.thumbs[0].transition='color',t=>t.track.adjust='auto',
  ]){
    const bad=structuredClone(s);corrupt(bad);
    assert.throws(()=>verifyPillSliderState(bad,settings));
  }
  for(const side of ['emptyLow','emptyHigh','selectedLow','selectedHigh','arc0','arc1','arc2','arc3']){
    const p=pixels(s,settings);p[side].fill(white);assert.throws(()=>verifyPillSliderPaint(s,p,settings),/physical continuous rail\/round arc/);
  }
  for(const change of [
    p=>p.selected[0]=white,p=>p.face0[0]=black,p=>p.face1[0]=black,p=>p.focus0[0]=white,p=>p.focus0[1]=white,p=>p.focus0[2]=black,p=>p.focus0[4]=black,p=>{p.focus0[6]=white;p.focus0[7]=white;},
    p=>p.arc0[0]=[255,0,255,255],p=>p.arc1[0][3]=0,
  ]){
    const p=structuredClone(pixels(s,settings));change(p);assert.throws(()=>verifyPillSliderPaint(s,p,settings));
  }
  const pointer=structuredClone(s);pointer.thumbs[0].focus=false;
  assert.ok(verifyPillSliderState(pointer,{...settings,pointer:true}));
  assert.throws(()=>verifyPillSliderPaint(pointer,pixels(pointer,settings),settings));
});

test('Pill round focus diagnostic reads only the original PNG and passive held hosts, and rethrows the same strict assertion',async()=>{
  const [s,settings]=fixture({variant:'default'}),groups=pillSliderPoints(s),px=structuredClone(pixels(s,settings));
  px.focus0[0]=white;
  let failure;
  try{verifyPillSliderPaint(s,px,settings);}catch(error){failure=error;}
  assert.equal(failure?.message,'two real consecutive native rounded focus pixels and measured clear backing');
  assert.deepEqual([failure.code,failure.actual,failure.expected,failure.operator],['ERR_ASSERTION',0,true,'==']);
  const data='original-png',after=structuredClone(s),reports=[],calls=[],writes=[];
  const readonly=value=>new Proxy(value,{set(_target,key){writes.push(key);throw Error('unexpected layout mutation');},
    deleteProperty(_target,key){writes.push(key);throw Error('unexpected layout mutation');}});
  const form=readonly({tagName:'FORM',parentElement:null,getBoundingClientRect:()=>({left:0,top:0,right:400,bottom:400})});
  const track=readonly({}),range=readonly({});
  const makeThumb=box=>readonly({tagName:'SPAN',parentElement:root,matches:selector=>selector===':focus-visible',
    getAnimations:()=>[],getBoundingClientRect:()=>({left:box[0],top:box[1],right:box[2],bottom:box[3]})});
  const parts=[];
  const root=readonly({tagName:'SPAN',parentElement:form,querySelectorAll:selector=>{assert.equal(selector,'[role="slider"]');return parts;},
    querySelector:selector=>selector==='[data-pill-slider-track]'?track:range,
    getBoundingClientRect:()=>({left:100,top:300,right:300,bottom:308})});
  parts.push(...s.thumbs.map(t=>makeThumb(t.box)));
  const ctx={window:readonly({__arisePillSlider:readonly({root,form,track,range,thumbs:parts})}),
    document:readonly({getElementById:id=>id==='pill-slider'?root:form,activeElement:parts[0]}),
    getComputedStyle:()=>readonly({outlineStyle:'solid',outlineWidth:'2px',outlineOffset:'2px',outlineColor:'rgb(148, 163, 184)'}),
    matchMedia:()=>readonly({matches:false}),innerWidth:settings.width,innerHeight:900,devicePixelRatio:1};
  const call=async(fn,...args)=>{
    calls.push([fn.name,...args]);
    if(fn.name==='readPillFocusFailureLayout')return runInNewContext('('+fn.toString()+')(...args)',{...ctx,args});
    assert.equal(fn.name,'pixelsFromPng');assert.equal(args[0],data);assert.deepEqual(args.slice(1,3),s.viewport.slice(0,2));
    const near=args[3].focus0;
    assert.equal(near.length,84);assert.ok(near.every(([x,y])=>Math.abs(x-groups.focus0[0][0])<=3&&y>=groups.focus0[4][1]-2&&y<=groups.focus0[7][1]+2));
    return {focus0:near.map(()=>back)};
  };
  const invoke=(error,overrides={})=>reportPillFailure(error,{settings,s,after,groups,px,data,call,report:line=>reports.push(line),...overrides});
  await assert.rejects(invoke(failure),error=>error===failure);
  assert.deepEqual(calls.map(c=>c[0]),['readPillFocusFailureLayout','pixelsFromPng']);assert.deepEqual(writes,[]);
  assert.equal(reports.length,2);
  const diag=JSON.parse(reports[1].slice('Pill Slider same-PNG rounded focus diagnostic '.length));
  assert.deepEqual(diag.before,diag.after);assert.equal(diag.layout.same,true);assert.equal(diag.layout.active,true);assert.equal(diag.layout.focus,true);
  assert.deepEqual(diag.original.focus0,{points:groups.focus0,pixels:px.focus0});assert.equal(diag.neighborPixels.focus0.length,84);
  for(const other of [Error(failure.message),Object.assign(Error(failure.message),{code:failure.code,actual:1,expected:true,operator:'=='}),
    Object.assign(Error('other failure'),{code:failure.code,actual:0,expected:true,operator:'=='})]){
    const n=calls.length;await assert.rejects(invoke(other),error=>error===other);assert.equal(calls.length,n);
  }
  const diagnosticFailure=Error('unavailable original PNG');
  await assert.rejects(invoke(failure,{call:async(fn,...args)=>{if(fn.name==='pixelsFromPng')throw diagnosticFailure;return call(fn,...args);}}),error=>error===failure);
  assert.match(reports.at(-1),/diagnostic unavailable Error: unavailable original PNG/);
  await assert.rejects(invoke(failure,{report:()=>{throw Error('logging denied');}}),error=>error===failure);
});


test('Pill failure-only outline backing lease uses same coordinates and requires exact original restoration',async()=>{
  const [s,settings]=fixture({variant:'default'}),groups=pillSliderPoints(s),px=structuredClone(pixels(s,settings));
  px.focus0[0]=white;
  let originalError;try{verifyPillSliderPaint(s,px,settings);}catch(error){originalError=error;}
  assert.equal(originalError?.message,'two real consecutive native rounded focus pixels and measured clear backing');
  const originalLayout={same:true,viewport:[settings.width,900,1],active:true,focus:true,forced:false,reduced:false,pending:false,
    chain:[{tag:'SPAN',box:s.thumbs[0].box.slice(),outline:['solid','2px','2px','rgb(148, 163, 184)'],radius:['999px','999px','999px','999px']}]};
  const make=(mode='good')=>{
    let hidden=false,paintCalls=[],captures=0,reported=[],layoutRead=0,decoded=[];
    const read=async()=>{
      const state=structuredClone(s);
      if(hidden)state.thumbs[0].outline[3]=[0,0,0,0];
      if(mode==='hidden-identity'&&hidden)state.same=false;
      if(mode==='hidden-geometry'&&hidden)state.thumbs[0].box[2]++;
      if(mode==='restored-identity'&&!hidden&&paintCalls.length===2)state.same=false;
      return state;
    };
    const call=async(fn,...args)=>{
      if(fn.name==='readPillFocusFailureLayout'){
        layoutRead++;const layout=structuredClone(originalLayout);
        if(hidden)layout.chain[0].outline[3]='rgba(0, 0, 0, 0)';
        if(mode==='hidden-layout'&&hidden)layout.chain[0].box[2]++;
        return layout;
      }
      assert.equal(fn.name,'pixelsFromPng');
      const [data,w,h,coords]=args;decoded.push(data);
      assert.deepEqual([w,h],s.viewport.slice(0,2));
      const result=Object.fromEntries(Object.entries(coords).map(([name,points])=>[name,points.map((_,i)=>data!=='A'&&name in px?structuredClone(px[name][i]):back.slice())]));
      if(data==='B')for(const name in result)if(name.startsWith('focus')||name.startsWith('nearby:focus'))result[name]=result[name].map(()=>back.slice());
      if(mode==='missing-backing'&&data==='B')result.focus0.pop();
      if(mode==='restore-pixel'&&data==='A-prime')result['nearby:focus0'][0]=white;
      return result;
    };
    const backing={read,settle:async()=>{},paint:async value=>{paintCalls.push(value);hidden=value;if(mode==='hide-fault'&&value)throw Error('hide failed');if(mode==='restore-fault'&&!value)throw Error('restore failed');},
      capture:async()=>{captures++;if(mode==='capture-fault'&&hidden)throw Error('capture failed');return hidden?'B':'A-prime';}};
    const invoke=(error,report=line=>reported.push(line))=>reportPillFailure(error,{settings,s,after:structuredClone(s),groups,px,data:'A',call,backing,report});
    return {invoke,status:()=>({hidden,paintCalls,captures,reported,decoded,layoutRead})};
  };
  const good=make();await assert.rejects(good.invoke(originalError),error=>error===originalError);
  const result=good.status();assert.deepEqual(result.paintCalls,[true,false]);assert.equal(result.hidden,false);assert.equal(result.captures,2);
  assert.deepEqual(result.decoded,['A','B','A-prime']);
  const prefix='Pill Slider same-coordinate outline backing diagnostic ';
  const line=result.reported.find(value=>value.startsWith(prefix));assert.ok(line);
  const receipt=JSON.parse(line.slice(prefix.length));
  assert.deepEqual(receipt.original,receipt.restored);assert.deepEqual(receipt.before,receipt.after);
  assert.deepEqual(receipt.original.focus0,px.focus0);assert.equal(receipt.original['nearby:focus0'].length,84);
  assert.ok(receipt.hiddenState.same&&receipt.hiddenState.thumbs[0].active&&receipt.hiddenState.thumbs[0].focus);
  assert.deepEqual(receipt.hiddenState.thumbs[0].outline.slice(0,3),s.thumbs[0].outline.slice(0,3));
  assert.deepEqual(receipt.backing.focus0,groups.focus0.map(()=>back));
  for(const mode of ['hidden-identity','hidden-geometry','hidden-layout','restored-identity','missing-backing','restore-pixel','hide-fault','capture-fault','restore-fault']){
    const bad=make(mode);await assert.rejects(bad.invoke(originalError),error=>error===originalError);
    const outcome=bad.status();assert.deepEqual(outcome.paintCalls,[true,false],mode);assert.equal(outcome.hidden,false,mode);
    assert.ok(!outcome.reported.some(value=>value.startsWith(prefix))&&outcome.reported.some(value=>value.includes('outline backing diagnostic unavailable')),mode);
  }
  const unrelated=make();const other=Error('other failure');await assert.rejects(unrelated.invoke(other),error=>error===other);
  assert.deepEqual(unrelated.status().paintCalls,[]);assert.equal(unrelated.status().captures,0);
  const logger=make();await assert.rejects(logger.invoke(originalError,()=>{throw Error('logging denied');}),error=>error===originalError);
  assert.equal(logger.status().captures,0);
});


test('Pill diagnostic visibility lease changes only held outline color and restores exact inline attribute',()=>{
  class NativeThumb {
    constructor(style){this.inline=style;this.isConnected=true;this.writes=[];this.style={setProperty:(name,value,priority)=>{
      this.writes.push([name,value,priority]);this.inline=(this.inline??'')+';outline-color:transparent!important';
    }};}
    getAttribute(name){assert.equal(name,'style');return this.inline;}
    setAttribute(name,value){assert.equal(name,'style');this.inline=value;}
    removeAttribute(name){assert.equal(name,'style');this.inline=null;}
    matches(selector){return selector===':focus-visible';}
  }
  const make=(inline,mode='good')=>{
    const thumb=new NativeThumb(inline),other=new NativeThumb(null),form={},track={},range={};
    const root={querySelectorAll:()=>[thumb,other],querySelector:selector=>selector==='[data-pill-slider-track]'?track:range};
    const held={root,form,track,range,thumbs:[thumb,other]};
    if(mode==='disconnected')thumb.isConnected=false;
    if(mode==='wrong-root')held.root={};
    if(mode==='wrong-thumb')held.thumbs[0]=other;
    const ctx={HTMLSpanElement:NativeThumb,window:{__arisePillSlider:held},
      document:{getElementById:id=>id==='pill-slider'?root:form,activeElement:mode==='wrong-focus'?other:thumb}};
    const lease=hidden=>runInNewContext('('+setPillOutlineBacking.toString()+')("pill-slider","pill-slider-form","__arisePillSlider",hidden)',{...ctx,hidden});
    return {lease,thumb,other,held};
  };
  for(const inline of [null,'transform:translateX(-10px);color:rgb(8,9,10)']){
    const f=make(inline);f.lease(true);
    assert.deepEqual(f.thumb.writes,[['outline-color','transparent','important']]);assert.deepEqual(f.other.writes,[]);
    assert.equal(f.held.outlineBacking.style,inline);assert.equal(f.held.outlineBacking.thumb,f.thumb);
    f.lease(false);assert.equal(f.thumb.inline,inline);assert.ok(!f.held.outlineBacking);
    f.lease(false);assert.equal(f.thumb.inline,inline);
  }
  for(const mode of ['disconnected','wrong-root','wrong-thumb','wrong-focus']){
    const f=make(null,mode);assert.throws(()=>f.lease(true),/actual original native focused Pill thumb unavailable/);
    assert.deepEqual(f.thumb.writes,[]);assert.deepEqual(f.other.writes,[]);
  }
});

// Exact original physical receipt from ordinary PR run 53235815757,
// job 164859438752: the A/B/A-prime lease retained all native state and
// every sampled restored pixel. Only the rounded focus is being qualified.
function actualFractionalPillReceipt(){
  const settings={"width":1440,"variant":"default"};
  const s={
    "same":true,
    "viewport":[1440,900,1,1425],
    "root":["SPAN","SPAN","horizontal","ltr"],
    "box":[80,540,330.25,548],
    "rootAdjust":"auto",
    "variant":"default",
    "rtl":false,
    "track":{"tag":"SPAN","orientation":"horizontal","box":[80,540,330.25,548],"hit":true,"background":[30,41,59,255],"borders":[["1px","solid",[148,163,184,255]],["1px","solid",[148,163,184,255]],["1px","solid",[148,163,184,255]],["1px","solid",[148,163,184,255]]],"radii":[33554400,33554400,33554400,33554400],"active":false,"focus":false,"outline":["none","3px","0px",[204,247,255,255]],"transition":"all","adjust":"auto","pending":false},
    "range":{"tag":"SPAN","orientation":"horizontal","box":[143.0625,541,267.1875,547],"hit":true,"background":[100,116,139,255],"borders":[["0px","solid",[204,247,255,255]],["0px","solid",[204,247,255,255]],["0px","solid",[204,247,255,255]],["0px","solid",[204,247,255,255]]],"radii":[0,0,0,0],"active":false,"focus":false,"outline":["none","3px","0px",[204,247,255,255]],"transition":"all","adjust":"auto","pending":false},
    "thumbs":[{"tag":"SPAN","orientation":"horizontal","box":[137.5625,534,157.5625,554],"hit":true,"background":[30,41,59,255],"borders":[["2px","solid",[148,163,184,255]],["2px","solid",[148,163,184,255]],["2px","solid",[148,163,184,255]],["2px","solid",[148,163,184,255]]],"radii":[33554400,33554400,33554400,33554400],"active":true,"focus":true,"outline":["solid","2px","2px",[148,163,184,255]],"transition":"color, background-color, border-color, outline-color, text-decoration-color, fill, stroke, --tw-gradient-from, --tw-gradient-via, --tw-gradient-to","adjust":"auto","pending":false,"native":["slider","Minimum","0","100","horizontal"],"value":25},{"tag":"SPAN","orientation":"horizontal","box":[252.6875,534,272.6875,554],"hit":true,"background":[30,41,59,255],"borders":[["2px","solid",[148,163,184,255]],["2px","solid",[148,163,184,255]],["2px","solid",[148,163,184,255]],["2px","solid",[148,163,184,255]]],"radii":[33554400,33554400,33554400,33554400],"active":false,"focus":false,"outline":["none","3px","0px",[204,247,255,255]],"transition":"color, background-color, border-color, outline-color, text-decoration-color, fill, stroke, --tw-gradient-from, --tw-gradient-via, --tw-gradient-to","adjust":"auto","pending":false,"native":["slider","Maximum","0","100","horizontal"],"value":75}],
    "inputs":[["pill-range[]","25",true],["pill-range[]","75",true]],
    "data":[["pill-range[]","25"],["pill-range[]","75"]],
    "roles":{"ButtonFace":[239,239,239,255],"ButtonText":[0,0,0,255],"Highlight":[0,65,198,204]},
    "tokens":{"empty":[30,41,59,255],"accent":[100,116,139,255],"surface":[30,41,59,255],"paired":[255,255,255,255],"ring":[148,163,184,255]},
    "events":[],
    "forced":false,
    "reduced":false
  };
  const groups=pillSliderPoints(s,false);
  const scan={...groups,'nearby:focus0':Array.from({length:12},(_,y)=>Array.from({length:7},(_,x)=>[144+x,526+y])).flat()};
  const original={
    "empty":[[30,41,59,255]],
    "selected":[[100,116,139,255]],
    "emptyLow":[[148,163,184,255],[28,28,34,255]],
    "emptyHigh":[[148,163,184,255],[26,39,47,255]],
    "selectedLow":[[148,163,184,255],[28,28,34,255]],
    "selectedHigh":[[148,163,184,255],[26,39,47,255]],
    "face0":[[30,41,59,255]],
    "face1":[[30,41,59,255]],
    "arc0":[[77,84,95,255],[143,158,178,255],[148,163,184,255],[146,161,181,255],[28,28,34,255]],
    "arc1":[[145,159,181,255],[54,66,84,255],[148,163,184,255],[146,161,181,255],[28,28,34,255]],
    "arc2":[[55,68,86,255],[143,159,179,255],[146,161,182,255],[148,163,184,255],[28,28,34,255]],
    "arc3":[[144,159,179,255],[79,92,107,255],[146,161,182,255],[148,163,184,255],[28,28,34,255]],
    "focus0":[[143,157,178,255],[148,163,184,255],[33,34,41,255],[28,28,34,255],[28,28,34,255],[28,28,34,255],[136,150,170,255],[148,163,184,255]],
    "nearby:focus0":[[18,18,22,255],[18,18,22,255],[18,18,22,255],[18,18,22,255],[18,18,22,255],[18,18,22,255],[18,18,22,255],[143,236,255,255],[143,236,255,255],[143,236,255,255],[143,236,255,255],[143,236,255,255],[143,236,255,255],[143,236,255,255],[28,28,34,255],[28,28,34,255],[28,28,34,255],[28,28,34,255],[26,38,47,255],[28,28,34,255],[28,28,34,255],[28,28,34,255],[28,28,34,255],[28,28,34,255],[28,28,34,255],[26,39,47,255],[28,28,34,255],[28,28,34,255],[91,106,121,255],[119,133,151,255],[131,146,166,255],[143,157,178,255],[143,158,178,255],[131,146,166,255],[119,133,151,255],[148,163,184,255],[148,163,184,255],[148,163,184,255],[148,163,184,255],[148,163,184,255],[148,163,184,255],[148,163,184,255],[100,109,125,255],[63,68,78,255],[46,49,57,255],[33,34,41,255],[31,44,53,255],[47,49,58,255],[63,68,78,255],[28,28,34,255],[28,28,34,255],[28,28,34,255],[28,28,34,255],[26,39,47,255],[28,28,34,255],[28,28,34,255],[65,69,80,255],[89,97,111,255],[113,123,139,255],[136,150,170,255],[136,151,171,255],[112,123,140,255],[89,97,110,255],[148,163,184,255],[148,163,184,255],[148,163,184,255],[148,163,184,255],[148,163,184,255],[148,163,184,255],[148,163,184,255],[121,135,156,255],[77,90,110,255],[59,70,90,255],[39,50,69,255],[39,50,69,255],[59,70,90,255],[78,91,110,255],[30,41,60,255],[30,41,59,255],[30,41,59,255],[30,41,59,255],[30,41,59,255],[30,41,59,255],[30,41,59,255]]
  };
  const backing=structuredClone(original);
  backing.focus0=[[26,39,47,255],[28,28,34,255],[28,28,34,255],[28,28,34,255],[28,28,34,255],[28,28,34,255],[136,150,170,255],[148,163,184,255]];
  backing['nearby:focus0']=[[18,18,22,255],[18,18,22,255],[18,18,22,255],[18,18,22,255],[18,18,22,255],[18,18,22,255],[18,18,22,255],[143,236,255,255],[143,236,255,255],[143,236,255,255],[143,236,255,255],[143,236,255,255],[143,236,255,255],[143,236,255,255],[28,28,34,255],[28,28,34,255],[28,28,34,255],[28,28,34,255],[26,38,47,255],[28,28,34,255],[28,28,34,255],[28,28,34,255],[28,28,34,255],[28,28,34,255],[28,28,34,255],[26,39,47,255],[28,28,34,255],[28,28,34,255],[26,38,47,255],[26,39,47,255],[26,38,47,255],[26,39,47,255],[24,48,59,255],[26,39,47,255],[26,38,47,255],[28,28,34,255],[28,28,34,255],[28,28,34,255],[28,28,34,255],[26,39,47,255],[28,28,34,255],[28,28,34,255],[28,28,34,255],[28,28,34,255],[28,28,34,255],[28,28,34,255],[26,38,47,255],[28,28,34,255],[28,28,34,255],[28,28,34,255],[28,28,34,255],[28,28,34,255],[28,28,34,255],[26,39,47,255],[28,28,34,255],[28,28,34,255],[65,69,80,255],[89,97,111,255],[113,123,139,255],[136,150,170,255],[136,151,171,255],[112,123,140,255],[89,97,110,255],[148,163,184,255],[148,163,184,255],[148,163,184,255],[148,163,184,255],[148,163,184,255],[148,163,184,255],[148,163,184,255],[121,135,156,255],[77,90,110,255],[59,70,90,255],[39,50,69,255],[39,50,69,255],[59,70,90,255],[78,91,110,255],[30,41,60,255],[30,41,59,255],[30,41,59,255],[30,41,59,255],[30,41,59,255],[30,41,59,255],[30,41,59,255]];
  const layout={...{"same":true,"viewport":[1440,900,1],"active":true,"focus":true,"forced":false,"reduced":false,"pending":false},chain:[
    {"tag":"SPAN","box":[137.5625,534,157.5625,554],"background":"rgb(30, 41, 59)","backgroundImage":"none","outline":["solid","2px","2px","rgb(148, 163, 184)"],"radius":["3.35544e+07px","3.35544e+07px","3.35544e+07px","3.35544e+07px"],"shadow":"none","filter":"none","backdropFilter":"none","opacity":"1","transform":"none","overflow":["visible","visible"],"clip":"none","blend":"normal","isolation":"auto","transition":"color, background-color, border-color, outline-color, text-decoration-color, fill, stroke, --tw-gradient-from, --tw-gradient-via, --tw-gradient-to","adjust":"auto"},
    {"tag":"SPAN","box":[137.5625,534,157.5625,554],"background":"rgba(0, 0, 0, 0)","backgroundImage":"none","outline":["none","3px","0px","rgb(204, 247, 255)"],"radius":["0px","0px","0px","0px"],"shadow":"none","filter":"none","backdropFilter":"none","opacity":"1","transform":"matrix(1, 0, 0, 1, -10, 0)","overflow":["visible","visible"],"clip":"none","blend":"normal","isolation":"auto","transition":"all","adjust":"auto"},
    {"tag":"SPAN","box":[80,540,330.25,548],"background":"rgba(0, 0, 0, 0)","backgroundImage":"none","outline":["none","3px","0px","rgb(204, 247, 255)"],"radius":["0px","0px","0px","0px"],"shadow":"none","filter":"none","backdropFilter":"none","opacity":"1","transform":"none","overflow":["visible","visible"],"clip":"none","blend":"normal","isolation":"auto","transition":"all","adjust":"auto"},
    {"tag":"FORM","box":[80,484,330.25,576],"background":"rgba(0, 0, 0, 0)","backgroundImage":"none","outline":["none","3px","0px","rgb(204, 247, 255)"],"radius":["0px","0px","0px","0px"],"shadow":"none","filter":"none","backdropFilter":"none","opacity":"1","transform":"none","overflow":["visible","visible"],"clip":"none","blend":"normal","isolation":"auto","transition":"all","adjust":"auto"},
    {"tag":"DIV","box":[80,484,330.25,576],"background":"rgba(0, 0, 0, 0)","backgroundImage":"none","outline":["none","3px","0px","rgb(204, 247, 255)"],"radius":["0px","0px","0px","0px"],"shadow":"none","filter":"none","backdropFilter":"none","opacity":"1","transform":"none","overflow":["visible","visible"],"clip":"none","blend":"normal","isolation":"auto","transition":"all","adjust":"auto"},
    {"tag":"DIV","box":[80,484,330.25,576],"background":"rgba(0, 0, 0, 0)","backgroundImage":"none","outline":["none","3px","0px","rgb(204, 247, 255)"],"radius":["0px","0px","0px","0px"],"shadow":"none","filter":"none","backdropFilter":"none","opacity":"1","transform":"none","overflow":["visible","visible"],"clip":"none","blend":"normal","isolation":"auto","transition":"all","adjust":"auto"},
    {"tag":"DIV","box":[80,484,330.25,576],"background":"rgba(0, 0, 0, 0)","backgroundImage":"none","outline":["none","3px","0px","rgb(204, 247, 255)"],"radius":["0px","0px","0px","0px"],"shadow":"none","filter":"none","backdropFilter":"none","opacity":"1","transform":"none","overflow":["visible","visible"],"clip":"none","blend":"normal","isolation":"auto","transition":"all","adjust":"auto"},
    {"tag":"DIV","box":[80,484,330.25,576],"background":"rgba(0, 0, 0, 0)","backgroundImage":"none","outline":["none","3px","0px","rgb(204, 247, 255)"],"radius":["0px","0px","0px","0px"],"shadow":"none","filter":"none","backdropFilter":"none","opacity":"1","transform":"none","overflow":["visible","visible"],"clip":"none","blend":"normal","isolation":"auto","transition":"all","adjust":"auto"},
    {"tag":"DIV","box":[48,430,362.25,630],"background":"rgba(0, 0, 0, 0)","backgroundImage":"none","outline":["none","3px","0px","rgb(204, 247, 255)"],"radius":["0px","0px","0px","0px"],"shadow":"none","filter":"none","backdropFilter":"none","opacity":"1","transform":"none","overflow":["hidden","hidden"],"clip":"none","blend":"normal","isolation":"auto","transition":"all","adjust":"auto"},
    {"tag":"DIV","box":[48,430,362.25,630],"background":"rgba(0, 0, 0, 0)","backgroundImage":"none","outline":["none","3px","0px","rgb(204, 247, 255)"],"radius":["0px","0px","0px","0px"],"shadow":"none","filter":"none","backdropFilter":"none","opacity":"1","transform":"none","overflow":["visible","visible"],"clip":"none","blend":"normal","isolation":"auto","transition":"all","adjust":"auto"},
    {"tag":"DIV","box":[48,390,362.25,630],"background":"rgba(0, 0, 0, 0)","backgroundImage":"none","outline":["none","3px","0px","rgb(204, 247, 255)"],"radius":["0px","0px","0px","0px"],"shadow":"none","filter":"none","backdropFilter":"none","opacity":"1","transform":"none","overflow":["visible","visible"],"clip":"none","blend":"normal","isolation":"auto","transition":"all","adjust":"auto"},
    {"tag":"DIV","box":[48,-666,1377,894],"background":"rgba(0, 0, 0, 0)","backgroundImage":"none","outline":["none","3px","0px","rgb(204, 247, 255)"],"radius":["0px","0px","0px","0px"],"shadow":"none","filter":"none","backdropFilter":"none","opacity":"1","transform":"none","overflow":["visible","visible"],"clip":"none","blend":"normal","isolation":"auto","transition":"all","adjust":"auto"}
  ]};
  const hiddenState=structuredClone(s);hiddenState.thumbs[0].outline[3]=[0,0,0,0];
  const hiddenLayout=structuredClone(layout);hiddenLayout.chain[0].outline[3]='rgba(0, 0, 0, 0)';
  const px=Object.fromEntries(Object.keys(groups).map(name=>[name,structuredClone(original[name])]));
  const receipt={settings,before:structuredClone(s),after:structuredClone(s),layout,hiddenState,hiddenLayout,groups:scan,original,backing,restored:structuredClone(original)};
  return {s,settings,groups,px,receipt};
}

test('Pill exact fractional curved native focus qualifies only the two original A pixels against actual same-position B',()=>{
  const f=actualFractionalPillReceipt();
  const original=structuredClone(f.px);
  assert.throws(()=>verifyPillSliderPaint(f.s,f.px,f.settings),/two real consecutive native rounded focus pixels and measured clear backing/);
  const result=verifyPillSliderPaint(f.s,f.px,f.settings,f.receipt);
  assert.ok(result.perimeter.length===8&&result.trackContrast>=3&&result.edgeContrast>=3&&result.focusContrast>=3);
  assert.deepEqual(result.actualFocus,[[[143,157,178,255],[148,163,184,255]]]);
  assert.ok(result.roundedCoverage.outer[0]>=.95&&result.roundedCoverage.outer[1]<1&&result.roundedCoverage.inner===1);
  assert.ok(result.roundedCoverage.firstGap[1]<.05&&result.roundedCoverage.secondGap===0);
  assert.deepEqual(result.roundedCoverage.backing,[[26,39,47,255],[28,28,34,255]]);
  assert.ok(Math.abs(result.focusContrast-5.5509840657)<1e-6);
  assert.deepEqual(f.px,original,'only original A pixels qualify; never substitute B or a neighbor');
});
test('Pill measured curved source-over rejects wrong geometry, role, backing, missing/displaced/low coverage paint and invalid lease',()=>{
  const pair=(f,i,color)=>{f.px.focus0[i]=color;f.receipt.original.focus0[i]=color;f.receipt.restored.focus0[i]=color;};
  const mutations=[
    f=>f.s.thumbs[0].radii[0]=9,
    f=>f.s.thumbs[0].box[2]++,
    f=>f.s.thumbs[0].outline[3]=white,
    f=>{f.s.thumbs[0].box[0]=138;f.s.thumbs[0].box[2]=158;},
    f=>f.receipt.backing.focus0[0]=white,
    f=>f.receipt.groups.focus0[0][0]++,
    f=>pair(f,0,f.receipt.backing.focus0[0]),
    f=>{const a=f.px.focus0[0],gap=f.px.focus0[2];pair(f,0,gap);pair(f,2,a);},
    f=>pair(f,0,[124,138,157,255]),
    f=>pair(f,0,[141,156,176,255]),
    f=>pair(f,0,[143,157,150,255]),
    f=>pair(f,1,[142,156,177,255]),
    f=>{pair(f,2,[148,163,184,255]);pair(f,3,[148,163,184,255]);},
    f=>pair(f,2,[46,48,56,255]),
    f=>pair(f,3,[29,29,35,255]),
    f=>f.receipt.backing.focus0[4]=white,
    f=>f.receipt.backing.focus0[6]=white,
    f=>f.receipt.backing.empty[0]=white,
    f=>f.receipt.original.focus0[0]=white,
    f=>f.receipt.restored['nearby:focus0'][0]=white,
    f=>f.receipt.hiddenState.thumbs[0].active=false,
    f=>f.receipt.hiddenState.thumbs[0].outline[3]=white,
    f=>f.receipt.hiddenLayout.chain[0].box[2]++,
    f=>f.receipt.hiddenLayout.chain[0].outline[3]='rgb(0, 0, 0)',
    f=>f.receipt.before.same=false,
    f=>f.receipt.after.same=false,
    f=>f.receipt.layout.viewport[2]=2,
    f=>f.receipt.layout.chain[0].radius[0]='1px',
    f=>f.receipt.layout.chain[0].outline[3]='rgb(0, 0, 0)',
    f=>f.receipt.backing.focus0.pop(),
    f=>pair(f,0,[143,157,178,254]),
    f=>f.receipt={},
  ];
  for(const [i,mutate] of mutations.entries()){
    const f=actualFractionalPillReceipt();mutate(f);assert.throws(()=>verifyPillSliderPaint(f.s,f.px,f.settings,f.receipt),undefined,'adverse rounded A/B/A-prime '+i);
  }
  // Forced native role still requires the exact existing gap/quiet predicate;
  // its first gap cannot be waived even if near-white AA is plausible.
  const [s,settings]=fixture({rtl:true,forced:true});s.thumbs[0].box[0]+=.5625;s.thumbs[0].box[2]+=.5625;
  const px=structuredClone(pixels(s,settings)),groups=pillSliderPoints(s,false);
  px.focus0[0]=[63,59,115,255];px.focus0[2]=[247,247,249,255];
  const points=groups.focus0,nearby=Array.from({length:12},(_,y)=>Array.from({length:7},(_,x)=>[points[0][0]-3+x,points[4][1]-2+y])).flat();
  const original={...structuredClone(px),'nearby:focus0':nearby.map(()=>white)},backing=structuredClone(original);
  backing.focus0=[white,white,white,white,white,white,black,black];
  const hiddenState=structuredClone(s);hiddenState.thumbs[0].outline[3]=[0,0,0,0];
  const layout={same:true,active:true,focus:true,pending:false,viewport:s.viewport.slice(0,3),forced:true,reduced:true,
    chain:[{tag:'SPAN',box:s.thumbs[0].box,radius:['9999px','9999px','9999px','9999px'],outline:['solid','2px','2px','rgba(5, 0, 72, .8)']}]};
  const hiddenLayout=structuredClone(layout);hiddenLayout.chain[0].outline[3]='rgba(0, 0, 0, 0)';
  const r={settings,before:s,after:s,layout,hiddenState,hiddenLayout,groups:{...groups,'nearby:focus0':nearby},original,backing,restored:structuredClone(original)};
  assert.throws(()=>verifyPillSliderPaint(s,px,settings,r),/original forced clear backing predicate/);
});
test('Pill qualified original paint acquires exact A/B/A-prime only after the original strict rounded failure',async()=>{
  const verifyWithBacking=pillBrowser.verifyPillSliderPaintWithBacking??(async(s,px,settings)=>verifyPillSliderPaint(s,px,settings));
  const make=mode=>{
    const f=actualFractionalPillReceipt(),r=f.receipt,log=[],paintCalls=[],decoded=[];let hidden=false,captures=0;
    const call=async(fn,...args)=>{
      if(fn.name==='readPillFocusFailureLayout')return structuredClone(hidden?r.hiddenLayout:r.layout);
      assert.equal(fn.name,'pixelsFromPng');const [png,w,h,scan]=args;decoded.push(png);assert.deepEqual([w,h],f.s.viewport.slice(0,2));
      if(png==='A')return {focus0:structuredClone(r.original['nearby:focus0'])};
      const sample=structuredClone(png==='B'?r.backing:r.restored);
      if(mode==='wrong-restoration'&&png==='A-prime')sample.focus0[0]=white;
      if(mode==='bad-backing'&&png==='B')sample.focus0[0]=white;
      assert.deepEqual(scan,r.groups);return sample;
    };
    const backing={read:async()=>structuredClone(hidden?r.hiddenState:r.before),settle:async()=>{},paint:async value=>{paintCalls.push(value);hidden=value;},
      capture:async()=>{captures++;if(mode==='capture-failure'&&hidden)throw Error('B unavailable');return hidden?'B':'A-prime';}};
    const options={after:f.s,groups:f.groups,data:'A',call,backing,report:line=>log.push(line)};
    return {f,options,status:()=>({hidden,captures,paintCalls,decoded,log})};
  };
  const good=make('good');const result=await verifyWithBacking(good.f.s,good.f.px,good.f.settings,good.options);
  assert.ok(result.roundedCoverage.outer[0]>=.95&&result.focusContrast>=3);
  assert.deepEqual(good.status().paintCalls,[true,false]);assert.deepEqual(good.status().decoded,['A','B','A-prime']);assert.equal(good.status().captures,2);assert.equal(good.status().hidden,false);
  for(const mode of ['wrong-restoration','bad-backing','capture-failure']){
    const f=make(mode);await assert.rejects(verifyWithBacking(f.f.s,f.f.px,f.f.settings,f.options),error=>{
      assert.equal(error.code,'ERR_ASSERTION');assert.equal(error.message,'two real consecutive native rounded focus pixels and measured clear backing');return true;
    });
    assert.deepEqual(f.status().paintCalls,[true,false],mode);assert.equal(f.status().hidden,false,mode);
  }
  const [s,settings]=fixture({variant:'default'});
  const untouched=await verifyWithBacking(s,pixels(s,settings),settings,{call:()=>assert.fail('strict success acquired diagnostic'),backing:{capture:()=>assert.fail('strict success took extra PNG')}});
  assert.ok(untouched.focusContrast>=3&&!untouched.roundedCoverage);
});
