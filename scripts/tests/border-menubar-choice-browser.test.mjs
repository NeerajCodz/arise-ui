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
  assert.deepEqual(result.events,observation.events);assert.equal(result.activeControlled,false);
  const controlledDocument=Object.freeze({...document,activeElement:actual,getElementById:()=>actual});
  const direct=JSON.parse(JSON.stringify(runInNewContext('('+opening.readBorderOpeningBoundary.toString()+')("family")',{...context,document:controlledDocument})));
  assert.equal(direct.activeControlled,true);assert.deepEqual(direct.active,direct.controlled);
});

const entryIds=['unchecked','checked','mixed','locked','radio-a','radio-b'];
const entryValues=['false','true','mixed','true','true','false'];
const entryStates=['unchecked','checked','indeterminate','checked','checked','unchecked'];
function entryProof(){
  // Geometry/roles derived from the actual PR121 opening timeout; dynamic
  // Radix IDs are fixture values. Direct active===controlled is checked in
  // the next real browser read, not inferred from this fixture.
  const text='NewOpenSaveShow guidesShow gridMixed layersLockedView AView B';
  const tabbed={...openingTab(),root:['DIV','menubar'],same:false,pinnedConnected:false,height:900,dpr:1};
  const events=[...tabbed.events,['keydown','trigger','Enter',true,null]];
  const rows=entryIds.map((id,i)=>({id,tag:'DIV',role:i<4?'menuitemcheckbox':'menuitemradio',checked:entryValues[i],state:entryStates[i],
    disabled:i===3,registered:true,ref:'DIV',active:false,nested:0,
    box:[537,631+i*32,719,663+i*32],hit:i===0}));
  const last={...tabbed,active:text,trigger:['BUTTON','menuitem','trigger-id','menu-id','true'],
    menu:{tag:'DIV',role:'menu',id:'menu-id',label:'trigger-id',box:[532,530,724,828],shape:['none','0px'],items:['New','Open','Save',...entryIds],collection:9},rows,events};
  const describe=(tag,role,extra={})=>({tag,id:null,role,state:null,expanded:null,controls:null,labelledBy:null,tabindex:'-1',connected:true,focused:false,choice:null,checked:null,disabled:null,registered:false,text:'',box:[0,0,10,10],...extra});
  const root=describe('DIV','menubar',{tabindex:'0',text:'File'+text+'Edit',box:[531,486,894,526]});
  const trigger=describe('BUTTON','menuitem',{id:'trigger-id',state:'open',expanded:'true',controls:'menu-id',tabindex:'0',registered:true,text:'File',box:[536,490,587.328125,522]});
  const menu=describe('DIV','menu',{id:'menu-id',state:'open',labelledBy:'trigger-id',focused:true,text,box:[532,530,724,828]});
  const actions=['New','Open','Save'].map((name,i)=>describe('DIV','menuitem',{registered:true,text:name,box:[537,535+i*32,719,567+i*32]}));
  const choices=rows.map((row,i)=>describe('DIV',row.role,{choice:row.id,checked:row.checked,state:row.state,disabled:i===3?'true':null,registered:true,
    text:['Show guides','Show grid','Mixed layers','Locked','View A','View B'][i],box:row.box}));
  const boundary={root:{current:root,original:structuredClone(root),same:true},trigger:{current:trigger,original:structuredClone(trigger),same:true},
    active:menu,controlled:structuredClone(menu),activeControlled:true,hasFocus:true,menuCount:1,menus:[{node:structuredClone(menu),controlled:true,choiceCount:6,roleItemCount:9,collection:9,choiceRows:choices,roleItems:[...actions,...choices]}],
    eventCount:2,events,viewport:[1440,900,1],media:[false,false]};
  return {ctx:{width:1440,mode:'ordinary',tabbed},last,boundary};
}
function openingTab(){return {active:'trigger',hasFocus:true,width:1440,forced:false,reduced:false,trigger:['BUTTON','menuitem','trigger-id',null,'false'],menu:null,rows:[],events:[['keydown','prior','Tab',true,null]]};}

