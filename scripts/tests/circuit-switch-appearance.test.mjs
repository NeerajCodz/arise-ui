import assert from 'node:assert/strict';
import test from 'node:test';
import { assertCircuitSwitchPaint } from '../circuit-switch-browser.mjs';

function fixture(mode={}) {
  const { checked=false, forced=false, reduced=false, outline=false, width=1440 } = mode;
  const dark=[13,33,23,255],gray=[4,11,7,255],green=[0,255,136,255],node=[0,204,102,255];
  const system=[[255,255,255,255],[0,0,0,255],[0,60,210,255]];
  const track=forced?system[0]:outline?[0,0,0,0]:checked?green:dark;
  const edge=forced?system[1]:!checked||outline?node:gray;
  const thumb=forced?system[1]:checked&&!outline?gray:green;
  const ink=forced?system[2]:green;
  const white=[255,255,255,255];
  const c={
    mode:{checked,forced,reduced,outline,focused:true,width},
    state:{
      same:true,tag:'BUTTON',type:'button',role:'switch',linked:true,proxy:true,dpr:1,width,height:900,page:width,hit:true,
      checked:String(checked),state:checked?'checked':'unchecked',padState:checked?'checked':'unchecked',
      data:checked?[['circuit-signal','enabled']]:[],forced,reduced,pending:false,transitions:forced||reduced?['none','none']:['background-color','translate'],
      box:[100,100,136,120],padBox:checked?[117,102,133,118]:[101,102,117,118],
      border:Array(4).fill('1px'),radius:'0px',focus:true,outline:forced?['solid','2px','2px']:['none','0px','0px'],
      track,edge,thumb,system,thumbAdjust:forced?'none':'auto',ringInk:ink,focusInk:ink,
    },
    pixels:{pad:[thumb],track:[outline&&!forced?dark:track],edges:Array(6).fill(edge),
      focus:forced&&outline?[ink,ink]:[ink],quiet:forced&&outline?[white,white,white]:[forced?system[0]:dark],
      ...(forced&&outline?{gap:[white,white]}:{})},
  };
  c.after=structuredClone(c.state);
  return c;
}

test('Circuit physical contract admits original square geometry, native state, and system paint',()=>{
  for(const options of [{},{checked:true},{width:320,outline:true,reduced:true},
    {width:320,outline:true,reduced:true,forced:true},{width:320,outline:true,reduced:true,forced:true,checked:true}]){
    const c=fixture(options);
    assert.doesNotThrow(()=>assertCircuitSwitchPaint(c.state,c.pixels,c.mode,c.after));
  }
});

test('Circuit physical contract rejects lost pad ink, a border gap, moved identity and forced role mismatch',()=>{
  for(const [mutate,failure] of [
    [c=>{c.state.thumb=[4,11,7,255];c.pixels.pad=[c.state.thumb];},/actual pad\/backing contrast/],
    [c=>{c.pixels.edges[2]=c.pixels.track[0];},/continuous actual ink/],
    [c=>{c.state.same=false;},/actual native control/],
    [c=>{c.state.page=1441;},/horizontal overflow/],
    [c=>{c.state.radius='4px';},/square silhouette/],
    [c=>{c.pixels.focus=c.pixels.quiet;},/actual keyboard focus paint/],
    [c=>{c.state.data=[['circuit-signal','enabled']];},/actual native form/],
  ]){
    const c=fixture();mutate(c);
    assert.throws(()=>assertCircuitSwitchPaint(c.state,c.pixels,c.mode,c.after),failure);
  }
  const c=fixture({width:320,outline:true,reduced:true,forced:true});
  c.state.thumb=[0,75,0,255];c.pixels.pad=[c.state.thumb];
  assert.throws(()=>assertCircuitSwitchPaint(c.state,c.pixels,c.mode,c.after),/ButtonFace and ButtonText/);
});

function nativeForcedFixture(checked=false) {
  const c=fixture({width:320,outline:true,reduced:true,forced:true,checked});
  // Exact computed role and both independent opaque PNG pixels from the failed
  // Chromium receipt. Do not derive fixture paint with the oracle under test.
  c.state.system[2]=[5,0,72,204];
  c.state.focusInk=[5,0,72,204];
  c.pixels.focus=[[55,51,109,255],[55,51,109,255]];
  c.after=structuredClone(c.state);
  return c;
}

