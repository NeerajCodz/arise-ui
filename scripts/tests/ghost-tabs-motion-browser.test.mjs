import assert from 'node:assert/strict';
import test from 'node:test';
import { assertGhostTabsMotion } from '../ghost-tabs-motion-browser.mjs';
import * as ghostMotion from '../ghost-tabs-motion-browser.mjs';

const transition=(type,owner,property)=>({type,owner,property,trusted:true,pseudo:'',elapsed:type==='transitionend'?.15:0});
const fixture=(mode='on',width=320,selected=1,key='ArrowRight',origin=0)=>{
  const hot=mode==='on',off=mode==='off';
  const quiet={property:'all',duration:'0s',timing:'ease'};
  const st=(property)=>hot?{property,duration:'0.15s',timing:'cubic-bezier(0.4, 0, 0.2, 1)'}:quiet;
  return {
    same:true,noLeak:true,relay:true,path:'/ui/tabs',effects:!off,effectsAttribute:String(!off),forced:mode==='forced',reduced:mode==='reduced',
    width,dpr:1,client:width-15,page:width-15,root:{tag:'DIV',...quiet},
    list:{tag:'DIV',role:'tablist',orientation:'horizontal',...st('background-color, border-color')},
    tabs:[0,1,2].map(i=>({tag:'BUTTON',role:'tab',type:'button',text:'Tab '+(i+1),selected:String(i===selected),
      state:i===selected?'active':'inactive',disabled:false,id:'tab'+i,controls:'panel'+i,box:[20+i*75,200,90+i*75,230],
      tabIndex:i===selected?0:-1,focus:i===selected,focusVisible:i===selected,...st('color, background-color, box-shadow')})),
    panels:[0,1,2].map(i=>({tag:'DIV',role:'tabpanel',state:i===selected?'active':'inactive',hidden:i!==selected,visible:i===selected,
      id:'panel'+i,labelledby:'tab'+i,text:i===selected?'Content '+(i+1):'',tabIndex:0,...quiet})),
    pending:false,overflow:false,keys:[{key,owner:origin,trusted:true}],
    events:hot&&key!=='Tab'?[transition('transitionrun',selected,'color'),transition('transitionrun',0,'background-color'),
      transition('transitionend',selected,'color'),transition('transitionend',0,'background-color')]:[],
  };
};
const expected=(mode='on',width=320,selected=1)=>({mode,width,selected,key:'ArrowRight',origin:0,from:0,changed:true});
test('Ghost native Tabs motion accepts only real distinct linked selection and four preference modes',()=>{
  for(const width of [1440,320])for(const mode of ['on','off','reduced','forced']){
    assert.equal(assertGhostTabsMotion(fixture(mode,width),expected(mode,width)).events,mode==='on'?4:0);
  }
  const state=fixture('on',320,1,'Tab','previous');
  assert.doesNotThrow(()=>assertGhostTabsMotion(state,{mode:'on',width:320,selected:1,key:'Tab',origin:'previous'}));
});
test('Ghost Tabs native receipt rejects host, identity, real preference, linked state and geometry substitutions',()=>{
  for(const change of [
    s=>{s.same=false;},s=>{s.noLeak=false;},s=>{s.relay=false;},s=>{s.path='/other';},s=>{s.effectsAttribute=null;},s=>{s.forced=true;},
    s=>{s.list.role='DIV';},s=>{s.list.orientation='vertical';},s=>{s.tabs[0].tag='DIV';},s=>{s.tabs[1].type='submit';},
    s=>{s.tabs[0].selected=null;},s=>{s.tabs[0].id=s.tabs[1].id;},s=>{s.tabs[1].controls='unlinked';},s=>{s.panels[1].labelledby='wrong';},
    s=>{s.panels[1].hidden=true;},s=>{s.panels[2].visible=true;},s=>{s.panels[1].text='Wrong';},s=>{s.tabs[1].tabIndex=-1;},
    s=>{s.tabs[1].focusVisible=false;},s=>{s.tabs[0].focus=true;},s=>{s.tabs[2].box[2]=320;},s=>{s.client=0;},s=>{s.page=320;},
  ]){
    const bad=fixture();change(bad);assert.throws(()=>assertGhostTabsMotion(bad,expected()));
  }
});
test('Ghost Tabs requires genuine finite trusted owned transitions, and all quiet mode branches reject native motion',()=>{
  for(const change of [
    s=>{s.tabs[1].property='all';},s=>{s.tabs[1].duration='0s';},s=>{s.list.property='all';},s=>{s.list.timing='linear';},
    s=>{s.root.duration='0.15s';},s=>{s.panels[1].duration='0.15s';},s=>{s.keys[0].trusted=false;},s=>{s.keys[0].owner=1;},
    s=>{s.keys.push(s.keys[0]);},s=>{s.pending=true;},s=>{s.overflow=true;},s=>{s.events=[];},s=>{s.events.pop();},
    s=>{s.events[0].trusted=false;},s=>{s.events[0].pseudo='::before';},s=>{s.events[0].property='transform';},
    s=>{s.events[0].owner=2;},s=>{s.events[2].elapsed=.02;},s=>{s.events[0].type='transitioncancel';},
  ]){
    const bad=fixture();change(bad);assert.throws(()=>assertGhostTabsMotion(bad,expected()));
  }
  for(const mode of ['off','reduced','forced']){
    const motion=fixture(mode);motion.tabs[1].duration='0.15s';assert.throws(()=>assertGhostTabsMotion(motion,expected(mode)));
    const event=fixture(mode);event.events=[transition('transitionrun',1,'color')];assert.throws(()=>assertGhostTabsMotion(event,expected(mode)));
  }
});

