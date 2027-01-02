import assert from 'node:assert/strict';
import test from 'node:test';
import { paddingCheckboxProbes, verifyPaddingCheckboxState, verifyPaddingCheckboxPaint } from '../padding-checkbox-browser.mjs';

const white=[255,255,255,255],black=[0,0,0,255],accent=[100,116,139,255],ink=[255,255,255,255],ring=[148,163,184,255],surface=[28,28,34,255],back=[25,49,59,255],highlight=[5,0,72,204];
const compose=(source,background)=>[...background.slice(0,3).map((v,i)=>Math.round((source[i]*source[3]+v*(255-source[3]))/255)),255];
const dist=(x,y,a,b)=>{const dx=b[0]-a[0],dy=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy)));return Math.hypot(x-a[0]-t*dx,y-a[1]-t*dy);};
function fixture({state='checked',forced=false,reduced=false,variant='default'}={}){
  const checked=state==='checked',mixed=state==='indeterminate',selected=checked||mixed;
  const pickedAccent=variant==='primary'?[6,182,212,255]:accent;
  const pickedInk=variant==='primary'?black:ink,pickedRing=variant==='primary'?[8,145,178,255]:ring;
  const chosenBackground=forced?white:selected?pickedAccent:[255,255,255,13],chosenInk=forced?black:pickedInk,chosenEdge=forced?black:pickedRing,focus=forced?highlight:pickedRing,quiet=forced?white:back;
  const mark=(kind,visible)=>({kind,visible,display:visible?'block':'none',hidden:'true',path:kind==='check'?'M20 6 9 17l-5-5':'M5 12h14',stroke:chosenInk,strokeWidth:2,strokeOpacity:'1',opacity:'1',cap:'round',join:'round',matrix:visible?[2/3,0,0,2/3,44,54]:null,box:visible?[44,54,60,70]:[0,0,0,0]});
  const s={same:true,tag:'BUTTON',type:'button',role:'checkbox',ref:'BUTTON',linked:true,form:true,proxy:[true,'checkbox','padding-signal','ready',checked,mixed,false,true],data:checked?[['padding-signal','ready']]:[],locked:[true,true,true],state,checked:mixed?'mixed':String(checked),indicator:selected?state:null,named:selected,marks:selected?[mark('check',checked),mark('minus',mixed)]:[],warning:'true',disabled:false,nativeFocus:true,hit:true,box:[40,50,64,74],dpr:1,width:320,height:900,page:315,variant,forced,reduced,pending:false,transition:forced||reduced?'none':'color, background-color, border-color',adjust:forced?'none':'auto',border:Array(4).fill(1),borderStyle:Array(4).fill('solid'),radii:Array(4).fill(4),edge:chosenEdge,edgeRoles:Array(4).fill(chosenEdge),background:chosenBackground,ink:chosenInk,outline:['solid',2,2],focusInk:focus,roles:{accent:pickedAccent,ink:pickedInk,ring:pickedRing},system:{ButtonFace:white,ButtonText:black,Highlight:highlight,Canvas:white},events:[]};
  const probes=paddingCheckboxProbes(s);
  const points=checked?[[20,6],[9,17],[4,12]]:mixed?[[5,12],[19,12]]:[];
  const segments=points.slice(1).map((p,i)=>[points[i],p].map(([x,y])=>[44+x*2/3,54+y*2/3]));
  const interior=probes.interior.map(([x,y])=>selected&&segments.some(([a,b])=>dist(x+.5,y+.5,a,b)<=.68)?chosenInk:selected||forced?chosenBackground:compose(chosenBackground,quiet));
  const p={interior,edges:probes.edges.map(points=>points.map((_,i)=>i===points.length-1?quiet:chosenEdge)),focus:probes.focus.map(()=>compose(focus,quiet)),gap:probes.gap.map(()=>quiet),quiet:probes.quiet.map(()=>quiet)};
  return {s,p,expected:{state,forced,reduced,width:320,variant}};
}
test('Padding native 24px radius4 checkbox paint and distinct state receipts reject impostors',()=>{
  for(const settings of [{},{state:'indeterminate'},{state:'unchecked'},{variant:'primary'},{forced:true,reduced:true,state:'indeterminate'},{forced:true,reduced:true},{reduced:true,state:'unchecked'}]){
    const {s,p,expected}=fixture(settings);
    verifyPaddingCheckboxState(s,expected);
    const r=verifyPaddingCheckboxPaint(s,p);
    assert.ok(r.edgeContrast>=3&&r.focusContrast>=3);
    assert.equal(r.markPixels>0,expected.state!=='unchecked');
    if(expected.forced)assert.ok(Math.abs(r.focusContrast-11.309774587)<.0001);
  }
  const {s,expected}=fixture({state:'indeterminate'});
  for(const mutate of [
    x=>{x.same=false;},x=>{x.linked=false;},x=>{x.disabled=true;},x=>{x.warning=null;},x=>{x.proxy[5]=false;},x=>{x.data=[['padding-signal','ready']];},x=>{x.locked[2]=false;},x=>{x.nativeFocus=false;},x=>{x.radii[0]=2;},x=>{x.border[2]=0;},x=>{x.edgeRoles[1]=[1,2,3,255];},x=>{x.indicator='checked';},x=>{x.marks[0].visible=true;},x=>{x.marks[1].path='M20 6 9 17l-5-5';},x=>{x.marks[1].stroke=x.background;},x=>{x.marks[1].hidden=null;},x=>{x.marks[1].box[2]+=5;},x=>{x.roles.ink=x.roles.accent;},x=>{x.pending=true;},x=>{x.outline[1]=1;},x=>{x.page=321;},
  ]){const bad=structuredClone(s);mutate(bad);assert.throws(()=>verifyPaddingCheckboxState(bad,expected),{code:'ERR_ASSERTION'});}
  const forced=fixture({state:'indeterminate',forced:true,reduced:true});
  for(const mutate of [x=>{x.focusInk=[0,0,0,255];},x=>{x.background=black;},x=>{x.ink=white;},x=>{x.transition='all';},x=>{x.adjust='auto';}]){
    const bad=structuredClone(forced.s);mutate(bad);assert.throws(()=>verifyPaddingCheckboxState(bad,forced.expected),{code:'ERR_ASSERTION'});
  }
});
test('Padding actual original-pixel oracle rejects absent glyph, edge, gap, role and contrast',()=>{
  const {s,p}=fixture({state:'indeterminate',forced:true,reduced:true});
  for(const mutate of [
    x=>{x.interior=x.interior.map(()=>s.background);},
    x=>{x.interior[0]=s.ink;},
    x=>{x.interior=x.interior.map(()=>s.ink);},
    x=>{x.edges[0]=x.edges[0].map(()=>s.background);},
    x=>{x.edges[1]=x.edges[1].map(()=>s.background);},
    x=>{x.edges[2]=x.edges[2].map(()=>s.background);},
    x=>{x.edges[3]=x.edges[3].map(()=>s.background);},
    x=>{x.focus=x.focus.map(()=>[5,0,72,255]);},
    x=>{x.focus[0]=s.background;},
    x=>{x.gap[0]=black;},
    x=>{x.quiet[0]=black;},
    x=>{x.interior[0]=[255,255,255,204];},
  ]){const bad=structuredClone(p);mutate(bad);assert.throws(()=>verifyPaddingCheckboxPaint(s,bad),{code:'ERR_ASSERTION'});}
  const alternate=fixture({state:'indeterminate',forced:true,reduced:true});
  const backing=[237,239,241,255],nativeAlpha=[5,0,72,153];
  alternate.s.system.Canvas=backing;alternate.s.system.Highlight=nativeAlpha;alternate.s.focusInk=nativeAlpha;
  alternate.p.quiet=alternate.p.quiet.map(()=>backing);alternate.p.gap=alternate.p.gap.map(()=>backing);
  alternate.p.focus=alternate.p.focus.map(()=>compose(nativeAlpha,backing));
  alternate.p.edges.forEach(group=>{group[group.length-1]=backing;});
  verifyPaddingCheckboxState(alternate.s,alternate.expected);
  assert.ok(verifyPaddingCheckboxPaint(alternate.s,alternate.p).focusContrast>=3,'independent native role alpha and nonwhite measured Canvas');
  const wrong=fixture({state:'checked',forced:true,reduced:true});
  assert.throws(()=>verifyPaddingCheckboxPaint(s,{...p,interior:wrong.p.interior}),{code:'ERR_ASSERTION'});
  const unchecked=fixture({state:'unchecked',forced:true,reduced:true});
  const ghost=structuredClone(unchecked.p);ghost.interior[4]=black;
  assert.throws(()=>verifyPaddingCheckboxPaint(unchecked.s,ghost),{code:'ERR_ASSERTION'});
});

