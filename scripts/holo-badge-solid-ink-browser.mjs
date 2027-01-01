import assert from 'node:assert/strict';
import { relativePixelContrast } from './outline-pixel-contract.mjs';

const galleryBadge='[data-showcase-family="holo-frame"] [data-type="solid"][data-size]';
const fixtureBadge='#consumer-holo-solid-badge';
const label='[data-holo-badge-visible-label]';
const paint=[0,200,255], ink=[10,14,20];
const far=(a,b)=>Math.max(...a.map((value,index)=>Math.abs(value-b[index])));

// LCD text antialiasing can cover RGB subpixels independently. Each
// channel still lies between the actual opaque backing and its ink endpoint
// (the existing two-level pixel quantization allowance), not arbitrary paint.
const endpointDelta=(pixel,backing,foreground)=>Math.max(0,...pixel.map((value,c)=>
  Math.max(Math.min(backing[c],foreground[c])-value,value-Math.max(backing[c],foreground[c]))));

// Every sampled pixel sits within the same actual opaque fill. Hiding the
// whole label must agree exactly with hiding only the native text's fill,
// so an in-gamut decoration cannot be admitted by the channel envelope alone.
export function assertHoloBadgeGlyphPixels(natural, quiet, restored, fill, foreground, inkOnlyQuiet) {
  assert.ok(natural.length>=24&&natural.length===quiet.length,'native glyph crop is missing');
  assert.deepEqual(restored,natural,'native glyph paint did not restore');
  assert.deepEqual(inkOnlyQuiet,quiet,'ink-only quiet differs from whole-label quiet: non-ink paint was hidden');
  assert.ok(relativePixelContrast(foreground,fill)>=4.5,'native stock ink and opaque fill do not contrast');
  assert.ok(quiet.every(pixel=>far(pixel,fill)<=2),'glyph-only hide changed the opaque badge fill');
  let contrasting=0,maxContrast=1;
  for(let i=0;i<natural.length;i++){
    const pixel=natural[i];
    if(far(pixel,quiet[i])<=2)continue;
    assert.ok(endpointDelta(pixel,quiet[i],foreground)<=2,'unrelated paint changed inside the native glyph crop');
    const contrast=relativePixelContrast(pixel,quiet[i]);
    if(contrast>=4.5)contrasting++;
    maxContrast=Math.max(maxContrast,contrast);
  }
  assert.ok(contrasting>=5,'native ink lacks physically contrasting glyph pixels: '+contrasting);
  return {contrasting,maxContrast};
}

// Failure-only bounded receipt of already-captured RGB values. The diagnostics
// never ask for extra frames, repaint the badge, or alter acceptance.
function describeHoloBadgeGlyphFailure(selector,expected,normal,[x,y,w,h],natural,quiet,restored,fill,foreground,inkOnlyQuiet) {
  const samples=[];
  let changed=0,outside=0,contrasting=0,restoredDrift=0,quietDelta=0,inkOnlyDrift=0,maxEndpointDelta=0;
  for(let i=0;i<natural.length;i++){
    const pixel=natural[i],hidden=quiet[i],final=restored[i],transparent=inkOnlyQuiet[i];
    if(!hidden||!final||!transparent)continue;
    const backingDelta=far(hidden,fill),restoreDelta=far(pixel,final),blankDelta=far(transparent,hidden);
    quietDelta=Math.max(quietDelta,backingDelta);
    if(restoreDelta>0)restoredDrift++;
    if(blankDelta>0)inkOnlyDrift++;
    const painted=far(pixel,hidden)>2;
    const delta=painted?endpointDelta(pixel,hidden,foreground):0,contrast=relativePixelContrast(pixel,hidden);
    if(painted){
      changed++;
      if(contrast>=4.5)contrasting++;
      if(delta>2)outside++;
      maxEndpointDelta=Math.max(maxEndpointDelta,delta);
    }
    if((delta>2||backingDelta>2||restoreDelta>0||blankDelta>0)&&samples.length<12){
      samples.push({x:x+i%w,y:y+Math.floor(i/w),natural:pixel,hidden,transparent,restored:final,
        endpointDelta:delta,contrast,channelCoverage:foreground.map((value,c)=>
          value===hidden[c]?null:(pixel[c]-hidden[c])/(value-hidden[c]))});
    }
  }
  return {selector,expected,normal,crop:[x,y,w,h],fill,foreground,changed,outside,contrasting,
    restoredDrift,quietDelta,inkOnlyDrift,maxEndpointDelta,
    lengths:[natural.length,quiet.length,restored.length,inkOnlyQuiet.length],samples};
}

