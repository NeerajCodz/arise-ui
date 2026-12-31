
import assert from 'node:assert/strict';
import test from 'node:test';
import { scheduleTechPanelPowerLightEntry } from '../_power-light-motion';

type MockAnim = {playState:string; cancelled:number; finished:Promise<unknown>; finish():void; cancel():void};
function setup(){
  const view:any={};
  const reduced=new EventTarget() as EventTarget & {matches:boolean};
  const forced=new EventTarget() as EventTarget & {matches:boolean};
  reduced.matches=forced.matches=false;
  view.matchMedia=(query:string)=>{
    if(query.includes('reduced-motion'))return reduced;
    if(query.includes('forced-colors'))return forced;
    throw Error('unexpected media query '+query);
  };
  const owner=new EventTarget() as EventTarget & {isConnected:boolean;ownerDocument:any;contains:(node:any)=>boolean};
  const focused={};owner.isConnected=true;owner.contains=node=>node===focused;owner.ownerDocument={defaultView:view,activeElement:null};
  const calls:{index:number;keyframes:Keyframe[];options:KeyframeAnimationOptions;animation:MockAnim}[]=[];
  const digits=Array.from({length:3},(_,index)=>({animate(keyframes:Keyframe[],options:KeyframeAnimationOptions){
    let resolve!:()=>void,reject!:()=>void;
    const finished=new Promise<void>((ok,fail)=>{resolve=ok;reject=fail});
    const animation:MockAnim={playState:'running',cancelled:0,finished,finish(){this.playState='finished';resolve();},cancel(){this.playState='idle';this.cancelled++;reject();}};
    calls.push({index,keyframes,options,animation});return animation;
  }}));
  const row={parentElement:owner,isConnected:true,firstElementChild:{children:digits}};
  const consumed=new WeakSet<HTMLElement>();
  const launch=(enabled=true)=>scheduleTechPanelPowerLightEntry(row as unknown as HTMLElement,enabled,consumed);
  return {view,reduced,forced,owner,focused,digits,row,calls,consumed,launch};
}
const flush=async()=>{for(let i=0;i<5;i++)await Promise.resolve();};
const delays=(s:ReturnType<typeof setup>)=>s.calls.map(c=>[c.index,c.options.delay]); 

test('native Tech entry only: 0/80/160ms stagger, finite opacity, no retained end or replay on same owner',async()=>{
  const s=setup(),release=s.launch();
  assert.equal(s.calls.length,0);
  await flush();
  assert.deepEqual(s.calls.map(c=>[c.index,c.keyframes,c.options]),[0,1,2].map((index)=>[index,[{opacity:0},{opacity:1}],{duration:120,delay:index*80,fill:'backwards',easing:'linear'}]));
  s.calls.forEach(c=>c.animation.finish());await flush();
  s.owner.dispatchEvent(new Event('focusin'));release();
  assert.ok(s.calls.every(c=>c.animation.cancelled===0),'finished native paint remains final, not forcibly replayed');
  const next=s.launch();await flush();assert.equal(s.calls.length,3);next();
});

test('strict effect cleanup before queued activation cannot start detached work or consume the real mount',async()=>{
  const s=setup();const stale=s.launch();stale();const active=s.launch();await flush();
  assert.deepEqual(delays(s),[[0,0],[1,80],[2,160]]);active();await flush();
  assert.ok(s.calls.every(c=>c.animation.cancelled===1));
  const disconnected=setup();disconnected.row.isConnected=false; const off=disconnected.launch();await flush();off();assert.equal(disconnected.calls.length,0);
  disconnected.row.isConnected=true;const on=disconnected.launch();await flush();assert.equal(disconnected.calls.length,3);on();
});

test('disabled, forced, reduced, already focused and missing native animation consume safely and never replay on the same owner',async()=>{
  for(const name of ['off','forced','reduced','focus','unsupported'] as const){
    const s=setup(),original=s.digits[0].animate;
    if(name==='forced')s.forced.matches=true;
    if(name==='reduced')s.reduced.matches=true;
    if(name==='focus')s.owner.ownerDocument.activeElement=s.focused;
    if(name==='unsupported')delete (s.digits[0] as any).animate;
    const first=s.launch(name!=='off');await flush();first();assert.equal(s.calls.length,0,name);
    s.forced.matches=s.reduced.matches=false;s.owner.ownerDocument.activeElement=null;s.digits[0].animate=original;
    const next=s.launch();await flush();next();assert.equal(s.calls.length,0,name+' no replay');
  }
});

test('live native focus, media, and React cleanup cancel only owned entries once and never re-arm',async()=>{
  for(const cause of ['focus','forced','reduced','cleanup'] as const){
    const s=setup(),release=s.launch();await flush();assert.equal(s.calls.length,3);
    if(cause==='focus')s.owner.dispatchEvent(new Event('focusin'));
    if(cause==='forced'){s.forced.matches=true;s.forced.dispatchEvent(new Event('change'));}
    if(cause==='reduced'){s.reduced.matches=true;s.reduced.dispatchEvent(new Event('change'));}
    if(cause==='cleanup')release();
    s.reduced.matches=s.forced.matches=false;
    s.forced.dispatchEvent(new Event('change'));s.reduced.dispatchEvent(new Event('change'));release();await flush();
    assert.ok(s.calls.every(c=>c.animation.cancelled===1),cause+' cancel once');
    const next=s.launch();await flush();next();assert.equal(s.calls.length,3,cause+' no replay');
  }
});

test('native animate exception cancels partial ownership and later cleanup is idempotent',async()=>{
  const s=setup();s.digits[1].animate=()=>{throw Error('native animation unavailable')};
  const release=s.launch();await flush();release();await flush();
  assert.equal(s.calls.length,1);assert.equal(s.calls[0].animation.cancelled,1);
});

test('actual browser receipt rejects declaration-only timing, replay, wrong target or changed native state',async()=>{
  const {assertTechNativeEntryReceipt,assertStaticReceipt}=await import('../../../../../scripts/tech-panel-power-entry-browser.mjs');
  const timing=[0,80,160].map(delay=>({own:true,running:true,duration:120,delay,fill:'backwards',easing:'linear',frames:['0','1']}));
  const motion={sameHost:true,sameBody:true,markers:[.4,.1,0].map((opacity,i)=>({opacity,animations:[timing[i]]}))};
  const stable={sameHost:true,sameBody:true,markers:[1,1,1].map(opacity=>({opacity,animations:[]}))};
  const receipt={frames:[motion,stable],current:stable};
  assert.deepEqual(assertTechNativeEntryReceipt(receipt,'real window').opacities,[1,1,1]);
  assertStaticReceipt({frames:[stable],current:stable},'static');
  const changed=(mutate:(state:typeof receipt)=>void,expected:RegExp)=>{
    const value=structuredClone(receipt);mutate(value);
    assert.throws(()=>assertTechNativeEntryReceipt(value,'negative'),expected);
  };
  changed(r=>r.frames[0].markers[1].animations[0].delay=100,/exact finite/);
  changed(r=>r.frames[0].markers[0].animations[0].own=false,/owns animation/);
  changed(r=>{r.frames[0].markers.forEach(dot=>{dot.opacity=1})},/visual opacity stagger/);
  changed(r=>r.current.sameBody=false,/changed host/);
  changed(r=>r.current.markers[0].animations=[timing[0]],/retained motion/);
  assert.throws(()=>assertStaticReceipt(receipt,'replay'),/no entry or replay/);
});
