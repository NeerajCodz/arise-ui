import assert from 'node:assert/strict';
import test from 'node:test';

const load=()=>import('../../src/ui/components/_shared/collapsible-entry.ts');

test('entry gate arms only an actual new native open; focus/media/animation consumption cannot replay a still-open disclosure',async()=>{
  const { createCollapsibleEntryGate }=await load();
  const gate=createCollapsibleEntryGate(false);
  assert.equal(gate.update(false,false,true),false,'initially closed');
  assert.equal(gate.update(true,false,true),true,'actual first open');
  assert.equal(gate.consume(),false,'focus/media/animation end cancels or completes');
  for(let i=0;i<3;i++)assert.equal(gate.update(true,false,true),false,'same open cannot replay on restored focus/media');
  assert.equal(gate.update(false,false,true),false,'actual close immediate');
  assert.equal(gate.update(true,false,false),false,'open while preference/focus/caller prevents animation');
  assert.equal(gate.update(true,false,true),false,'restoration is not another open');
  assert.equal(gate.update(false,false,true),false);
  assert.equal(gate.update(true,false,true),true,'actual rapid reopen independently arms');
  assert.equal(gate.update(true,false,true),true,'unrelated same-state observation does not consume active entry');
  assert.equal(gate.update(true,true,true),true,'observed batched close/reopen permits a new entry');
  assert.equal(gate.consume(),false);
  assert.equal(gate.update(true,false,true),false);
  assert.equal(createCollapsibleEntryGate(true).update(true,false,true),false,'initial already-open/hydrated host does not replay');
});

test('native ref composition preserves React 19 cleanup and caller object refs without stale-node clears',async()=>{
  const { attachCollapsibleNativeRef }=await load();
  const first={},second={},local={current:null},object={current:null};
  const cleanupOne=attachCollapsibleNativeRef(local,object,first);
  assert.equal(local.current,first);assert.equal(object.current,first);
  const cleanupTwo=attachCollapsibleNativeRef(local,object,second);
  cleanupOne();
  assert.equal(local.current,second);assert.equal(object.current,second);
  cleanupTwo();
  assert.equal(local.current,null);assert.equal(object.current,null);
  const calls=[];
  const callback=node=>{calls.push(node);if(node)return()=>calls.push('cleanup');};
  const cleanup=attachCollapsibleNativeRef(local,callback,first);
  cleanup();cleanup();
  assert.deepEqual(calls,[first,'cleanup']);
  assert.equal(local.current,null);
  const legacy=[];
  attachCollapsibleNativeRef(local,node=>{legacy.push(node);},second)();
  assert.deepEqual(legacy,[second,null]);
  assert.equal(local.current,null);
});

test('actual host-boundary observer consumes focus/media/owner CSS and ignores stale prior animation cancellation without late reactivation',async()=>{
  const {observeCollapsibleEntry}=await load();
  const attrs=new Set(),queries=new Map();
  class Media extends EventTarget {
    matches=false;
    change(matches){this.matches=matches;const event=new Event('change');Object.defineProperty(event,'matches',{value:matches});this.dispatchEvent(event);}
  }
  let observe;
  class Observer {
    constructor(callback){this.callback=callback;observe=this;}
    observe(_node,options){this.connected=true;this.filter=options.attributeFilter;}
    disconnect(){this.connected=false;}
    emit(oldValue,attributeName='data-state'){if(this.connected&&this.filter.includes(attributeName))this.callback([{oldValue,attributeName}]);}
  }
  const normalStyle={animationName:'arise-collapsible-enter',animationDuration:'0.18s',animationIterationCount:'1',
    animationPlayState:'running',animationDelay:'0s',animationFillMode:'none'};
  let override,focus=false,animations=[];
  const view={
    MutationObserver:Observer,
    matchMedia(query){const media=new Media();queries.set(query,media);return media;},
    getComputedStyle(){return override??normalStyle;},
  };
  const node=Object.assign(new EventTarget(),{
    ownerDocument:{defaultView:view},dataset:{state:'closed'},isConnected:true,hidden:true,
    setAttribute(name){attrs.add(name);},removeAttribute(name){attrs.delete(name);},hasAttribute:name=>attrs.has(name),matches:()=>focus,getAnimations:()=>animations,
  });
  const armed=()=>attrs.has('data-arise-collapsible-entry-active');
  const state=value=>{const previous=node.dataset.state;node.dataset.state=value;node.hidden=value==='closed';observe.emit(previous);};
  const event=type=>{const value=new Event(type);Object.defineProperty(value,'animationName',{value:'arise-collapsible-enter'});node.dispatchEvent(value);};
  const release=observeCollapsibleEntry(node);
  assert.equal(armed(),false);
  state('open');assert.equal(armed(),true);
  focus=true;node.dispatchEvent(new Event('focusin'));assert.equal(armed(),false);
  focus=false;state('open');assert.equal(armed(),false);
  state('closed');state('open');assert.equal(armed(),true);
  const reduced=queries.get('(prefers-reduced-motion: reduce)');
  reduced.change(true);assert.equal(armed(),false);reduced.change(false);state('open');assert.equal(armed(),false);
  state('closed');state('open');assert.equal(armed(),true);
  animations=[{animationName:'arise-collapsible-enter',playState:'running'}];
  event('animationcancel');assert.equal(armed(),true,'queued cancellation must not consume a newer actual active entry');
  animations=[];event('animationend');assert.equal(armed(),false);
  state('open');assert.equal(armed(),false);
  state('closed');override={...normalStyle,animationDuration:'2s'};state('open');assert.equal(armed(),false,'caller timing is not library-owned finite animation');
  override=undefined;state('open');assert.equal(armed(),false,'caller override restoration cannot replay');
  state('closed');state('open');assert.equal(armed(),true);
  // Actual owner style can change while a native entry is already underway.
  // A pause need not dispatch animationcancel/end, so the scoped observer
  // must consume that open's gate independently of CSS animation events.
  override={...normalStyle,animationPlayState:'paused'};
  observe.emit('', 'style');
  assert.equal(armed(),false,'caller mid-entry inline pause must not strand the owned gate');
  override=undefined;observe.emit('animation-play-state:paused','style');
  assert.equal(armed(),false,'restoring inline play state on the same open must not replay');
  state('closed');state('open');assert.equal(armed(),true);
  observe.emit('p-3','class');assert.equal(armed(),true,'unrelated actual caller class change retains owned entry');
  override={...normalStyle,animationDuration:'2s'};observe.emit('p-3','class');
  assert.equal(armed(),false,'caller mid-entry class timing override must consume the gate');
  override=undefined;observe.emit('closed','class');
  assert.equal(armed(),false,'caller class old value closed is not a native data-state opening');
  state('closed');state('open');assert.equal(armed(),true);
  override={...normalStyle,animationName:'caller-animation'};observe.emit('p-3','class');
  assert.equal(armed(),false,'caller animation name overrides the library entry');
  override=undefined;observe.emit('', 'style');assert.equal(armed(),false);
  state('closed');state('open');assert.equal(armed(),true);
  release();assert.equal(armed(),false);assert.equal(observe.connected,false);
  state('closed');state('open');assert.equal(armed(),false,'unmounted observer cannot arm stale DOM');
});
