import assert from 'node:assert/strict';
import test from 'node:test';
import {verifyTooltipOwnership} from '../default-tooltip-browser.mjs';

const start={type:'animationstart',pseudo:'::after',trusted:true,seconds:0,duration:'0.16s',pointer:'none'};
const end={...start,type:'animationend',seconds:.16};
const opts={tag:'DIV',caller:'owned',ref:'DIV',opacity:'0.72',transform:'scale(1)',requireClass:true};
const fixture=()=>({width:320,height:900,scroll:320,
  t:{tag:'BUTTON',focus:true,id:'owned-hint',box:[120,160,72,30]},
  c:{tag:'DIV',state:'instant-open',side:'bottom',box:[118,194,77,24],marker:false,effects:false,caller:'owned',ref:'DIV',opacity:'0.72',transform:'scale(1)',callerClass:true},
  role:'tooltip',owned:true,events:[start,end]});

test('normal Default Tooltip witness accepts only one real owned pseudo-native entry',()=>{
  assert.doesNotThrow(()=>verifyTooltipOwnership(fixture(),'normal','good',opts));
  for (const [name,events] of [
    ['fake',[{...start,trusted:false},end]],
    ['root',[{...start,pseudo:''},end]],
    ['wrong duration',[{...start,duration:'0.32s'},end]],
    ['hit blocking',[{...start,pointer:'auto'},end]],
    ['replay',[start,end,start,end]],
    ['truncated',[start]],
  ]) assert.throws(()=>verifyTooltipOwnership({...fixture(),events},'normal',name,opts));
});
test('quiet Tooltip witness rejects replay, stale ownership and native admission regressions',()=>{
  const quiet={...fixture(),events:[]};
  assert.doesNotThrow(()=>verifyTooltipOwnership(quiet,'quiet','quiet',opts));
  for(const x of [{...quiet,owned:false},{...quiet,events:[start]},{...quiet,c:{...quiet.c,marker:true}},{...quiet,c:{...quiet.c,effects:true}},{...quiet,c:{...quiet.c,box:[290,194,77,24]}},{...quiet,c:{...quiet.c,transform:''}},{...quiet,c:{...quiet.c,callerClass:false}}]){
    assert.throws(()=>verifyTooltipOwnership(x,'quiet','bad fixture',opts));
  }
});
