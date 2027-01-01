
import assert from 'node:assert/strict';
import test from 'node:test';
import {armDefaultTooltipEntry, canArmDefaultTooltipEntry, createDefaultTooltipOpenClaim, nextDefaultTooltipMotion} from '../tooltip-motion';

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


test('Tooltip stock native host admits only caller-independent pseudo generations',()=>{
  const cases: [string, boolean][]=[
    ["after:content-['guest']",true],
    ["sm:hover:after:bg-red-500",true],
    ["[&:after]:content-['guest']",true],
    ["sm:[&[data-kind]:after]:content-['guest']",true],
    ["[.caller-scope_&:after]:content-['guest']",true],
    ["[[data-zone]_&:after]:bg-red-500",true],
    ["[:where(.scope)_&:after]:content-['guest']",true],
    ["[.caller\\_scope_&.item\\_alpha:after]:content-['guest']",true],
    ["[&[aria-label=':after']::after]:bg-red-500",true],
    ["[&_.child:after,&:focus:after]:bg-red-500",true],
    ["[.scope_&]:after:content-['guest']",true],
    ["[.scope_&]:[&::after]:bg-red-500",true],
    ["[&:is(.foo,.bar):after]:bg-red-500",true],
    ["[&:not([data-name=':after']):after]:bg-red-500",true],
    ["before:content-['guest']",false],
    ["[&[data-kind=':after']]:ring-1",false],
    ["[&[title='after:']]:ring-1",false],
    ["[&_.child:after]:content-['guest']",false],
    ["[&>.child::after]:content-['guest']",false],
    ["[&+svg:after]:content-['guest']",false],
    ["[&~svg:after]:content-['guest']",false],
    ["[.scope_&_.child:after]:content-['guest']",false],
    ["[&_span]:after:content-['guest']",false],
    ["*:after:content-['guest']",false],
    ["**:after:content-['guest']",false],
    ["[&_span]:[&::after]:content-['guest']",false],
    ["[&_.child:after,&[data-label=':after']]:bg-red-500",false],
    ["[&.x\\:after]:bg-red-500",false],
    ["[&:afterish]:bg-red-500",false],
    ["[&:has(span:after)]:bg-red-500",false],
    ["[--secret:after]:ring-1",false],
    ["[:where(&):after]:content-['caller']",true],
    ["[:is(&)::after]:content-['caller']",true],
    ['[:not(&):after]:con' + "tent-['not-host']",false], // Keep this global test selector out of scanned CSS.
    ["[&_.child:after,&_:is(.child)]:after:bg-red-500",false],
    ["[&:after\\2d_other]:bg-red-500",false],
    ["after:content-['caller'] after:animate-none",true],
    ["hover:after:animate-none",true],
    ["[.tooltip-scope_&:after]:content-['caller']",true],
    ["[[data-tooltip-zone]_&::after]:bg-red-500",true],
    ["[&[data-caller]::after]:content-['caller']",true],
    ["[&:not([data-quiet])::after]:content-['caller']",true],
    ["caller-content",false],
    ["  plain-class   last:before:content-['nothing']  ",false],
    ["[data-emits-after]:ring-1",false],
  ];
  for(const [className,callerAfter] of cases) {
    assert.equal(canArmDefaultTooltipEntry('on',false,className),!callerAfter,className);
    assert.equal(canArmDefaultTooltipEntry('off',false,className),false,'Effects Off '+className);
    assert.equal(canArmDefaultTooltipEntry('on',true,className),false,'native Slot '+className);
  }
  assert.equal(canArmDefaultTooltipEntry(undefined,undefined,undefined),true,'stock omitted values remain enabled');
});

test('a caller-owned open is consumed, without leaking pseudo paint or replaying on class removal',()=>{
  const {target,arm}=fixture();
  const claim=createDefaultTooltipOpenClaim();
  const enter=(id:number,asChild:boolean,className?:string,effects='on')=>{
    if(!claim(id))return;
    if(canArmDefaultTooltipEntry(effects,asChild,className))return arm();
  };
  const css="after:content-['caller'] after:animate-none";
  assert.equal(enter(1,false,css),undefined);
  assert.equal(target.attributes.has(attr),false);
  assert.equal(enter(1,false),undefined,'removing caller class must not replay a consumed open');
  assert.equal(enter(2,true),undefined,'Slot content never acquires stock pseudo');
  assert.equal(enter(2,false),undefined,'changing host on the same open cannot replay');
  assert.equal(enter(3,false,undefined,'off'),undefined,'Effects Off quiet admission still consumes');
  assert.equal(enter(3,false),undefined,'Effects On cannot replay the same open');
  const release=enter(4,false);
  assert.ok(target.attributes.has(attr));
  release?.();
  assert.equal(target.attributes.has(attr),false);
});