function state(selector,labelSelector) {
  const host=document.querySelector(selector),text=host?.querySelector(labelSelector);
  if(!host||!text||!host.isConnected||!text.isConnected)return null;
  const store=window.__ariseHoloBadgeIds??={nodes:new WeakMap(),next:0};
  const id=node=>{
    if(!store.nodes.has(node))store.nodes.set(node,++store.next);
    return store.nodes.get(node);
  };
  const s=getComputedStyle(host),l=getComputedStyle(text),rect=node=>{
    const b=node.getBoundingClientRect();return [b.left,b.top,b.right,b.bottom];
  };
  const swatch=document.createElement('i');
  swatch.style.cssText='position:fixed;inset:auto auto 0 -9999px;visibility:hidden;forced-color-adjust:none;color:CanvasText;background-color:Canvas';
  document.body.append(swatch);
  const swatchCss=getComputedStyle(swatch),canvas=document.createElement('canvas');
  canvas.height=canvas.width=1;
  const ctx=canvas.getContext('2d'),rgba=value=>{
    ctx.clearRect(0,0,1,1);ctx.fillStyle='transparent';ctx.fillStyle=value;ctx.fillRect(0,0,1,1);
    return Array.from(ctx.getImageData(0,0,1,1).data);
  };
  const system=[rgba(swatchCss.backgroundColor),rgba(swatchCss.color)];
  swatch.remove();
  const t=document.createRange();t.selectNodeContents(text);
  const glyph=t.getBoundingClientRect(),box=rect(host),target=document.elementFromPoint((box[0]+box[2])/2,(box[1]+box[3])/2);
  const backing=rgba(s.backgroundColor),foreground=rgba(l.color),textFill=rgba(l.getPropertyValue('-webkit-text-fill-color'));
  const glyphSource={plainText:text.childNodes.length===1&&text.firstChild.nodeType===Node.TEXT_NODE,
    pseudos:['::before','::after'].map(pseudo=>getComputedStyle(text,pseudo).content),
    shadow:l.textShadow,stroke:l.getPropertyValue('-webkit-text-stroke-width'),
    opacity:l.opacity,filter:l.filter,blend:l.mixBlendMode};
  const ancestors=[];for(let node=host;node&&ancestors.length<20;node=node.parentElement){
    const c=getComputedStyle(node);
    ancestors.push([c.opacity,c.filter,c.mixBlendMode,c.visibility,c.transform]);
  }
  return {host:id(host),text:id(text),tag:host.tagName,role:host.getAttribute('role'),kind:host.dataset.type,
    label:text.textContent,visibility:l.visibility,display:s.display,bgImage:s.backgroundImage,clip:s.clipPath,
    widths:['Top','Right','Bottom','Left'].map(edge=>s['border'+edge+'Width']),radius:s.borderTopLeftRadius,
    box,glyph:[glyph.left,glyph.top,glyph.right,glyph.bottom],fill:backing,ink:foreground,textFill,
    labelFill:rgba(l.backgroundColor),forcedColorAdjust:l.forcedColorAdjust,glyphSource,system,ancestors,
    viewport:[innerWidth,innerHeight],width:document.documentElement.scrollWidth,dpr:devicePixelRatio,hit:!!target&&host.contains(target),
    forced:matchMedia('(forced-colors: active)').matches,reduced:matchMedia('(prefers-reduced-motion: reduce)').matches,
    pending:host.getAnimations({subtree:true}).some(a=>a.pending||a.playState==='running'),ref:host.dataset.holoBadgeRef??null};
}

