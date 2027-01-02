import assert from 'node:assert/strict';
import test from 'node:test';
import { tacticalSliderPoints, verifyTacticalSliderState, verifyTacticalSliderPaint, verifyTacticalArrow, verifyTacticalSingle, verifyTacticalSecondThumbTransition } from '../tactical-slider-browser.mjs';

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
