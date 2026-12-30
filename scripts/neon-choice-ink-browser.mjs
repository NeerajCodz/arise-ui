import assert from 'node:assert/strict';
import { assertForcedFocus, relativePixelContrast } from './outline-pixel-contract.mjs';

const opaque=value=>Array.isArray(value)&&value.length===4&&value[3]===255;
const rgb=value=>value.slice(0,3);
const near=(a,b,tolerance=2)=>a.length===3&&b.length===3&&a.every((v,i)=>Math.abs(v-b[i])<=tolerance);

export function neonChoiceSnapshot(selector,forcedDetail=false,witnessKey=null) {
  const host=document.querySelector(selector);
  if(!(host instanceof HTMLButtonElement))return null;
  const style=getComputedStyle(host),list=host.closest('[role=tablist]'),ls=list&&getComputedStyle(list);
  const glyph=host.querySelector('svg'),path=glyph?.querySelector('path,polyline,line');
  const canvas=document.createElement('canvas');canvas.width=canvas.height=1;const ctx=canvas.getContext('2d');
  const rgba=color=>{
    if(!color||!CSS.supports('color',color))return null;
    ctx.clearRect(0,0,1,1);ctx.fillStyle=color;ctx.fillRect(0,0,1,1);return [...ctx.getImageData(0,0,1,1).data];
  };
  const token=name=>rgba(style.getPropertyValue(name).trim());
  const r=host.getBoundingClientRect(),range=document.createRange();range.selectNodeContents(host);
  const text=range.getBoundingClientRect(),animations=new Set(host.getAnimations());
  for(let e=host.parentElement;e;e=e.parentElement)for(const a of e.getAnimations())animations.add(a);
  let forcedWitness;
  if(forcedDetail) {
    const probe=document.createElement('span');
    probe.style.cssText='position:fixed;visibility:hidden;pointer-events:none;forced-color-adjust:none;width:0;height:0';
    document.body.append(probe);
    let systemInk,systemHighlight;
    try {
      probe.style.color='ButtonText';systemInk=rgba(getComputedStyle(probe).color);
      probe.style.color='Highlight';systemHighlight=rgba(getComputedStyle(probe).color);
    } finally {probe.remove();}
    // Preserve the relevant raw CSSOM state as observed, including authored
    // decoration color. Only text-decoration-line can differ in the B peer.
    const raw=Object.fromEntries([
      'color','background-color','background-image','box-shadow','filter','transform','translate','rotate','scale',
      'clip-path','display','visibility','position','font-family','font-size','font-weight','line-height','letter-spacing',
      'text-transform','text-align','direction','writing-mode','text-decoration-color','text-decoration-style',
      'text-decoration-thickness','text-underline-offset','text-decoration-skip-ink',
      'padding-top','padding-right','padding-bottom','padding-left','border-top-width','border-right-width',
      'border-bottom-width','border-left-width','border-top-color','border-right-color','border-bottom-color',
      'border-left-color','border-top-style','border-right-style','border-bottom-style','border-left-style',
    ].map(name=>[name,style.getPropertyValue(name)]));
    const inline=Array.from({length:host.style.length},(_,i)=>host.style.item(i)).sort()
      .map(name=>[name,host.style.getPropertyValue(name),host.style.getPropertyPriority(name)]);
    forcedWitness={sameHost:witnessKey?window[witnessKey]===host:null,systemInk,systemHighlight,raw,
      outline:{style:style.outlineStyle,width:style.outlineWidth,offset:style.outlineOffset,color:rgba(style.outlineColor)},
      styleAttribute:host.getAttribute('style'),inline};
  }
  return {
    ...(forcedDetail?{forcedWitness}:{}),
    id:host.id,tag:host.tagName,type:host.type,role:host.getAttribute('role'),state:host.dataset.state,
    checked:host.getAttribute('aria-checked'),selected:host.getAttribute('aria-selected'),disabled:host.disabled,
    ref:host.dataset.nativeRef??null,focus:document.activeElement===host,focusVisible:host.matches(':focus-visible'),
    color:rgba(style.color),background:rgba(style.backgroundColor),fill:token('--ne-primary'),
    selectedInk:token('--ne-choice-selected-foreground'),surface:token('--ne-bg'),surfaceInk:token('--ne-choice-surface-foreground'),
    list:list?{tag:list.tagName,role:list.getAttribute('role'),color:rgba(ls.color),background:rgba(ls.backgroundColor)}:null,
    decoration:{line:style.textDecorationLine,thickness:style.textDecorationThickness,offset:style.textUnderlineOffset,color:rgba(style.textDecorationColor)},
    indicator:glyph?{stroke:rgba(getComputedStyle(path||glyph).stroke),strokeOpacity:getComputedStyle(path||glyph).strokeOpacity,opacity:getComputedStyle(glyph).opacity}:null,
    opacity:style.opacity,forced:matchMedia('(forced-colors: active)').matches,forcedAdjust:style.forcedColorAdjust,
    visible:r.width>0&&r.height>0&&style.visibility==='visible',
    transitioning:[...animations].some(a=>(a.pending||a.playState==='running')&&Number.isFinite(a.effect?.getComputedTiming().endTime)),
    fonts:document.fonts.status,dpr:devicePixelRatio,viewport:[innerWidth,innerHeight],
    box:[r.left,r.top,r.right,r.bottom],textBox:[text.left,text.top,text.right,text.bottom],
  };
}
export function assertNeonChoicePaint(s,kind,expected={}) {
  const detail=kind+': '+JSON.stringify(s);
  assert.ok(s&&s.visible&&!s.disabled&&!s.forced,detail);
  assert.equal(s.tag,'BUTTON',detail);assert.equal(s.type,'button',detail);assert.equal(s.opacity,'1',detail);
  for(const [key,value] of Object.entries(expected))assert.deepEqual(s[key],value,detail);
  if(kind==='inactive'){
    assert.deepEqual([s.role,s.state,s.selected],['tab','inactive','false'],detail);
    assert.ok(s.list?.role==='tablist',detail);
    assert.ok(opaque(s.surface)&&opaque(s.surfaceInk),detail);
    assert.deepEqual(s.list.background,s.surface,detail);
    assert.deepEqual(s.list.color,s.surfaceInk,detail);
    assert.deepEqual(s.color,s.surfaceInk,detail);
    assert.deepEqual(s.background,[0,0,0,0],detail);
    assert.equal(s.decoration.line,'none',detail);
    const ratio=relativePixelContrast(rgb(s.color),rgb(s.list.background));
    assert.ok(ratio>=4.5,detail+' inactive ratio '+ratio);
    return ratio;
  }
  assert.ok(opaque(s.fill)&&opaque(s.selectedInk),detail);
  assert.deepEqual(s.background,s.fill,detail);assert.deepEqual(s.color,s.selectedInk,detail);
  if(kind==='checkbox'){
    assert.deepEqual([s.role,s.state,s.checked],['checkbox','checked','true'],detail);
    assert.ok(s.indicator,detail);assert.deepEqual(s.indicator.stroke,s.selectedInk,detail);
    assert.deepEqual([s.indicator.strokeOpacity,s.indicator.opacity],['1','1'],detail);
  } else {
    assert.deepEqual([s.role,s.state,s.selected],['tab','active','true'],detail);
    assert.deepEqual([s.decoration.line,s.decoration.thickness,s.decoration.offset],['underline','2px','4px'],detail);
    assert.deepEqual(s.decoration.color,s.selectedInk,detail);
  }
  const paint=kind==='checkbox'?s.indicator.stroke:s.color;
  const ratio=relativePixelContrast(rgb(paint),rgb(s.background));
  assert.ok(ratio>=(kind==='checkbox'?3:4.5),detail+' ratio '+ratio);
  return ratio;
}

