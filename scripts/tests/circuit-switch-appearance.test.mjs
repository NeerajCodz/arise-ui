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
  return {
    mode:{checked,forced,reduced,outline,focused:true,width},
    state:{
      same:true,tag:'BUTTON',type:'button',role:'switch',linked:true,proxy:true,dpr:1,width,height:900,page:width,hit:true,
      checked:String(checked),state:checked?'checked':'unchecked',padState:checked?'checked':'unchecked',
      data:checked?[['circuit-signal','enabled']]:[],forced,reduced,pending:false,transitions:forced||reduced?['none','none']:['background-color','translate'],
      box:[100,100,136,120],padBox:checked?[117,102,133,118]:[101,102,117,118],
      border:Array(4).fill('1px'),radius:'0px',focus:true,outline:forced?['solid','2px','2px']:['none','0px','0px'],
      track,edge,thumb,system,thumbAdjust:forced?'none':'auto',ringInk:ink,
    },
    pixels:{pad:[thumb],track:[outline&&!forced?dark:track],edges:Array(6).fill(edge),focus:[ink],quiet:[forced?system[0]:dark]},
  };
}

test('Circuit physical contract admits original square geometry, native state, and system paint',()=>{
  for(const options of [{},{checked:true},{width:320,outline:true,reduced:true},
    {width:320,outline:true,reduced:true,forced:true},{width:320,outline:true,reduced:true,forced:true,checked:true}]){
    const c=fixture(options);
    assert.doesNotThrow(()=>assertCircuitSwitchPaint(c.state,c.pixels,c.mode));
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
    assert.throws(()=>assertCircuitSwitchPaint(c.state,c.pixels,c.mode),failure);
  }
  const c=fixture({width:320,outline:true,reduced:true,forced:true});
  c.state.thumb=[0,75,0,255];c.pixels.pad=[c.state.thumb];
  assert.throws(()=>assertCircuitSwitchPaint(c.state,c.pixels,c.mode),/ButtonFace and ButtonText/);
});