async function extractPng(png,viewport,[x,y,w,h]) {
  const image=await createImageBitmap(new Blob([Uint8Array.from(atob(png),c=>c.charCodeAt(0))],{type:'image/png'}));
  try {
    if(image.width!==viewport[0]||image.height!==viewport[1])throw Error('Holo glyph actual DPR=1 screenshot dimensions '+image.width+'x'+image.height);
    const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
    const ctx=canvas.getContext('2d');ctx.drawImage(image,x,y,w,h,0,0,w,h);
    const data=ctx.getImageData(0,0,w,h).data;
    return Array.from({length:w*h},(_,i)=>[data[i*4],data[i*4+1],data[i*4+2]]);
  } finally {image.close();}
}

const raf='new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))';
const setHidden=(selector,labelSelector,hidden)=>{
  const text=document.querySelector(selector)?.querySelector(labelSelector);
  if(!text)throw Error('actual Holo status label missing');
  if(hidden){
    if(text.style.getPropertyValue('visibility'))throw Error('unexpected caller-owned label visibility');
    text.style.setProperty('visibility','hidden','important');
  } else text.style.removeProperty('visibility');
};
const setGlyphInk=(selector,labelSelector,mode,forced,active)=>{
  const text=document.querySelector(selector)?.querySelector(labelSelector);
  if(!text)throw Error('actual Holo status label missing');
  const paint=[['-webkit-text-fill-color',mode==='system'?'CanvasText':'transparent']];
  if(mode==='transparent'&&forced){
    // Blink forces even alpha-zero text-fill to CanvasText when adjustment
    // is auto. Opt out only on the plain test label while retaining its color.
    paint.push(['forced-color-adjust','none'],['color','CanvasText']);
  }
  if(active){
    if(paint.some(([key])=>text.style.getPropertyValue(key)))throw Error('unexpected caller-owned label ink');
    paint.forEach(([key,value])=>text.style.setProperty(key,value,'important'));
  } else paint.forEach(([key])=>text.style.removeProperty(key));
};
const scrollSelector=selector=>{
  const host=document.querySelector(selector);
  if(!host)throw Error('native Holo badge missing');
  host.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'});
};

