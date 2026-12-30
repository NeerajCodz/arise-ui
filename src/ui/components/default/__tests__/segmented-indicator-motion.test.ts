import assert from 'node:assert/strict';
import test from 'node:test';

const marker='data-arise-segmented-layout-snap';

function layout() {
  let width=960,height=54,nextFrame=0;
  const frames=new Map<number,FrameRequestCallback>();
  const cancelled:number[]=[];
  const observers:{callback:ResizeObserverCallback;observed:Element[];disconnected:boolean}[]=[];
  const attrs=new Set<string>();
  const writes:string[]=[];
  let currentRoot:HTMLElement|null=null;
  const view={
    ResizeObserver:class {
      entry:{callback:ResizeObserverCallback;observed:Element[];disconnected:boolean};
      constructor(callback:ResizeObserverCallback){
        this.entry={callback,observed:[],disconnected:false};observers.push(this.entry);
      }
      observe(element:Element,options?:ResizeObserverOptions){
        assert.equal(options?.box,'border-box');this.entry.observed.push(element);
      }
      disconnect(){this.entry.disconnected=true;}
    },
    requestAnimationFrame(callback:FrameRequestCallback){frames.set(++nextFrame,callback);return nextFrame;},
    cancelAnimationFrame(id:number){cancelled.push(id);frames.delete(id);},
  };
  const root={tagName:'DIV',ownerDocument:{defaultView:view},
    getBoundingClientRect:()=>({width,height})} as unknown as HTMLDivElement;
  currentRoot=root;
  const indicator={
    closest(selector:string){assert.equal(selector,'.arise-segmented-control');return currentRoot;},
    setAttribute(name:string,value:string){assert.equal(name,marker);assert.equal(value,'');attrs.add(name);writes.push('snap');},
    removeAttribute(name:string){assert.equal(name,marker);attrs.delete(name);writes.push('restore');},
    getBoundingClientRect(){assert.ok(attrs.has(marker),'flush while transitions are disabled, before releasing marker');writes.push('flush');return {width,height};},
  } as unknown as HTMLSpanElement;
  const fire=(index=observers.length-1)=>observers[index].callback([],{} as ResizeObserver);
  return {root,indicator,frames,cancelled,observers,attrs,writes,fire,
    resize(w:number,h=height){width=w;height=h;},moveTo(root:HTMLElement|null){currentRoot=root;}};
}

test('resize snaps only actual root box changes and releases after a real-frame flush, not ordinary selection', async()=>{
  const {observeSegmentedIndicatorLayout}=await import('../segmented-indicator-motion.ts');
  const s=layout(),stop=observeSegmentedIndicatorLayout(s.root,s.indicator);
  assert.deepEqual(s.observers[0].observed,[s.root]);
  s.fire(); // initial delivery and equal root geometry (e.g. selection)
  s.fire();
  assert.equal(s.writes.length,0);
  s.resize(721);s.fire();
  assert.ok(s.attrs.has(marker));assert.deepEqual(s.writes,['snap']);
  const [firstId,firstFrame]=[...s.frames][0];
  s.fire();assert.deepEqual([...s.frames.keys()],[firstId]);
  s.resize(288,102);s.fire();
  assert.deepEqual(s.cancelled,[firstId]);
  assert.ok(s.attrs.has(marker));assert.equal(s.frames.size,1);
  // A previously canceled callback cannot release the newer snap.
  firstFrame(1);assert.ok(s.attrs.has(marker));assert.ok(!s.writes.includes('flush'));
  const [nextId,nextFrame]=[...s.frames][0];s.frames.delete(nextId);nextFrame(2);
  assert.deepEqual(s.writes,['snap','snap','flush','restore']);
  assert.equal(s.attrs.has(marker),false);
  s.fire();assert.equal(s.frames.size,0);assert.equal(s.writes.at(-1),'restore');
  stop();assert.equal(s.observers[0].disconnected,true);
});

test('owner cleanup cancels pending snap, rejects stale callbacks, and leaves other owners independent', async()=>{
  const {reconcileSegmentedIndicatorOwner}=await import('../segmented-indicator-motion.ts');
  const a=layout(),b=layout();
  let owner=reconcileSegmentedIndicatorOwner(null,a.indicator);
  assert.ok(owner);assert.equal(reconcileSegmentedIndicatorOwner(owner,a.indicator),owner);
  assert.equal(a.observers.length,1);
  a.resize(700);a.fire();assert.ok(a.attrs.has(marker));
  const [id,stale]=[...a.frames][0];
  owner=reconcileSegmentedIndicatorOwner(owner,b.indicator);
  assert.ok(owner);assert.equal(a.observers[0].disconnected,true);
  assert.deepEqual(a.cancelled,[id]);assert.ok(!a.attrs.has(marker));
  stale(1);a.fire();assert.equal(a.writes.at(-1),'restore');
  assert.equal(b.writes.length,0);
  b.resize(700);b.fire();assert.ok(b.attrs.has(marker));
  owner=reconcileSegmentedIndicatorOwner(owner,null);
  assert.equal(owner,null);assert.ok(!b.attrs.has(marker));assert.equal(b.observers[0].disconnected,true);
  // Non-DIV or absent containing group never acquires an observer.
  const c=layout();c.moveTo(null);
  assert.equal(reconcileSegmentedIndicatorOwner(null,c.indicator),null);assert.equal(c.observers.length,0);
});

test('indicator ref composition preserves React 19 returned cleanup, void callback null, and object handoff', async()=>{
  const {composeSegmentedIndicatorRef}=await import('../segmented-indicator-motion.ts');
  const {indicator}=layout();
  const slot={current:null,attachment:null,forwarded:undefined} as import('../segmented-indicator-motion.ts').SegmentedIndicatorRefSlot;
  const first={current:null as HTMLSpanElement|null},second={current:null as HTMLSpanElement|null};
  const objectRef=composeSegmentedIndicatorRef(slot,first);
  const cleanA=objectRef(indicator) as ()=>void;
  assert.equal(first.current,indicator);assert.equal(slot.current,indicator);
  cleanA();assert.equal(first.current,null);assert.equal(slot.current,null);
  const events:string[]=[];
  const callbackRef=composeSegmentedIndicatorRef(slot,node=>{
    if(!node){events.push('unexpected-null');return;}
    events.push('attach');return ()=>{events.push('callback-cleanup');};
  });
  const callbackCleanup=callbackRef(indicator) as ()=>void;
  assert.equal(slot.current,indicator);callbackCleanup();callbackCleanup();
  assert.deepEqual(events,['attach','callback-cleanup']);assert.equal(slot.current,null);
  const voidRef=composeSegmentedIndicatorRef(slot,node=>{events.push(node?'void-attach':'void-null');});
  const voidCleanup=voidRef(indicator) as ()=>void;voidCleanup();
  assert.deepEqual(events,['attach','callback-cleanup','void-attach','void-null']);
  const old=objectRef(indicator) as ()=>void;
  const receive=composeSegmentedIndicatorRef(slot,second);
  const next=receive(indicator) as ()=>void;
  old();assert.equal(first.current,null);assert.equal(second.current,indicator);assert.equal(slot.current,indicator);
  next();assert.equal(second.current,null);assert.equal(slot.current,null);
});
