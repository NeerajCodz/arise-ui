import assert from 'node:assert/strict';
import test from 'node:test';
import { assertGlassSwitchPaint, glassSwitchProbes } from '../glass-switch-browser.mjs';

const white=[255,255,255,255],black=[0,0,0,255],highlight=[5,0,72,204],backing=[25,49,59,255],glass=[12,16,29,255];
const palettes={
  inverse:[[248,250,252,255],[15,23,42,255],black,[110,128,152,255],glass],
  warning:[[234,179,8,255],[254,249,195,255],black,[234,179,8,255],glass],
  accent:[[139,92,246,255],white,black,white,glass],
};
const compose=(source,back)=>[...back.slice(0,3).map((v,i)=>Math.round((source[i]*source[3]+v*(255-source[3]))/255)),255];
function fixture(settings={}){
  const mode={checked:false,width:1440,variant:'inverse',reduced:false,forced:false,...settings};
  const {checked,width,variant,reduced,forced}=mode,[accent,text,pair,ring]=palettes[variant];
  const authored=[[...glass.slice(0,3),77],[...accent.slice(0,3),204]],track=forced?white:authored[checked?1:0];
  const ink=forced?black:checked?pair:variant==='inverse'?ring:text,edge=forced?black:ring,focus=forced?highlight:ring,quiet=forced?white:backing;
  const l=40,t=50,x=l+(checked?22:2);
  const state={same:true,tag:'BUTTON',type:'button',role:'switch',ref:'BUTTON',linked:true,proxy:['checkbox',true,'glass-signal','enabled',checked,false,true],disabled:false,lockPressed:'false',required:'true',valid:checked,marker:'auto',dpr:1,width,height:900,page:width,scroll:[0,100],direction:'ltr',
    checked:String(checked),state:checked?'checked':'unchecked',thumbState:checked?'checked':'unchecked',data:checked?[['glass-signal','enabled']]:[],focus:true,hit:true,pending:false,reduced,forced,box:[l,t,l+44,t+24],thumbBox:[x,t+2,x+20,t+22],
    border:Array(4).fill('2px'),radius:Array(8).fill('3.40282e+38px'),outline:['solid','2px','2px'],track,ink,edges:Array(4).fill(edge),palette:palettes[variant],authored,system:[white,black,highlight,white],focusInk:focus,
    transition:forced||reduced?['none','none']:['color, background-color','transform, translate'],duration:forced||reduced?['0s','0s']:['0.15s','0.15s'],adjust:forced?['none','none']:['auto','auto'],shadow:['none',forced?'none':'rgba(0, 0, 0, 0.1) 0px 10px 15px -3px, rgba(0, 0, 0, 0.1) 0px 4px 6px -4px'],blur:forced?'none':'blur(12px)',events:[]};
  const p={thumb:[ink],track:Array(3).fill(forced?white:compose(track,quiet)),edges:Array(4).fill(edge),outside:Array(4).fill(quiet),corners:Array(4).fill(quiet),focus:Array(2).fill(compose(focus,quiet)),quiet:Array(3).fill(quiet),gap:Array(2).fill(quiet)};
  return {state,p,mode};
}
test('Glass real capsule receipt models both native states, qualified track, authored blur and quiet media independently',()=>{
  for(const settings of [{},{checked:true},{width:320,variant:'warning',reduced:true,checked:true},{width:320,variant:'accent',reduced:true,checked:true},{width:320,forced:true,reduced:true,variant:'accent'},{width:320,forced:true,reduced:true,variant:'accent',checked:true}]){
    const f=fixture(settings),receipt=assertGlassSwitchPaint(f.state,f.p,f.mode,structuredClone(f.state));assert.ok(receipt.thumbContrast>=3&&receipt.edgeContrast>=3&&receipt.focusContrast>=3);
    if(f.mode.forced)assert.equal(receipt.focusContrast,11.31);
  }
});
test('Glass stock native receipt rejects wrong host, state, geometry, opacity, ownership and motion',()=>{
  const f=fixture({width:320,variant:'accent',checked:true,reduced:true,forced:true});
  const changes=[s=>s.same=false,s=>s.tag='SPAN',s=>s.role='checkbox',s=>s.linked=false,s=>s.proxy[1]=false,s=>s.proxy[4]=false,s=>s.data=[],s=>s.disabled=true,s=>s.lockPressed='true',s=>s.valid=false,s=>s.marker='static',s=>s.focus=false,s=>s.pending=true,s=>s.checked='false',s=>s.thumbState='unchecked',s=>s.box[2]++,s=>s.thumbBox[0]--,s=>s.radius[0]='0px',s=>s.border[2]='1px',s=>s.outline[2]='0px',s=>s.transition=['none','transform'],s=>s.adjust[1]='auto',s=>s.shadow[1]='rgb(0, 0, 0) 0px 10px 12px 1px',s=>s.blur='blur(12px)',s=>s.authored[1]=[139,92,246,255],s=>s.edges[0]=white,s=>s.ink=white,s=>s.track=black,s=>s.focusInk=black,s=>s.page=321];
  for(const change of changes){const bad=structuredClone(f.state);change(bad);assert.throws(()=>assertGlassSwitchPaint(bad,f.p,f.mode,structuredClone(bad)),{code:'ERR_ASSERTION'});}
  const normal=fixture({checked:true});for(const change of [s=>s.blur='none',s=>s.shadow[1]='none',s=>s.track=[248,250,252,255],s=>s.duration[1]='0.3s']){
    const bad=structuredClone(normal.state);change(bad);assert.throws(()=>assertGlassSwitchPaint(bad,normal.p,normal.mode,structuredClone(bad)));
  }
  const after=structuredClone(f.state);after.scroll[1]++;assert.throws(()=>assertGlassSwitchPaint(f.state,f.p,f.mode,after),/same full native observation/);
});
test('Glass original PNG rejects missing physical thumb/rim/corner/gap and low track contrast without an invented opaque normal backdrop',()=>{
 const f=fixture({width:320,variant:'accent',checked:true,forced:true,reduced:true});
 const changes=[p=>p.thumb[0]=white,p=>p.track[0]=black,p=>p.edges[0]=white,p=>p.edges[1]=white,p=>p.edges[2]=white,p=>p.edges[3]=white,p=>p.outside[0]=black,p=>p.corners[0]=black,p=>p.focus[0]=highlight,p=>p.focus[1]=white,p=>p.quiet[0]=black,p=>p.gap[1]=black,p=>p.track.pop(),p=>p.edges[2]=[0,0,0,100]];
 for(const change of changes){const bad=structuredClone(f.p);change(bad);assert.throws(()=>assertGlassSwitchPaint(f.state,bad,f.mode,structuredClone(f.state)),{code:'ERR_ASSERTION'});}
 const translucent=fixture({width:320,variant:'accent',checked:true,reduced:true});
 translucent.p.track=[compose(translucent.state.track,[10,14,20,255]),compose(translucent.state.track,[28,28,34,255]),compose(translucent.state.track,backing)];
 assert.ok(assertGlassSwitchPaint(translucent.state,translucent.p,translucent.mode,structuredClone(translucent.state)).thumbContrast>=3,'actual measured normal track pixels may legitimately vary with backing');
 translucent.p.track[1]=translucent.state.ink;assert.throws(()=>assertGlassSwitchPaint(translucent.state,translucent.p,translucent.mode,structuredClone(translucent.state)),/physical contrast|track contrast/);
});
test('Glass closest whole-cell side witnesses remain on the native 2px rim and fully outside at fractional geometry',()=>{
  const f=fixture(),s=f.state;s.box=[40.25,50.5,84.25,74.5];s.thumbBox=[42.25,52.5,62.25,72.5];
  const p=glassSwitchProbes(s);
  for(const [i,coord] of p.edges.entries()){
    const axis=i%2,v=coord[axis],lo=s.box[axis],hi=s.box[axis+2];
    assert.ok(i<2?v>=lo&&v+1<=lo+2:v>=hi-2&&v+1<=hi,'whole-cell rim side '+i);
    const out=p.outside[i][axis];assert.ok(i<2?out+1<=lo:out>=hi,'whole-cell adjacent outside side '+i);
  }
  assert.ok(p.thumb[0][0]<p.track[0][0],'opposite illuminated glass face sampled away from native thumb');
});