test('Border held actual native menu container may receive exactly one trusted ArrowDown before the unchanged New readiness predicate',async()=>{
  const f=entryProof(),reads=[],keys=[],reports=[];
  assert.equal(typeof opening.canEnterBorderNativeMenu,'function','missing bounded native menu container entry guard');
  assert.equal(opening.canEnterBorderNativeMenu(f.last,f.ctx,f.boundary),true);
  const done={...f.last,active:'New',events:[...f.last.events,['keydown','menu-entry','ArrowDown',true,null]]};
  let polls=0;
  const wait=async(label,predicate,observe)=>{
    polls++;assert.equal(label,openingLabel);
    assert.equal(predicate(f.last),false,'container focus is not the original New readiness');
    await observe(f.last);await observe(f.last); // a repeated snapshot cannot cause a second key
    await observe(done);assert.equal(predicate(done),true);return done;
  };
  const result=await opening.waitForBorderNativeOpening(wait,f.ctx,async()=>{reads.push('boundary');return f.boundary;},v=>reports.push(v),async()=>keys.push('ArrowDown'));
  assert.equal(result,done);assert.equal(polls,1);assert.deepEqual(reads,['boundary']);assert.deepEqual(keys,['ArrowDown']);assert.deepEqual(reports,[]);
  const already=entryProof(),untouched=[],read=[];
  const direct={...already.last,active:'New'};
  assert.equal(await opening.waitForBorderNativeOpening(async(label,predicate,observe)=>{assert.equal(label,openingLabel);await observe(direct);assert.ok(predicate(direct));return direct;},already.ctx,async()=>{read.push(true);return already.boundary;},()=>{},async()=>untouched.push(true)),direct);
  assert.deepEqual([read,untouched],[[],[]],'already-focused New retains original path');
});
test('Border native menu entry rejects unrelated/stale native focus, malformed menu/rows and untrusted opening sequence',async()=>{
  for(const mutate of [
    f=>f.ctx.tabbed.active='prior',f=>f.ctx.tabbed.events[0][3]=false,f=>f.last.hasFocus=false,f=>f.last.active='Open',
    f=>f.last.trigger[3]='another-menu',f=>f.last.menu.id='wrong',f=>f.last.menu.collection=10,f=>f.last.menu.items.reverse(),
    f=>f.last.rows[0].registered=false,f=>f.last.rows[2].checked='true',f=>f.last.rows[1].nested=1,f=>f.last.same=true,
    f=>f.last.pinnedConnected=true,f=>f.last.events[1][3]=false,f=>f.boundary.root.same=false,f=>f.boundary.trigger.same=false,
    f=>f.boundary.trigger.current.expanded='false',f=>f.boundary.activeControlled=false,f=>f.boundary.active.tabindex='0',
    f=>f.boundary.active.role='menuitem',f=>f.boundary.controlled.id='other',f=>f.boundary.menuCount=2,
    f=>f.boundary.menus[0].controlled=false,f=>f.boundary.menus[0].roleItems[0].text='Save',f=>f.boundary.menus[0].roleItems[0].disabled='true',
    f=>f.boundary.menus[0].roleItems[0].registered=false,f=>f.boundary.menus[0].choiceCount=5,
    f=>f.boundary.menus[0].choiceRows[2].checked='false',f=>f.boundary.eventCount=3,f=>f.boundary.events[1][3]=false,
    f=>f.boundary.viewport[0]=320,f=>f.boundary.media[0]=true
  ]){
    const f=entryProof();mutate(f);assert.equal(opening.canEnterBorderNativeMenu(f.last,f.ctx,f.boundary),false);
  }
  const f=entryProof(),error=openingError(),keys=[],reads=[];
  f.boundary.activeControlled=false;
  await assert.rejects(()=>opening.waitForBorderNativeOpening(async(label,predicate,observe)=>{
    assert.equal(label,openingLabel);await observe(f.last);await observe(f.last);assert.equal(predicate(f.last),false);throw error;
  },f.ctx,async()=>{reads.push(true);return f.boundary;},()=>{},async()=>keys.push(true)),actual=>actual===error);
  assert.deepEqual(keys,[]);assert.equal(reads.length,2,'one entry boundary plus original failure-only diagnostic');
  const valid=entryProof(),keyError=[];
  await assert.rejects(()=>opening.waitForBorderNativeOpening(async(_label,predicate,observe)=>{
    await observe(valid.last);await observe(valid.last);
    // The keyDown may have already focused New, but a rejected keyUp
    // must not be mistaken for a completed trusted native activation.
    const partial={...valid.last,active:'New',events:[...valid.last.events,['keydown','menu-entry','ArrowDown',true,null]]};
    await observe(partial);assert.equal(predicate(partial),false,'partial failed dispatch cannot satisfy original New readiness');
    throw error;
  },valid.ctx,async()=>valid.boundary,()=>{},async()=>{keyError.push(true);throw Error('key dispatch failed after keyDown');}),actual=>actual===error);
  assert.equal(keyError.length,1,'failed key always bounded to one attempt, original strict timeout preserved');
});
