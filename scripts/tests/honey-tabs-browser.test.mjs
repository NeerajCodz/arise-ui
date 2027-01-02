import assert from 'node:assert/strict';
import test from 'node:test';
import { outlineWitnesses } from '../outline-pixel-contract.mjs';
import { assertHoneyTabsState, honeyTabsPoints, verifyHoneyTabsPaint } from '../honey-tabs-browser.mjs';
import * as close from '../honey-tabs-browser.mjs';

const expected={width:320,variant:'default',effects:false,forced:true,reduced:true,selected:'a',focus:'b'};
const rgba=(r,g,b,a=255)=>[r,g,b,a],white=rgba(255,255,255),black=rgba(0,0,0),highlight=rgba(5,0,72,204);
const roles={inactive:black,hover:black,selected:black,inactiveFocus:black,activeFocus:black,marker:black};
const state=()=>{
 const tabs=['a','disabled','b'].map((id,i)=>{
  const selected=i===0,visible=i===2,box={left:28+i*70,top:400.1875,width:70,height:32};
  return {id,tag:'BUTTON',type:'button',role:'tab',ref:'BUTTON',registered:true,same:true,nearest:true,form:true,
   alias:i===2?['button','button']:['default','default'],markerLeaked:false,disabled:i===1,selected,active:visible,visible,hover:false,tabIndex:visible?0:-1,
   panel:{role:'tabpanel',linked:true,visible:selected,ref:'DIV',text:selected?'Content 1':''},
   box,text:{left:box.left+12,top:box.top+6,right:box.left+56,bottom:box.top+26},fill:white,base:white,ink:black,
   frame:visible?highlight:black,roles,stroke:visible?3:selected?1:0,rest:selected?1:0,focusWidth:3,cuts:[5,0,5,0],
   clip:'polygon(5px 0px, 100% 0px, 100% 100%)',ring:'polygon(evenodd, 0px 0px, 100% 100%)',pointer:'none',content:'""',outline:'none',pending:false,hit:i!==1};
 });
 return {width:320,height:900,dpr:1,forced:true,reduced:true,variant:'default',effects:'false',same:true,
  list:{role:'tablist',tag:'DIV',ref:'DIV',orientation:'horizontal',cuts:[10,0,10,0],width:1,box:{left:24,top:396,width:218,height:40}},
  submitted:null,reset:null,formData:[],events:[],system:{Highlight:highlight,CanvasText:black},tabs};
};
function syntheticPixels(s){
 const groups=honeyTabsPoints(s),p={};
 for(const [name,points] of Object.entries(groups))p[name]=points.map(()=>white.slice(0,3));
 for(const t of s.tabs.filter(t=>!t.disabled)){
  p[t.id+'glyph']=p[t.id+'glyph'].map((_,i)=>i<5?black.slice(0,3):white.slice(0,3));
  const role=t.visible?[55,51,109]:black.slice(0,3);
  const probes=outlineWitnesses(t.box,[5,0,5,0],t.stroke);
  for(const [i,probe] of probes.entries())p[t.id+'edge'+i]=p[t.id+'edge'+i].map((_,j)=>probe.painted&&(!probe.thickness||j<t.stroke)?role.slice():white.slice(0,3));
 }
 return p;
}

