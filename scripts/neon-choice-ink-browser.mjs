import assert from 'node:assert/strict';
import { assertForcedFocus, relativePixelContrast } from './outline-pixel-contract.mjs';

const opaque=value=>Array.isArray(value)&&value.length===4&&value[3]===255;
const rgb=value=>value.slice(0,3);
const near=(a,b,tolerance=2)=>a.length===3&&b.length===3&&a.every((v,i)=>Math.abs(v-b[i])<=tolerance);

export function neonChoiceSnapshot(selector) {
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
  return {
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
const nativeRead=(evaluate,selector)=>evaluate('('+neonChoiceSnapshot.toString()+')('+JSON.stringify(selector)+')');
async function awaitChoice(api,selector,ready=()=>true) {
  const {evaluate,poll,settle,health=()=>{}}=api;
  return poll('settled real Neon native choice '+selector,async()=>{
    await settle();const a=await nativeRead(evaluate,selector);
    if(!mediaReady(a)||!ready(a))return null;
    await settle();const b=await nativeRead(evaluate,selector);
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
    const forced=await poll('actual Neon first forced selected native tab',async()=>{const s=await read(a);return s?.forced&&s.focus&&s.focusVisible&&s.selected==='true'?s:null;},health);
    assert.equal(forced.forcedAdjust,'auto');assert.equal(forced.decoration.line,'underline');
    assert.equal(forced.decoration.thickness,'2px');assert.ok(forced.decoration.color?.[3]>0);
    assert.deepEqual(forced.decoration.color,forced.color);
    await assertForcedFocus(evaluate,{selector:a});
    console.log('PASS: actual packed Neon checkbox '+checkRatio.toFixed(2)+':1 and selected Tab '+tabRatio.toFixed(2)+':1, physical selected underline '+JSON.stringify(pixel)+', native Space/disabled skip/forced Highlight and real caller styles');
  } finally {
    await setForced('none');await viewport(previous.width);
    await evaluate('(()=>{const p='+JSON.stringify(previous)+';if(p.id)document.getElementById(p.id)?.focus({preventScroll:true});window.scrollTo({left:p.x,top:p.y,behavior:"instant"})})()');await settle();
  }
}

export async function assertGalleryNeonChoiceInk(api){
  const {evaluate,send,poll,click,origin}=api;
  const family='[data-showcase-family="neon"]';
  const variants=[['default',[100,116,139,255],[30,41,59,255]],['primary',[6,182,212,255],[6,182,212,255]],['accent',[139,92,246,255],[139,92,246,255]]];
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
  console.log('PASS: real Neon default/primary/accent gallery native choice contrast and physical selected underline '+JSON.stringify(report));
}