// Unmodified A, same-host decoration-color-transparent B, and restored A′.
// A genuine underline has contiguous, high-coverage pixels of the measured
// foreground above the actual selected fill in B. Do not mistake a glyph,
// unchanged shadow, wrong-color pixel, or layout drift for the marker.
export function assertNeonUnderlinePixels(before,hidden,restored,ink,backing,label) {
  assert.deepEqual([before.width,before.height],[hidden.width,hidden.height],label+' geometry');
  assert.deepEqual([before.width,before.height],[restored.width,restored.height],label+' restored geometry');
  assert.equal(before.pixels.length,before.width*before.height*4,label);
  assert.equal(hidden.pixels.length,before.pixels.length,label);
  assert.equal(restored.pixels.length,before.pixels.length,label+' restored image length');
  assert.ok(restored.pixels.every((v,i)=>v===before.pixels[i]),label+' retained marker frame drift');
  let run=0,longest=0,count=0,min=Infinity;
  for(let y=0;y<before.height;y++){
    run=0;
    for(let x=0;x<before.width;x++){
      const i=4*(y*before.width+x),a=before.pixels.slice(i,i+3),b=hidden.pixels.slice(i,i+3);
      const vector=ink.map((v,j)=>v-b[j]),scale=vector.reduce((n,v)=>n+v*v,0);
      const alpha=scale?vector.reduce((n,v,j)=>n+v*(a[j]-b[j]),0)/scale:0;
      if(before.pixels[i+3]===255&&hidden.pixels[i+3]===255&&near(b,backing,1.5)&&
        alpha>=.8&&alpha<=1.02&&near(a,b.map((v,j)=>v+alpha*vector[j]),2.2)&&relativePixelContrast(a,b)>=3){
        count++;run++;longest=Math.max(run,longest);min=Math.min(min,relativePixelContrast(a,b));
      } else run=0;
    }
  }
  assert.ok(count>=6&&longest>=4,label+' missing real contiguous contrasting underline pixels '+JSON.stringify({count,longest,min,ink,backing}));
  return {count,longest,min};
}