const actualMotionSettings={mode:'on',width:1440,selected:2,focused:true,key:'ArrowRight',origin:1,from:1,changed:true};
const exactLabel='native Ghost Tabs on 1440 ArrowRight selected 2';
const actualEventError='actual native finite state-color/background/shadow transition';
const paintSnapshot=(s)=>{
  for(const [i,t] of s.tabs.entries()){
    t.color=i===1?'rgb(160, 180, 200)':'rgb(80, 90, 100)';
    t.background=i===1?'rgba(255, 255, 255, 0.05)':'rgba(0, 0, 0, 0)';
    t.shadow=i===1?'rgba(0, 0, 0, 0.1) 0px 1px 2px':'none';t.delay='0s';
  }
  return s;
};
test('Ghost targeted original finite transition timeout reports the final existing zero/overflow event chronology and both native selected snapshots',async()=>{
  assert.equal(typeof ghostMotion.checkGhostTabsMotionWithDiagnostic,'function');
  for(const count of [0,13]){
    const before=paintSnapshot(fixture('on',1440,1,'Tab','previous'));
    const after=paintSnapshot(fixture('on',1440,2,'ArrowRight',1));
    after.events=Array.from({length:count},(_,i)=>transition(i%2?'transitionend':'transitionrun',i%2?1:2,'color'));
    const earlier=structuredClone(after);earlier.events=Array.from({length:14},()=>transition('transitionrun',2,'color'));
    const states=[earlier,after];let reads=0,calls=0;const reports=[];
    const original=new Error('Timed out: '+exactLabel+' (AssertionError [ERR_ASSERTION]: '+actualEventError+')');
    const poll=async(label,fn)=>{
      assert.equal(label,exactLabel);for(let i=0;i<2;i++){calls++;await assert.rejects(fn(),error=>error.message===actualEventError);}throw original;
    };
    await assert.rejects(ghostMotion.checkGhostTabsMotionWithDiagnostic({poll,read:async()=>states[reads++],settings:actualMotionSettings,before,emit:s=>reports.push(s)}),error=>error===original);
    assert.equal(calls,2);assert.equal(reads,2);assert.equal(reports.length,1);
    const receipt=JSON.parse(reports[0].slice('Ghost Tabs original finite transition timeout '.length));
    assert.deepEqual(receipt.settings,actualMotionSettings);
    assert.equal(receipt.before.tabs[1].selected,'true');assert.equal(receipt.after.tabs[2].selected,'true');
    assert.equal(receipt.before.tabs[1].id,'tab1');assert.equal(receipt.after.tabs[2].controls,'panel2');
    assert.equal(receipt.before.tabs[1].color,'rgb(160, 180, 200)');
    assert.equal(receipt.after.tabs[2].property,'color, background-color, box-shadow');
    assert.equal(receipt.after.tabs[2].duration,'0.15s');
    assert.equal(receipt.after.eventCount,count);assert.deepEqual(receipt.after.events,after.events);
    assert.deepEqual(receipt.after.keys,[{key:'ArrowRight',owner:1,trusted:true}]);
  }
});
test('Ghost diagnostic never adds a success check/read or logs non-target, stale or read error evidence; preserves every original failure',async()=>{
  const before=paintSnapshot(fixture('on',1440,1,'Tab','previous')),good=paintSnapshot(fixture('on',1440,2,'ArrowRight',1));
  good.events=[transition('transitionrun',2,'color'),transition('transitionend',2,'color')];
  const call=ghostMotion.checkGhostTabsMotionWithDiagnostic;let reads=0,reports=0;
  const emit=()=>reports++,read=async()=>{reads++;return good;};
  assert.equal(await call({poll:async(label,fn)=>fn(),read,settings:actualMotionSettings,before,emit}),good);
  assert.equal(reads,1);assert.equal(reports,0);
  const bad=structuredClone(good);bad.events=[];
  const original=new Error('Timed out: '+exactLabel+' (AssertionError [ERR_ASSERTION]: '+actualEventError+')');
  const diagnosticOnly=async(label,fn)=>{await assert.rejects(fn());throw original;};
  await assert.rejects(call({poll:diagnosticOnly,read:async()=>bad,settings:actualMotionSettings,before,emit:()=>{throw Error('logger failure');}}),e=>e===original);
  const malformed=structuredClone(bad);Object.defineProperty(malformed.tabs[0],'color',{get(){throw Error('serialization fault');}});
  await assert.rejects(call({poll:diagnosticOnly,read:async()=>malformed,settings:actualMotionSettings,before,emit}),e=>e===original);
  const unrelated=structuredClone(bad);unrelated.same=false;
  await assert.rejects(call({poll:diagnosticOnly,read:async()=>unrelated,settings:actualMotionSettings,before,emit}),e=>e===original);
  let turn=0;
  await assert.rejects(call({poll:async(label,fn)=>{await assert.rejects(fn());await assert.rejects(fn());throw original;},read:async()=>{if(turn++)throw Error('late native read failed');return bad;},settings:actualMotionSettings,before,emit}),e=>e===original);
  const other=new Error('different poll failure');
  await assert.rejects(call({poll:async(label,fn)=>{await assert.rejects(fn());throw other;},read:async()=>bad,settings:actualMotionSettings,before,emit}),e=>e===other);
  assert.equal(reports,0);
});
