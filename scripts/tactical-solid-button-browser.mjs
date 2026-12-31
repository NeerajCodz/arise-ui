import assert from 'node:assert/strict';
import { assertForcedFocus, relativePixelContrast } from './outline-pixel-contract.mjs';
import { assertTerminalTextPixels } from './terminal-muted-foreground-browser.mjs';
import { previewKeyboardEvents } from './showcase-preview-motion-browser.mjs';

const gallery='[data-showcase-family="tactical-hud"] button[data-type="solid"]';
const effectsButton='.arise-docs-showcase-controls button[aria-label="Effects"]';
const selector=name=>'#tactical-solid-'+name;
const rgb=color=>color.slice(0,3);
function buttonSnapshot(selector) {
  const host=document.querySelector(selector);
  if(!(host instanceof HTMLButtonElement))return null;
  const style=getComputedStyle(host),decoration=getComputedStyle(host,'::before'),box=host.getBoundingClientRect();
  const range=document.createRange();range.selectNodeContents(host);
  const text=range.getBoundingClientRect();
  const canvas=document.createElement('canvas');canvas.width=canvas.height=1;
  const ctx=canvas.getContext('2d');
  const rgba=color=>{
    if(!CSS.supports('color',color))return null;
    ctx.clearRect(0,0,1,1);ctx.fillStyle=color;ctx.fillRect(0,0,1,1);
    return [...ctx.getImageData(0,0,1,1).data];
  };
  const token=k=>style.getPropertyValue(k).trim();
  const point=[(box.left+box.right)/2,(box.top+box.bottom)/2];
  return {tag:host.tagName,type:host.type,kind:host.dataset.type,variant:host.dataset.variant,ref:host.dataset.tacticalSolidRef,
    childRef:host.dataset.tacticalSolidChildRef,disabled:host.disabled,hover:host.matches(':hover'),
    focused:document.activeElement===host,focusVisible:host.matches(':focus-visible'),shadow:style.boxShadow,
    hit:host.contains(document.elementFromPoint(...point)),point,filter:style.filter,opacity:style.opacity,
    forced:matchMedia('(forced-colors: active)').matches,reduced:matchMedia('(prefers-reduced-motion: reduce)').matches,
    fill:rgba(style.backgroundColor),ink:rgba(style.color),
    fillToken:rgba(token('--th-primary')||token('--th-accent')),inkToken:rgba(token('--df-accent-foreground')||token('--th-bg')),
    activeToken:rgba(token('--th-active')),layer:[decoration.backgroundImage,decoration.opacity,decoration.pointerEvents],
    transition:host.getAnimations().some(a=>(a.pending||a.playState==='running')&&Number.isFinite(a.effect?.getComputedTiming().endTime)),
    box:[box.left,box.top,box.right,box.bottom],text:[text.left,text.top,text.right,text.bottom],dpr:devicePixelRatio,viewport:[innerWidth,innerHeight]};
}
const snapshot=(api,id)=>api.evaluate('('+buttonSnapshot.toString()+')('+JSON.stringify(id)+')');
async function observe(api,id,state={}) {
  return api.poll(id+' actual stable solid Button '+JSON.stringify(state),async()=>{
    await api.settle();
    const s=await snapshot(api,id);
    if(!s||s.transition||Object.entries(state).some(([key,value])=>s[key]!==value))return null;
    assert.ok(s.box[2]>s.box[0]&&s.box[3]>s.box[1],id+' actual native layout');
    return s;
  },api.health??(()=>{}));
}
export function assertTacticalSolidPair(s,variant,label) {
  assert.deepEqual([s.tag,s.kind,s.variant,s.disabled,s.forced,s.filter,s.opacity,s.activeToken],
    ['BUTTON','solid',variant,false,false,'none','1',null],label+' actual stock Button provenance');
  assert.deepEqual([s.fill,s.ink],[s.fillToken,s.inkToken],label+' matched paint, not just a nominal token');
  assert.equal(s.layer[0],'none',label+' unpowered screenshot background has no scanline');
  assert.ok(s.ink?.[3]===255&&s.fill?.[3]===255,label+' actual opaque paint');
  const ratio=relativePixelContrast(rgb(s.ink),rgb(s.fill));
  assert.ok(ratio>=4.5,label+' actual native pair below 4.5:1: '+ratio);
  return ratio;
}