// In forced colors, CSS Color Adjustment applies system colors at used-value
// time. A CSSOM declaration can still expose its authored decoration color.
// Validate the real native target and independent system text/focus references
// here; the decoration itself needs a separate physical pixel witness.
const visibleRgba=value=>Array.isArray(value)&&value.length===4&&
  value.every(channel=>Number.isInteger(channel)&&channel>=0&&channel<=255)&&value[3]>0;

export function assertNeonForcedState(s,selected) {
  const detail='actual forced Neon '+(selected?'selected':'inactive')+': '+JSON.stringify(s);
  assert.ok(s&&s.visible&&!s.disabled&&s.forced,detail);
  assert.deepEqual([s.tag,s.type,s.role,s.opacity,s.forcedAdjust],['BUTTON','button','tab','1','auto'],detail);
  assert.deepEqual([s.state,s.selected],selected?['active','true']:['inactive','false'],detail);
  const evidence=s.forcedWitness;
  assert.ok(evidence&&visibleRgba(evidence.systemInk)&&visibleRgba(s.color),detail);
  assert.deepEqual(s.color,evidence.systemInk,detail+' actual native ButtonText');
  if(!selected){
    assert.equal(s.focus,false,detail);assert.equal(s.focusVisible,false,detail);
    assert.equal(s.decoration.line,'none',detail+' inactive marker');
    return true;
  }
  assert.equal(s.ref,'BUTTON',detail);assert.equal(s.focus,true,detail);assert.equal(s.focusVisible,true,detail);
  assert.equal(evidence.sameHost,true,detail+' native host identity');
  assert.deepEqual([s.decoration.line,s.decoration.thickness,s.decoration.offset],['underline','2px','4px'],detail);
  assert.ok(visibleRgba(s.decoration.color),detail+' positive authored decoration alpha');
  assert.ok(visibleRgba(evidence.systemHighlight),detail+' independent Highlight');
  assert.equal(evidence.outline.style,'solid',detail);
  assert.ok(parseFloat(evidence.outline.width)>=2&&parseFloat(evidence.outline.offset)>=0,detail);
  assert.deepEqual(evidence.outline.color,evidence.systemHighlight,detail+' actual Highlight');
  return true;
}