test('Glass original authored exact md blur and lg two nonzero shadow layers retain valid zero-extent CSSOM composition only',()=>{
  const expected='rgba(0, 0, 0, 0.1) 0px 10px 15px -3px, rgba(0, 0, 0, 0.1) 0px 4px 6px -4px';
  const quiet='rgba(0, 0, 0, 0) 0px 0px 0px 0px';
  for(const shadow of [expected,quiet+', '+quiet+', '+expected,quiet+', '+expected+', '+quiet]){
    const f=fixture();f.state.shadow[1]=shadow;assert.ok(assertGlassSwitchPaint(f.state,f.p,f.mode,structuredClone(f.state)).thumbContrast>=3);
  }
  for(const wrong of [
    {blur:'blur(1px)'},{blur:'blur(12px) brightness(1)'},{shadow:'rgb(255, 0, 0) 0px 1px 1px 0px'},
    {shadow:'rgba(0, 0, 0, 0.5) 0px 10px 15px -3px, rgba(0, 0, 0, 0.1) 0px 4px 6px -4px'},
    {shadow:'rgba(0, 0, 0, 0.1) 0px 10px 15px -3px'}, {shadow:expected+', rgba(0, 0, 0, 0.1) 0px 0px 1px 0px'},
    {shadow:expected.replace('15px -3px','12px -3px')}, {shadow:expected.replace('rgba(0, 0, 0, 0.1)','rgba(1, 0, 0, 0.1)')},
    {shadow:expected+', rgba(0, 0, 256, 0) 0px 0px 0px 0px'},
  ]){
    const f=fixture();
    if(wrong.blur)f.state.blur=wrong.blur;if(wrong.shadow)f.state.shadow[1]=wrong.shadow;
    assert.throws(()=>assertGlassSwitchPaint(f.state,f.p,f.mode,structuredClone(f.state)),/exact authored glass thumb shadow and blur/);
  }
});
