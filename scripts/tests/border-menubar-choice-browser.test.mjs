import assert from 'node:assert/strict';
import test from 'node:test';
import {runInNewContext} from 'node:vm';
import { assertBorderChoicePaint } from '../border-menubar-choice-browser.mjs';

const white=[255,255,255,255],black=[0,0,0,255],highlight=[5,0,72,204],actual=[55,51,109,255];
const makeRow=(id,state,kind,active=false)=>({id,state,role:id.startsWith('radio')?'menuitemradio':'menuitemcheckbox',active,ink:black,
  indicator:kind==='none'?null:{state},glyphs:kind==='none'?[]:[{kind,shown:true,ink:black}],
  outline:['solid','2px','-2px','rgba(5, 0, 72, 0.8)'],focusInk:highlight});
const rows=[
  makeRow('unchecked','unchecked','none',true),makeRow('checked','checked','check'),
  makeRow('mixed','indeterminate','mixed'),makeRow('locked','checked','check'),
  makeRow('radio-a','checked','radio'),makeRow('radio-b','unchecked','none'),
];
const before={same:true,hasFocus:true,dpr:1,active:'unchecked',forced:true,highlight:'rgba(5, 0, 72, 0.8)',highlightInk:highlight,ordinaryFocus:black,rows};
const mark=(id,kind,positions,predicate)=>({id,kind,peer:[...white],positions,pixels:positions.map((p,i)=>predicate(p,i)?[...black]:[...white])});
const matrix=(w,h)=>Array.from({length:w*h},(_,i)=>[i%w,Math.floor(i/w)]);
const proof=()=>({before:structuredClone(before),after:structuredClone(before),focusPeer:[...white],focusStrip:[white,actual,actual,white,white].map(x=>[...x]),marks:[
  mark('unchecked','none',matrix(3,3),()=>false),
  mark('checked','check',matrix(8,8),([x,y])=>x===y),
  mark('mixed','mixed',matrix(10,5),([x,y])=>y===2&&x>1&&x<9),
  mark('radio-a','radio',matrix(8,8),([x,y])=>x>=2&&x<=5&&y>=2&&y<=5),
  mark('radio-b','none',matrix(3,3),()=>false),
]});
test('Border actual two inset forced focus pixels and real check, mixed, dot and quiet unchecked loci',()=>{
  const actual=assertBorderChoicePaint(proof());
  assert.ok(actual.focus>11);assert.deepEqual(actual.counts,{unchecked:0,checked:8,mixed:7,'radio-a':16,'radio-b':0});
  const ordinary=proof(),blue=[0,217,255,255],dark=[10,14,20,255];
  for(const s of [ordinary.before,ordinary.after]){s.forced=false;s.ordinaryFocus=dark;s.rows[0].focusInk=dark;s.rows[0].ink=dark;}
  ordinary.focusPeer=blue;ordinary.focusStrip=[black,dark,dark,blue,blue];
  ordinary.marks[0].peer=blue;ordinary.marks[0].pixels=ordinary.marks[0].pixels.map(()=>blue);
  assert.ok(assertBorderChoicePaint(ordinary).focus>10);
});
test('Border physical receipt rejects leaked unchecked marks, wrong mixed/radio shape, missing checks, low contrast, wrong state/role and stale host/focus',()=>{
  const mutants=[
    p=>{p.after.same=false},
    p=>{p.before.rows[0].active=p.after.rows[0].active=false},
    p=>{p.before.rows[0].focusInk=p.after.rows[0].focusInk=black},
    p=>{p.before.rows[0].outline[2]=p.after.rows[0].outline[2]='-1px'},
    p=>{p.focusStrip[1]=white},
    p=>{p.focusStrip[3]=actual},
    p=>{p.focusStrip[4]=[254,254,254,255]},
    p=>{p.before.rows[0].indicator=p.after.rows[0].indicator={state:'checked'}},
    p=>{p.marks[0].pixels[4]=black},
    p=>{p.marks[4].pixels[2]=black},
    p=>{p.marks[1].pixels=p.marks[1].pixels.map(()=>white)},
    p=>{p.marks[2].pixels=p.marks[2].positions.map(([x,y])=>x===y?black:white)},
    p=>{p.marks[3].pixels=p.marks[3].positions.map(([x,y])=>y===3?black:white)},
    p=>{p.before.rows[2].glyphs[0].kind=p.after.rows[2].glyphs[0].kind='check'},
    p=>{p.before.rows[3].state=p.after.rows[3].state='unchecked';p.before.rows[1].glyphs[0].ink=p.after.rows[1].glyphs[0].ink=highlight},
    p=>{p.marks[1].peer=[0,0,0,255]},
  ];
  for(const mutate of mutants){const p=proof();mutate(p);assert.throws(()=>assertBorderChoicePaint(p),{code:'ERR_ASSERTION'});}
});

