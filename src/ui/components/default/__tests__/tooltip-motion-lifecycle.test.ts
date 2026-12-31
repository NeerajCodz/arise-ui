
import assert from 'node:assert/strict';
import test from 'node:test';
import {armDefaultTooltipEntry, createDefaultTooltipOpenClaim, nextDefaultTooltipMotion} from '../tooltip-motion';

class Query extends EventTarget {
  adds=0; removes=0;
  constructor(public matches:boolean){super();}
  override addEventListener(...args:Parameters<EventTarget['addEventListener']>){this.adds++;super.addEventListener(...args);}
  override removeEventListener(...args:Parameters<EventTarget['removeEventListener']>){this.removes++;super.removeEventListener(...args);}
  change(matches:boolean){this.matches=matches;this.dispatchEvent(new Event('change'));}
}

class Target extends EventTarget {
  attributes=new Set<string>(); adds=0; removes=0;
  setAttribute(name:string){this.attributes.add(name);}
  removeAttribute(name:string){this.attributes.delete(name);}
  override addEventListener(...args:Parameters<EventTarget['addEventListener']>){this.adds++;super.addEventListener(...args);}
  override removeEventListener(...args:Parameters<EventTarget['removeEventListener']>){this.removes++;super.removeEventListener(...args);}
  animation(kind:string, animationName:string,pseudoElement:string){
    this.dispatchEvent(Object.assign(new Event(kind),{animationName,pseudoElement}));
  }
}

const attr='data-arise-tooltip-entry-active';
const animation='arise-default-tooltip-entry';
function fixture(reduced=false, forced=false){
  const target=new Target(),normal=new Query(!reduced),colors=new Query(forced);
  const query=(value:string)=> value==='(prefers-reduced-motion: no-preference)'?normal:
    value==='(forced-colors: active)'?colors: assert.fail('Unexpected media query '+value);
  const arm=()=>armDefaultTooltipEntry(target as unknown as HTMLElement, query as unknown as typeof matchMedia);
  return {target,normal,colors,arm};
}

test('initial and repeat controlled open do not create generation; later close/open does',()=>{
  const initial={open:true,id:0};
  assert.equal(nextDefaultTooltipMotion(initial,true),initial);
  const closed=nextDefaultTooltipMotion(initial,false);
  assert.deepEqual(closed,{open:false,id:0});
  assert.deepEqual(nextDefaultTooltipMotion(closed,true),{open:true,id:1});
  const opened=nextDefaultTooltipMotion(closed,true);
  assert.equal(nextDefaultTooltipMotion(opened,true),opened);
  assert.deepEqual(nextDefaultTooltipMotion(nextDefaultTooltipMotion(opened,false),true),{open:true,id:2});
  const claim=createDefaultTooltipOpenClaim();
  assert.equal(claim(0),false); assert.equal(claim(1),true);
  assert.equal(claim(1),false,'same native open cannot replay even if content is replaced');
  assert.equal(claim(2),true); assert.equal(claim(1),false,'stale generations cannot claim new motion');
});

test('owned native pseudo entry consumes only its own terminal event and detaches once',()=>{
  const {target,normal,colors,arm}=fixture();
  const release=arm();
  assert.ok(target.attributes.has(attr));
  target.animation('animationend',animation,'');
  target.animation('animationcancel','caller-motion','::after');
  target.animation('animationend',animation,'::before');
  assert.ok(target.attributes.has(attr));
  target.animation('animationend',animation,'::after');
  assert.equal(target.attributes.has(attr),false);
  release?.();
  assert.deepEqual([target.adds,target.removes,normal.adds,normal.removes,colors.adds,colors.removes],[2,2,1,1,1,1]);
});

for (const [reduced,forced] of [[true,false],[false,true],[true,true]]) {
  test('ineligible native generation stays quiet even after media restore '+reduced+'/'+forced,()=>{
    const {target,normal,colors,arm}=fixture(reduced,forced);
    assert.equal(arm(),undefined);
    normal.change(true);
    colors.change(false);
    assert.equal(target.attributes.has(attr),false);
    assert.equal(target.adds+normal.adds+colors.adds,0);
  });
}

test('in-flight media suppression and unmount do not re-arm a consumed generation',()=>{
  const {target,normal,colors,arm}=fixture();
  const release=arm();
  assert.ok(target.attributes.has(attr));
  colors.change(true);
  normal.change(false);
  colors.change(false);
  normal.change(true);
  assert.equal(target.attributes.has(attr),false);
  assert.deepEqual([target.removes,normal.removes,colors.removes],[2,1,1]);
  release?.();
  assert.deepEqual([target.removes,normal.removes,colors.removes],[2,1,1]);
  const next=arm();
  assert.ok(target.attributes.has(attr),'a genuinely new generation may enter');
  next?.(); assert.equal(target.attributes.has(attr),false);
});
