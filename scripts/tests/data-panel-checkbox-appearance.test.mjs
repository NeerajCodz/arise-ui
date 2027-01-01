import assert from 'node:assert/strict';
import test from 'node:test';
import { dataPanelCheckboxProbes, verifyDataPanelCheckboxState, verifyDataPanelCheckboxPaint } from '../data-panel-checkbox-browser.mjs';

const white=[255,255,255,255],black=[0,0,0,255],accent=[100,116,139,255],ink=[255,255,255,255],ring=[148,163,184,255],surface=[28,28,34,255],back=[25,49,59,255],highlight=[5,0,72,204];
const compose=(source,background)=>[...background.slice(0,3).map((v,i)=>Math.round((source[i]*source[3]+v*(255-source[3]))/255)),255];
const dist=(x,y,a,b)=>{const dx=b[0]-a[0],dy=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy)));return Math.hypot(x-a[0]-t*dx,y-a[1]-t*dy);};
function fixture({state='checked',forced=false,reduced=false,variant='default'}={}){
  const checked=state==='checked',mixed=state==='indeterminate',selected=checked||mixed;
  const pickedAccent=variant==='primary'?[6,182,212,255]:accent;
  const pickedInk=variant==='primary'?black:ink;
  const chosenBackground=forced?white:selected?pickedAccent:surface,chosenInk=forced?black:pickedInk,chosenEdge=forced?black:ring,focus=forced?highlight:ring,quiet=forced?white:back;
  const mark=(kind,visible)=>({kind,visible,display:visible?'block':'none',hidden:'true',path:kind==='check'?'M20 6 9 17l-5-5':'M5 12h14',stroke:chosenInk,strokeWidth:3,strokeOpacity:'1',opacity:'1',cap:'round',join:'round',matrix:visible?[2/3,0,0,2/3,42,52]:null,box:visible?[42,52,58,68]:[0,0,0,0]});
  const s={same:true,tag:'BUTTON',type:'button',role:'checkbox',ref:'BUTTON',linked:true,form:true,proxy:[true,'checkbox','data-panel-signal','ready',checked,mixed,false,true],data:checked?[['data-panel-signal','ready']]:[],locked:[true,true,true],state,checked:mixed?'mixed':String(checked),indicator:selected?state:null,named:selected,marks:selected?[mark('check',checked),mark('minus',mixed)]:[],warning:'true',disabled:false,nativeFocus:true,hit:true,box:[40,50,60,70],dpr:1,width:320,height:900,page:315,variant,forced,reduced,pending:false,transition:forced||reduced?'none':'color, background-color, border-color',border:Array(4).fill(1),borderStyle:Array(4).fill('solid'),radii:Array(4).fill(0),edge:chosenEdge,edgeRoles:Array(4).fill(chosenEdge),background:chosenBackground,ink:chosenInk,outline:['solid',2,2],focusInk:focus,roles:{accent:pickedAccent,surface,ink:pickedInk,ring},system:{ButtonFace:white,ButtonText:black,Highlight:highlight,Canvas:white},events:[]};
  const probes=dataPanelCheckboxProbes(s);
  const points=checked?[[20,6],[9,17],[4,12]]:mixed?[[5,12],[19,12]]:[];
  const segments=points.slice(1).map((p,i)=>[points[i],p].map(([x,y])=>[42+x*2/3,52+y*2/3]));
  const interior=probes.interior.map(([x,y])=>selected&&segments.some(([a,b])=>dist(x+.5,y+.5,a,b)<=1)?chosenInk:chosenBackground);
  const p={interior,edges:probes.edges.map(points=>points.map((_,i)=>i===points.length-1?quiet:chosenEdge)),focus:probes.focus.map(()=>compose(focus,quiet)),gap:probes.gap.map(()=>quiet),quiet:probes.quiet.map(()=>quiet)};
  return {s,p,expected:{state,forced,reduced,width:320,variant}};
}
test('Data Panel native square checkbox paint and distinct state receipts reject impostors',()=>{
  for(const settings of [{},{state:'indeterminate'},{state:'unchecked'},{variant:'primary'},{forced:true,reduced:true,state:'indeterminate'},{forced:true,reduced:true},{reduced:true,state:'unchecked'}]){
    const {s,p,expected}=fixture(settings);
    verifyDataPanelCheckboxState(s,expected);
    const r=verifyDataPanelCheckboxPaint(s,p);
    assert.ok(r.edgeContrast>=3&&r.focusContrast>=3);
    assert.equal(r.markPixels>0,expected.state!=='unchecked');
    if(expected.forced)assert.ok(Math.abs(r.focusContrast-11.309774587)<.0001);
  }
  const {s,expected}=fixture({state:'indeterminate'});
  for(const mutate of [
    x=>{x.same=false;},x=>{x.linked=false;},x=>{x.disabled=true;},x=>{x.warning=null;},x=>{x.proxy[5]=false;},x=>{x.data=[['data-panel-signal','ready']];},x=>{x.locked[2]=false;},x=>{x.nativeFocus=false;},x=>{x.radii[0]=2;},x=>{x.border[2]=0;},x=>{x.edgeRoles[1]=[1,2,3,255];},x=>{x.indicator='checked';},x=>{x.marks[0].visible=true;},x=>{x.marks[1].path='M20 6 9 17l-5-5';},x=>{x.marks[1].stroke=x.background;},x=>{x.marks[1].hidden=null;},x=>{x.marks[1].box[2]+=5;},x=>{x.roles.ink=x.roles.accent;},x=>{x.pending=true;},x=>{x.outline[1]=1;},x=>{x.page=321;},
  ]){const bad=structuredClone(s);mutate(bad);assert.throws(()=>verifyDataPanelCheckboxState(bad,expected),{code:'ERR_ASSERTION'});}
  const forced=fixture({state:'indeterminate',forced:true,reduced:true});
  for(const mutate of [x=>{x.focusInk=[0,0,0,255];},x=>{x.background=black;},x=>{x.ink=white;},x=>{x.transition='all';}]){
    const bad=structuredClone(forced.s);mutate(bad);assert.throws(()=>verifyDataPanelCheckboxState(bad,forced.expected),{code:'ERR_ASSERTION'});
  }
});
test('Data Panel actual original-pixel oracle rejects absent glyph, edge, gap, role and contrast',()=>{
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
  ]){const bad=structuredClone(p);mutate(bad);assert.throws(()=>verifyDataPanelCheckboxPaint(s,bad),{code:'ERR_ASSERTION'});}
  const alternate=fixture({state:'indeterminate',forced:true,reduced:true});
  const backing=[237,239,241,255],nativeAlpha=[5,0,72,153];
  alternate.s.system.Canvas=backing;alternate.s.system.Highlight=nativeAlpha;alternate.s.focusInk=nativeAlpha;
  alternate.p.quiet=alternate.p.quiet.map(()=>backing);alternate.p.gap=alternate.p.gap.map(()=>backing);
  alternate.p.focus=alternate.p.focus.map(()=>compose(nativeAlpha,backing));
  alternate.p.edges.forEach(group=>{group[group.length-1]=backing;});
  verifyDataPanelCheckboxState(alternate.s,alternate.expected);
  assert.ok(verifyDataPanelCheckboxPaint(alternate.s,alternate.p).focusContrast>=3,'independent native role alpha and nonwhite measured Canvas');
  const wrong=fixture({state:'checked',forced:true,reduced:true});
  assert.throws(()=>verifyDataPanelCheckboxPaint(s,{...p,interior:wrong.p.interior}),{code:'ERR_ASSERTION'});
  const unchecked=fixture({state:'unchecked',forced:true,reduced:true});
  const ghost=structuredClone(unchecked.p);ghost.interior[4]=black;
  assert.throws(()=>verifyDataPanelCheckboxPaint(unchecked.s,ghost),{code:'ERR_ASSERTION'});
});