test('Padding normal quiet face preserves authored translucency and never substitutes opaque marker pixels',()=>{
  const f=fixture({state:'unchecked',variant:'primary',reduced:true});
  assert.deepEqual(f.s.background,[255,255,255,13]);verifyPaddingCheckboxState(f.s,f.expected);assert.equal(verifyPaddingCheckboxPaint(f.s,f.p).markPixels,0);
  const bad=structuredClone(f.s);bad.background=[255,255,255,255];assert.throws(()=>verifyPaddingCheckboxState(bad,f.expected));
  const pixels=structuredClone(f.p);pixels.interior[0]=f.s.edge;assert.throws(()=>verifyPaddingCheckboxPaint(f.s,pixels));
});

test('Padding original normal focus must remain visibly separate from every actual measured quiet and gap cell',()=>{
  for(const key of ['gap','quiet']){
    const f=fixture();f.p[key][0]=f.s.focusInk.map((v,i)=>i===3?255:v-3);
    assert.throws(()=>verifyPaddingCheckboxPaint(f.s,f.p),/actual native focus.*contrast/);
  }
  const f=fixture();f.p.gap=[[27,29,32,255],[25,49,59,255]];f.p.quiet=[[25,49,59,255],[27,29,32,255],[28,28,34,255]];
  f.p.focus=f.p.focus.map(()=>compose(f.s.focusInk,f.p.quiet[1]));
  assert.ok(verifyPaddingCheckboxPaint(f.s,f.p).focusContrast>=3,'different actual gallery backing colors remain valid');
});
test('Padding native fractional 1px perimeter proves exactly one full-role legal cell without rejecting either raster rounding',()=>{
  const make=index=>{
    const f=fixture({state:'unchecked'});f.s.box=[40.25,50.5,64.25,74.5];
    const probes=paddingCheckboxProbes(f.s);f.p.interior=probes.interior.map(()=>compose(f.s.background,back));
    f.p.edges=probes.edges.map(points=>points.map((_,i)=>i===points.length-1?back:index==='both'||i===index?f.s.edge:back));
    verifyPaddingCheckboxState(f.s,f.expected);return f;
  };
  for(const index of [0,1]){const f=make(index);assert.ok(verifyPaddingCheckboxPaint(f.s,f.p).edgeContrast>=3);}
  const doubled=make('both');assert.throws(()=>verifyPaddingCheckboxPaint(doubled.s,doubled.p),/one actual qualified continuous square edge/);
});
test('Padding actual mixed dash remains horizontal and maps its native viewBox into the original marker bounds',()=>{
  const f=fixture({state:'indeterminate'}),m=f.s.marks.find(x=>x.visible);
  m.matrix=[0,2/3,-2/3,0,60,54];
  f.p.interior=paddingCheckboxProbes(f.s).interior.map(([x,y])=>dist(x+.5,y+.5,[52,54+5*2/3],[52,54+19*2/3])<=.68?f.s.ink:f.s.background);
  assert.throws(()=>verifyPaddingCheckboxState(f.s,f.expected),/axis-aligned native marker/);
  assert.throws(()=>verifyPaddingCheckboxPaint(f.s,f.p),/axis-aligned native marker/);
  const shifted=fixture({state:'indeterminate'});shifted.s.marks.find(x=>x.visible).matrix[4]++;
  assert.throws(()=>verifyPaddingCheckboxState(shifted.s,shifted.expected),/measured native marker viewBox/);
  for(const state of ['checked','indeterminate']){
    const actual=fixture({state}),s=actual.s,mark=s.marks.find(x=>x.visible),dx=.25,dy=.5;
    s.box=s.box.map((n,i)=>n+(i%2?dy:dx));mark.box=mark.box.map((n,i)=>n+(i%2?dy:dx));mark.matrix[4]+=dx;mark.matrix[5]+=dy;
    const probes=paddingCheckboxProbes(s);
    const points=(state==='checked'?[[20,6],[9,17],[4,12]]:[[5,12],[19,12]]).map(([x,y])=>[44+dx+x*2/3,54+dy+y*2/3]);
    const segments=points.slice(1).map((b,i)=>[points[i],b]);
    actual.p.interior=probes.interior.map(([x,y])=>segments.some(([a,b])=>dist(x+.5,y+.5,a,b)<=.68)?s.ink:s.background);
    actual.p.edges=probes.edges.map(group=>group.map((_,i)=>i===group.length-1?back:i===0?s.edge:back));
    verifyPaddingCheckboxState(s,actual.expected);assert.ok(verifyPaddingCheckboxPaint(s,actual.p).markPixels>=4);
  }
});
