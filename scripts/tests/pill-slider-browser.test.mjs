import assert from 'node:assert/strict';
import test from 'node:test';
import {runInNewContext} from 'node:vm';
import {pillSliderPoints,verifyPillSliderState,verifyPillSliderPaint,reportPillFailure} from '../pill-slider-browser.mjs';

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
