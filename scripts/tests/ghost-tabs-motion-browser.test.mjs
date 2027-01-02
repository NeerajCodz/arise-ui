import assert from 'node:assert/strict';
import test from 'node:test';
import { assertGhostTabsMotion } from '../ghost-tabs-motion-browser.mjs';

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