export function assertNeonForcedMarkerPeer(before,hidden) {
  assertNeonForcedState(before,true);
  assert.equal(hidden?.decoration.line,'none','forced Neon peer must hide the line, not recolor it');
  const inline=state=>state.forcedWitness.inline;
  assert.ok(Array.isArray(inline(before))&&Array.isArray(inline(hidden)),'forced marker raw inline declarations');
  assert.deepEqual(inline(hidden).filter(([property])=>property==='text-decoration-line'),[['text-decoration-line','none','important']],
    'forced marker peer changes only inline text-decoration-line');
  const other=state=>inline(state).filter(([property])=>property!=='text-decoration-line');
  assert.deepEqual(other(hidden),other(before),'forced marker peer changed another inline declaration');
  const project=state=>({...state,decoration:{...state.decoration,line:null},
    forcedWitness:{...state.forcedWitness,styleAttribute:null,inline:null}});
  assert.deepEqual(project(hidden),project(before),'forced marker peer changed native identity, focus, layout or raw styles');
}

export function assertForcedNeonUnderlinePixels(before,hidden,restored,ink,bounds,label) {
  assert.ok(visibleRgba(ink),label+' independent system ink invalid/transparent');
  const {width,height}=before;
  assert.ok(Number.isInteger(width)&&Number.isInteger(height)&&width>4&&height>0,label+' invalid crop geometry');
  assert.deepEqual([hidden.width,hidden.height,restored.width,restored.height],[width,height,width,height],label+' crop geometry');
  assert.equal(before.pixels.length,width*height*4,label+' A pixels');
  assert.equal(hidden.pixels.length,before.pixels.length,label+' B pixels');
  assert.equal(restored.pixels.length,before.pixels.length,label+' A prime pixels');
  assert.ok(restored.pixels.every((v,i)=>v===before.pixels[i]),label+' retained marker frame drift');
  const {left,right,start,end}=bounds;
  assert.ok([left,right,start,end].every(Number.isInteger)&&left>=0&&left<start&&start<end&&end<=right&&right<width,label+' invalid quiet backing peers');
  const pixel=(frame,x,y)=>frame.pixels.slice(4*(y*width+x),4*(y*width+x)+4);
  let count=0,longest=0,min=Infinity;
  for(let y=0;y<height;y++){
    const aLeft=pixel(before,left,y),bLeft=pixel(hidden,left,y),aRight=pixel(before,right,y),bRight=pixel(hidden,right,y);
    assert.deepEqual(aLeft,bLeft,label+' left same-host quiet backing moved');
    assert.deepEqual(aRight,bRight,label+' right same-host quiet backing moved');
    assert.ok(opaque(bLeft)&&opaque(bRight),label+' nonopaque screenshot backing');
    if(!near(rgb(bLeft),rgb(bRight),1.5))continue;
    let run=0;
    for(let x=start;x<end;x++){
      const pa=pixel(before,x,y),pb=pixel(hidden,x,y),a=rgb(pa),b=rgb(pb);
      // The expected used-value system ink may itself carry OS alpha.
      // Infer coverage against that color composited over this actual quiet
      // backing, not against the unrelated authored CSSOM decoration color.
      const vector=rgb(ink).map((v,i)=>(v-b[i])*ink[3]/255);
      const scale=vector.reduce((n,v)=>n+v*v,0);
      const coverage=scale?vector.reduce((n,v,i)=>n+v*(a[i]-b[i]),0)/scale:0;
      if(opaque(pa)&&opaque(pb)&&near(b,rgb(bLeft),1.5)&&near(b,rgb(bRight),1.5)&&
        coverage>=.8&&coverage<=1.02&&near(a,b.map((v,i)=>v+coverage*vector[i]),2.2)&&relativePixelContrast(a,b)>=3){
        count++;run++;longest=Math.max(longest,run);min=Math.min(min,relativePixelContrast(a,b));
      }else run=0;
    }
  }
  assert.ok(count>=6&&longest>=4,label+' missing real contiguous contrasting forced underline pixels '+JSON.stringify({count,longest,min,ink,bounds}));
  return {count,longest,min};
}