test('Honey Tabs native state rejects stale, unlinked, wrong type, geometry, focus or preference receipts',()=>{
 const good=state();assert.doesNotThrow(()=>assertHoneyTabsState(good,expected));
 for(const mutate of [
  s=>s.same=false,s=>s.width=1440,s=>s.dpr=2,s=>s.reduced=false,s=>s.forced=false,s=>s.effects='true',
  s=>s.tabs[0].selected=false,s=>s.tabs[2].visible=false,s=>s.tabs[2].active=false,s=>s.tabs[1].disabled=false,
  s=>s.tabs[2].type='submit',s=>s.tabs[2].markerLeaked=true,s=>s.tabs[2].same=false,s=>s.tabs[0].ref='SPAN',
  s=>s.tabs[0].panel.linked=false,s=>s.tabs[0].stroke=3,s=>s.tabs[2].stroke=1,s=>s.tabs[2].pending=true,
  s=>s.tabs[2].frame=black,s=>s.list.cuts[0]=5,s=>s.tabs[0].cuts[2]=0,s=>s.submitted='true',
  s=>s.tabs[2].tabIndex=-1,s=>s.tabs[0].box.top=-1,
 ]){const bad=structuredClone(good);mutate(bad);assert.throws(()=>assertHoneyTabsState(bad,expected));}
});
test('same original Honey PNG oracle requires native label ink, each six-edge cut and independent one/three-pixel contours',()=>{
 const s=state(),p=syntheticPixels(s);const result=verifyHoneyTabsPaint(s,p,structuredClone(s),expected);
 assert.equal(result.a.frame,1);assert.equal(result.b.frame,3);assert(result.a.edge>=3&&result.b.edge>=3);
 const diagonal=outlineWitnesses(s.tabs[0].box,[5,0,5,0],1).findIndex(p=>p.label==='diagonal edge 2');
 const quiet=outlineWitnesses(s.tabs[2].box,[5,0,5,0],3).findIndex(p=>!p.painted);
 for(const mutate of [
  x=>x.aglyph=x.aglyph.map(()=>[255,255,255]),
  x=>x.bfill=[[0,0,0]],
  x=>x['aedge'+diagonal]=x['aedge'+diagonal].map(()=>[255,255,255]),
  x=>x['bedge'+quiet]=x['bedge'+quiet].map(()=>[55,51,109]),
  x=>x.bpeer=[[20,20,20]],
  x=>x['bedge0']=x['bedge0'].map(()=>[10,20,30]),
 ]){const bad=structuredClone(p);mutate(bad);assert.throws(()=>verifyHoneyTabsPaint(s,bad,s,expected));}
 const stale=structuredClone(s);stale.tabs[2].box.left++;
 assert.throws(()=>verifyHoneyTabsPaint(s,p,stale,expected));
});

test('ordinary Honey selected face remains distinct without a frame and inactive quiet probes reject phantom paint',()=>{
 const s=state(),e={width:1440,variant:'default',effects:false,selected:'a'};
 Object.assign(s,{width:1440,forced:false,reduced:false});
 const base=rgba(30,41,59),face=rgba(100,116,139),amber=rgba(255,200,120,230),paired=white;
 for(const t of s.tabs){
  const active=t.id==='a';Object.assign(t,{stroke:0,rest:0,active,visible:false,tabIndex:active?0:-1,base,
   fill:active?face:rgba(0,0,0,0),ink:active?paired:amber,roles:{...roles,selected:paired,inactive:amber}});
 }
 const points=honeyTabsPoints(s),p={};
 for(const t of s.tabs.filter(t=>!t.disabled)){
  const fill=t.selected?face.slice(0,3):base.slice(0,3),ink=t.ink.slice(0,3).map((v,i)=>Math.round(v*t.ink[3]/255+fill[i]*(1-t.ink[3]/255)));
  for(const [key,cells] of Object.entries(points).filter(([key])=>key.startsWith(t.id)))p[key]=cells.map((_,i)=>key.endsWith('peer')?base.slice(0,3):key.endsWith('glyph')&&i<5?ink.slice():fill.slice());
 }
 assert.equal(verifyHoneyTabsPaint(s,p,structuredClone(s),e).a.frame,0);
 const bad=structuredClone(p);bad.bquiet[0]=[255,208,64];assert.throws(()=>verifyHoneyTabsPaint(s,bad,s,e));
});

test('Honey native entry requires the actual connected outside predecessor and exactly one trusted Tab from that held node',()=>{
 assert.equal(typeof close.assertHoneyTabEntry,'function');
 const preparation={sameForm:true,connected:true,outside:true,notTablist:true,active:true,precedes:true,
   tag:'DIV',role:'tabpanel',tabIndex:0,precedingCount:8};
 const before={events:[['ArrowLeft',true,'b']],tabOrigins:[{same:true}]};
 const origin={same:true,trusted:true,connected:true,outside:true,notTablist:true,tag:'DIV',role:'tabpanel',tabIndex:0};
 const after={events:[...before.events,['Tab',true,null]],tabOrigins:[...before.tabOrigins,origin]};
 assert.doesNotThrow(()=>close.assertHoneyTabEntry(preparation,before,after));
 for(const field of ['sameForm','connected','outside','notTablist','active','precedes'])
  assert.throws(()=>close.assertHoneyTabEntry({...preparation,[field]:false},before,after));
 assert.throws(()=>close.assertHoneyTabEntry({...preparation,tabIndex:-1},before,after));
 assert.throws(()=>close.assertHoneyTabEntry({...preparation,precedingCount:0},before,after));
 for(const mutate of [
  a=>a.events[1][1]=false,a=>a.events.push(['Tab',true,null]),a=>a.events[1][2]='a',
  a=>a.tabOrigins[1].same=false,a=>a.tabOrigins[1].outside=false,a=>a.tabOrigins[1].connected=false,
  a=>a.tabOrigins[1].notTablist=false,a=>a.tabOrigins[1].tag='BUTTON',a=>a.tabOrigins[1].role='tablist',
 ]){const bad=structuredClone(after);mutate(bad);assert.throws(()=>close.assertHoneyTabEntry(preparation,before,bad));}
});
test('Honey mode and width changes cannot silently replace any held native form/list/tab host',()=>{
 assert.equal(typeof close.assertHoneyHeldAcrossMode,'function');
 const good=state();assert.doesNotThrow(()=>close.assertHoneyHeldAcrossMode(good));
 for(const mutate of [s=>s.same=false,s=>s.tabs[0].same=false,s=>s.tabs[1].same=false,s=>s.tabs[2].same=false,s=>s.tabs.pop(),s=>s.tabs[0].id='b']){
  const bad=structuredClone(good);mutate(bad);assert.throws(()=>close.assertHoneyHeldAcrossMode(bad));
 }
});

