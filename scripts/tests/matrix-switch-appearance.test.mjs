import assert from 'node:assert/strict';
import test from 'node:test';
import { assertMatrixSwitchPaint } from '../matrix-switch-browser.mjs';

function fixture(settings={}){
  const mode={checked:false,width:1440,variant:'default',reduced:false,forced:false,...settings};
  const {checked,width,variant,reduced,forced}=mode,white=[255,255,255,255],black=[0,0,0,255];
  const accent=variant==='primary'?[6,182,212,255]:[100,116,139,255],surface=variant==='primary'?accent:[30,41,59,255];
  const light=variant==='primary'?white:[226,232,240,255],pair=variant==='primary'?black:white,ring=variant==='primary'?[8,145,178,255]:[148,163,184,255],highlight=[5,0,72,204];
  const track=forced?white:checked?accent:surface,ink=forced?black:checked||variant==='primary'?pair:light,edge=forced?black:ring;
  const focus=forced?[55,51,109,255]:ring,quiet=forced?white:[25,49,59,255];
  const state={same:true,tag:'BUTTON',type:'button',role:'switch',ref:'BUTTON',linked:true,proxy:true,marker:'auto',dpr:1,width,height:900,page:width,scroll:[0,100],direction:'ltr',
    checked:String(checked),state:checked?'checked':'unchecked',thumbState:checked?'checked':'unchecked',data:checked?[['matrix-signal','enabled']]:[],
    reduced,forced,pending:false,focus:true,hit:true,box:[100,100,144,124],thumbBox:checked?[122,102,142,122]:[102,102,122,122],
    border:Array(4).fill('2px'),radius:Array(8).fill('0px'),outline:['solid','2px','2px'],focusInk:forced?highlight:ring,
    transition:forced||reduced?['none','none']:['background-color','translate'],duration:forced||reduced?['0s','0s']:['0.15s','0.15s'],
    track,ink,edges:Array.from({length:4},()=>[...edge]),palette:[accent,surface,light,pair,ring],system:[white,black,highlight,white],adjust:forced?'none':'auto',shadow:['none','none']};
  const pixels={edges:Array.from({length:8},()=>[...edge]),pad:[[...ink]],track:[[...track]],focus:[[...focus],[...focus]],quiet:Array.from({length:3},()=>[...quiet]),gap:Array.from({length:2},()=>[...quiet])};
  return {state,pixels,mode,after:structuredClone(state)};
}
test('Matrix native physical oracle distinguishes both opaque states, Primary repaired off pad and real forced role composition',()=>{
  for(const options of [{},{checked:true},{variant:'primary',checked:true,width:320},{variant:'primary',width:320,reduced:true},
    {variant:'primary',width:320,reduced:true,forced:true},{variant:'primary',width:320,reduced:true,forced:true,checked:true}]){
    const c=fixture(options);
    const result=assertMatrixSwitchPaint(c.state,c.pixels,c.mode,c.after);
    assert.ok(result.padContrast>=3&&result.edgeContrast>=3&&result.focusContrast>=3);
  }
  const alternate=fixture({variant:'primary',width:320,reduced:true,forced:true});
  // Independent native Highlight can have a different valid color/alpha;
  // compare the original measured opaque backing rather than hardcode white.
  alternate.state.system[2]=alternate.state.focusInk=[18,43,90,153];
  alternate.state.system[3]=[230,235,240,255];
  alternate.after=structuredClone(alternate.state);
  alternate.pixels.quiet=Array.from({length:3},()=>[230,235,240,255]);
  alternate.pixels.gap=Array.from({length:2},()=>[230,235,240,255]);
  alternate.pixels.focus=[[103,120,150,255],[103,120,150,255]];
  assert.ok(assertMatrixSwitchPaint(alternate.state,alternate.pixels,alternate.mode,alternate.after).focusContrast>=3);
});
test('Matrix rejects native/form, geometry, role, contrast, edge, shadow and motion deviations before accepting physical paint',()=>{
  const cases=[
    [c=>{c.state.same=c.after.same=false;},/linked actual native ref and form/],
    [c=>{c.state.ref=c.after.ref='SPAN';},/linked actual native ref and form/],
    [c=>{c.state.data=c.after.data=[['matrix-signal','enabled']];},/actual native state and FormData/],
    [c=>{c.state.focus=c.after.focus=false;},/settled native keyboard focus/],
    [c=>{c.after.box[0]+=1;},/same full native observation/],
    [c=>{c.after.scroll[1]+=1;},/same full native observation/],
    [c=>{c.state.thumbBox[0]=c.after.thumbBox[0]=104;},/20px native thumb travel/],
    [c=>{c.state.radius[0]=c.after.radius[0]='2px';},/exact continuous square geometry/],
    [c=>{c.state.outline=c.after.outline=['solid','1px','2px'];},/native outline/],
    [c=>{c.state.transition=c.after.transition=['none','none'];},/original motion properties/],
    [c=>{c.state.shadow[1]=c.after.shadow[1]='rgb(0, 0, 0) 0px 1px 0px 0px';},/no generated shadow/],
    [c=>{c.state.ink=c.after.ink=c.pixels.pad[0]=c.pixels.track[0];},/exact native paint roles/],
    [c=>{c.pixels.pad[0]=c.pixels.track[0];},/actual pad\/track physical contrast/],
    [c=>{c.pixels.edges.pop();},/actual eight physical square edge/],
    [c=>{c.pixels.quiet[0]=[148,163,184,255];},/actual physical edge contrast/],
    [c=>{c.pixels.focus.pop();},/actual two-pixel role-composited focus/],
    [c=>{c.pixels.gap[1]=c.pixels.focus[0];},/actual two-pixel role-composited focus/],
    [c=>{c.pixels.focus[1][3]=204;},/actual two-pixel role-composited focus/],
  ];
  for(const [mutate,error] of cases){const c=fixture();mutate(c);assert.throws(()=>assertMatrixSwitchPaint(c.state,c.pixels,c.mode,c.after),error);}
  for(let i=0;i<8;i++){
    const c=fixture();c.pixels.edges[i]=[25,49,59,255];
    assert.throws(()=>assertMatrixSwitchPaint(c.state,c.pixels,c.mode,c.after),/actual eight physical square edge/);
  }
});
test('Matrix forced focus requires both original opaque composite pixels, independent role, clear native gap and no generated shadow',()=>{
  const mode={variant:'primary',width:320,reduced:true,forced:true};
  for(const [mutate,error] of [
    [c=>{c.state.focusInk=c.after.focusInk=[6,0,72,204];},/exact native paint roles/],
    [c=>{c.state.adjust=c.after.adjust='auto';},/independent system pad role/],
    [c=>{c.state.transition[1]=c.after.transition[1]='transform';},/quiet native motion/],
    [c=>{c.pixels.quiet[0]=[254,255,255,255];},/clear gap over independently measured Canvas/],
    [c=>{c.pixels.gap[0]=[55,51,109,255];},/clear gap over independently measured Canvas/],
    [c=>{c.pixels.focus[1]=[58,51,109,255];},/actual two-pixel role-composited focus/],
    [c=>{c.state.system[2]=c.state.focusInk=[0,0,0,16];c.after=structuredClone(c.state);c.pixels.focus=[[239,239,239,255],[239,239,239,255]];},/actual two-pixel role-composited focus/],
  ]){const c=fixture(mode);mutate(c);assert.throws(()=>assertMatrixSwitchPaint(c.state,c.pixels,c.mode,c.after),error);}
  const zero='rgba(0, 0, 0, 0) 0px 0px 0px 0px, rgb(204, 247, 255) 0px 0px 0px 0px';
  const c=fixture(mode);c.state.shadow[1]=c.after.shadow[1]=zero;
  assert.doesNotThrow(()=>assertMatrixSwitchPaint(c.state,c.pixels,c.mode,c.after));
  const root=fixture(mode);root.state.shadow[0]=root.after.shadow[0]=zero;
  assert.throws(()=>assertMatrixSwitchPaint(root.state,root.pixels,root.mode,root.after),/no generated shadow/);
  for(const bad of [zero.replace('0px 0px 0px 0px','0px 1px 0px 0px'),zero+',garbage','inset '+zero,zero.replace('204','256')]){
    const n=fixture(mode);n.state.shadow[1]=n.after.shadow[1]=bad;
    assert.throws(()=>assertMatrixSwitchPaint(n.state,n.pixels,n.mode,n.after),/no generated shadow/);
  }
});