async function cropPng(png,viewport,clip){
  const bitmap=await createImageBitmap(new Blob([Uint8Array.from(atob(png),c=>c.charCodeAt(0))],{type:'image/png'}));
  try {
    if(bitmap.width!==viewport[0]||bitmap.height!==viewport[1])throw Error('Neon underline screenshot viewport mismatch');
    const canvas=document.createElement('canvas');canvas.width=bitmap.width;canvas.height=bitmap.height;
    const ctx=canvas.getContext('2d');ctx.drawImage(bitmap,0,0);
    const [x,y,width,height]=clip;
    return {width,height,pixels:[...ctx.getImageData(x,y,width,height).data]};
  } finally {bitmap.close();}
}
const mediaReady=s=>s&&s.fonts==='loaded'&&!s.transitioning;
const nativeRead=(evaluate,selector,forcedDetail=false,witnessKey=null)=>evaluate('('+neonChoiceSnapshot.toString()+')('+[selector,forcedDetail,witnessKey].map(arg=>JSON.stringify(arg)).join(',')+')');
async function awaitChoice(api,selector,ready=()=>true,forcedDetail=false,witnessKey=null) {
  const {evaluate,poll,settle,health=()=>{}}=api;
  return poll('settled real Neon native choice '+selector,async()=>{
    await settle();const a=await nativeRead(evaluate,selector,forcedDetail,witnessKey);
    if(!mediaReady(a)||!ready(a))return null;
    await settle();const b=await nativeRead(evaluate,selector,forcedDetail,witnessKey);
    return JSON.stringify(a)===JSON.stringify(b)?b:null;
  },health);
}
const sameExceptDecoration=s=>({...s,decoration:{...s.decoration,color:null}});
async function witnessUnderline(api,selector) {
  const {evaluate,send,settle}=api;
  await evaluate('document.querySelector('+JSON.stringify(selector)+').scrollIntoView({block:"center",inline:"center",behavior:"instant"})');
  const normal=await awaitChoice(api,selector);
  assertNeonChoicePaint(normal,'selected');
  assert.equal(normal.dpr,1);
  const [l,t,r,b]=normal.textBox,[bl,bt,br,bb]=normal.box;
  const x=Math.max(Math.ceil(bl+1),Math.floor(l)),y=Math.max(Math.ceil(bt+1),Math.floor(t));
  const right=Math.min(Math.floor(br-1),Math.ceil(r)),bottom=Math.min(Math.floor(bb-1),Math.ceil(b+8));
  const clip=[x,y,right-x,bottom-y];
  assert.ok(clip[2]>4&&clip[3]>4&&x>=0&&y>=0&&right<=normal.viewport[0]&&bottom<=normal.viewport[1],selector+' marker clipped '+JSON.stringify({clip,normal}));
  const capture=async(expected)=>{
    const s=await awaitChoice(api,selector);
    assert.deepEqual(s,expected,selector+' native state moved before marker capture');
    const {data}=await send('Page.captureScreenshot',{format:'png',fromSurface:true,captureBeyondViewport:false});
    assert.ok(data,selector+' screenshot missing');
    assert.deepEqual(await nativeRead(evaluate,selector),expected,selector+' native marker moved during capture');
    return evaluate('('+cropPng.toString()+')('+[data,normal.viewport,clip].map(arg=>JSON.stringify(arg)).join(',')+')');
  };
  const original=await evaluate('document.querySelector('+JSON.stringify(selector)+').getAttribute("style")');
  const restore=()=>evaluate('(()=>{const e=document.querySelector('+JSON.stringify(selector)+');const old='+JSON.stringify(original)+';if(old===null)e.removeAttribute("style");else e.setAttribute("style",old)})()');
  const before=await capture(normal);
  let hidden,restored;
  try{
    await evaluate('document.querySelector('+JSON.stringify(selector)+').style.setProperty("text-decoration-color","transparent","important")');
    const b=await awaitChoice(api,selector,s=>s.decoration.color?.[3]===0);
    assert.deepEqual(sameExceptDecoration(b),sameExceptDecoration(normal),selector+' hidden peer changed unrelated native paint/geometry');
    hidden=await capture(b);
  } finally {await restore();await settle();}
  const aPrime=await awaitChoice(api,selector,s=>JSON.stringify(s.decoration.color)===JSON.stringify(normal.decoration.color));
  assert.deepEqual(aPrime,normal,selector+' original native marker state not restored');
  restored=await capture(aPrime);
  return assertNeonUnderlinePixels(before,hidden,restored,rgb(normal.decoration.color),rgb(normal.background),selector);
}