async function observe(api,selector,expected,forInstalled=false) {
  const {send,evaluate,poll,settle,health}=api;
  const args=JSON.stringify(selector)+','+JSON.stringify(label),expression='('+state.toString()+')('+args+')';
  await poll('native Holo solid status '+expected.width,()=>evaluate('!!document.querySelector('+JSON.stringify(selector+' '+label)+')'),health);
  await evaluate('('+scrollSelector.toString()+')('+JSON.stringify(selector)+')');
  await (settle?.()??evaluate(raf));
  const normal=await poll('settled native Holo solid status '+expected.width,async()=>{
    const s=await evaluate(expression);
    return s&&!s.pending&&s.hit?s:null;
  },health);
  assert.equal(normal.dpr,1);
  assert.equal(normal.viewport[0],expected.width);
  assert.deepEqual([normal.forced,normal.reduced],[expected.forced,expected.reduced]);
  assert.deepEqual([normal.tag,normal.role,normal.kind,normal.label,normal.visibility],['DIV',null,'solid',forInstalled?'Ready':'New','visible']);
  if(forInstalled)assert.equal(normal.ref,'DIV','consumer callback ref reaches the same native host');
  assert.ok(normal.display==='inline-flex'||normal.display==='flex','native Badge no longer establishes a flex row');
  assert.deepEqual([normal.bgImage,normal.clip,normal.radius],['none','none','0px']);
  assert.deepEqual(normal.widths,['1px','1px','1px','1px']);
  assert.ok(normal.width<=expected.width+1,'Holo badge expands the viewport');
  assert.ok(normal.ancestors.every(([opacity,filter,blend,visibility,transform])=>
    opacity==='1'&&filter==='none'&&blend==='normal'&&visibility==='visible'&&transform==='none'),
    'Holo physical text proof requires unfiltered opaque capture context '+JSON.stringify(normal.ancestors));
  assert.deepEqual([normal.fill,normal.ink],expected.forced?normal.system:[[...paint,255],[...ink,255]],
    'actual native Holo scanline and private ink or forced system roles');
  if(expected.forced)assert.equal(normal.forcedColorAdjust,'auto','native label uses browser forced colors');
  else assert.deepEqual(normal.textFill,normal.ink,'native label physically uses its measured ink');
  assert.equal(normal.glyphSource.plainText,true,'ink-only proof requires the actual plain text label');
  assert.ok(normal.glyphSource.pseudos.every(content=>content==='none'||content==='normal'),
    'ink-only proof must not include generated pseudo-content');
  const {shadow,stroke,opacity,filter,blend}=normal.glyphSource;
  assert.deepEqual([shadow,stroke,opacity,filter,blend],['none','0px','1','none','normal'],
    'ink-only proof requires unfiltered, unadorned native text');
  const [l,t,r,b]=normal.glyph,x=Math.floor(l),y=Math.floor(t),w=Math.ceil(r)-x,h=Math.ceil(b)-y;
  assert.ok(w>0&&h>0&&x>normal.box[0]+1&&x+w<normal.box[2]-1&&y>normal.box[1]+1&&y+h<normal.box[3]-1,
    'native label crop must sit within the opaque badge, not cross its border '+JSON.stringify(normal));
  const shot=async(visibility,textFill=normal.textFill,forcedColorAdjust=normal.forcedColorAdjust)=>{
    const expectedState={...normal,visibility,textFill,forcedColorAdjust};
    assert.deepEqual(await evaluate(expression),expectedState,'badge host or layout changed before actual glyph capture');
    const {data}=await send('Page.captureScreenshot',{format:'png',fromSurface:true,captureBeyondViewport:false});
    assert.ok(data);
    assert.deepEqual(await evaluate(expression),expectedState,'badge host or layout changed during actual glyph capture');
    return evaluate('('+extractPng.toString()+')('+JSON.stringify(data)+','+JSON.stringify(normal.viewport)+','+JSON.stringify([x,y,w,h])+')');
  };
  const captureWithInk=async(mode,capture)=>{
    const set=active=>evaluate('('+setGlyphInk.toString()+')('+args+','+JSON.stringify(mode)+','+expected.forced+','+active+')');
    await set(true);
    try {await (settle?.()??evaluate(raf));return await capture();}
    finally {await set(false);await (settle?.()??evaluate(raf));}
  };
  const a=await shot('visible');
  if(expected.forced){
    // Blink serializes the cascade's text-fill, not its adjusted used color.
    // Compare unmodified natural paint to an explicit system-ink control.
    const canvasText=await captureWithInk('system',()=>shot('visible',normal.system[1]));
    const difference=a.findIndex((pixel,i)=>!canvasText[i]||far(pixel,canvasText[i])!==0);
    if(canvasText.length!==a.length||difference!==-1){
      console.error('Holo Badge forced CanvasText failure: '+JSON.stringify({selector,expected,
        stockCSSOM:normal.textFill,system:normal.system[1],crop:[x,y,w,h],lengths:[a.length,canvasText.length],
        difference,natural:a[difference],explicit:canvasText[difference]}));
      assert.fail('native forced glyph differs from explicit CanvasText');
    }
  }
  // The same visible label remains positioned and hittable. Its transparent
  // text must exactly match the independent whole-label hidden control.
  const inkOnlyQuiet=await captureWithInk('transparent',()=>shot('visible',[0,0,0,0],
    expected.forced?'none':normal.forcedColorAdjust));
  let quiet;
  await evaluate('('+setHidden.toString()+')('+args+',true)');
  try {await (settle?.()??evaluate(raf));quiet=await shot('hidden');}
  finally {await evaluate('('+setHidden.toString()+')('+args+',false)');await (settle?.()??evaluate(raf));}
  const restored=await shot('visible');
  const fill=normal.fill.slice(0,3), foreground=normal.ink.slice(0,3);
  try {
    return assertHoloBadgeGlyphPixels(a,quiet,restored,fill,foreground,inkOnlyQuiet);
  } catch(error) {
    try {
      console.error('Holo Badge glyph failure: '+JSON.stringify(describeHoloBadgeGlyphFailure(
        selector,expected,normal,[x,y,w,h],a,quiet,restored,fill,foreground,inkOnlyQuiet)));
    } catch {}
    throw error;
  }
}
async function media(api,forced,reduced) {
  if(api.setMedia){await api.setMedia(forced,reduced);return;}
  await api.send('Emulation.setEmulatedMedia',{features:[
    {name:'forced-colors',value:forced?'active':'none'},
    {name:'prefers-reduced-motion',value:reduced?'reduce':'no-preference'},
  ]});
  await (api.settle?.()??api.evaluate(raf));
}
async function run(api,selector,installed) {
  const receipts=[];
  try {
    for(const [width,forced,reduced] of [[1440,false,false],[320,false,true],[320,true,true]]){
      await api.viewport(width);await media(api,forced,reduced);
      receipts.push({width,forced,reduced,...await observe(api,selector,{width,forced,reduced},installed)});
    }
  } finally {await media(api,false,false);await api.viewport(1440);}
  return receipts;
}
export async function assertGalleryHoloSolidBadge(api){
  const receipts=await run(api,galleryBadge,false);
  console.log('PASS: actual Holo Frame stock solid Badge native ink, opaque cyan, ink-only and whole-label quiet A/hidden/A′, forced CanvasText exact pixels, 1440/320 reduced and forced '+JSON.stringify(receipts));
}

