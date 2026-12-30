import assert from 'node:assert/strict';
import test from 'node:test';
import {assertDisclosureSample,assertDisclosureActivation,assertMeasuredEntry,assertNoDisclosureReplay} from '../collapsible-motion-browser.mjs';

const row=overrides=>({
  name:'native',same:true,connected:true,triggerTag:'BUTTON',tag:'DIV',type:'button',marker:'entry',
  controls:'native-content',id:'native-content',expanded:'true',triggerState:'open',state:'open',hidden:false,
  width:180,height:48,measured:48,text:'existing',childCount:1,gate:false,animation:'none',active:[],overflow:'visible',opacity:1,
  rootRef:'DIV',triggerRef:'BUTTON',contentRef:'DIV',events:[],clicks:[],...overrides,
});
const closed=()=>row({expanded:'false',state:'closed',triggerState:'closed',hidden:true,height:0,text:'',childCount:0});
const start={type:'animationstart',name:'arise-collapsible-enter',trusted:true,elapsed:0,state:'open',gate:true,
  hidden:false,overflow:'hidden',height:16,measured:48,opacity:.85,active:[{duration:180}]};
const end={type:'animationend',name:'arise-collapsible-enter',trusted:true,elapsed:.18};

test('native disclosure oracle rejects hidden tabbable-content regressions, persistent paint and replaced semantic/ref hosts',()=>{
  assert.doesNotThrow(()=>assertDisclosureSample(row(),{open:true,packed:true}));
  assert.doesNotThrow(()=>assertDisclosureSample(closed(),{open:false}));
  for(const damage of [{same:false},{marker:null},{controls:'wrong'},{contentRef:'SECTION'},{hidden:true},
    {height:28},{gate:true},{animation:'arise-collapsible-enter'},{active:[{}]},{overflow:'hidden'},{opacity:.85}])
    assert.throws(()=>assertDisclosureSample(row(damage),{open:true,packed:true}));
  for(const damage of [{height:1},{text:'stranded closed child'},{childCount:1},{hidden:false},{gate:true},{animation:'exit'}])
    assert.throws(()=>assertDisclosureSample({...closed(),...damage},{open:false}));
});

test('one-shot entry oracle demands trusted measured actual animation, normal completion or real cancellation, and no restored replay',()=>{
  const before=closed(),after=row({clicks:[{trusted:true}],events:[start,end]});
  assert.doesNotThrow(()=>assertDisclosureActivation(before,after));
  assert.doesNotThrow(()=>assertMeasuredEntry(before,after));
  for(const events of [[],[start],[{...start,trusted:false},end],[{...start,height:48},end],
    [{...start,overflow:'visible'},end],[{...start,active:[]},end],[start,{...end,elapsed:.5}],[start,end,start]])
    assert.throws(()=>assertMeasuredEntry(before,{...after,events}));
  assert.throws(()=>assertDisclosureActivation(before,{...after,clicks:[{trusted:false}]}));
  const cancel={...end,type:'animationcancel',elapsed:.04};
  assert.doesNotThrow(()=>assertMeasuredEntry(before,{...after,events:[start,cancel]},false));
  assert.doesNotThrow(()=>assertNoDisclosureReplay(after,after));
  for(const damage of [{events:[start,end,start]},{gate:true},{active:[{}]},{same:false},{expanded:'false'}])
    assert.throws(()=>assertNoDisclosureReplay(after,{...after,...damage}));
});
