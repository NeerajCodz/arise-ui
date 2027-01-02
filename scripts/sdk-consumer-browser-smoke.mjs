// Run only after a separately verified isolated consumer install and build:
// node scripts/sdk-consumer-browser-smoke.mjs /absolute/fixture <receipt-sha256>
// No installs, builds, browser downloads, external requests or sandbox bypass.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { existsSync } from 'node:fs';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { setTimeout as delay } from 'node:timers/promises';
import { assertConsumerWidth, assertFamilyButton, assertFrameEffect, assertInitialConsumer,
  assertRouterNavigation, verifyConsumerFixture, verifyWrapperConsumerFixture, resolveConsumerStaticResponse, assertVisibleKeyboardFocus, assertPackedSystemCompositions,
  assertCommandCanary, assertContextMenuCanary, assertVersionColorLeaseCanary } from './sdk-consumer-browser-contract.mjs';

import { assertBrowserOutline, assertBrowserFont, relativePixelContrast } from './outline-pixel-contract.mjs';
import { assertPackedSegmentedControls } from './segmented-control-browser-contract.mjs';
import { assertMeterBrowser, assertMeterReservedBrowser } from './meter-browser-contract.mjs';
import { overlaySnapshot, assertOverlaySnapshot, assertOverlayClosed } from './overlay-browser-contract.mjs';
import { runPackedQuantumIrisCanary, quantumTabsLayoutSnapshot, assertQuantumTabsLayout } from './quantum-selection-browser-contract.mjs';
import { runPackedQuantumCallerTabsCanary } from './quantum-caller-tabs-browser-contract.mjs';

const origin = 'http://127.0.0.1:4174';
function launch(command,args,cwd,env) {
  const child = spawn(command,args,{ cwd,env,stdio:['ignore','pipe','pipe'] });
  let stdout='', stderr='', error, closed=false;
  child.once('close',()=>{closed=true;});
  child.stdout.on('data', chunk=>{stdout=(stdout+String(chunk)).slice(-4000);});
  child.stderr.on('data', chunk=>{stderr=(stderr+String(chunk)).slice(-4000);});
  child.on('error', e=>{error=e;});
  const exited=()=>child.exitCode!==null||child.signalCode!==null||(child.pid===undefined&&error);
  return { stdout:()=>stdout, check() {
    if (error||exited()) throw Error('Process failed: '+command+'\n'+(error||child.exitCode||child.signalCode)+'\n'+stderr);
  }, async stop() {
    if (!exited()) child.kill('SIGTERM');
    for(let i=0;i<20&&!exited();i++) await delay(100);
    if(!exited()) child.kill('SIGKILL');
    for(let i=0;i<50&&!exited();i++) await delay(100);
    if(!exited()) throw Error('Process exit unconfirmed: '+command);
    // ChildProcess close follows exit and closure of inherited stdio. A
    // profile may still be in use when only the process exit code is set.
    for(let i=0;i<50&&!closed;i++)await delay(100);
    if(!closed)throw Error('Process close unconfirmed: '+command);
  }};
}
// Do not let a cleanup exception replace the original browser assertion.
// Await the existing browser-stop pathway first; a failed/uncertain stop
// retains its owned scratch profile. Cleanup itself is attempted once only.
export async function cleanupConsumerSession({cdp,browser,server,scratch,remove=rm,primary,failed=primary!==undefined}) {
  const failures=[];
  if(cdp){
    // A successful Browser.close can close its CDP connection before a
    // response arrives. The actual child close below remains the authority.
    try {await cdp.send('Browser.close');} catch {}
    try {cdp.close();} catch(error){failures.push(error);}
  }
  const results=await Promise.allSettled([(async()=>{if(browser)await browser.stop();})(),(async()=>{
    if(server?.listening) await new Promise((resolve,reject)=>{
      server.close(error=>error?reject(error):resolve());server.closeAllConnections();
    });
  })()]);
  failures.push(...results.filter(r=>r.status==='rejected').map(r=>r.reason));
  if(results[0].status==='fulfilled'){
    try {await remove(scratch,{recursive:true,force:true});}catch(error){failures.push(error);}
  }
  if(failures.length)throw new AggregateError(failed?[primary,...failures]:failures,
    failed?'Consumer preview/browser assertion and cleanup failed':'Consumer preview/browser cleanup failed');
  if(failed)throw primary;
}

async function poll(label,fn,health=()=>{}) {
  const deadline=Date.now()+20_000;
  let last;
  while(Date.now()<deadline) {
    health();
    try { const value=await fn(); if(value)return value; } catch(error){last=String(error);}
    await delay(150);
  }
  throw Error('Timed out: '+label+(last?' ('+last+')':''));
}
function portFrom(text) {
  const first=text.split(/\r?\n/,1)[0];
  const port=Number(first);
  assert.ok(/^\d{1,5}$/.test(first)&&port>=1&&port<=65535,'invalid allocated DevTools port');
  return port;
}
function pageSocket(target,port) {
  const url=new URL(target);
  assert.ok(url.protocol==='ws:'&&url.hostname==='127.0.0.1'&&Number(url.port||'80')===port&&
    !url.username&&!url.password&&!url.hash&&!url.search&&/^\/devtools\/page\/[a-zA-Z0-9_-]+$/.test(url.pathname),
  'unexpected loopback DevTools page target');
  return url.href;
}
async function connect(url,onEvent) {
  const socket=new WebSocket(url);
  const pending=new Map();
  let id=0,error;
  socket.addEventListener('error',()=>{error=Error('DevTools WebSocket error');});
  socket.addEventListener('message',({data})=>{
    try {
      const message=JSON.parse(String(data));
      if(!message.id){onEvent(message);return;}
      const job=pending.get(message.id);if(!job)return;
      pending.delete(message.id);
      message.error?job.reject(Error(JSON.stringify(message.error))):job.resolve(message.result);
    } catch(e){error=e;}
  });
  socket.addEventListener('close',()=>{for(const job of pending.values())job.reject(Error('DevTools closed'));pending.clear();});
  const health=()=>{if(error||socket.readyState===WebSocket.CLOSED)throw error||Error('DevTools closed');};
  try{await poll('DevTools connection',()=>socket.readyState===WebSocket.OPEN,health);}catch(e){socket.close();throw e;}
  function send(method,params={}) {
    health();
    const request=++id;
    return new Promise((resolve,reject)=>{
      const timer=setTimeout(()=>{pending.delete(request);reject(Error('DevTools timeout: '+method));},6000);
      pending.set(request,{resolve(v){clearTimeout(timer);resolve(v);},reject(e){clearTimeout(timer);reject(e);}});
      try{socket.send(JSON.stringify({id:request,method,params}));}
      catch(e){pending.get(request)?.reject(e);pending.delete(request);}
    });
  }
  return {send,health,close:()=>socket.close()};
}