async function pictureRows(png,viewport,text,host) {
  const bitmap=await createImageBitmap(new Blob([Uint8Array.from(atob(png),x=>x.charCodeAt(0))],{type:'image/png'}));
  try{
    if(bitmap.width!==viewport[0]||bitmap.height!==viewport[1])throw Error('Tactical solid screenshot dimensions');
    const canvas=document.createElement('canvas');canvas.width=bitmap.width;canvas.height=bitmap.height;
    const ctx=canvas.getContext('2d');ctx.drawImage(bitmap,0,0);
    const [l,t,r,b]=text,x0=Math.ceil(l),x1=Math.floor(r),y0=Math.ceil(t),y1=Math.floor(b),left=x0-4,right=x1+4;
    if(left<=host[0]+1||right>=host[2]-1||y0<=host[1]||y1>=host[3]||left<0||y0<0||right>=bitmap.width||y1>=bitmap.height)
      throw Error('Tactical solid glyph or same-row backing clipped '+JSON.stringify({text,host,viewport}));
    return Array.from({length:y1-y0},(_,i)=>{
      const data=ctx.getImageData(left,y0+i,right-left+1,1).data;
      const px=x=>Array.from(data.slice((x-left)*4,(x-left)*4+3));
      return {left:px(left),right:px(right),pixels:Array.from({length:x1-x0},(_,j)=>px(x0+j))};
    });
  } finally {bitmap.close();}
}
async function actualGlyphs(api,id,s) {
  assert.equal(s.dpr,1);
  assert.ok(s.ink?.[3]===255&&s.fill?.[3]===255,id+' opaque native glyph/backing');
  const {data}=await api.send('Page.captureScreenshot',{format:'png',fromSurface:true,captureBeyondViewport:false});
  assert.ok(data,id+' real Chromium screenshot');
  assert.deepEqual(await snapshot(api,id),s,id+' layout/paint changed during screenshot');
  const rows=await api.evaluate('('+pictureRows.toString()+')('+[data,s.viewport,s.text,s.box].map(x=>JSON.stringify(x)).join(',')+')');
  // Use the existing shared-alpha text oracle with no stripes; the screenshot
  // uses unmodified native glyphs and a quiet left/right sample on every row.
  return assertTerminalTextPixels(rows,rgb(s.ink),rgb(s.fill),0,id);
}
const scroll=(api,id)=>api.evaluate('document.querySelector('+JSON.stringify(id)+').scrollIntoView({block:"center",inline:"center",behavior:"instant"})');
const move=(api,point=[0,0])=>api.send('Input.dispatchMouseEvent',{type:'mouseMoved',button:'none',buttons:0,x:point[0],y:point[1]});
const media=(api,forced)=>api.send('Emulation.setEmulatedMedia',{features:[
  {name:'forced-colors',value:forced?'active':'none'},{name:'prefers-reduced-motion',value:forced?'reduce':'no-preference'},
]});
function selectField(label,value) {
  const fields=[...document.querySelectorAll('.arise-docs-showcase-controls label')].filter(l=>l.textContent.trim()===label);
  const field=fields[0]?.control;
  if(fields.length!==1||!(field instanceof HTMLSelectElement))throw Error('Missing actual Tactical Button '+label+' control');
  if(value!==undefined&&field.value!==value){
    if(field.disabled||![...field.options].some(o=>o.value===value))throw Error('Missing actual Tactical Button '+label+' option '+value);
    field.value=value;field.dispatchEvent(new Event('change',{bubbles:true}));
  }
  return field.value;
}