import * as opening from '../border-menubar-choice-browser.mjs';

const openingLabel='actual keyboard opens real Border menu and choices mount';
const openingError=()=>new Error('Timed out: Border native Menubar '+openingLabel);
const tabbed={active:'trigger',hasFocus:true,width:1440,forced:false,reduced:false,trigger:['BUTTON','menuitem','trigger-id',null,'false'],
  menu:null,rows:[],events:[['keydown','prior','Tab',true,null]]};
const observed={...tabbed,active:'trigger',trigger:['BUTTON','menuitem','trigger-id','menu-id','true'],
  menu:{id:'menu-id',role:'menu'},rows:[{id:'unchecked',role:'menuitemcheckbox'}],
  events:[...tabbed.events,['keydown','trigger','Enter',true,null]]};
const finished={...observed,active:'New',rows:Array.from({length:6},(_,i)=>({id:String(i)}))};
const boundary={root:{same:true},trigger:{same:true},active:{tag:'BUTTON',role:'menuitem',id:'trigger-id'},
  controlled:{role:'menu',id:'menu-id'},menus:[{id:'menu-id',choiceRows:[{role:'menuitemcheckbox'}]}],
  events:observed.events,viewport:[1440,900,1],media:[false,false]};

test('Border exact original opening timeout retains the last real poll read, native boundary and exact error',async()=>{
  assert.equal(typeof opening.waitForBorderNativeOpening,'function','missing failure-only native opening diagnostic');
  const error=openingError(),logs=[],calls=[];
  const wait=async(label,predicate,observe)=>{
    assert.equal(label,openingLabel);observe(tabbed);assert.equal(predicate(tabbed),false);
    observe(observed);assert.equal(predicate(observed),false);throw error;
  };
  await assert.rejects(()=>opening.waitForBorderNativeOpening(wait,{width:1440,mode:'ordinary',tabbed},async()=>{calls.push('boundary');return boundary;},value=>logs.push(value)),e=>e===error);
  assert.deepEqual(calls,['boundary']);assert.equal(logs.length,1);
  const prefix='Border Menubar native opening timeout: ';assert.ok(logs[0].startsWith(prefix));
  const receipt=JSON.parse(logs[0].slice(prefix.length));
  assert.deepEqual(receipt.tabbed,tabbed);assert.deepEqual(receipt.last,observed);assert.deepEqual(receipt.boundary,boundary);
  assert.deepEqual([receipt.width,receipt.mode],[1440,'ordinary']);
});