// Runs inside actual Chromium; no synthetic React DOM or arbitrary page evaluation from caller.
export function initialSnapshot(document=globalThis.document,location=globalThis.location,getComputedStyle=(element,pseudo)=>globalThis.getComputedStyle(element,pseudo)) {
  const get=id=>document.getElementById(id);
  const text=id=>get(id)?.textContent;
  const attr=(id,name)=>get(id)?.getAttribute(name);
  const button=id=>{
    const el=get(id);if(!el)return null;
    const style=getComputedStyle(el), frame=getComputedStyle(el,'::before');
    return {tag:el.tagName,type:el.getAttribute('type'),classes:[...el.classList],clipPath:style.clipPath,
      background:style.backgroundColor,border:parseFloat(style.borderTopWidth),
      borderStyle:style.borderTopStyle,borderColor:style.borderTopColor,
      frame:{content:frame.content,clipPath:frame.clipPath,background:frame.backgroundColor}};
  };
  const panel=get('system-panel'),title=panel?.querySelector('h2'), notice=get('notice'), spinner=get('spinner')?.querySelector('[role=status]');
  const live='[aria-live="polite" i],[aria-live="assertive" i]';
  const liveRoles='[role="alert" i],[role="status" i]';
  const noticeGroup=notice?.matches('[role="group"]')?notice:notice?.querySelector('[role="group"]');
  const card=get('consumer-card'),cardTitle=get('consumer-card-title'),cardBody=get('consumer-card-body'),form=get('fixture-form');
  const trigger=get('select-trigger');
  const triggerStyle=trigger&&getComputedStyle(trigger);
  return {
    path:location.pathname,theme:text('theme-mode'),colorTheme:text('color-theme'),colorData:text('color-data'),
    accent:text('accent-token'),version:text('current-version'),panelRef:text('panel-ref'),
    panelTitle:title?.textContent,panelLabelMatches:!!title?.id&&panel.getAttribute('aria-labelledby')===title.id,
    noticeRole:(notice?.matches(liveRoles)||notice?.querySelector(liveRoles))?'unexpected-live':noticeGroup?.getAttribute('role'),
    noticeLive:!!(notice?.matches(live)||notice?.querySelector(live)),
    defaultButton:button('default-button'),angularButton:button('angular-button'),inheritedButton:button('inherited-button'),
    submitType:attr('submit-button','type'),resetType:attr('reset-button','type'),disabled:get('disabled-button')?.disabled,
    customType:attr('custom-dialog-trigger','type'),customVisual:attr('custom-dialog-trigger','data-type'),customHasPopup:attr('custom-dialog-trigger','aria-haspopup'),
    slotType:attr('slot-native','type'),slotAnchorType:attr('slot-anchor','type'),slotAnchorHref:attr('slot-anchor','href'),
    input:get('consumer-input')?.value,selected:text('select-value'),selectLabel:trigger?.getBoundingClientRect().width>0&&triggerStyle?.visibility==='visible'?trigger.innerText.trim():null,
    radio:text('radio-value'),submits:text('submits'),resets:text('resets'),
    disabledClicks:text('disabled-clicks'),spinnerRole:spinner?.getAttribute('role'),spinnerLabel:spinner?.textContent,
    namedTypographyTag:get('named-typography')?.tagName,namedTypographyMono:get('named-typography')?.classList.contains('font-mono'),
    fallbackTypographyTag:get('fallback-typography')?.tagName,fallbackTypographyMono:get('fallback-typography')?.classList.contains('font-mono'),
    typographyParts:text('typography-parts'),nativeHref:attr('native-pagination','href'),routerHref:attr('router-link','href'),
    routerLocation:text('router-location'),
    cardTitle:cardTitle?.textContent,cardTitleTag:cardTitle?.tagName,cardTag:card?.tagName,cardBodyTag:cardBody?.tagName,
    cardContainsTitleAndBody:!!(card&&cardTitle&&cardBody&&card!==cardTitle&&card!==cardBody&&cardTitle!==cardBody&&card.contains(cardTitle)&&card.contains(cardBody)),
    cardBodyContainsForm:!!(cardBody&&form&&form.tagName==='FORM'&&cardBody!==form&&cardBody.contains(form)),
  };
}
// Actual mounted public palette contract. The expected selected colors
// are independently pinned to the two bundled theme identities, not to
// whichever root paint happened to be returned by the browser.
export function assertConsumerSelectedPalette(state, theme, baseline) {
  const expected = {
    cyan: { bg:'hsl(240 10% 8%)', surface:'hsl(240 10% 12%)', text:'hsl(190 100% 90%)', accent:'hsl(190 100% 50%)', accentInk:'hsl(0 0% 0%)', rawAccent:'190 100% 50%' },
    dark: { bg:'hsl(0 0% 9%)', surface:'hsl(0 0% 13%)', text:'hsl(0 0% 91%)', accent:'hsl(0 0% 80%)', accentInk:'hsl(0 0% 0%)', rawAccent:'0 0% 80%' },
  }[theme];
  const label = 'mounted palette ' + theme;
  assert.ok(expected, label + ' unknown selected theme');
  assert.equal(state.theme, theme, label + ' context');
  assert.equal(state.paletteStorage, theme, label + ' persisted current selection');
  assert.equal(state.selected, theme, label + ' actual button state');
  assert.equal(state.contextAccent, expected.accent, label + ' public useColors accent');
  for (const [property,value] of Object.entries(expected)) assert.equal(state.root[property], value, label + ' selected root ' + property);
  assert.equal(state.root.oldBackground, expected.bg, label + ' complete shared background');
  assert.equal(state.root.oldForeground, expected.text, label + ' complete shared foreground');
  assert.match(state.root.oldMuted, /^hsl\(/, label + ' complete shared muted ink');
  for (const field of ['mode','documentMode','modeStorage','family']) assert.deepEqual(state[field], baseline[field], label + ' independent ' + field);
  // These are actual computed native controls, on declared provider surfaces,
  // not a claim that every component variant or arbitrary host is conformant.
  assert.deepEqual(state.button.background, state.paints.surface, label + ' default button surface');
  assert.deepEqual(state.button.border, state.paints.border, label + ' default button edge');
  assert.deepEqual(state.thumb.background, state.paints.surface, label + ' default Slider thumb surface');
  assert.deepEqual(state.thumb.border, state.paints.accent, label + ' Slider thumb accent');
  assert.equal(state.thumb.focus, true, label + ' Slider real keyboard target');
  assert.equal(state.thumb.focusVisible, true, label + ' Slider native focus-visible');
  assert.equal(state.thumb.value, '20', label + ' unchanged Slider value');
  assert.notEqual(state.thumb.shadow, 'none', label + ' actual ring shadow');
  assert.deepEqual(state.thumb.ring, state.paints.ring, label + ' applied Slider focus ring color');
  for (const [paint, background, min] of [
    [state.paints.text, state.button.background, 4.5],
    [state.paints.accentInk, state.paints.accent, 4.5],
    [state.paints.muted, state.button.background, 4.5],
    [state.button.border, state.button.background, 3],
    [state.thumb.ring, state.thumb.background, 3],
    [state.thumb.ring, state.paints.bg, 3],
  ]) assert.ok(relativePixelContrast(paint, background) >= min, label + ' insufficient actual/declared paint contrast: ' + min);
}

function selectedPaletteSnapshot() {
  const root = document.documentElement, inline = root.style, get = id => document.getElementById(id);
  const raw = name => inline.getPropertyValue(name).trim();
  const canvas = document.createElement('canvas'); canvas.width = canvas.height = 1;
  const ctx = canvas.getContext('2d');
  function rgb(color) {
    if (!color || !CSS.supports('color',color)) return null;
    ctx.clearRect(0,0,1,1); ctx.fillStyle = color; ctx.fillRect(0,0,1,1);
    const [r,g,b,a] = ctx.getImageData(0,0,1,1).data;
    return a === 255 ? [r,g,b] : null;
  }
  const button = get('default-button'), thumb = document.querySelector('#slider-uncontrolled [role="slider"]');
  if (!button || !thumb) throw Error('Missing mounted palette controls');
  const styles = getComputedStyle(button), slider = getComputedStyle(thumb);
  const own = {
    bg:raw('--df-bg'), surface:raw('--df-surface'), text:raw('--df-text'), accent:raw('--df-accent'),
    accentInk:raw('--df-accent-foreground'), rawAccent:raw('--accent-base'), oldBackground:raw('--background'), oldForeground:raw('--foreground'), oldMuted:raw('--text-muted'),
  };
  const selected = ['cyan','dark'].filter(theme => get('select-'+theme+'-palette')?.getAttribute('aria-pressed') === 'true');
  return {
    theme:get('color-theme')?.textContent, contextAccent:get('accent-token')?.textContent,
    mode:get('theme-mode')?.textContent, documentMode:root.getAttribute('data-theme'),
    modeStorage:localStorage.getItem('theme-mode'), paletteStorage:localStorage.getItem('color-theme'),
    selected:selected.length === 1 ? selected[0] : null,
    family:{ angular:raw('--ac-accent'), border:raw('--br-accent') }, root:own,
    paints:{ bg:rgb(own.bg), surface:rgb(own.surface), text:rgb(own.text), accent:rgb(own.accent), accentInk:rgb(own.accentInk),
      ring:rgb(raw('--df-ring')), border:rgb(raw('--df-border')), muted:rgb(own.oldMuted) },
    button:{ background:rgb(styles.backgroundColor),border:rgb(styles.borderTopColor) },
    thumb:{ background:rgb(slider.backgroundColor), border:rgb(slider.borderTopColor),
      ring:rgb(slider.getPropertyValue('--tw-ring-color').trim()), focus:document.activeElement === thumb,
      focusVisible:thumb.matches(':focus-visible'),shadow:slider.boxShadow,value:thumb.getAttribute('aria-valuenow') },
  };
}

function commandSnapshot() {
  const input=document.querySelector('[data-canary="command-input"]');
  const list=document.querySelector('[data-canary="command-list"]');
  if(!input||!list)return null;
  const visible=element=>!!element&&!element.closest('[hidden]')&&element.getBoundingClientRect().width>0&&
    element.getBoundingClientRect().height>0&&getComputedStyle(element).visibility==='visible';
  const activeDescendant=input.getAttribute('aria-activedescendant');
  const active=document.getElementById(activeDescendant||'');
  return {value:input.value,query:document.getElementById('command-query')?.textContent,role:input.getAttribute('role'),
    focused:document.activeElement===input,listLinked:document.getElementById(input.getAttribute('aria-controls')||'')===list&&list.getAttribute('role')==='listbox'&&list.hasAttribute('cmdk-list'),
    visibleOptions:[...list.querySelectorAll('[role=option]')].filter(visible).map(item=>item.textContent.trim()),
    activeDescendant,activeOption:active?.textContent.trim()??null,activeLinked:!!(active&&list.contains(active)&&active.getAttribute('role')==='option'&&active.hasAttribute('cmdk-item')&&visible(active)&&active.getAttribute('aria-selected')==='true'&&active.getAttribute('aria-disabled')!=='true'),
    emptyVisible:visible(document.querySelector('[data-canary="command-empty"]')),count:document.getElementById('command-count')?.textContent};
}

function versionColorLeaseSnapshot() {
  const style=document.documentElement.style;
  const names=Array.from({length:style.length},(_,index)=>style.item(index));
  const read=name=>({present:names.includes(name),value:style.getPropertyValue(name),priority:style.getPropertyPriority(name)});
  return {
    aMounted:!!document.getElementById('lease-provider-a'),bMounted:!!document.getElementById('lease-provider-b'),
    phase:document.getElementById('lease-effect-phase')?.textContent,
    primary:read('--arise-lease-fixture'),secondary:read('--arise-lease-fixture-absent'),
    unrelated:read('--arise-lease-fixture-unrelated'),palette:read('--df-accent'),
  };
}

function contextSnapshot() {
  const menu=document.querySelector('[data-canary="context-menu"][data-state=open]');
  if(!menu)return null;
  const disabled=menu.querySelector('[data-canary="context-disabled"]');
  return {role:menu.getAttribute('role'),open:true,labels:[...menu.querySelectorAll('[role=menuitem]')].map(item=>item.textContent.trim()),
    disabled:disabled?.getAttribute('aria-disabled')==='true',hasDisabledMarker:disabled?.hasAttribute('data-disabled')===true,
    focus:document.activeElement?.getAttribute('data-canary'),count:document.getElementById('context-count')?.textContent};
}

// Read both conditions in one Chromium snapshot. A portal can be gone before
// Radix FocusScope's deferred unmount autofocus restores the prior element.
export function nativeFocusPreconditionSnapshot({anchor,absent},document=globalThis.document) {
  const target=document.querySelector(anchor), active=document.activeElement;
  return {
    focused:target!==null&&target===active,
    dismissed:!absent||!document.querySelector(absent),
    active:active?{tag:active.tagName,id:active.id||null,role:active.getAttribute('role'),canary:active.getAttribute('data-canary')}:null,
  };
}

function packedSystemSnapshot() {
  const quest=document.getElementById('consumer-quest');
  const metrics=document.getElementById('consumer-metrics');
  const inventory=document.getElementById('consumer-inventory');
  const title=quest&&document.getElementById(quest.getAttribute('aria-labelledby')||'');
  const list=quest?.querySelector('[role=list]');
  const objectives=[...(list?.querySelectorAll(':scope > li')??[])];
  const readProgress=(root,label,text=false)=>{
    const progress=root?.querySelector('[role=progressbar][aria-label="'+label+'"]');
    return progress&&{min:progress.getAttribute('aria-valuemin'),max:progress.getAttribute('aria-valuemax'),
      now:progress.getAttribute('aria-valuenow'),...(text?{text:progress.getAttribute('aria-valuetext')}: {})};
  };
  const detail=inventory?.querySelector('.arise-system-inventory__detail');
  const fieldset=inventory?.querySelector('fieldset');
  const grid=fieldset?.querySelector('.arise-system-inventory__grid');
  const radios=[...(fieldset?.querySelectorAll('input[type=radio]')??[])].map(input=>{
    const label=input.closest('label');
    return {id:input.getAttribute('data-item-id'),type:input.type,name:input.name,value:input.value,checked:input.checked,
      labelLinked:!!(label&&Array.from(input.labels??[]).includes(label)),detailLinked:!!(detail&&input.getAttribute('aria-controls')===detail.id)};
  });
  const form=document.getElementById('consumer-inventory-form');
  return {
    quest:{tag:quest?.tagName,label:title&&quest.contains(title)?title.textContent:null,states:objectives.map(item=>item.getAttribute('data-state')),
      titles:objectives.map(item=>item.querySelector('.arise-system-objective-list__title')?.textContent),
      progress:readProgress(quest,'Objective completion',true)},
    metrics:{tag:metrics?.tagName,rows:[...(metrics?.querySelectorAll(':scope > div')??[])].map(row=>[row.querySelector('dt')?.textContent,row.querySelector('dd')?.textContent]),
      progress:readProgress(metrics,'Consumer readiness'),display:metrics&&getComputedStyle(metrics).display},
    inventory:{label:fieldset?.querySelector('legend')?.textContent,radios,title:detail?.querySelector('strong')?.textContent,
      description:detail?.querySelector('p:last-child')?.textContent,formValues:form&&new FormData(form).getAll('consumer-inventory-item'),
      changes:document.getElementById('inventory-changes')?.textContent,display:grid&&getComputedStyle(grid).display},
  };
}

export function widthSnapshot(ids, doc=globalThis.document, view=globalThis.window, getStyle=element=>globalThis.getComputedStyle(element)) {
  const elements=ids.map(id=>doc.getElementById(id)).filter(Boolean);
  // Preserve the original synchronous width/scroll and target measurements.
  // Diagnostic traversal must not replace the measured values, await a
  // transition or repair layout before the strict width assertion.
  const measuredAt=view.performance?.now?.()??null;
  const viewport=view.innerWidth,client=doc.documentElement.clientWidth,scroll=doc.documentElement.scrollWidth;
  const rects=new Map();
  const rectOf=element=>{
    if(!rects.has(element)){
      const {left,right,top,bottom,width,height}=element.getBoundingClientRect();
      rects.set(element,{left,right,top,bottom,width,height});
    }
    return rects.get(element);
  };
  const bounds=elements.map(element=>{const r=rectOf(element);return [r.left,r.right];});
  const page={innerWidth:viewport,clientWidth:client,scrollWidth:scroll,scrollX:view.scrollX,scrollY:view.scrollY,
    bodyClientWidth:doc.body.clientWidth,bodyScrollWidth:doc.body.scrollWidth};
  const box=(element,rect=rectOf(element),style=getStyle(element),sizes={clientWidth:element.clientWidth,scrollWidth:element.scrollWidth})=>({
    id:element.id||null,tag:element.tagName,slot:element.getAttribute('data-slot'),
    parentId:element.parentElement?.id||null,classes:(element.getAttribute('class')||'').slice(0,100),
    rect,...sizes,position:style.position,display:style.display,overflowX:style.overflowX,overflowY:style.overflowY,
    gridTracks:style.gridTemplateColumns,minInline:style.minInlineSize,maxInline:style.maxInlineSize,
  });
  const scalar=value=>value==null?null:typeof value==='number'&&Number.isFinite(value)?value:String(value).slice(0,80);
  const segmented=[...doc.querySelectorAll('.arise-segmented-control')].slice(0,4).map(root=>{
    const selected=root.querySelector('[role="radio"][aria-checked="true"]');
    const indicator=root.querySelector('.arise-segmented-control__indicator');
    const rootBox=box(root),selectedBox=selected?box(selected):null;
    if(!indicator)return {root:rootBox,selected:selectedBox,orientation:root.getAttribute('aria-orientation'),indicator:null};
    const style=getStyle(indicator),indicatorBox=box(indicator,rectOf(indicator),style);
    const keys=['top','left','width','height'];
    const values=declaration=>Object.fromEntries(keys.map(key=>[key,
      declaration.getPropertyValue('--segmented-control-indicator-'+key).trim()||null]));
    const activeAnimations=(indicator.getAnimations?.()??[]).filter(animation=>!['finished','idle'].includes(animation.playState))
      .slice(0,6).map(animation=>{
        const timing=animation.effect?.getComputedTiming?.()??{};
        return {transitionProperty:animation.transitionProperty??null,animationName:animation.animationName??null,
          playState:animation.playState,pending:animation.pending,playbackRate:animation.playbackRate,
          currentTime:scalar(animation.currentTime),startTime:scalar(animation.startTime),
          delay:scalar(timing.delay),duration:scalar(timing.duration),activeDuration:scalar(timing.activeDuration),
          localTime:scalar(timing.localTime),progress:scalar(timing.progress)};
      });
    return {root:rootBox,selected:selectedBox,orientation:root.getAttribute('aria-orientation'),indicator:{
      box:indicatorBox,visible:indicator.hasAttribute('data-visible'),direction:indicator.getAttribute('data-activation-direction'),
      current:Object.fromEntries(keys.map(key=>[key,style[key]])),
      target:{inline:values(indicator.style),computed:values(style)},
      transition:{property:style.transitionProperty,duration:style.transitionDuration,delay:style.transitionDelay,
        easing:style.transitionTimingFunction},activeAnimations,
    }};
  });
  // Reuse the first synchronous rect for the controls and observed owners.
  // Keep the six detailed descendant excursions; on actual page overflow
  // also report at most twelve native, body-inclusive records ranked by
  // viewport excess, overall excess and depth. Only rank/style candidates.
  const overflowing=scroll>client+1;
  const records=[...doc.querySelectorAll(overflowing?'body, body *':'body *')].map(element=>{
    const rect=rectOf(element),sizes={clientWidth:element.clientWidth,scrollWidth:element.scrollWidth};
    const viewportExcess=Math.max(0,-rect.left,rect.right-client);
    const excess=Math.max(viewportExcess,sizes.clientWidth>0?sizes.scrollWidth-sizes.clientWidth:0);
    return {element,rect,sizes,viewportExcess,excess};
  }).filter(({rect})=>rect.width>0&&rect.height>0);
  const detailed=records.filter(({element,excess})=>element!==doc.body&&excess>1)
    .sort((a,b)=>b.excess-a.excess).slice(0,6)
    .map(({element,rect,sizes,excess})=>({...box(element,rect,getStyle(element),sizes),excess}));
  const round=value=>Math.round(value*10)/10;
  const offenders=overflowing?records.flatMap(({element,rect,sizes,viewportExcess})=>{
    const ownOverflow=Number.isFinite(sizes.scrollWidth)&&Number.isFinite(sizes.clientWidth)?
      sizes.scrollWidth-sizes.clientWidth:0;
    const excess=Math.max(viewportExcess,ownOverflow);
    if(excess<=1)return [];
    let depth=0;for(let p=element.parentElement;p;p=p.parentElement)depth++;
    return [{element,rect,sizes,viewportExcess:round(viewportExcess),excess:round(excess),depth}];
  }).sort((a,b)=>b.viewportExcess-a.viewportExcess||b.excess-a.excess||b.depth-a.depth).slice(0,12)
    .map(({element,rect,sizes,viewportExcess,excess,depth})=>{
      const s=getStyle(element);
      return {tag:element.tagName,id:element.id||null,role:element.getAttribute('role'),
        className:element.getAttribute('class')?.slice(0,120),left:round(rect.left),right:round(rect.right),
        client:sizes.clientWidth,scroll:sizes.scrollWidth,display:s.display,flexWrap:s.flexWrap,minWidth:s.minWidth,maxWidth:s.maxWidth,
        whiteSpace:s.whiteSpace,overflowWrap:s.overflowWrap,overflowX:s.overflowX,viewportExcess,excess,depth};
    }):[];
  const provider=doc.getElementById('root'),main=doc.querySelector('main');
  return {viewport,client,scroll,bounds,boundIds:elements.map(element=>element.id),offenders,diagnostics:{measuredAt,page,
    provider:provider?box(provider):null,main:main?box(main):null,
    controls:elements.map((element,index)=>({id:element.id,bounds:bounds[index]})),segmented,offenders:detailed}};
}

async function main() {
  if(process.argv.length!==4&&process.argv.length!==5) throw Error('Usage: node scripts/sdk-consumer-browser-smoke.mjs /absolute/fixture <verified-receipt-sha256> [verified-wrapper-receipt-sha256]');
  const fixture=process.argv.length===5
    ? verifyWrapperConsumerFixture(process.argv[2],process.argv[3],process.argv[4])
    : verifyConsumerFixture(process.argv[2],process.argv[3]);
  const chrome=['/usr/bin/google-chrome','/usr/bin/google-chrome-stable','/usr/bin/chromium','/usr/bin/chromium-browser'].find(existsSync);
  assert.ok(chrome,'No preinstalled Chrome/Chromium (no download fallback)');
  const scratch=await mkdtemp(path.join(tmpdir(),'arise-consumer-browser-'));
  const env={PATH:process.env.PATH,HOME:scratch,TMPDIR:scratch,XDG_CONFIG_HOME:scratch,XDG_CACHE_HOME:scratch,NODE_OPTIONS:''};
  let server,browser,cdp,serverError,primary,failed=false;
  const errors=[],external=[],fileChoosers=[];
  const localRequests=new Set();
  const onlineLocal=url=>{try{return new URL(url).origin===origin;}catch{return false;}};
  function event({method,params:p}) {
    if(method==='Page.fileChooserOpened') {fileChoosers.push(p);return;}
    if(method==='Fetch.requestPaused') {
      const local=onlineLocal(p.request.url);
      if(!local)external.push(p.request.url);
      void cdp.send(local?'Fetch.continueRequest':'Fetch.failRequest',local?{requestId:p.requestId}:{requestId:p.requestId,errorReason:'BlockedByClient'})
        .catch(error=>errors.push('Request interception error: '+error));
    } else if(method==='Runtime.exceptionThrown')errors.push(p.exceptionDetails.text+': '+(p.exceptionDetails.exception?.description||''));
    else if(method==='Runtime.consoleAPICalled'&&['error','assert'].includes(p.type))errors.push('console.'+p.type+': '+p.args.map(a=>a.description||String(a.value)).join(' '));
    else if(method==='Log.entryAdded'&&p.entry.level==='error')errors.push(p.entry.text);
    else if(method==='Network.requestWillBeSent') {
      if(onlineLocal(p.request.url))localRequests.add(p.requestId);
      else if(/^https?:/i.test(p.request.url))external.push(p.request.url);
    }
    else if(method==='Network.webSocketCreated')external.push('Unexpected production WebSocket: '+p.url);
    else if(method==='Network.responseReceived'&&onlineLocal(p.response.url)&&p.response.status>=400)errors.push('HTTP '+p.response.status+' '+p.response.url);
    else if(method==='Network.loadingFailed'&&localRequests.has(p.requestId)&&!p.canceled)errors.push('Local resource failed: '+p.errorText);
  }
  try {
    // No fixture-owned executable or config runs after the receipt. Serve only
    // retained receipt-verified dist bytes from a reviewed loopback HTTP handler.
    server=createServer((req,res)=>{
      try {
        const response=resolveConsumerStaticResponse(fixture.assets,{url:req.url,method:req.method,host:req.headers.host});
        res.writeHead(response.status,response.headers);res.end(response.body);
      }catch(error){errors.push('Static server handler: '+error);if(!res.headersSent)res.writeHead(500);res.end();}
    });
    await new Promise((resolve,reject)=>{
      server.once('error',reject);server.listen({host:'127.0.0.1',port:4174,exclusive:true},()=>{server.off('error',reject);resolve();});
    });
    server.on('error',error=>{serverError=error;});
    function checkServer(){if(serverError||!server.listening)throw serverError||Error('Consumer static server stopped');}
    const preview=await fetch(origin+'/',{signal:AbortSignal.timeout(1000),redirect:'error'});
    assert.equal(preview.status,200,'Consumer static server not serving verified index');
    assert.deepEqual(Buffer.from(await preview.arrayBuffer()),fixture.assets.get('index.html'),'Consumer static index differs from receipt');
    // Model the same desktop mouse capabilities as the real System browser
    // gate. A 320px viewport here is responsive desktop, not touch emulation.
    browser=launch(chrome,['--headless=new','--blink-settings=primaryHoverType=2,availableHoverTypes=2,primaryPointerType=4,availablePointerTypes=4','--remote-debugging-address=127.0.0.1','--remote-debugging-port=0',
      '--user-data-dir='+path.join(scratch,'profile'),'--no-first-run','--no-default-browser-check',
      '--disable-background-networking','--disable-dev-shm-usage','about:blank'],fixture.root,env);
    const port=await poll('allocated Chrome DevTools port',async()=>portFrom(await readFile(path.join(scratch,'profile','DevToolsActivePort'),'utf8')),browser.check);
    const url=await poll('own about:blank target',async()=>{
      const tabs=await(await fetch('http://127.0.0.1:'+port+'/json/list',{redirect:'error',signal:AbortSignal.timeout(1000)})).json();
      const target=tabs.find(t=>t.type==='page'&&t.url==='about:blank');
      return target&&pageSocket(target.webSocketDebuggerUrl,port);
    },browser.check);
    cdp=await connect(url,event);
    const send=cdp.send;
    const health=()=>{checkServer();browser.check();cdp.health();};
    for(const domain of ['Runtime','Page','Network','Log'])await send(domain+'.enable');
    // Page HTTP(S) may only contact our own preview. Block, record and fail
    // attempted exterior requests instead of silently downloading fonts.
    await send('Fetch.enable',{patterns:[{urlPattern:'http://*'},{urlPattern:'https://*'}]});
    async function evaluate(expression) {
      const r=await send('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});
      if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result?.value;
    }
    const text=id=>evaluate('document.getElementById('+JSON.stringify(id)+')?.textContent');
    const waitText=(id,value)=>poll(id+' = '+value,async()=>await text(id)===value,health);
    async function click(selector, byText, button='left') {
      const point=await evaluate('(()=>{const nodes=[...document.querySelectorAll('+JSON.stringify(selector)+')];const el='+
        (byText===undefined?'nodes[0]':'nodes.find(n=>n.textContent.trim()==='+JSON.stringify(byText)+')')+
        ';if(!el)throw Error("Missing control");el.scrollIntoView({block:"center",inline:"center",behavior:"instant"});const r=el.getBoundingClientRect();const x=r.left+r.width/2,y=r.top+r.height/2;return {x,y,hit:el.contains(document.elementFromPoint(x,y))};})()');
      assert.equal(point.hit,true,'Obscured or non-interactive control: '+selector);
      const {x,y}=point;
      await send('Input.dispatchMouseEvent',{type:'mousePressed',x,y,button,clickCount:1,...(button==='right'?{buttons:2}:{})});
      await send('Input.dispatchMouseEvent',{type:'mouseReleased',x,y,button,clickCount:1,...(button==='right'?{buttons:0}:{})});
    }
    async function key(name,code,native) {
      const params={key:name,code,windowsVirtualKeyCode:native,nativeVirtualKeyCode:native};
      await send('Input.dispatchKeyEvent',{type:'keyDown',...params});
      await send('Input.dispatchKeyEvent',{type:'keyUp',...params});
    }
    async function settle() {await evaluate('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))');}
    async function viewport(width) {await send('Emulation.setDeviceMetricsOverride',{width,height:900,deviceScaleFactor:1,mobile:false});await settle();}
    await viewport(1440);
    await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'no-preference'}]});
    const nav=await send('Page.navigate',{url:origin+'/'});
    assert.ok(!nav.errorText,nav.errorText);
    await poll('actual packed SDK initial canaries',async()=>{assertInitialConsumer(await evaluate('('+initialSnapshot.toString()+')()'));return true;},health);
    await assertBrowserFont(evaluate,'#angular-button','mono');
    await assertBrowserFont(evaluate,'#fallback-typography','body');
    await (await import('./default-tooltip-browser.mjs')).assertPackedDefaultTooltip({send,evaluate,click,poll,health,viewport});
    console.log('PASS: actual default/angular lazy controls, System composition/provider, public control presence and offline font stack');

    const { assertPackedSpinnerMotion } = await import('./spinner-motion-browser.mjs');
    await assertPackedSpinnerMotion({ evaluate, poll, health });
    console.log('PASS: packed Spinner explicit animated=false is still and named without changing loading geometry');
    await (await import('./default-skeleton-motion-browser.mjs')).assertPackedDefaultSkeletonOwnership({send,evaluate,click,poll,health,settle,viewport});

    const checkPackedSystem=(selected,changes)=>poll('actual packed System compositions '+selected,async()=>{
      assertPackedSystemCompositions(await evaluate('('+packedSystemSnapshot.toString()+')()'),selected,changes);
      return true;
    },health);
    await checkPackedSystem('map','0');
    await click('#consumer-inventory label:has([data-item-id="markers"])');
    await checkPackedSystem('markers','1');
    console.log('PASS: actual packed SystemQuestPanel, MetricList and native Inventory data, form and controlled selection');

    // Real caller-owned Slot hosts, using the packed SDK and the same wrapper
    // fixture. Neither the filled range nor its generated decoration owns the host.
    const readProgressSlots = () => evaluate(`(() => ['native', 'inline', 'unknown'].map(kind => {
      const root = document.getElementById('progress-' + kind + '-host');
      const labelId = kind === 'native' ? 'progress-caller-label' : 'progress-' + kind + '-label';
      const label = document.getElementById(labelId);
      const layer = root?.querySelector(':scope > [aria-hidden=true]');
      const fill = layer?.querySelector(':scope > [data-state][data-max]');
      if (!root || !layer || !fill || !label) return null;
      const r = root.getBoundingClientRect(), l = layer.getBoundingClientRect();
      const f = fill.getBoundingClientRect(), c = label.getBoundingClientRect();
      const rs = getComputedStyle(root), ls = getComputedStyle(layer), fs = getComputedStyle(fill);
      return {
        kind, tag:root.tagName, role:root.getAttribute('role'), tabIndex:root.tabIndex,
        aria:['valuemin','valuemax','valuenow','valuetext'].map(name => root.getAttribute('aria-' + name)),
        state:root.dataset.state, className:root.className, rootRef:root.dataset.progressRootRef,
        childRef:root.dataset.progressChildRef, transform:rs.transform, display:rs.display, isolation:rs.isolation,
        rootHeight:r.height, rootWidth:r.width, layerHeight:l.height, layerWidth:l.width,
        rem:parseFloat(getComputedStyle(document.documentElement).fontSize),
        pointer:ls.pointerEvents, position:ls.position, zIndex:Number(ls.zIndex),
        fillTag:fill.tagName, paint:fs.backgroundColor, track:rs.backgroundColor,
        visibleFill:Math.max(0,Math.min(l.right,f.right)-Math.max(l.left,f.left)),
        callerText:label.textContent, callerIntact:label.parentElement===root && c.width>0 && c.height>0 && c.top<r.bottom && c.bottom>r.top,
        paints:[...layer.children].map(node=>node.tagName),
        eventHits:[root.dataset.progressChildHits,root.dataset.progressRootHits],
        eventTrusted:[root.dataset.progressChildTrusted,root.dataset.progressRootTrusted],
      };
    }))()`);
    const checkProgressSlots = (afterClick = false) => poll('actual Progress caller hosts and range paint', async () => {
      const rows = await readProgressSlots();
      assert.equal(rows.length, 3);
      assert.ok(rows.every(Boolean), 'a caller-owned host or fill is missing');
      for (const [row, expected] of rows.map((row,index) => [row, [
        { kind:'native', tag:'SECTION', aria:['0','20','13','13 of 20 samples'], state:'loading', fraction:.65,
          text:'Caller section', paints:['SPAN'], width:228, height:28, ref:true },
        { kind:'inline', tag:'SPAN', aria:['0','50','12.5','25%'], state:'loading', fraction:.25,
          text:'Caller inline', paints:['SPAN','SPAN'], width:row.rem*9, height:row.rem*1.75, ref:true, display:'inline-block' },
        { kind:'unknown', tag:'SECTION', aria:['0','80',null,null], state:'indeterminate', fraction:0,
          text:'Caller unknown', paints:['SPAN'], width:180, height:26, ref:false },
      ][index]])) {
        const evidence = JSON.stringify(row);
        assert.deepEqual([row.kind,row.tag,row.role,row.tabIndex,row.state,row.transform],
          [expected.kind,expected.tag,'progressbar',-1,expected.state,'none'], evidence);
        assert.deepEqual(row.aria,expected.aria,evidence);
        assert.deepEqual(row.paints,expected.paints,evidence);
        assert.equal(row.fillTag,'SPAN',evidence);
        assert.deepEqual([row.rootWidth,row.rootHeight],[expected.width,expected.height],evidence);
        assert.ok(row.layerWidth>0 && row.layerHeight>0,evidence);
        assert.ok(Math.abs(row.visibleFill-row.layerWidth*expected.fraction)<=1,evidence);
        assert.ok(row.paint !== 'rgba(0, 0, 0, 0)' && row.paint !== row.track,evidence);
        assert.deepEqual([row.pointer,row.position,row.isolation],['none','absolute','isolate'],evidence);
        assert.ok(row.zIndex<0 && row.callerIntact,evidence);
        assert.equal(row.callerText,expected.text,evidence);
        if(expected.ref) assert.deepEqual([row.rootRef,row.childRef],[expected.tag,expected.tag],evidence);
        if(expected.display) assert.equal(row.display,expected.display,evidence);
        if(row.kind==='native') {
          assert.match(row.className,/\bfixture-root-progress\b/);
          assert.match(row.className,/\bfixture-caller-progress\b/);
          if(afterClick) {
            assert.deepEqual(row.eventHits,['1','1'],evidence);
            assert.deepEqual(row.eventTrusted,['true','true'],evidence);
          }
        }
      }
      return true;
    },health);
    await checkProgressSlots();
    await click('#progress-caller-label');
    await checkProgressSlots(true);
    console.log('PASS: packed Progress caller SECTION and inline SPAN, both refs/events, retained content and determinate/indeterminate range paint');

    const { assertPackedProgressMotion } = await import('./progress-motion-browser.mjs');
    await assertPackedProgressMotion({ send, evaluate, click, poll, settle, health });
    console.log('PASS: packed real Progress transform transition, immediate unknown/null and reduced/forced numeric ranges');


    // Exercise the public ColorProvider in the already isolated installed SDK
    // and generated-wrapper fixture; restore Cyan before any later work.
    const readSelectedPalette = () => evaluate('('+selectedPaletteSnapshot.toString()+')()');
    const originalPalette = await poll('actual initial palette effect and independent mode',async()=>{
      const state = await readSelectedPalette();
      return state.theme === 'cyan' && state.paletteStorage === 'cyan' && state.mode === 'cyan' &&
        state.documentMode === 'cyan' && state.modeStorage === 'cyan' && state.family.angular && state.family.border ? state : null;
    },health);
    const paletteBaseline = {
      mode:originalPalette.mode,documentMode:originalPalette.documentMode,modeStorage:originalPalette.modeStorage,
      family:originalPalette.family,
    };
    for (const [index, theme] of ['cyan','dark','cyan'].entries()) {
      if (index !== 0) {
        await click('#select-'+theme+'-palette');
        await waitText('color-theme',theme);
      }
      // Use the actual preceding native button and real Tab to select the
      // default Slider thumb without changing its value/controlled fixtures.
      await evaluate('(()=>{const previous=document.getElementById("slider-rerender-default");previous.focus();if(document.activeElement!==previous)throw Error("Missing actual preceding Slider control");})()');
      await key('Tab','Tab',9);
      await settle();
      await poll('actual mounted palette '+theme,async()=>{
        assertConsumerSelectedPalette(await readSelectedPalette(),theme,paletteBaseline);return true;
      },health);
    }
    console.log('PASS: real public ColorProvider Cyan/Dark/Cyan palette, native default Button edge and Slider focus paint, stored selection and independent family/mode');
    const { assertPackedTacticalSolidInk } = await import('./tactical-solid-button-browser.mjs');
    await assertPackedTacticalSolidInk({ evaluate, send, poll, settle, viewport, click, key, health });
    await (await import('./matrix-button-browser.mjs')).assertPackedMatrixButton({evaluate,send,poll,settle,viewport,click,health});
    await (await import('./tactical-inverse-card-browser.mjs')).assertPackedTacticalInverseInk({ evaluate, send, poll, settle, viewport, click, health });
    await (await import('./tactical-default-card-browser.mjs')).assertPackedTacticalDefaultInk({ evaluate, send, poll, settle, viewport, click, health });
    await assertPackedSegmentedControls({send,evaluate,click,key,settle,viewport,poll,health,waitText});
    await assertMeterBrowser({send,evaluate,click,settle,viewport,poll,health});
    await assertMeterReservedBrowser({send,evaluate,poll,health});

    await click('#switch-version');await waitText('current-version','angular-corner');
    await poll('inherited lazy angular button',async()=>{assertFamilyButton((await evaluate('('+initialSnapshot.toString()+')()')).inheritedButton,'angular');return true;},health);
    await click('#default-button');await click('#angular-button');await click('#slot-native');assert.equal(await text('submits'),'0');
    // Disabled behavior is checked as actual HTML disabled state (pointer-events
    // may intentionally suppress its hit target), without simulating a click on
    // a potentially underlying control.
    assert.equal(await evaluate('document.getElementById("disabled-button").disabled'),true);
    assert.equal(await text('disabled-clicks'),'0');
    await click('#consumer-input');await key('End','End',35);await send('Input.insertText',{text:'-edited'});
    await waitText('input-value','initial-edited');
    const beforeShadow=await evaluate('getComputedStyle(document.getElementById("default-button")).boxShadow');
    await key('Tab','Tab',9);
    await poll('visible keyboard focus on default button',async()=>{
      const state=await evaluate('(()=>{const e=document.getElementById("default-button"),s=getComputedStyle(e);return {active:document.activeElement===e,visible:e.matches(":focus-visible"),outlineStyle:s.outlineStyle,outlineWidth:s.outlineWidth,outlineColor:s.outlineColor,boxShadow:s.boxShadow}})()');
      assertVisibleKeyboardFocus({...state,beforeShadow});return true;
    },health);
    await key('Tab','Tab',9);
    await assertBrowserOutline(send,evaluate,{selector:'#angular-button',cuts:[12,12,12,12],stroke:3,focused:true});
    console.log('PASS: actual packed Angular keyboard focus perimeter');
    await click('#submit-button');await waitText('submits','1');
    await click('#reset-button');await waitText('resets','1');await waitText('input-value','initial');
    await (await import('./input-native-browser.mjs')).assertNativeInputForm({evaluate,send,key,click,poll,health,text,waitText});
    console.log('PASS: native typed Input hosts, real form validation, stepping, disabled data, and reset');
    await (await import('./number-input-browser.mjs')).assertNumberInputBrowser({send,evaluate,click,settle,viewport,poll,health});
    await (await import('./number-input-browser.mjs')).assertNumberInputDynamicBoundsBrowser({send,evaluate,click,settle,poll,health});
    await (await import('./file-input-browser.mjs')).assertFileInputBrowser({send,evaluate,click,settle,viewport,poll,health,choosers:fileChoosers},true);
    await click('#custom-dialog-trigger');
    const opened=await poll('real open dialog',()=>evaluate(`(()=>{const d=document.querySelector('[role=dialog][data-state=open]');if(!d)return null;const title=document.getElementById(d.getAttribute('aria-labelledby')||'');const description=document.getElementById(d.getAttribute('aria-describedby')||'');return {title:title?.textContent,description:description?.textContent,contained:!!(title&&description&&d.contains(title)&&d.contains(description))};})()`),health);
    // Inspect the first real opening snapshot rather than polling away an inaccessible mount.
    assert.deepEqual(opened,{title:'Consumer dialog',description:'Check Escape and focus return.',contained:true},'dialog accessible name and description must commit with content');
    const packedOverlay=()=>evaluate('('+overlaySnapshot.toString()+')('+JSON.stringify('#custom-dialog-trigger')+')');
    await poll('single actual packed backdrop and portal focus',async()=>{assertOverlaySnapshot(await packedOverlay(),{role:'dialog',title:'Consumer dialog',description:'Check Escape and focus return.',paint:true});return true;},health);
    assert.equal(await text('submits'),'1','dialog trigger must not submit the form');
    await key('Escape','Escape',27);
    await poll('dialog dismissed and focus restored',async()=>{assertOverlayClosed(await packedOverlay());return true;},health);
    console.log('PASS: form, keyboard focus, native child and actual Radix custom Dialog Slot canaries');
    await (await import('./textarea-autogrow-browser.mjs')).assertTextareaAutoGrow({evaluate,send,key,click,poll,health,text,waitText,settle,viewport});
    console.log('PASS: native Textarea trusted multiline growth, max-height scrolling, narrow width, reset, controlled shrink and caller sizing');

    // Actual public SDK AlertDialog Content Slot must retain the caller's
    // single DOM node/ref with either explicit nested labels or hidden defaults.
    for(const [kind,title,description,shape] of [
      ['explicit','Explicit confirmation','Cancel this example.','angular-native'],
      ['fallback','Confirmation','Confirm or cancel this action.','pill'],
      ['labeled','Custom confirmation','Confirm or cancel this action.','angular-native'],
    ]) {
      const trigger='#alert-'+kind+'-trigger',host='#alert-'+kind+'-host',cancel='#alert-'+kind+'-cancel';
      const read=()=>evaluate('('+overlaySnapshot.toString()+')('+JSON.stringify(trigger)+')');
      // Observe the existing real native click/trigger, not alternate clicks
      // or a manual open. Preserve the first-modal fail-closed acceptance.
      const probeSymbol='__arisePackedAlertWitness';
      await evaluate(`(() => {
        const trigger=document.querySelector(${JSON.stringify(trigger)}),selector=${JSON.stringify(host)};
        if(!trigger||window[${JSON.stringify(probeSymbol)}])throw Error('Missing/colliding actual AlertDialog trigger');
        const events=[],changes=[];
        const attrs=el=>el instanceof Element?{tag:el.tagName,id:el.id,role:el.getAttribute('role'),state:el.getAttribute('data-state'),
          expanded:el.getAttribute('aria-expanded'),controls:el.getAttribute('aria-controls'),popup:el.getAttribute('aria-haspopup'),
          disabled:el.disabled===true,pointer:getComputedStyle(el).pointerEvents}:null;
        const bounds=el=>{const r=el?.getBoundingClientRect();return r&&[r.left,r.top,r.right,r.bottom];};
        const before=attrs(trigger);
        const observe=e=>{if(events.length<24)events.push({type:e.type,trusted:e.isTrusted,target:attrs(e.target),trigger:attrs(trigger)});};
        const types=['pointerdown','pointerup','click','focusin'];for(const type of types)document.addEventListener(type,observe,true);
        const observer=new MutationObserver(records=>{for(const row of records)if(changes.length<24)changes.push({attribute:row.attributeName,old:row.oldValue,current:trigger.getAttribute(row.attributeName)});});
        observer.observe(trigger,{attributes:true,attributeOldValue:true,attributeFilter:['data-state','aria-expanded','aria-controls']});
        window[${JSON.stringify(probeSymbol)}]={snapshot:()=>{const host=document.querySelector(selector);return {before,now:attrs(trigger),triggerBounds:bounds(trigger),
          viewport:[innerWidth,innerHeight],bodyPointer:getComputedStyle(document.body).pointerEvents,active:attrs(document.activeElement),events,changes,
          host:attrs(host),hostBounds:bounds(host),hostHTML:host?.outerHTML.slice(0,700),
          roles:[...document.querySelectorAll('[role="dialog"],[role="alertdialog"]')].slice(0,8).map(attrs),
          open:[...document.querySelectorAll('[data-state="open"]')].slice(0,12).map(attrs),
          failedLoad:document.body.textContent.includes('Failed to load')};},
          stop:()=>{observer.disconnect();for(const type of types)document.removeEventListener(type,observe,true);}};
      })()`);
      let first;
      try {
        await click(trigger);
        first=await poll('first actual asChild alert '+kind,async()=>{const state=await read();return state.open?state:null;},health);
      } catch(error) {
        try {
          const trace=await evaluate('window['+JSON.stringify(probeSymbol)+']?.snapshot()');
          error.message+='\nActual packed alert witness: '+JSON.stringify({trace,errors:errors.slice(-12),external:external.slice(-8)});
        } catch(traceError) {error.message+='\nAlert witness unavailable: '+String(traceError);}
        throw error;
      } finally {
        await evaluate('(()=>{const key='+JSON.stringify(probeSymbol)+';window[key]?.stop();delete window[key];})()');
      }
      const config={role:'alertdialog',title,description,shape};
      const expectedFocus=kind==='labeled'?'#alert-labeled-initial-focus':cancel;
      const assertPaintAndHost=async()=>{
        assertOverlaySnapshot(await read(),{...config,paint:true});
        const state=await evaluate(`(() => {
          const el=document.querySelector(${JSON.stringify(host)}),focus=document.querySelector(${JSON.stringify(expectedFocus)});
          return {same:el===document.querySelector('[role=alertdialog][data-state=open]'),tag:el?.tagName,
            caller:el?.dataset.callerHost,callerRef:el?.dataset.callerRef,contentRef:el?.dataset.contentRef,
            expectedFocused:!!focus&&el?.contains(focus)&&focus===document.activeElement};
        })()`);
        assert.deepEqual(state,{same:true,tag:'SECTION',caller:kind,callerRef:'SECTION',contentRef:'SECTION',expectedFocused:true});
        return true;
      };
      const waitClosed=mechanism=>poll('actual asChild alert '+mechanism+' and focus return '+kind,async()=>{
        assertOverlayClosed(await read());return true;
      },health);
      assertOverlaySnapshot(first,config);
      await poll('actual asChild alert paint, host, both refs and expected autofocus '+kind,assertPaintAndHost,health);
      if(kind==='explicit') {
        const action='#alert-explicit-action';
        assert.equal(await evaluate(`(() => {
          const modal=document.querySelector(${JSON.stringify(host)}),action=document.querySelector(${JSON.stringify(action)}),
            cancel=document.querySelector(${JSON.stringify(cancel)});
          return !!(action&&cancel&&!action.disabled&&!cancel.disabled&&modal?.contains(action)&&modal.contains(cancel)&&
            (action.compareDocumentPosition(cancel)&Node.DOCUMENT_POSITION_FOLLOWING));
        })()`),true,'Cancel autofocus must beat an earlier enabled Action');
        assert.equal(await text('alert-explicit-actions'),'0');
        // A fullscreen backdrop's center may lie inside the modal. Prove the
        // actual hit is a unique visible open backdrop at an outside corner.
        const outsideProbe='__arisePackedAlertOutside';
        const point=await evaluate(`(() => {
          const modal=document.querySelector(${JSON.stringify(host)}),key=${JSON.stringify(outsideProbe)};
          if(!modal||window[key])throw Error('Missing modal or colliding outside pointer witness');
          const box=modal.getBoundingClientRect();
          const backdrops=[...document.querySelectorAll('[data-state="open"]')].filter(el=>{
            const s=getComputedStyle(el),r=el.getBoundingClientRect();
            return el!==modal&&!modal.contains(el)&&s.position==='fixed'&&s.display!=='none'&&s.visibility==='visible'&&
              Number(s.opacity)>0&&s.pointerEvents!=='none'&&r.left<=1&&r.top<=1&&r.right>=innerWidth-1&&r.bottom>=innerHeight-1;
          });
          if(backdrops.length!==1)throw Error('Expected one actual outside hit backdrop');
          const backdrop=backdrops[0];
          const corner=[[2,2],[innerWidth-3,2],[2,innerHeight-3],[innerWidth-3,innerHeight-3]].find(([x,y])=>
            (x<box.left||x>box.right||y<box.top||y>box.bottom)&&backdrop.contains(document.elementFromPoint(x,y)));
          if(!corner)throw Error('No hit-tested point outside actual modal');
          const abort=new AbortController();
          let witnessed=false;
          document.addEventListener('pointerdown',event=>{witnessed=event.isTrusted&&backdrop.contains(event.target)&&
            !modal.contains(event.target)&&event.clientX===corner[0]&&event.clientY===corner[1];},
          {capture:true,once:true,signal:abort.signal});
          // Retain only a bounded local event witness for failed acceptance.
          // Inspect native defaultPrevented after dispatch, not just capture.
          const describe=el=>el instanceof Element?{tag:el.tagName,id:el.id,role:el.getAttribute('role'),
            state:el.getAttribute('data-state'),inside:modal.contains(el)}:null;
          const activeBefore=describe(document.activeElement),events=[];
          const record=event=>{if(events.length<24)events.push({event,type:event.type,trusted:event.isTrusted,
            cancelable:event.cancelable,defaultPreventedAtCapture:event.defaultPrevented,target:describe(event.target),
            relatedTarget:describe(event.relatedTarget),activeAtCapture:describe(document.activeElement)});};
          for(const type of ['pointerdown','mousedown','focusout','focusin','pointerup','mouseup','click'])
            document.addEventListener(type,record,{capture:true,signal:abort.signal});
          window[key]={read:()=>witnessed,stop:()=>abort.abort(),snapshot:()=>({
            witnessed,activeBefore,activeAfter:describe(document.activeElement),host:describe(modal),hostConnected:modal.isConnected,
            openRoles:[...document.querySelectorAll('[role="alertdialog"][data-state="open"],[role="dialog"][data-state="open"]')].map(describe),
            backdrop:describe(backdrop),bodyPointer:getComputedStyle(document.body).pointerEvents,
            events:events.map(({event,...row})=>({...row,defaultPreventedAfterDispatch:event.defaultPrevented})),
          })};
          return {x:corner[0],y:corner[1]};
        })()`);
        try {
          await send('Input.dispatchMouseEvent',{type:'mousePressed',...point,button:'left',clickCount:1});
          await send('Input.dispatchMouseEvent',{type:'mouseReleased',...point,button:'left',clickCount:1});
          await settle();
          assert.equal(await evaluate('window['+JSON.stringify(outsideProbe)+']?.read()'),true,'trusted outside pointer must reach the backdrop');
          await assertPaintAndHost();
          assert.equal(await text('alert-explicit-actions'),'0','outside pointer must not confirm');
        } catch(error) {
          try {
            const trace=await evaluate('window['+JSON.stringify(outsideProbe)+']?.snapshot()');
            error.message+='\nActual packed alert outside witness: '+JSON.stringify({trace,errors:errors.slice(-12),external:external.slice(-8)});
          } catch(traceError) {error.message+='\nOutside witness unavailable: '+String(traceError);}
          throw error;
        } finally {
          await evaluate('(()=>{const key='+JSON.stringify(outsideProbe)+';window[key]?.stop();delete window[key];})()');
        }
        await click(cancel);
        await waitClosed('cancellation');
        assert.equal(await text('alert-explicit-actions'),'0','Cancel must not confirm');
        const reopen=async mechanism=>{
          await click(trigger);
          const opening=await poll('real re-opened asChild alert for '+mechanism,async()=>{
            const state=await read();return state.open?state:null;
          },health);
          assertOverlaySnapshot(opening,config);
          await poll('real alert host and autofocus before '+mechanism,assertPaintAndHost,health);
        };
        await reopen('default Escape');
        await key('Escape','Escape',27);
        await waitClosed('default Escape');
        assert.equal(await text('alert-explicit-actions'),'0','Escape must not confirm');
        await reopen('synthetic Action');
        await click(action);
        await waitText('alert-explicit-actions','1');
        await waitClosed('synthetic Action');
        assert.equal(await text('alert-explicit-actions'),'1','Action must confirm exactly once');
      } else {
        if(kind==='labeled') {
          assert.equal(await evaluate(`(() => {
            const cancel=document.querySelector(${JSON.stringify(cancel)}),target=document.querySelector(${JSON.stringify(expectedFocus)});
            return !!(cancel&&target&&(cancel.compareDocumentPosition(target)&Node.DOCUMENT_POSITION_FOLLOWING));
          })()`),true,'custom autofocus must beat an earlier Cancel');
          assert.equal(await text('alert-labeled-changes'),'[true]');
          assert.equal(await text('alert-labeled-escapes'),'0');
          await key('Escape','Escape',27);
          await waitText('alert-labeled-escapes','1');
          await assertPaintAndHost();
          assert.equal(await text('alert-labeled-changes'),'[true]','prevented Escape must not request controlled close');
        }
        await click(cancel);
        await waitClosed('cancellation');
        if(kind==='labeled') {
          assert.equal(await text('alert-labeled-changes'),'[true,false]','controlled alert must request exactly one open and close');
          assert.equal(await text('alert-labeled-escapes'),'1');
        }
      }
    }
    console.log('PASS: packed AlertDialog explicit/fallback/custom labels, caller host and both refs, backdrop blocking, autofocus, Escape, controlled Cancel and Action');
    await click('#select-trigger');
    const selectListId=await poll('actual linked Select option menu',()=>evaluate(`(()=>{const trigger=document.getElementById('select-trigger');const id=trigger?.getAttribute('aria-controls');const list=id&&document.getElementById(id);return list?.getAttribute('role')==='listbox'&&list.getAttribute('data-state')==='open'&&[...list.querySelectorAll('[role=option]')].some(option=>option.textContent.trim()==='Beta')?id:null;})()`),health);
    await click('[id='+JSON.stringify(selectListId)+'][role=listbox] [role=option]','Beta');await waitText('select-value','beta');
    await poll('visible Select trigger label Beta',()=>evaluate('(()=>{const e=document.getElementById("select-trigger");return e.getBoundingClientRect().width>0&&getComputedStyle(e).visibility==="visible"&&e.innerText.trim()==="Beta"})()'),health);
    await (await import('./select-trigger-slot-browser.mjs')).assertSelectTriggerSlots({evaluate,key,click,poll,health,text,waitText});
    console.log('PASS: caller-owned native Select triggers, actual keyboard open/selection/close, label/ref/focus, disabled and FormData');
    await click('#radio-second');await waitText('radio-value','second');
    assert.equal(await evaluate('document.getElementById("radio-second").getAttribute("aria-checked")'),'true');
    const { assertRadioGroupSlot } = await import('./radio-group-slot-browser.mjs');
    await assertRadioGroupSlot({evaluate,send,key,click,poll,health,text,waitText});
    console.log('PASS: packed RadioGroup caller buttons and both refs, trusted label and roving keyboard, native required form and submitted value');
    await click('button[aria-label="Dismiss consumer notice"]');await poll('notice removal',()=>evaluate('!document.getElementById("notice")'),health);
    await click('#slot-anchor');await poll('native Slot distinct fragment navigation',()=>evaluate('location.hash==="#slot-target"'),health);
    assert.equal(await text('submits'),'1','Slot anchor must not submit enclosing form');
    await click('#native-pagination');await poll('native fragment navigation',()=>evaluate('location.hash==="#target"'),health);
    const before=await evaluate('location.href');
    await click('#router-link');await waitText('router-location','/second');
    assertRouterNavigation({before,after:await evaluate('location.href'),location:await text('router-location')});
    console.log('PASS: Select/Radio, notification dismissal, native pagination and shared Router navigation');

    const command=(query,match,count)=>poll('actual Command '+query,async()=>{
      assertCommandCanary(await evaluate('('+commandSnapshot.toString()+')()'),query,match,count);return true;
    },health);
    await click('[data-canary="command-input"]');
    await send('Input.insertText',{text:'rename'});
    await command('rename','rename','0');
    await key('Enter','Enter',13);
    await waitText('command-action','rename');
    await waitText('command-count','1');
    for(let i=0;i<6;i++)await key('Backspace','Backspace',8);
    await waitText('command-query','');
    await send('Input.insertText',{text:'zzzzzzzz'});
    await command('zzzzzzzz',null,'1');

    const context=(focus,count)=>poll('actual ContextMenu '+(focus??'open'),async()=>{
      assertContextMenuCanary(await evaluate('('+contextSnapshot.toString()+')()'),focus,count);return true;
    },health);
    const assertNativeFocus=async(anchor,label,absent)=>{
      const state=await evaluate('('+nativeFocusPreconditionSnapshot.toString()+')('+JSON.stringify({anchor,absent})+')');
      assert.equal(state.dismissed,true,label+': still present '+absent);
      assert.equal(state.focused,true,label+': expected focus on '+anchor+', active '+JSON.stringify(state.active));
      return true;
    };
    const contextTrigger='[data-canary="context-trigger"]',contextMenu='[data-canary="context-menu"]';
    const closeContext=()=>poll('context menu dismissed and trigger focus restored',
      ()=>assertNativeFocus(contextTrigger,'ContextMenu dismissal',contextMenu),health);
    await click('#before-context');
    await key('Tab','Tab',9);
    await poll('context trigger keyboard focus',()=>evaluate('document.activeElement?.getAttribute("data-canary")==="context-trigger"'),health);
    await click('[data-canary="context-trigger"]',undefined,'right');
    await context(null,'0');
    await key('Home','Home',36);
    await context('context-first','0');
    await key('ArrowDown','ArrowDown',40);
    await context('context-last','0');
    await key('Escape','Escape',27);
    await closeContext();
    assert.equal(await text('context-action'),'none');
    assert.equal(await text('context-count'),'0');
    await click('[data-canary="context-trigger"]',undefined,'right');
    await context(null,'0');
    await key('Home','Home',36);
    await context('context-first','0');
    await key('ArrowDown','ArrowDown',40);
    await context('context-last','0');
    await key('Enter','Enter',13);
    await waitText('context-action','last');
    await waitText('context-count','1');
    await closeContext();
    console.log('PASS: public default Command filtering/selection and ContextMenu right-click/keyboard/disabled item');

    // Slider is a public default-only SDK export, not the versioned gallery
    // handler. Exercise real Radix thumb lifecycle and native keyboard input.
    const sliderState=id=>evaluate('(()=>{const root=document.getElementById('+JSON.stringify(id)+');const thumbs=[...(root?.querySelectorAll("[role=slider]")??[])],active=document.activeElement;return {values:thumbs.map(el=>Number(el.getAttribute("aria-valuenow"))),focus:thumbs.indexOf(active),focusVisible:thumbs.some(el=>el===active&&el.matches(":focus-visible")),focusTarget:active?.id||active?.getAttribute("data-canary")||active?.getAttribute("role")||active?.tagName||null}})()');
    const sliderValues=(id,expected,focus)=>poll('actual slider '+id+' values '+expected,async()=>{
      const state=await sliderState(id);
      assert.deepEqual(state.values,expected);
      if(focus!==undefined){
        assert.equal(state.focus,focus,'active element after trusted key: '+state.focusTarget);
        assert.equal(state.focusVisible,true);
      }
      return true;
    },health);
    await sliderValues('slider-uncontrolled',[20,80]);
    await click('#slider-rerender-default');
    await waitText('slider-default-props','40');
    await sliderValues('slider-uncontrolled',[20,80]);
    await sliderValues('slider-controlled',[20,80]);
    await click('#slider-set-controlled');
    await waitText('slider-controlled-values','10,50,90');
    await sliderValues('slider-controlled',[10,50,90]);
    const secondThumb='#slider-controlled [role=slider][aria-valuenow="50"]';
    const beforeSliderShadow=await evaluate('getComputedStyle(document.querySelector('+JSON.stringify(secondThumb)+')).boxShadow');
    await assertNativeFocus('#slider-set-controlled','first Slider Tab origin');
    await key('Tab','Tab',9);
    await sliderValues('slider-controlled',[10,50,90],0);
    await key('Tab','Tab',9);
    await sliderValues('slider-controlled',[10,50,90],1);
    const sliderFocus=await evaluate('(()=>{const e=document.querySelector('+JSON.stringify(secondThumb)+'),s=getComputedStyle(e);return {active:document.activeElement===e,visible:e.matches(":focus-visible"),outlineStyle:s.outlineStyle,outlineWidth:s.outlineWidth,outlineColor:s.outlineColor,boxShadow:s.boxShadow}})()');
    assertVisibleKeyboardFocus({...sliderFocus,beforeShadow:beforeSliderShadow});
    await key('ArrowRight','ArrowRight',39);
    await waitText('slider-controlled-values','10,55,90');
    await sliderValues('slider-controlled',[10,55,90],1);

    const vertical=await evaluate('(()=>{const root=document.getElementById("slider-vertical"),track=root?.querySelector(":scope > span[data-orientation=vertical]"),range=track?.querySelector(":scope > span[data-orientation=vertical]"),thumb=root?.querySelector("[role=slider]");if(!track||!range||!thumb)return null;const t=track.getBoundingClientRect(),r=range.getBoundingClientRect();return {orientation:thumb.getAttribute("aria-orientation"),value:thumb.getAttribute("aria-valuenow"),width:t.width,height:t.height,rangeWidth:r.width,rangeHeight:r.height}})()');
    assert.ok(vertical&&vertical.orientation==='vertical'&&vertical.value==='55','actual vertical slider semantics');
    assert.ok(vertical.height>vertical.width&&vertical.width>0,'actual vertical track must be tall');
    assert.ok(Math.abs(vertical.rangeWidth-vertical.width)<=1&&Math.abs(vertical.rangeHeight/vertical.height-.55)<=.035,'actual vertical range must fill width and follow value');
    console.log('PASS: packed default range slider uncontrolled initialization, controlled multiple thumbs, keyboard focus and vertical layout');

    const { assertPackedDefaultCarouselMotion, assertPackedAngularCarouselMotion, assertPackedPillCarouselMotion, assertPackedTacticalCarouselMotion, assertPackedCompactCarouselMotion, assertPackedEnergyShieldCarouselMotion } = await import('./default-carousel-browser.mjs');
    await assertPackedDefaultCarouselMotion({ send, evaluate, click, key, poll, settle, health });
    console.log('PASS: packed Default Carousel real Embla viewport/API, initial snap, trusted motion, native input/refs and preference jumps');
    await assertPackedAngularCarouselMotion({ send, evaluate, click, key, poll, settle, health });
    console.log('PASS: packed Angular Corner Carousel native cut viewport/frames, trusted movement, caller input/refs and motion preferences');
    await assertPackedPillCarouselMotion({ send, evaluate, click, key, poll, settle, health });
    console.log('PASS: packed Pill Carousel native rounded viewport/themed buttons, trusted movement, caller input/refs and motion preferences');
    const { assertPackedDataPanelCarouselMotion } = await import('./default-carousel-browser.mjs');
    await assertPackedDataPanelCarouselMotion({ send, evaluate, click, key, poll, settle, health, viewport });
    console.log('PASS: packed Data Panel Carousel real square native viewport and buttons, outer ref with inner track ownership, trusted moves at 1440/320/768');
    await assertPackedTacticalCarouselMotion({ send, evaluate, click, key, poll, settle, health, viewport });
    console.log('PASS: packed Tactical HUD Carousel distinct native viewport/caller inner track, bracket and scanline controls, trusted movement, caret, refs, motion preferences and 320px native activation');
    await assertPackedCompactCarouselMotion({ send, evaluate, click, key, poll, settle, health, viewport });
    console.log('PASS: packed Compact Carousel square native controls, outer ref/caller inner track props, trusted movement, caret, cleanup, preferences and 320px native activation');
    const reloadEnergyComparison=async(previousOrigin,check)=>{
      const nav=await send('Page.navigate',{url:origin+'/'});
      assert.ok(!nav.errorText,nav.errorText);
      await poll('fresh mounted Energy Shield comparison fixture',()=>evaluate(
        'performance.timeOrigin!=='+JSON.stringify(previousOrigin)+'&&location.pathname==="/"&&!!document.querySelector("#carousel-energy-motion-static-previous")'),()=>{check();health();});
      await evaluate('document.fonts.ready.then(()=>true)');
    };
    await assertPackedEnergyShieldCarouselMotion({ send, evaluate, click, key, poll, settle, health, viewport, reloadEnergyComparison });
    console.log('PASS: packed Energy Shield Carousel rectangular viewport, pointed native six-edge rest/focus rings, trusted movement, caret, outer ref, caller track, plasma and preferences; 320px native activation');

    const { assertPackedSwitchMotion } = await import('./switch-motion-browser.mjs');
    await assertPackedSwitchMotion({ send, evaluate, click, key, poll, settle, health });
    console.log('PASS: packed controlled default native Switch form/ref, keyboard and explicit static/reduced/forced state');

    const { assertPackedCollapsibleMotion } = await import('./collapsible-motion-browser.mjs');
    await assertPackedCollapsibleMotion({ send, evaluate, click, key, poll, settle, health });
    console.log('PASS: packed native Collapsible one-shot measured entry, focus/media cancellation, immediate close and caller ownership');

    await (await import('./default-popover-entry-browser.mjs')).assertPackedDefaultPopoverEntry({send,evaluate,poll,settle,click,viewport,key,health});

    const leaseSnapshot=()=>evaluate('('+versionColorLeaseSnapshot.toString()+')()');
    const palette=await poll('actual VersionColor initial host baseline',async()=>{
      const state=await leaseSnapshot();
      assertVersionColorLeaseCanary(state,'off-off','host-baseline','important',null,state.palette);
      return state.palette;
    },health);
    const lease=(phase,primary,priority,secondary,secondaryPriority='')=>poll('actual VersionColor leases '+phase+' '+primary,async()=>{
      assertVersionColorLeaseCanary(await leaseSnapshot(),phase,primary,priority,secondary,palette,secondaryPriority);return true;
    },health);
    await click('#lease-toggle-a');
    await lease('on-off','lease-a','','lease-a-secondary');
    await click('#lease-toggle-b');
    await lease('on-on','lease-b','','lease-b-secondary');
    await click('#lease-toggle-a'); // older sibling releases first, no clobber of B
    await lease('off-on','lease-b','','lease-b-secondary');
    await click('#lease-toggle-b');
    await lease('off-off','host-baseline','important',null);

    await click('#lease-toggle-a');
    await lease('on-off','lease-a','','lease-a-secondary');
    await click('#lease-toggle-b');
    await lease('on-on','lease-b','','lease-b-secondary');
    await click('#lease-host-overwrite');
    await lease('on-on','host-external','important','host-external-secondary','important');
    await click('#lease-toggle-b'); // outside host now owns both keys
    await lease('on-off','host-external','important','host-external-secondary','important');
    await click('#lease-toggle-a');
    await lease('off-off','host-external','important','host-external-secondary','important');
    console.log('PASS: packed VersionColorProvider sibling custom-token cleanup and external host preservation (document-wide writes)');
    await (await import('./native-select-placeholder-browser.mjs')).assertNativeSelectPlaceholder({evaluate,key,click,poll,health,text,waitText});
    console.log('PASS: native required Select placeholder, actual keyboard selection, preserved explicit values and native reset');
    const { assertCheckboxSlot } = await import('./checkbox-slot-browser.mjs');
    await assertCheckboxSlot({evaluate,key,click,poll,health,text,waitText});
    console.log('PASS: packed Checkbox caller buttons and both refs, trusted label/Space and Enter semantics, mixed/disabled required form, submission and reset');
    await (await import('./operations-toolbar-browser.mjs')).assertOperationsToolbar({send,evaluate,click,poll,settle,viewport,health});
    console.log('PASS: packed native Operations Toolbar roving focus, caret, disabled actions, form/link, vertical/RTL, 1440/320 and forced/reduced state');
    await (await import('./honey-dropdown-focus-browser.mjs')).assertHoneyDropdownActions({send,evaluate,poll,settle,viewport,health});
    console.log('PASS: packed Honey Dropdown native action contour, Slot/ref and trusted keys in normal/forced colors');
    await (await import('./angular-accordion-browser.mjs')).assertNativeAccordionFamilies({send,evaluate,poll,settle,viewport,health});
    console.log('PASS: installed Angular and Quantum Gate Accordion native disclosures, distinct cut paint, trusted keyboard/forced focus and caller Slot/raw and refs');
    await (await import('./pill-accordion-browser.mjs')).assertPillAccordion({send,evaluate,poll,settle,viewport,health});
    console.log('PASS: installed Pill native Accordion physical 2px capsule/open shoulders, trusted keys/refs, caller SVG and Slot/raw, forced and reduced');


    const frame=()=>evaluate('({reduced:matchMedia("(prefers-reduced-motion: reduce)").matches,filter:getComputedStyle(document.querySelector("#system-panel > .arise-system-frame")).filter})');
    assertFrameEffect(await frame(),false);
    await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});await settle();assertFrameEffect(await frame(),true);
    await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'no-preference'}]});await settle();assertFrameEffect(await frame(),false);
    const ids=['system-panel','default-button','angular-button','consumer-input','custom-dialog-trigger','select-trigger','radio-second','native-pagination','router-link','consumer-command','context-region','lease-region','consumer-metrics','consumer-quest','consumer-inventory','consumer-angular-frame','consumer-quantum-frame','consumer-slider-region','slider-uncontrolled','slider-controlled','slider-vertical','quantum-iris-region','quantum-iris-before','quantum-iris-check','quantum-iris-list','quantum-iris-tab-a','quantum-iris-tab-b','quantum-caller-region','quantum-caller-before','quantum-caller-list','quantum-caller-a','quantum-caller-disabled','quantum-caller-b'];
    for(const width of [1440,768,320]) {
      await viewport(width);await evaluate('window.scrollTo({top:0,left:0,behavior:"instant"})');await settle();
      assertConsumerWidth(await evaluate('('+widthSnapshot.toString()+')('+JSON.stringify(ids)+')'),width,ids.length);
      if(width===768){
        const telemetry=await evaluate(`(()=>{
          const fixture=document.getElementById('carousel-motion-fixture');
          const output=document.getElementById('carousel-motion-static-api');
          const row=output?.closest('section');
          if(!fixture||!row||!output?.textContent)return null;
          const sample=()=>({viewport:document.documentElement.clientWidth,total:document.documentElement.scrollWidth,
            outputRight:output.getBoundingClientRect().right,outputWidth:output.getBoundingClientRect().width,
            outputScroll:output.scrollWidth,wrap:getComputedStyle(output).overflowWrap,
            tracks:getComputedStyle(row).gridTemplateColumns,chars:output.textContent.length});
          const current=sample(),styles=[fixture.getAttribute('style'),row.getAttribute('style')];
          let original;
          try{
            for(const node of [fixture,row]){
              node.style.removeProperty('grid-template-columns');
              node.style.removeProperty('overflow-wrap');
            }
            original=sample();
          }finally{
            [fixture,row].forEach((node,index)=>styles[index]===null?node.removeAttribute('style'):node.setAttribute('style',styles[index]));
          }
          return {current,original,restored:sample()};
        })()`);
        assert.ok(telemetry&&telemetry.current.chars>0,'actual Carousel telemetry participates in 768px layout');
        assert.deepEqual(telemetry.restored,telemetry.current,'temporary old fixture measurement restores exact native layout');
        assert.equal(telemetry.current.wrap,'anywhere','only Carousel fixture telemetry wraps');
        console.log('PASS: populated Carousel 768px telemetry width (current, original grid, restored)',JSON.stringify(telemetry));
        const angularTelemetry=await evaluate(`(()=>{
          const output=document.getElementById('carousel-angular-motion-static-api');
          return output&&{chars:output.textContent.length,width:output.clientWidth,scroll:output.scrollWidth,wrap:getComputedStyle(output).overflowWrap};
        })()`);
        assert.ok(angularTelemetry&&angularTelemetry.chars>0&&angularTelemetry.width>0&&angularTelemetry.scroll<=angularTelemetry.width+1&&angularTelemetry.wrap==='anywhere','populated Angular Corner Carousel 768px telemetry fits');
        console.log('PASS: populated Angular Corner Carousel 768px telemetry width',JSON.stringify(angularTelemetry));
        const pillTelemetry=await evaluate(`(()=>{
          const output=document.getElementById('carousel-pill-motion-static-api');
          return output&&{chars:output.textContent.length,width:output.clientWidth,scroll:output.scrollWidth,wrap:getComputedStyle(output).overflowWrap};
        })()`);
        assert.ok(pillTelemetry&&pillTelemetry.chars>0&&pillTelemetry.width>0&&pillTelemetry.scroll<=pillTelemetry.width+1&&pillTelemetry.wrap==='anywhere','populated Pill Carousel 768px telemetry fits');
        console.log('PASS: populated Pill Carousel 768px telemetry width',JSON.stringify(pillTelemetry));
        const tacticalTelemetry=await evaluate(`(()=>{
          const output=document.getElementById('carousel-tactical-motion-static-api');
          return output&&{chars:output.textContent.length,width:output.clientWidth,scroll:output.scrollWidth,wrap:getComputedStyle(output).overflowWrap};
        })()`);
        assert.ok(tacticalTelemetry&&tacticalTelemetry.chars>0&&tacticalTelemetry.width>0&&tacticalTelemetry.scroll<=tacticalTelemetry.width+1&&tacticalTelemetry.wrap==='anywhere','populated Tactical HUD Carousel 768px telemetry fits');
        console.log('PASS: populated Tactical HUD Carousel 768px telemetry width',JSON.stringify(tacticalTelemetry));
        const compactTelemetry=await evaluate(`(()=>{
          const output=document.getElementById('carousel-compact-motion-static-api');
          return output&&{chars:output.textContent.length,width:output.clientWidth,scroll:output.scrollWidth,wrap:getComputedStyle(output).overflowWrap};
        })()`);
        assert.ok(compactTelemetry&&compactTelemetry.chars>0&&compactTelemetry.width>0&&compactTelemetry.scroll<=compactTelemetry.width+1&&compactTelemetry.wrap==='anywhere','populated Compact Carousel 768px telemetry fits');
        console.log('PASS: populated Compact Carousel 768px telemetry width',JSON.stringify(compactTelemetry));
        const energyTelemetry=await evaluate(`(()=>{
          const output=document.getElementById('carousel-energy-motion-static-api');
          return output&&{chars:output.textContent.length,width:output.clientWidth,scroll:output.scrollWidth,wrap:getComputedStyle(output).overflowWrap};
        })()`);
        assert.ok(energyTelemetry&&energyTelemetry.chars>0&&energyTelemetry.width>0&&energyTelemetry.scroll<=energyTelemetry.width+1&&energyTelemetry.wrap==='anywhere','populated Energy Shield Carousel 768px telemetry fits');
        console.log('PASS: populated Energy Shield Carousel 768px telemetry width',JSON.stringify(energyTelemetry));
      }
      assertQuantumTabsLayout(await evaluate('('+quantumTabsLayoutSnapshot.toString()+')()'),width);
      await assertBrowserOutline(send,evaluate,{selector:'#angular-button',cuts:[12,12,12,12],stroke:2});
      if(width!==768) {
        for(const id of ['consumer-angular-frame','consumer-quantum-frame']){
          assert.equal(await evaluate('document.getElementById('+JSON.stringify(id)+')?.dataset.type'),'outline','packed card must render the requested outline: '+id);
        }
        await assertBrowserOutline(send,evaluate,{selector:'#consumer-angular-frame',cuts:[12,12,12,12],stroke:2,pseudo:'::after'});
        await assertBrowserOutline(send,evaluate,{selector:'#consumer-quantum-frame',cuts:[20,0,20,0],stroke:1,pseudo:'::after'});

        // These are actual mounted public Cards in both isolated consumers,
        // not SSR-only mock hosts. Decorative lights must not give Radix
        // Slot a second child or change either native callback ref.
        const techState=()=>evaluate(`[false,true].map(showLights=>{
          const slot=document.getElementById('consumer-tech-slot-'+showLights);
          const ordinary=document.getElementById('consumer-tech-ordinary-'+showLights);
          if(!slot||!ordinary)return null;
          const lights=ordinary.querySelector('[aria-hidden="true"]');
          return {showLights,slot:{tag:slot.tagName,frameRef:slot.dataset.techFrameRef,callerRef:slot.dataset.techCallerRef,
            frameProp:slot.dataset.techFrameProp,callerProp:slot.dataset.techCallerPanel,label:slot.getAttribute('aria-label'),
            count:slot.children.length,child:slot.firstElementChild?.textContent,hidden:slot.querySelectorAll('[aria-hidden="true"]').length},
            ordinary:{tag:ordinary.tagName,frameRef:ordinary.dataset.techFrameRef,count:ordinary.children.length,
              child:ordinary.lastElementChild?.textContent,lights:lights?.children.length??0}};
        })`);
        const tech=await poll('actual Tech Panel native host and refs',async()=>{
          const rows=await techState();return rows?.every(row=>row?.slot.frameRef&&row?.slot.callerRef&&row?.ordinary.frameRef)?rows:null;
        },health);
        assert.deepEqual(tech,[false,true].map(showLights=>({showLights,slot:{tag:'SECTION',frameRef:'SECTION',callerRef:'SECTION',
          frameProp:String(showLights),callerProp:String(showLights),label:'Tech caller '+showLights,
          count:1,child:'Only caller Tech content',hidden:0},ordinary:{tag:'DIV',frameRef:'DIV',count:showLights?2:1,
          child:'Ordinary Tech content',lights:showLights?3:0}})));
        console.log('PASS: actual packed Tech Panel sole caller SECTION and both refs; explicit ordinary lights retained at '+width+'px');
        if(width===1440)await (await import('./tech-panel-lights-browser.mjs')).assertPackedTechPanelLights({send,evaluate,click,key,poll,health,settle,viewport});
        if(width===1440)await (await import('./tech-panel-power-entry-browser.mjs')).assertPackedTechPowerEntry({send,evaluate,click,key,poll,health,settle});
        if(width===1440)await (await import('./holo-card-reconciliation-browser.mjs')).assertHoloCardReconciliation({send,evaluate,click,key,poll,health});
        await (await import('./compact-card-ink-browser.mjs')).assertPackedCompactCaller({evaluate,click,poll,health,width});
        await (await import('./ghost-card-focus-browser.mjs')).assertPackedGhostFocus({send,evaluate,poll,health,width});
      }
      console.log('PASS: actual consumer width '+width);
    }
    await (await import('./holo-badge-solid-ink-browser.mjs')).assertPackedHoloSolidBadge({send,evaluate,poll,health,settle,viewport});
    await runPackedQuantumIrisCanary({send,evaluate,poll,health,click,key,settle,viewport});
    await runPackedQuantumCallerTabsCanary({send,evaluate,poll,health,click,key,settle});
    await (await import('./terminal-muted-foreground-browser.mjs')).assertPackedTerminalMutedForeground({evaluate,send,poll,settle,click,key,health,viewport});
    await (await import('./neon-choice-ink-browser.mjs')).assertPackedNeonChoiceInk({evaluate,send,poll,settle,click,key,health,viewport});
    const { assertPackedDefaultCheckboxMark } = await import('./default-checkbox-mark-browser.mjs');
    const defaultCheckboxTelemetry=['default-checkbox-mark-form','default-checkbox-mark-changes','default-checkbox-mark-keys'];
    const assertNarrowTelemetry=async()=>{
      assertConsumerWidth(await evaluate('('+widthSnapshot.toString()+')('+JSON.stringify(defaultCheckboxTelemetry)+')'),320,defaultCheckboxTelemetry.length);
      console.log('PASS: Default Checkbox 320px form and populated telemetry fit the strict consumer width contract');
    };
    await assertPackedDefaultCheckboxMark({evaluate,send,poll,settle,click,key,health,viewport,assertNarrowTelemetry});
    console.log('PASS: packed Default Checkbox actual checked/mixed SVG paint, paired checked ink, caller precedence, native Space and forced/reduced markers');
    await checkPackedSystem('markers','1');
    assert.equal(await evaluate('document.body.textContent.includes("Failed to load")'),false,'failed lazy component');
    assert.deepEqual(external,[],'unexpected external requests (blocked)');
    assert.deepEqual(errors,[],'consumer browser errors');
    if(fixture.wrapperReceiptSha256) verifyWrapperConsumerFixture(fixture.root,fixture.receiptSha256,fixture.wrapperReceiptSha256);
    else verifyConsumerFixture(fixture.root,fixture.receiptSha256); // Readback, never rebuild.
    if(fixture.wrapperReceiptSha256) console.log('PASS: actual generated SystemPanel wrapper browser acceptance; wrapper receipt SHA256='+fixture.wrapperReceiptSha256);
    console.log('PASS: isolated consumer browser acceptance; receipt SHA256='+fixture.receiptSha256+' tarball SHA256='+fixture.tarballSha256);
  } catch(error) {
    primary=error;failed=true;
  } finally {
    await cleanupConsumerSession({cdp,browser,server,scratch,primary,failed});
  }
}
if(process.argv[1]&&pathToFileURL(path.resolve(process.argv[1])).href===import.meta.url) {
  main().catch(error=>{console.error(error);process.exitCode=1;});
}