async function witnessForcedUnderline(api,selector,inactiveSelector) {
  const {evaluate,send,settle}=api;
  const key='__ariseNeonForcedUnderlineHost';
  const chooseHost=(selector,key)=>{
    if(Object.hasOwn(window,key))throw Error('Duplicate forced Neon native marker witness');
    const el=document.querySelector(selector);
    if(!(el instanceof HTMLButtonElement))throw Error('Missing actual forced selected Neon BUTTON');
    window[key]=el;
    return el.getAttribute('style');
  };
  const original=await evaluate('('+chooseHost.toString()+')('+JSON.stringify(selector)+','+JSON.stringify(key)+')');
  const alter=(selector,key,old,removeLine)=>{
    const e=window[key];
    if(e!==document.querySelector(selector))throw Error('Forced native Neon host was replaced');
    if(removeLine)e.style.setProperty('text-decoration-line','none','important');
    else if(old===null)e.removeAttribute('style');else e.setAttribute('style',old);
  };
  const change=hide=>evaluate('('+alter.toString()+')('+[selector,key,original,hide].map(arg=>JSON.stringify(arg)).join(',')+')');
  const snapshot=(target=selector,witnessKey=key)=>nativeRead(evaluate,target,true,witnessKey);
  const ready=condition=>awaitChoice(api,selector,condition??(()=>true),true,key);
  try {
    await evaluate('document.querySelector('+JSON.stringify(selector)+').scrollIntoView({block:"center",inline:"center",behavior:"instant"})');
    const actual=await ready();
    assertNeonForcedState(actual,true);
    const inactive=await awaitChoice(api,inactiveSelector,()=>true,true,null);
    assertNeonForcedState(inactive,false);
    await assertForcedFocus(evaluate,{selector});
    assert.equal(actual.dpr,1);
    const [l,t,r,b]=actual.textBox,[bl,bt,br,bb]=actual.box;
    const left=Math.floor(l)-4,right=Math.ceil(r)+4;
    const top=Math.max(Math.ceil(bt+1),Math.floor(t)),bottom=Math.min(Math.floor(bb-1),Math.ceil(b+8));
    const clip=[left,top,right-left+1,bottom-top];
    const bounds={left:0,right:right-left,start:Math.floor(l)-left,end:Math.ceil(r)-left};
    assert.ok(left>=Math.ceil(bl+1)&&right<=Math.floor(br-1)&&clip[2]>8&&clip[3]>4&&
      left>=0&&top>=0&&right<actual.viewport[0]&&bottom<=actual.viewport[1],
      selector+' actual forced text/quiet peer geometry clipped '+JSON.stringify({clip,box:actual.box,textBox:actual.textBox}));
    const capture=async(expected)=>{
      assert.deepEqual(await ready(),expected,selector+' forced raw native state moved before screenshot');
      const {data}=await send('Page.captureScreenshot',{format:'png',fromSurface:true,captureBeyondViewport:false});
      assert.ok(data,selector+' forced screenshot missing');
      assert.deepEqual(await snapshot(),expected,selector+' forced raw state/identity moved during screenshot');
      return evaluate('('+cropPng.toString()+')('+[data,actual.viewport,clip].map(arg=>JSON.stringify(arg)).join(',')+')');
    };
    const before=await capture(actual);
    let hidden;
    try {
      // Forced colors can map a transparent decoration color back to a
      // visible system color. Removing only the text-decoration line is the
      // genuine same-host hidden peer under the forced display preference.
      await change(true);
      const peer=await ready(s=>s.decoration.line==='none');
      assertNeonForcedMarkerPeer(actual,peer);
      hidden=await capture(peer);
    } finally {await change(false);await settle();}
    const restoredState=await ready(s=>s.decoration.line==='underline');
    assert.deepEqual(restoredState,actual,selector+' raw forced native A prime not restored');
    assertNeonForcedState(restoredState,true);
    assert.deepEqual(await snapshot(inactiveSelector,null),inactive,selector+' inactive native peer state changed');
    await assertForcedFocus(evaluate,{selector});
    const restored=await capture(restoredState);
    return assertForcedNeonUnderlinePixels(before,hidden,restored,actual.forcedWitness.systemInk,bounds,selector);
  } finally {
    await evaluate('delete window['+JSON.stringify(key)+']');
  }
}

