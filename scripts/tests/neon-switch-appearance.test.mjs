import assert from 'node:assert/strict';
import test from 'node:test';
import { assertNeonSwitchPaint } from '../neon-switch-browser.mjs';

function fixture(options={}){
  const mode={checked:false,width:1440,variant:'default',reduced:false,forced:false,...options};
  const {checked,width,variant,reduced,forced}=mode,white=[255,255,255,255],black=[0,0,0,255];
  const accent=variant==='primary'?[6,182,212,255]:[100,116,139,255],light=[230,240,255,255],ring=variant==='primary'?[8,145,178,255]:[148,163,184,255],onInk=variant==='primary'?black:white,highlight=[5,0,72,204];
  const surface=variant==='primary'?[9,48,58,255]:[28,34,44,255];
  const track=forced?white:checked?accent:[...accent.slice(0,3),51],edge=forced?black:ring,ink=forced?black:checked?onInk:light;
  const focus=forced?[55,51,109,255]:ring,quiet=forced?white:[10,14,20,255];
  const state={same:true,tag:'BUTTON',type:'button',role:'switch',ref:'BUTTON',linked:true,proxy:true,marker:'auto',dpr:1,width,height:900,page:width,scroll:[0,100],
    checked:String(checked),state:checked?'checked':'unchecked',thumbState:checked?'checked':'unchecked',data:checked?[['neon-signal','enabled']]:[],
    reduced,forced,pending:false,focus:true,hit:true,box:[100,100,144,124],thumbBox:checked?[124,104,140,120]:[104,104,120,120],
    border:Array(4).fill('2px'),radius:Array(8).fill('0px'),transition:forced||reduced?['none','none']:['background-color','translate'],
    duration:forced||reduced?['0s','0s']:['0.15s','0.15s'],track,edge,ink,palette:[accent,light,onInk,ring],system:[white,black,highlight],
    ringInk:ring,focusInk:forced?highlight:black,outline:forced?['solid','2px','2px']:['none','0px','0px'],adjust:forced?'none':'auto',shadow:forced?['none','none']:['ring','none']};
  const pixels={edges:Array.from({length:8},()=>[...edge]),pad:[[...ink]],track:[forced?white:checked?accent:surface],focus:forced?[[...focus],[...focus]]:[[...focus]],quiet:forced?Array.from({length:3},()=>[...quiet]):[[...quiet]],...(forced?{gap:[[...white],[...white]]}:{})};
  return {state,pixels,mode,after:structuredClone(state)};
}

test('Neon physical native oracle admits both authored paint roles and measured forced composition',()=>{
  for(const options of [{},{checked:true},{variant:'primary',checked:true},{variant:'primary',width:320,reduced:true},{variant:'primary',width:320,reduced:true,forced:true},{variant:'primary',width:320,reduced:true,forced:true,checked:true}]){
    const c=fixture(options);
    assert.doesNotThrow(()=>assertNeonSwitchPaint(c.state,c.pixels,c.mode,c.after));
  }
});
test('Neon native oracle rejects lost physical edge, contrast, focus, form and state ownership',()=>{
  for(const [mutate,error] of [
    [c=>{c.state.same=c.after.same=false;},/linked actual native ref and form/],
    [c=>{c.state.ref=c.after.ref='SPAN';},/linked actual native ref and form/],
    [c=>{c.state.data=c.after.data=[['neon-signal','enabled']];},/actual state and FormData/],
    [c=>{c.state.focus=c.after.focus=false;},/settled native keyboard focus/],
    [c=>{c.after.box[0]+=1;},/same full native observation/],
    [c=>{c.after.scroll[1]+=1;},/same full native observation/],
    [c=>{c.state.thumbBox[0]=c.after.thumbBox[0]=100;},/44×24 square/],
    [c=>{c.state.radius[0]=c.after.radius[0]='2px';},/exact continuous square/],
    [c=>{c.pixels.edges[0]=[10,14,20,255];},/actual eight physical square edge/],
    [c=>{c.pixels.edges.pop();},/actual eight physical square edge/],
    [c=>{c.state.ink=c.after.ink=c.pixels.pad[0]=c.pixels.track[0];},/actual pad contrast/],
    [c=>{c.pixels.focus[0]=[0,0,0,255];},/actual ordinary focus ring/],
    [c=>{c.state.track=c.after.track=[100,116,139,255];},/original 20% off tint/],
  ]){
    const c=fixture();mutate(c);assert.throws(()=>assertNeonSwitchPaint(c.state,c.pixels,c.mode,c.after),error);
  }
});
test('Neon forced focus requires both opaque physical pixels, exact role, clear quiet backing and gap',()=>{
  for(const [mutate,error] of [
    [c=>{c.state.focusInk=c.after.focusInk=[6,0,72,204];},/native computed Highlight/],
    [c=>{c.state.outline=c.after.outline=['solid','1px','2px'];},/actual native outline/],
    [c=>{c.pixels.quiet[1]=[254,255,255,255];},/measured opaque quiet backing/],
    [c=>{c.pixels.gap[0]=[55,51,109,255];},/measured opaque quiet backing/],
    [c=>{c.pixels.focus.pop();},/physical two-pixel forced Highlight/],
    [c=>{c.pixels.focus[1]=[5,0,72,204];},/physical two-pixel forced Highlight/],
    [c=>{c.pixels.focus[1]=[58,51,109,255];},/physical two-pixel forced Highlight/],
    [c=>{c.state.system[2]=c.state.focusInk=[0,0,0,16];c.after=structuredClone(c.state);c.pixels.focus=[[239,239,239,255],[239,239,239,255]];},/physical two-pixel forced Highlight/],
  ]){
    const c=fixture({variant:'primary',width:320,reduced:true,forced:true});mutate(c);
    assert.throws(()=>assertNeonSwitchPaint(c.state,c.pixels,c.mode,c.after),error);
  }
});