export async function assertGalleryTacticalSolidInk(api) {
  assert.equal(await api.evaluate('matchMedia("(hover:hover)").matches && matchMedia("(pointer:fine)").matches'),true,'Tactical real desktop hover');
  const select=(label,value)=>api.evaluate('('+selectField.toString()+')('+JSON.stringify(label)+(value===undefined?'':','+JSON.stringify(value))+')');
  const effect=()=>api.evaluate('document.querySelector('+JSON.stringify(effectsButton)+').getAttribute("aria-pressed")');
  const applyEffects=async value=>{if(await effect()!==value)await api.click(effectsButton);await api.poll('actual Tactical Button Effects '+value,async()=>await effect()===value);};
  const previous=[await select('Type'),await select('Variant'),await effect()];
  const lease='__ariseTacticalSolidGalleryOriginal';
  await api.evaluate('window.'+lease+'={focus:document.activeElement,x:scrollX,y:scrollY}');
  const report=[];
  try{
    await select('Type','solid');await applyEffects('false');
    for(const variant of ['primary','secondary','neutral']){
      await move(api);await select('Variant',variant);
      await observe(api,gallery,{variant,hover:false});await scroll(api,gallery);
      const rest=await observe(api,gallery,{variant,hover:false});
      const restRatio=assertTacticalSolidPair(rest,variant,'Tactical gallery '+variant+' rest');
      report.push({variant,rest:restRatio,paint:await actualGlyphs(api,gallery,rest)});
      assert.equal(rest.hit,true,'Tactical actual pointer target');
      await move(api,rest.point);
      const hover=await observe(api,gallery,{variant,hover:true});
      assert.equal(hover.hit,true,'Tactical actual hovered Button still owns pointer');
      const hoverRatio=assertTacticalSolidPair(hover,variant,'Tactical gallery '+variant+' hover');
      assert.deepEqual([hover.box,hover.fill,hover.ink],[rest.box,rest.fill,rest.ink],'Tactical original silhouette and stock pair');
      report.at(-1).hover=hoverRatio;
      if(variant==='primary')report.at(-1).hoverPaint=await actualGlyphs(api,gallery,hover);
    }
    await move(api);await select('Variant','primary');
    await observe(api,gallery,{variant:'primary',hover:false});await scroll(api,gallery);
    const style=await api.evaluate('document.querySelector('+JSON.stringify(gallery)+').getAttribute("style")');
    try {
      await api.evaluate('document.querySelector('+JSON.stringify(gallery)+').style.setProperty("--th-active","#60a5fa")');
      const rest=await observe(api,gallery,{variant:'primary',hover:false});await move(api,rest.point);
      const authored=await observe(api,gallery,{variant:'primary',hover:true});
      assert.deepEqual([authored.fill,authored.activeToken,authored.ink,authored.box],[[96,165,250,255],[96,165,250,255],rest.ink,rest.box],
        'actual caller active override wins on the same native Button');
    } finally {
      await move(api);
      await api.evaluate('(()=>{const el=document.querySelector('+JSON.stringify(gallery)+'),style='+JSON.stringify(style)+';if(style===null)el.removeAttribute("style");else el.setAttribute("style",style)})()');
    }
    await applyEffects('true');await scroll(api,gallery);
    const poweredRest=await observe(api,gallery,{variant:'primary',hover:false});await move(api,poweredRest.point);
    const powered=await observe(api,gallery,{variant:'primary',hover:true});
    assert.match(powered.layer[0],/^linear-gradient\(/);
    assert.deepEqual([powered.layer[1],powered.layer[2]],['0.2','none'],'native pointerless Tactical scanline remains');
    console.log('PASS: actual Tactical solid gallery glyphs, stock hover pair, caller active paint and scanline '+JSON.stringify(report));
  } finally {
    await move(api);
    try{await select('Variant',previous[1]);await select('Type',previous[0]);await applyEffects(previous[2]);}
    finally{await api.evaluate('(()=>{const p=window.'+lease+';delete window.'+lease+';if(p.focus===document.body)document.activeElement?.blur();else if(p.focus?.isConnected)p.focus.focus({preventScroll:true});if(document.activeElement!==p.focus)throw Error("Tactical witness lost original focus");window.scrollTo({left:p.x,top:p.y,behavior:"instant"})})()');}
  }
}

const nativeEnterLease='__ariseTacticalSolidNativeEnter';

function beginTacticalEnterTrace(selector,lease) {
  const host=document.querySelector(selector);
  if(!(host instanceof HTMLButtonElement)||host.disabled||host.type!=='button'||document.activeElement!==host||!host.matches(':focus-visible'))
    throw Error('Tactical Enter requires the real focused native Button');
  if(window[lease])throw Error('Previous Tactical Enter trace was not disposed');
  const events=[],types=['keydown','keypress','click','keyup'];
  const record=event=>{
    if(event.target!==host)return;
    const keyboard=event instanceof KeyboardEvent;
    events.push({type:event.type,trusted:event.isTrusted,key:keyboard?event.key:null,
      charCode:keyboard?event.charCode:null,detail:event.type==='click'?event.detail:null});
  };
  for(const type of types)document.addEventListener(type,record,true);
  window[lease]={host,events,stop(){for(const type of types)document.removeEventListener(type,record,true);}};
}
function finishTacticalEnterTrace(selector,lease) {
  const prior=window[lease];
  if(!prior)return null;
  prior.stop();delete window[lease];
  const host=document.querySelector(selector);
  return {events:prior.events,same:host===prior.host&&host.isConnected&&document.activeElement===host,
    focusVisible:host?.matches(':focus-visible')??false,documentFocused:document.hasFocus()};
}
export function assertTacticalEnterTrace(trace) {
  assert.deepEqual([trace?.same,trace?.focusVisible,trace?.documentFocused],[true,true,true],
    'native Enter must preserve the original focused Tactical host');
  const events=trace.events;
  assert.deepEqual(events.map(event=>event.type),['keydown','keypress','click','keyup'],
    'actual native Tactical Enter event order: '+JSON.stringify(events));
  assert.ok(events.every(event=>event.trusted===true),'Tactical Enter and resulting click must be trusted');
  assert.ok(events.filter(event=>event.type!=='click').every(event=>event.key==='Enter'),'unexpected native Tactical activation key');
  assert.equal(events[1].charCode,13,'Tactical Enter keypress must carry its native character');
  assert.equal(events[2].detail,0,'Tactical click is keyboard-activated');
}

export async function assertPackedTacticalSolidInk(api) {
  const prior=await api.evaluate('({width:innerWidth,x:scrollX,y:scrollY,id:document.activeElement?.id})'),report=[];
  try{
    await api.viewport(320);await move(api);
    for(const variant of ['primary','secondary','neutral','inverse']){
      const id=selector(variant);
      await observe(api,id,{variant});await scroll(api,id);
      const s=await observe(api,id,{variant,hover:false});
      assert.deepEqual([s.type,s.ref],['button','BUTTON'],id+' actual native host/ref');
      report.push({variant,pair:assertTacticalSolidPair(s,variant,id),paint:await actualGlyphs(api,id,s)});
    }
    const caller=await observe(api,selector('classes'),{kind:'solid'});
    assert.deepEqual([caller.type,caller.fill,caller.ink],['submit',[171,205,239,255],[18,52,86,255]],'actual caller class paint and native submit');
    const slot=await observe(api,selector('slot'),{kind:'solid'});
    assert.deepEqual([slot.type,slot.ref,slot.childRef,slot.fill,slot.ink],
      ['button','BUTTON','BUTTON',[171,205,239,255],[51,68,85,255]],'real caller-owned native Slot with both refs, child fill and inline ink');
    const first=selector('primary');
    await api.click(selector('origin'));await api.key('Tab','Tab',9);
    const focused=await observe(api,first,{focused:true,focusVisible:true});
    assert.match(focused.shadow,/rgb\(6,\s*182,\s*212\)/,'real native normal Tactical focus ring');
    assert.equal(await api.evaluate('document.getElementById("tactical-solid-result")?.textContent'),'0',
      'Tactical keyboard activation starts without prior clicks');
    const traceArgs=JSON.stringify(first)+','+JSON.stringify(nativeEnterLease);
    await api.evaluate('('+beginTacticalEnterTrace.toString()+')('+traceArgs+')');
    let enterTrace;
    try {
      // Blink's native default action needs Enter's character-bearing
      // keypress. Use the existing real preview protocol, never DOM clicks.
      for(const event of previewKeyboardEvents('Enter'))await api.send('Input.dispatchKeyEvent',event);
    } finally {
      enterTrace=await api.evaluate('('+finishTacticalEnterTrace.toString()+')('+traceArgs+')');
    }
    assertTacticalEnterTrace(enterTrace);
    await api.poll('actual native Tactical Enter clicks',()=>api.evaluate('document.getElementById("tactical-solid-result").textContent==="1"'),api.health);
    console.log('PASS: actual Tactical native keyboard Enter keypress and one trusted activation on the same focused Button');
    await media(api,true);await api.settle();
    await api.click(selector('origin'));await api.key('Tab','Tab',9);
    const forced=await observe(api,first,{focused:true,focusVisible:true,forced:true,reduced:true});
    await assertForcedFocus(api.evaluate,{selector:first});
    report.push({forced:true,reduced:true,paint:await actualGlyphs(api,first,forced)});
    console.log('PASS: real installed Tactical solid colors and glyphs, native caller paint and actual normal/forced focus '+JSON.stringify(report));
  } finally {
    await media(api,false);await api.viewport(prior.width);
    await api.evaluate('(()=>{const p='+JSON.stringify(prior)+';if(p.id)document.getElementById(p.id)?.focus({preventScroll:true});window.scrollTo({left:p.x,top:p.y,behavior:"instant"});})()');
    await api.settle();
  }
}