export async function assertPackedNeonChoiceInk(api){
  const {evaluate,send,poll,settle,click,key,health,viewport}=api;
  const previous=await evaluate('({x:scrollX,y:scrollY,width:innerWidth,id:document.activeElement?.id??""})');
  const read=selector=>nativeRead(evaluate,selector);
  const ordinary=(selector,kind,expected={})=>poll('actual packed Neon '+selector,async()=>assertNeonChoicePaint(await read(selector),kind,expected),health);
  const check='#neon-choice-check',a='#neon-choice-a',b='#neon-choice-b';
  const setForced=value=>send('Emulation.setEmulatedMedia',{features:[{name:'forced-colors',value},{name:'prefers-reduced-motion',value:'no-preference'}]});
  try{
    await viewport(320);
    await click('#neon-choice-origin');
    await key('Tab','Tab',9);
    const checkRatio=await ordinary(check,'checkbox',{ref:'BUTTON',focus:true,focusVisible:true});
    await key(' ','Space',32);
    await poll('actual Neon unchecked by native Space',async()=>{const s=await read(check);return s?.checked==='false'&&s.state==='unchecked'&&s.focus&&s.indicator===null;},health);
    await key(' ','Space',32);await ordinary(check,'checkbox',{focus:true,focusVisible:true});
    await key('Tab','Tab',9);
    const tabRatio=await ordinary(a,'selected',{ref:'BUTTON',focus:true,focusVisible:true});
    await ordinary(b,'inactive');
    await key('ArrowRight','ArrowRight',39);
    await ordinary(b,'selected',{focus:true,focusVisible:true});
    await ordinary(a,'inactive');
    assert.equal(await evaluate('document.getElementById("neon-choice-disabled").disabled'),true);
    const pixel=await witnessUnderline(api,b);
    await key('ArrowLeft','ArrowLeft',37);await ordinary(a,'selected',{focus:true,focusVisible:true});await ordinary(b,'inactive');
    const caller=await evaluate(`(()=>{
      const by=id=>document.getElementById(id),color=id=>getComputedStyle(by(id)).color;
      const list=by('neon-caller-list'),tab=by('neon-caller-tab'),check=by('neon-caller-check');
      return {list:[list.tagName,list.dataset.nativeRef,color(list.id)],tab:[tab.tagName,tab.dataset.nativeRef,color(tab.id)],
        inactive:color('neon-caller-inactive'),check:color(check.id),stroke:getComputedStyle(check.querySelector('svg')).stroke,
        inline:color('neon-caller-inline')};
    })()`);
    assert.deepEqual(caller,{list:['SECTION','SECTION','rgb(170, 187, 204)'],tab:['BUTTON','BUTTON','rgb(18, 52, 86)'],
      inactive:'rgb(170, 187, 204)',check:'rgb(171, 205, 239)',stroke:'rgb(171, 205, 239)',inline:'rgb(51, 68, 85)'});
    await setForced('active');await settle();
    await click('#neon-choice-origin');await key('Tab','Tab',9);
    await poll('actual Neon forced native checkbox focus',async()=>{const s=await read(check);return s?.forced&&s.focus&&s.focusVisible&&s.checked==='true';},health);
    await key('Tab','Tab',9);
    await poll('actual Neon first forced selected native tab',async()=>{const s=await read(a);return s?.forced&&s.focus&&s.focusVisible&&s.selected==='true'?s:null;},health);
    const forcedPixel=await witnessForcedUnderline(api,a,b);
    console.log('PASS: actual packed Neon checkbox '+checkRatio.toFixed(2)+':1 and selected Tab '+tabRatio.toFixed(2)+':1, physical selected underline '+JSON.stringify(pixel)+', physical forced underline '+JSON.stringify(forcedPixel)+', native Space/disabled skip/forced Highlight and real caller styles');
  } finally {
    await setForced('none');await viewport(previous.width);
    await evaluate('(()=>{const p='+JSON.stringify(previous)+';if(p.id)document.getElementById(p.id)?.focus({preventScroll:true});window.scrollTo({left:p.x,top:p.y,behavior:"instant"})})()');await settle();
  }
}