test('Circuit forced Outline admits actual translucent Highlight paint over measured white in both native states',()=>{
  for(const checked of [false,true]){
    const c=nativeForcedFixture(checked);
    assert.doesNotThrow(()=>assertCircuitSwitchPaint(c.state,c.pixels,c.mode,c.after));
  }
});

test('Circuit forced Outline requires exact computed Highlight, stable original state and measured clear backing',()=>{
  for(const [mutate,failure] of [
    [c=>{c.state.focusInk=c.after.focusInk=[6,0,72,204];},/computed Highlight/],
    [c=>{c.state.focus=c.after.focus=false;},/true native keyboard focus/],
    [c=>{c.state.outline=c.after.outline=['solid','1px','2px'];},/native forced outline thickness and gap/],
    [c=>{c.state.outline=c.after.outline=['solid','2px','1px'];},/native forced outline thickness and gap/],
    [c=>{c.state.focusInk=c.after.focusInk=[5,0,72,255];},/computed Highlight/],
    [c=>{c.after.same=false;},/stable original keyboard focus observation/],
    [c=>{c.after.focus=false;},/stable original keyboard focus observation/],
    [c=>{c.after.box[0]+=1;},/stable original keyboard focus observation/],
    [c=>{c.after.padBox[0]+=1;},/stable original keyboard focus observation/],
    [c=>{c.after.pending=true;},/stable original keyboard focus observation/],
    [c=>{c.after=null;},/stable original keyboard focus observation/],
    [c=>{c.pixels.quiet[1]=[254,255,255,255];},/opaque white focus backing and clear gap/],
    [c=>{c.pixels.quiet[2]=[255,255,255,254];},/opaque white focus backing and clear gap/],
    [c=>{c.pixels.quiet=Array(3).fill([32,32,32,255]);c.pixels.gap=Array(2).fill([32,32,32,255]);},/opaque white focus backing and clear gap/],
    [c=>{c.pixels.quiet.pop();},/opaque white focus backing and clear gap/],
    [c=>{c.pixels.gap[1]=[55,51,109,255];},/opaque white focus backing and clear gap/],
    [c=>{c.pixels.gap.pop();},/opaque white focus backing and clear gap/],
  ]){
    const c=nativeForcedFixture();mutate(c);
    assert.throws(()=>assertCircuitSwitchPaint(c.state,c.pixels,c.mode,c.after),failure);
  }
});

test('Circuit forced Outline requires two opaque focus pixels, unchanged tolerance and physical contrast',()=>{
  for(const [mutate,failure] of [
    [c=>{c.pixels.focus.pop();},/actual keyboard focus paint/],
    [c=>{delete c.pixels.focus[1];},/actual keyboard focus paint/],
    [c=>{delete c.pixels.focus;},/actual keyboard focus paint/],
    [c=>{c.pixels.focus[1]=[5,0,72,204];},/actual keyboard focus paint/],
    [c=>{c.pixels.focus[1]=[255,255,255,255];},/actual keyboard focus paint/],
    [c=>{c.pixels.focus[1]=[58,51,109,255];},/actual keyboard focus paint/],
    [c=>{c.state.system[2]=c.state.focusInk=[0,0,0,16];c.after=structuredClone(c.state);c.pixels.focus=[[239,239,239,255],[239,239,239,255]];},/physical focus contrast against backing/],
  ]){
    const c=nativeForcedFixture();mutate(c);
    assert.throws(()=>assertCircuitSwitchPaint(c.state,c.pixels,c.mode,c.after),failure);
  }
  const c=nativeForcedFixture();
  c.pixels.focus[1]=[57,49,111,255];
  assert.doesNotThrow(()=>assertCircuitSwitchPaint(c.state,c.pixels,c.mode,c.after));
});

test('Circuit ordinary focus still requires opaque native ring ink',()=>{
  const c=fixture({width:320,outline:true,reduced:true});
  c.state.ringInk=[5,0,72,204];
  c.pixels.focus=[[55,51,109,255]];
  assert.throws(()=>assertCircuitSwitchPaint(c.state,c.pixels,c.mode,c.after),/actual keyboard focus paint/);
});