test('Neon forced thumb accepts the actual zero-extent CSSOM serialization only',()=>{
  const actual="rgba(0, 0, 0, 0) 0px 0px 0px 0px, rgba(0, 0, 0, 0) 0px 0px 0px 0px, rgba(0, 0, 0, 0) 0px 0px 0px 0px, rgb(204, 247, 255) 0px 0px 0px 0px, rgba(0, 0, 0, 0) 0px 0px 0px 0px";
  const mode={variant:'primary',width:320,reduced:true,forced:true};
  const capture=value=>{
    const c=fixture(mode);c.state.shadow=c.after.shadow=['none',value];return c;
  };
  const real=capture(actual);
  assert.doesNotThrow(()=>assertNeonSwitchPaint(real.state,real.pixels,real.mode,real.after));
  const layers=actual.split(/, (?=rgba?\()/);
  // Check every length in every actual layer, including the transparent ones.
  for(let index=0;index<layers.length;index++)for(let field=0;field<4;field++){
    const mutant=[...layers],lengths=Array(4).fill('0px');
    lengths[field]=field===1?'-1px':'1px';
    mutant[index]=mutant[index].replace(/0px 0px 0px 0px$/,lengths.join(' '));
    const c=capture(mutant.join(', '));
    assert.throws(()=>assertNeonSwitchPaint(c.state,c.pixels,c.mode,c.after),/no generated forced glow/);
  }
  for(const value of ['', 'none, '+actual, actual+', garbage', actual.replace('rgb(204, 247, 255)','rgb(256, 247, 255)'),
    actual.replace('rgba(0, 0, 0, 0)','rgba(0, 0, 0, 1.1)'),actual.replace('rgba(0, 0, 0, 0)','rgba(0, 0, 0)'),
    actual.replace('rgb(204, 247, 255)','rgb(204, 247, 255, 0)'),actual.replace('0px 0px 0px 0px','0px 0px 0px 0em'),
    'inset '+actual,'color(display-p3 1 1 1) 0px 0px 0px 0px']){
    const c=capture(value);assert.throws(()=>assertNeonSwitchPaint(c.state,c.pixels,c.mode,c.after),/no generated forced glow/);
  }
  const root=capture(actual);root.state.shadow=root.after.shadow=[actual,actual];
  assert.throws(()=>assertNeonSwitchPaint(root.state,root.pixels,root.mode,root.after),/no generated forced glow/);
  // The genuine original physical focus and gap checks are still mandatory.
  const noFocus=capture(actual);noFocus.pixels.focus.pop();
  assert.throws(()=>assertNeonSwitchPaint(noFocus.state,noFocus.pixels,noFocus.mode,noFocus.after),/physical two-pixel forced Highlight/);
  const noGap=capture(actual);noGap.pixels.gap[0]=[55,51,109,255];
  assert.throws(()=>assertNeonSwitchPaint(noGap.state,noGap.pixels,noGap.mode,noGap.after),/measured opaque quiet backing/);
});