// The actual Tabs and Checkbox showcase controls offer these three options.
// Accent remains tested by the opaque provider/SSR suite; it is not a
// selectable option in the live default gallery menu.
export const NEON_GALLERY_CHOICES=[
  ['default',[100,116,139,255],[30,41,59,255]],
  ['primary',[6,182,212,255],[6,182,212,255]],
  ['secondary',[71,85,105,255],[71,85,105,255]],
];

export async function assertGalleryNeonChoiceInk(api){
  const {evaluate,send,poll,click,origin}=api;
  const family='[data-showcase-family="neon"]';
  const variants=NEON_GALLERY_CHOICES;
  const go=async(path)=>{
    const result=await send('Page.navigate',{url:origin+path});assert.ok(!result.errorText,result.errorText);
    await poll('real Neon gallery '+path,()=>evaluate('location.pathname==='+JSON.stringify(path)+'&&Boolean(document.querySelector('+JSON.stringify(family)+'))'));
  };
  const choose=variant=>evaluate(`(()=>{
    const el=[...document.querySelectorAll('.arise-docs-showcase-controls label')].find(n=>n.textContent.trim()==='Variant')?.control;
    if(!(el instanceof HTMLSelectElement)||![...el.options].some(o=>o.value===${JSON.stringify(variant)}))throw Error('Missing native gallery variant '+${JSON.stringify(variant)});
    if(el.value!==${JSON.stringify(variant)}){el.value=${JSON.stringify(variant)};el.dispatchEvent(new Event('change',{bubbles:true}));}
  })()`);
  const selected=family+' [role="tab"][aria-selected="true"]',inactive=family+' [role="tab"][aria-selected="false"]';
  const report=[];
  await go('/ui/tabs');
  for(const [variant,fill,surface] of variants){
    await choose(variant);
    const s=await awaitChoice(api,selected,s=>JSON.stringify(s.fill)===JSON.stringify(fill)&&JSON.stringify(s.surface)===JSON.stringify(surface));
    const on=assertNeonChoicePaint(s,'selected',{fill,surface});
    const off=assertNeonChoicePaint(await awaitChoice(api,inactive),'inactive',{fill,surface});
    const underline=await witnessUnderline(api,selected);
    report.push({variant,on,off,underline});
  }
  await go('/ui/checkbox');
  const checkbox='#checkbox-neon';
  await poll('real mounted Neon checkbox',()=>evaluate('Boolean(document.querySelector('+JSON.stringify(checkbox)+'))'));
  await click(checkbox);
  for(const [variant,fill,surface] of variants){
    await choose(variant);
    const s=await awaitChoice(api,checkbox,s=>JSON.stringify(s.fill)===JSON.stringify(fill)&&JSON.stringify(s.surface)===JSON.stringify(surface)&&s.checked==='true');
    report.push({variant,check:assertNeonChoicePaint(s,'checkbox',{fill,surface})});
  }
  console.log('PASS: real Neon default/primary/secondary gallery native choice contrast and physical selected underline '+JSON.stringify(report));
}