const callerCss=()=>['consumer-holo-badge-class','consumer-holo-badge-inline'].map(id=>{
  const host=document.getElementById(id);
  if(!host||!host.dataset.holoBadgeRef)return null;
  const style=getComputedStyle(host);
  return {tag:host.tagName,ref:host.dataset.holoBadgeRef,text:host.textContent,color:style.color,
    bg:style.backgroundColor,border:style.borderTopWidth,owner:host.dataset.caller,
    fillToken:style.getPropertyValue('--hf-scanline').trim()};
});

function beginRemove(){
  const host=document.getElementById('consumer-holo-badge-removable'),button=host?.querySelector('button');
  if(!host||!button||button.type!=='button'||button.textContent.trim()!=='Remove'||!button.querySelector('svg[stroke="currentColor"]'))throw Error('native remove control missing');
  button.scrollIntoView({block:'center',behavior:'instant'});button.focus({preventScroll:true});
  return document.activeElement===button;
}

export async function assertPackedHoloSolidBadge(api){
  const receipts=await run(api,fixtureBadge,true);
  const rows=await api.poll('actual native caller Holo badge colors',async()=>{
    const observed=await api.evaluate('('+callerCss.toString()+')()');
    return observed?.every(Boolean)?observed:null;
  },api.health);
  assert.deepEqual(rows,[
    {tag:'DIV',ref:'DIV',text:'Caller classes',color:'rgb(18, 52, 86)',bg:'rgb(220, 230, 240)',border:'1px',owner:'class',fillToken:'#dce6f0'},
    {tag:'DIV',ref:'DIV',text:'Caller inline',color:'rgb(17, 34, 51)',bg:'rgb(221, 238, 255)',border:'3px',owner:'inline',fillToken:'hsl(193 100% 50%)'},
  ]);
  assert.equal(await api.evaluate('('+beginRemove.toString()+')()'),true,'actual remove button focus');
  await api.settle();
  const enter={key:'Enter',code:'Enter',windowsVirtualKeyCode:13,nativeVirtualKeyCode:13};
  await api.send('Input.dispatchKeyEvent',{type:'keyDown',...enter,text:'\r',unmodifiedText:'\r'});
  await api.send('Input.dispatchKeyEvent',{type:'keyUp',...enter});
  await api.poll('actual native Holo remove once',()=>api.evaluate('document.querySelector("#consumer-holo-badge-removals").textContent === "1:true"'),api.health);
  console.log('PASS: actual installed Holo stock Badge physical glyph, forced CanvasText exact pixels and original native remove, caller class/inline and ref, 1440/320 forced/reduced '+JSON.stringify(receipts));
}