test('Border opening diagnostic adds no successful-path read and cannot replace another or original timeout error',async()=>{
  assert.equal(typeof opening.waitForBorderNativeOpening,'function','missing failure-only native opening diagnostic');
  const calls=[],logs=[];
  const success=await opening.waitForBorderNativeOpening(async(label,predicate,observe)=>{
    assert.equal(label,openingLabel);observe(tabbed);assert.equal(predicate(tabbed),false);
    observe(finished);assert.equal(predicate(finished),true);return finished;
  },{width:1440,mode:'ordinary',tabbed},async()=>{calls.push(true);return boundary;},v=>logs.push(v));
  assert.equal(success,finished);assert.deepEqual([calls,logs],[[],[]]);
  for(const scenario of [
    {error:new Error('Timed out: Border native Menubar first unchecked choice skips ghost actions')},
    {error:openingError(),width:320},{error:openingError(),mode:'forced'},
    {error:openingError(),tabbed:{...tabbed,active:'prior'}},{error:openingError(),last:finished},
  ]){
    const e=scenario.error,read=[],reports=[];
    await assert.rejects(()=>opening.waitForBorderNativeOpening(async(_label,_predicate,observe)=>{observe(scenario.last??observed);throw e;},
      {width:scenario.width??1440,mode:scenario.mode??'ordinary',tabbed:scenario.tabbed??tabbed},
      async()=>{read.push(true);return boundary;},v=>reports.push(v)),actual=>actual===e);
    assert.deepEqual([read,reports],[[],[]]);
  }
  const error=openingError(),wait=async(_label,_predicate,observe)=>{observe(null);throw error;};
  const reports=[];
  await assert.rejects(()=>opening.waitForBorderNativeOpening(wait,{width:1440,mode:'ordinary',tabbed},async()=>boundary,v=>reports.push(v)),e=>e===error);
  assert.equal(JSON.parse(reports[0].split('timeout: ')[1]).last,null);
  await assert.rejects(()=>opening.waitForBorderNativeOpening(wait,{width:1440,mode:'ordinary',tabbed},async()=>{throw Error('boundary unavailable');}),e=>e===error);
  await assert.rejects(()=>opening.waitForBorderNativeOpening(wait,{width:1440,mode:'ordinary',tabbed},async()=>boundary,()=>{throw Error('logger failed');}),e=>e===error);
});

test('Border native opening boundary reads actual connected trigger, focus, menu and choice candidates without interaction',()=>{
  assert.equal(typeof opening.readBorderOpeningBoundary,'function','missing bounded native DOM opening reader');
  class Node {
    constructor(tag,attrs={},text='',rect=[0,0,10,10]){this.tagName=tag;this.attrs=attrs;this.textContent=text;this.rect=rect;this.id=attrs.id??'';this.isConnected=true;}
    getAttribute(k){return this.attrs[k]??null;}
    hasAttribute(k){return Object.prototype.hasOwnProperty.call(this.attrs,k);}
    getBoundingClientRect(){const [left,top,right,bottom]=this.rect;return {left,top,right,bottom};}
  }
  const root=new Node('DIV',{role:'menubar'}),trigger=new Node('BUTTON',{role:'menuitem',id:'trigger-id','aria-expanded':'true','aria-controls':'claimed-id','data-state':'open'},'File');
  const actual=new Node('DIV',{role:'menu',id:'actual-id','aria-labelledby':'trigger-id','data-state':'open'},'NewShow guides');
  const item=new Node('DIV',{role:'menuitem','data-radix-collection-item':''},'New');
  const choice=new Node('DIV',{role:'menuitemcheckbox','aria-checked':'false','data-state':'unchecked','data-border-choice':'unchecked','data-radix-collection-item':''},'Show guides');
  root.querySelectorAll=()=>[trigger];actual.querySelectorAll=sel=>sel==='[data-radix-collection-item]'?[item,choice]:sel==='[data-border-choice]'?[choice]:[item,choice];
  const observation={root,trigger,events:[['keydown','trigger','Enter',true,null]]};
  const document={activeElement:item,hasFocus:()=>true,querySelector:()=>root,getElementById:()=>null,querySelectorAll:()=>[actual]};
  for(const node of [root,trigger,actual,item,choice])Object.freeze(node);
  Object.freeze(document);Object.freeze(observation);
  const context={document,window:{__borderChoiceObservation:observation},innerWidth:1440,innerHeight:900,devicePixelRatio:1,matchMedia:()=>({matches:false})};
  const result=JSON.parse(JSON.stringify(runInNewContext('('+opening.readBorderOpeningBoundary.toString()+')("family")',context)));
  assert.equal(result.trigger.same,true);assert.equal(result.trigger.current.connected,true);assert.equal(result.trigger.current.expanded,'true');
  assert.equal(result.trigger.current.controls,'claimed-id');assert.equal(result.active.role,'menuitem');assert.equal(result.active.text,'New');
  assert.equal(result.controlled,null);assert.equal(result.menuCount,1);assert.equal(result.menus[0].node.id,'actual-id');
  assert.deepEqual(result.menus[0].choiceRows.map(r=>[r.choice,r.role,r.checked]),[['unchecked','menuitemcheckbox','false']]);
  assert.deepEqual(result.events,observation.events);
});