test('Honey predecessor reader selects only the immediate outside native stop, never the roving list or native target',()=>{
 assert.equal(typeof close.prepareHoneyTabPredecessor,'function');
 const previousGlobals=Object.fromEntries(['window','document','HTMLElement','Node'].map(k=>[k,Object.getOwnPropertyDescriptor(globalThis,k)]));
 const focused=[];
 class NativeNode{
  constructor(name,order,props={}){Object.assign(this,{name,order,tagName:'DIV',role:null,tabIndex:0,isConnected:true,hidden:false,tablist:false,children:[],...props});}
  contains(node){return this===node||this.children.includes(node);}
  compareDocumentPosition(node){return this.order<node.order?4:2;}
  closest(sel){return sel==='[role="tablist"]'&&this.tablist||sel==='[hidden],[inert]'&&this.hidden?this:null;}
  getClientRects(){return this.hidden?[]:[{}];}
  getAttribute(name){return name==='role'?this.role:null;}
  focus(options){focused.push([this.name,options]);document.activeElement=this.redirect??this;}
 }
 const panel=new NativeNode('prior active panel',1,{role:'tabpanel'}),form=new NativeNode('honey form',2,{tagName:'FORM',tabIndex:-1}),
  list=new NativeNode('honey list',3,{role:'tablist',tablist:true}),selected=new NativeNode('honey tab',4,{tagName:'BUTTON',role:'tab',tablist:true}),
  later=new NativeNode('later button',5,{tagName:'BUTTON'}),held={form};
 form.children=[list,selected];list.children=[selected];
 const doc={activeElement:null,querySelector:()=>form,querySelectorAll:()=>[panel,list,selected,later]};
 const globals={window:{__ariseHoneyTabsWitness:held},document:doc,HTMLElement:NativeNode,Node:{DOCUMENT_POSITION_FOLLOWING:4}};
 try{
  for(const [key,value] of Object.entries(globals))Object.defineProperty(globalThis,key,{value,writable:true,configurable:true});
  const receipt=close.prepareHoneyTabPredecessor('[data-honey-tabs-form]');
  assert.deepEqual(receipt,{sameForm:true,connected:true,outside:true,notTablist:true,active:true,precedes:true,tag:'DIV',role:'tabpanel',tabIndex:0,precedingCount:1});
  assert.strictEqual(held.predecessor,panel);assert.strictEqual(document.activeElement,panel);
  assert.deepEqual(focused,[['prior active panel',{preventScroll:true}]]);
  panel.tablist=true;assert.throws(()=>close.prepareHoneyTabPredecessor('[data-honey-tabs-form]'),/outside Honey native predecessor missing/);
  panel.tablist=false;panel.isConnected=false;assert.throws(()=>close.prepareHoneyTabPredecessor('[data-honey-tabs-form]'),/outside Honey native predecessor missing/);
  panel.isConnected=true;panel.redirect=selected;assert.throws(()=>close.prepareHoneyTabPredecessor('[data-honey-tabs-form]'),/did not retain preparatory focus/);
  assert.deepEqual(focused,[['prior active panel',{preventScroll:true}],['prior active panel',{preventScroll:true}]],'never script focus onto the roving list or selected tab');
 }finally{for(const [key,value] of Object.entries(previousGlobals)){if(value)Object.defineProperty(globalThis,key,value);else delete globalThis[key];}}
});
