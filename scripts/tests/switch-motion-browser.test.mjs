import assert from 'node:assert/strict';
import test from 'node:test';
import { assertSwitchSample, assertSwitchChange } from '../switch-motion-browser.mjs';

const staticPaint = { property:'none', duration:'0s', active:[], finite:[] };
const trackPaint = { property:'color, background-color, border-color', duration:'0.15s', active:[], finite:[] };
const thumbPaint = { property:'transform, translate, scale, rotate', duration:'0.15s', active:[], finite:[] };
const events = ['transitionrun','transitionstart','transitionend'].map((type,i) => ({
  type, property:'translate', trusted:true, elapsed:i === 2 ? .15 : 0,
}));
const sample = overrides => ({
  id:'switch-motion-rtl', same:true, tag:'BUTTON', role:'switch', type:'button', marker:'auto',
  leakedAnimated:false, label:'Switch RTL', linkedLabel:true, direction:'rtl',
  checked:'false', state:'unchecked', thumbState:'unchecked', ref:'BUTTON',
  rootPaint:trackPaint, thumbPaint, width:44,height:24,thumbWidth:16,thumbHeight:16,
  centerX:30, focused:true, focusVisible:true, events:[], clicks:[], keys:[],
  ...overrides,
});
const options = { checked:false, immediate:false, direction:'rtl', packed:true };

test('browser oracle demands actual public native identity, label, state, ref and original or immediate computed motion', () => {
  assert.doesNotThrow(()=>assertSwitchSample(sample(),options));
  for (const damage of [
    { same:false }, { marker:undefined }, { leakedAnimated:true }, { linkedLabel:false }, { ref:'DIV' },
    { state:'checked' }, { thumbState:'checked' }, { direction:'ltr' }, { centerX:45 },
    { rootPaint:staticPaint }, { thumbPaint:{...thumbPaint,duration:'0.25s'} },
  ]) assert.throws(()=>assertSwitchSample(sample(damage),options));
  const stat = sample({marker:'static',rootPaint:staticPaint,thumbPaint:staticPaint});
  assert.doesNotThrow(()=>assertSwitchSample(stat,{...options,immediate:true,marker:'static'}));
  for (const damage of [{rootPaint:trackPaint},{thumbPaint}, { thumbPaint:{...staticPaint,active:['translate']} }])
    assert.throws(()=>assertSwitchSample({...stat,...damage},{...options,immediate:true,marker:'static'}));
});

test('browser oracle requires trusted actual normal motion/RTL, native activation and no static transition events', () => {
  const before=sample(), after=sample({checked:'true',state:'checked',thumbState:'checked',centerX:14,
    events,clicks:[{trusted:true,detail:0}],keys:[{trusted:true,code:'Space'}]});
  const detail={immediate:false,keyboard:true,direction:'rtl'};
  assert.doesNotThrow(()=>assertSwitchChange(before,after,detail));
  for (const damage of [
    {centerX:37},{checked:'false'},{width:47},{focused:false},{focusVisible:false},
    {clicks:[{trusted:false,detail:0}]},{clicks:[{trusted:true,detail:1}]},{keys:[]},
    {events:[]},{events:events.filter(event=>event.type!=='transitionstart')},
    {events:events.map(event=>({...event,trusted:false}))},
    {events:events.map(event=>({...event,elapsed:.3}))}
  ]) assert.throws(()=>assertSwitchChange(before,{...after,...damage},detail));
  const stat={...after,rootPaint:staticPaint,thumbPaint:staticPaint,events:[]};
  assert.doesNotThrow(()=>assertSwitchChange(before,stat,{...detail,immediate:true}));
  assert.throws(()=>assertSwitchChange(before,{...stat,events},{...detail,immediate:true}));
});


test('Angular RTL pre-activation receipt requires settled finite paint, mirrored unchecked geometry and unchanged full event history', () => {
  const id='switch-angular-corner';
  const ltr=sample({id,direction:'ltr',centerX:14});
  const settled=sample({id,centerX:30,events});
  const detail={...options,packed:false,rtlSetup:{ltr,previous:settled}};
  assert.doesNotThrow(()=>assertSwitchSample(settled,detail));
  const cancel={type:'transitioncancel',property:'translate',trusted:true,elapsed:.04};
  for (const [reason,damage] of [
    ['active track',{rootPaint:{...trackPaint,active:['background-color']}}],
    ['active thumb',{thumbPaint:{...thumbPaint,active:['translate']}}],
    ['finite setup motion',{thumbPaint:{...thumbPaint,finite:[{name:'translate',endTime:150,playState:'running'}]}}],
    ['unsettled mirror',{centerX:26}],
    ['dimension change',{width:47}],
    ['replaced native host',{same:false}],
    ['late setup cancel',{events:[...events,cancel]}],
    ['lost setup events',{events:[]}],
    ['activation during setup',{clicks:[{trusted:true,detail:1}]}],
  ]) assert.throws(()=>assertSwitchSample({...settled,...damage},detail),reason);
  const after={...settled,checked:'true',state:'checked',thumbState:'checked',centerX:14,
    clicks:[{trusted:true,detail:1}],events:[...events,...events]};
  const toggle={immediate:false,direction:'rtl'};
  assert.doesNotThrow(()=>assertSwitchChange(settled,after,toggle));
  assert.throws(()=>assertSwitchChange(settled,{...after,events:[...events,cancel,...events]},toggle),
    /genuine thumb transition/,'a real cancellation after the certified baseline is not filtered');
});
