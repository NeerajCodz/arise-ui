import assert from 'node:assert/strict';
import {assertPreviewNoticeAccessibility} from './showcase-preview-motion-browser.mjs';

const animationName='arise-default-tooltip-entry';

function setupTooltipProbe(triggerSelector,contentSelector,eventName,pauseOnStart=false) {
  window.__ariseTooltipProbe?.close();
  const events=[];
  const trace=[];
  const record=value=>{if(trace.length<24)trace.push(value);};
  const ids=new WeakMap();
  let nextHost=0;
  const hostId=node=>{
    if(!ids.has(node))ids.set(node,++nextHost);
    return ids.get(node);
  };
  const marker='data-arise-tooltip-entry-active';
  const observer=new MutationObserver(records=>{
    for(const change of records) {
      if(change.type==='attributes'&&change.target.matches(contentSelector+','+triggerSelector)) {
        const el=change.target;
        record({time:performance.now(),kind:'attribute',node:hostId(el),selector:el.matches(contentSelector)?'content':'trigger',
          attribute:change.attributeName,old:change.oldValue,observed:el.getAttribute(change.attributeName),connected:el.isConnected});
      }
      if(change.type==='childList')for(const [kind,nodes] of [['mount',change.addedNodes],['unmount',change.removedNodes]])for(const n of nodes) {
        if(n.nodeType!==1)continue;
        const node=n.matches(contentSelector)?n:n.querySelector(contentSelector);
        if(node)record({time:performance.now(),kind,node:hostId(node),state:node.dataset.state,connected:node.isConnected});
      }
    }
  });
  observer.observe(document.documentElement,{subtree:true,childList:true,attributes:true,attributeOldValue:true,
    attributeFilter:[marker,'data-state','aria-describedby']});
  const onAncestorScroll=e=>{
    const t=document.querySelector(triggerSelector), c=document.querySelector(contentSelector);
    if(!t||!e.target?.contains?.(t))return;
    record({time:performance.now(),kind:'ancestor-scroll',node:hostId(t),target:e.target.nodeName,
      focused:t===document.activeElement,describedBy:t.getAttribute('aria-describedby'),content:c&&hostId(c),x:scrollX,y:scrollY});
  };
  window.addEventListener('scroll',onAncestorScroll,{capture:true,passive:true});
  const bounds=e=>{const r=e.getBoundingClientRect();return [r.x,r.y,r.width,r.height]};
  const identity=(node,geometry=false)=>node&&{node:hostId(node),connected:node.isConnected,state:node.dataset.state,
    marker:node.hasAttribute(marker),...(geometry?{box:bounds(node)}:{})};
  const nativeSignals=['pointerout','pointerleave','focusin','focusout','tooltip.open'];
  const onNativeSignal=e=>{
    const t=document.querySelector(triggerSelector), c=document.querySelector(contentSelector);
    const inside=(a,b)=>!!a&&!!b?.nodeType&&a.contains(b);
    if(e.type!=='tooltip.open'&&![t,c].some(node=>inside(node,e.target)||inside(node,e.relatedTarget)))return;
    record({time:performance.now(),kind:e.type,target:e.target?.nodeName,related:e.relatedTarget?.nodeName,
      focused:t===document.activeElement,describedBy:t?.getAttribute('aria-describedby'),content:c&&hostId(c)});
  };
  for(const kind of nativeSignals)document.addEventListener(kind,onNativeSignal,{capture:true,passive:true});
  const media=['(prefers-reduced-motion: reduce)','(forced-colors: active)'].map(query=>matchMedia(query));
  const onMedia=e=>record({time:performance.now(),kind:'media-change',query:e.media,matches:e.matches,
    x:scrollX,y:scrollY,content:identity(document.querySelector(contentSelector))});
  for(const query of media)query.addEventListener('change',onMedia);
  const pin=()=>{
    const c=window.__ariseTooltipNode=document.querySelector(contentSelector);
    record({time:performance.now(),kind:'pre-media-identity',content:identity(c),x:scrollX,y:scrollY});
    return !!c;
  };
  let pausedEntry;
  const listener=e=>{
    if(!e.target.matches(contentSelector))return;
    record({time:performance.now(),kind:e.type,node:hostId(e.target),name:e.animationName,pseudo:e.pseudoElement,
      elapsed:e.elapsedTime,marker:e.target.hasAttribute(marker),connected:e.target.isConnected});
    if(e.animationName!==eventName)return;
    const style=getComputedStyle(e.target,'::after');
    if(pauseOnStart&&e.type==='animationstart'){
      pausedEntry=e.target.getAnimations({subtree:true}).find(a=>a.animationName===eventName);
      pausedEntry?.pause();
    }
    events.push({type:e.type,pseudo:e.pseudoElement,trusted:e.isTrusted,seconds:e.elapsedTime,
      duration:style.animationDuration,pointer:style.pointerEvents});
  };
  for(const kind of ['animationstart','animationend','animationcancel'])document.addEventListener(kind,listener,true);
  const read=()=>{
    const t=document.querySelector(triggerSelector), c=document.querySelector(contentSelector);
    const id=t?.getAttribute('aria-describedby'), role=id&&document.getElementById(id);
    return {
      t:t&&{tag:t.tagName,focus:t===document.activeElement,id,box:bounds(t)},
      c:c&&{tag:c.tagName,state:c.dataset.state,side:c.dataset.side,box:bounds(c),marker:c.hasAttribute('data-arise-tooltip-entry-active'),
        effects:c.hasAttribute('effects'),caller:c.getAttribute('data-caller'),ref:c.getAttribute('data-tooltip-ref'),opacity:getComputedStyle(c).opacity,transform:c.style.transform,callerClass:c.classList.contains('tooltip-consumer-caller')},
      role:role?.getAttribute('role')??null,owned:!!role&&!!c&&c.contains(role),
      width:innerWidth,height:innerHeight,scroll:document.documentElement.scrollWidth,events:[...events],pausedState:pausedEntry?.playState??null,
      reduced:matchMedia('(prefers-reduced-motion: reduce)').matches,forced:matchMedia('(forced-colors: active)').matches,
    };
  };
  const diagnostic=()=>{
    const content=document.querySelector(contentSelector);
    const style=content&&getComputedStyle(content,'::after');
    const popper=content?.closest('[data-radix-popper-content-wrapper]');
    const rulePresent=rules=>Array.from(rules).some(rule=>rule.selectorText?.includes(marker)||(rule.cssRules&&rulePresent(rule.cssRules)));
    const hasRule=[...document.styleSheets].some(sheet=>{try{return rulePresent(sheet.cssRules);}catch{return false;}});
    const pinned=window.__ariseTooltipNode;
    return {observed:read(),time:performance.now(),scroll:{x:scrollX,y:scrollY},
      identity:{pinned:identity(pinned,true),current:identity(content,true),same:!!pinned&&pinned===content},
      host:content&&{node:hostId(content),connected:content.isConnected,
      actualAnimation:getComputedStyle(content).animationName,inlineAnimation:content.style.animation,display:getComputedStyle(content).display},
      pseudo:style&&{name:style.animationName,duration:style.animationDuration,play:style.animationPlayState,content:style.content,
        display:style.display,opacity:style.opacity,pointer:style.pointerEvents},
      animations:content?.getAnimations({subtree:true}).slice(0,10).map(animation=>({name:animation.animationName,
        currentTime:animation.currentTime,state:animation.playState,pseudo:animation.effect?.pseudoElement})),
      popper:popper&&{style:popper.style.transform,computed:getComputedStyle(popper).transform},
      eligibility:{noPreference:matchMedia('(prefers-reduced-motion: no-preference)').matches,
        forcedNone:matchMedia('(forced-colors: none)').matches,hasRule},trace:[...trace]};
  };
  window.__ariseTooltipProbe={read,diagnostic,pin,close:()=>{
    observer.disconnect();
    window.removeEventListener('scroll',onAncestorScroll,true);
    for(const kind of nativeSignals)document.removeEventListener(kind,onNativeSignal,true);
    for(const query of media)query.removeEventListener('change',onMedia);
    for(const kind of ['animationstart','animationend','animationcancel'])document.removeEventListener(kind,listener,true);
  }};
  return true;
}

export function verifyTooltipOwnership(state, mode,label,opts) {
  assert.ok(state.t&&state.c,label+' real native trigger and content');
  assert.equal(state.t.tag,'BUTTON',label+' original button slot');
  assert.equal(state.c.tag,opts.tag,label+' original content host');
  assert.match(state.c.state,/^(instant-open|delayed-open)$/,label+' actual native open state');
  assert.equal(state.role,'tooltip',label+' same native described-by target');
  assert.equal(state.owned,true,label+' association belongs to content');
  assert.equal(state.c.effects,false,label+' no private effects leak');
  assert.equal(state.c.ref,opts.ref,label+' original native ref');
  assert.equal(state.c.caller,opts.caller,label+' original caller data');
  if(opts.opacity)assert.equal(state.c.opacity,opts.opacity,label+' untouched inline opacity');
  if(opts.transform)assert.equal(state.c.transform,opts.transform,label+' original inline transform');
  if(opts.requireClass)assert.equal(state.c.callerClass,true,label+' original caller class');
  const [x,y,w,h]=state.c.box;
  assert.ok(x>=0&&y>=0&&w>0&&h>0&&x+w<=state.width+1&&y+h<=state.height+1,label+' actual viewport-contained Tooltip');
  if(state.c.side==='top')assert.ok(y+h<=state.t.box[1]+1,label+' placed above owning trigger');
  if(state.c.side==='bottom')assert.ok(y>=state.t.box[1]+state.t.box[3]-1,label+' placed below owning trigger');
  assert.ok(state.scroll<=state.width,label+' no page overflow');
  const starts=state.events.filter(e=>e.type==='animationstart');
  if(mode==='normal') {
    assert.equal(starts.length,1,label+' one native owned animation start');
    assert.deepEqual(starts[0],{type:'animationstart',pseudo:'::after',trusted:true,seconds:0,duration:'0.16s',pointer:'none'},label+' real scoped decorative timing');
    assert.equal(state.events.filter(e=>e.type==='animationend').length,1,label+' one native completion');
  } else {
    assert.equal(starts.length,0,label+' no generated start or preference replay');
    assert.equal(state.c.marker,false,label+' no stale invitation');
  }
}

const key=(name,n)=>({key:name,code:name,windowsVirtualKeyCode:n,nativeVirtualKeyCode:n});
const sleepFrames='new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))';
const rest=ms=>'new Promise(resolve=>setTimeout(resolve,'+ms+'))';
const mediaInfo='(()=>({w:innerWidth,x:scrollX,y:scrollY,reduced:matchMedia("(prefers-reduced-motion: reduce)").matches,forced:matchMedia("(forced-colors: active)").matches}))()';

function readTooltipGalleryMediaGeometry(triggerSelector, contentSelector) {
  const notice=document.querySelector('.arise-docs-showcase-controls [data-preview-motion-notice]');
  const grid=document.querySelector('[data-showcase-motion-grid]');
  const box=node=>{
    if(!node)return null;
    const {x,y,width,height}=node.getBoundingClientRect();
    return [x,y,width,height];
  };
  const noticeStyle=notice&&getComputedStyle(notice);
  return {noticeReserved:!!notice?.closest('[data-reserve-preview-motion-notice]'),
    noticeDisplay:noticeStyle?.display,noticeVisibility:noticeStyle?.visibility,
    geometry:{scroll:[scrollX,scrollY],notice:box(notice),grid:box(grid),
      trigger:box(document.querySelector(triggerSelector)),content:box(document.querySelector(contentSelector))}};
}

export function verifyTooltipGalleryMediaGeometry(normal, suppressed, restored=normal) {
  for(const [state,visibility] of [[normal,'hidden'],[suppressed,'visible'],[restored,'hidden']]){
    assert.equal(state.noticeReserved,true,'native Tooltip gallery must explicitly reserve preference notice layout');
    assert.equal(state.noticeDisplay,'block','reserved native Tooltip notice keeps its line boxes');
    assert.equal(state.noticeVisibility,visibility,'native gallery preference notice visibility');
    const {scroll,...boxes}=state.geometry;
    assert.ok(scroll.length===2&&scroll.every(Number.isFinite),'native gallery scroll observation');
    for(const part of ['notice','grid','trigger','content']){
      const box=boxes[part];
      assert.ok(box?.length===4&&box.every(Number.isFinite)&&box[2]>0&&box[3]>0,
        'native gallery preference layout retains the '+part+' box');
    }
  }
  assert.deepEqual(suppressed.geometry,normal.geometry,'native gallery must not move or scroll when suppressing motion');
  assert.deepEqual(restored.geometry,normal.geometry,'native gallery must not move or scroll when restoring motion');
}

function readTooltipHorizontalOverflow(triggerSelector,contentSelector) {
  const root=document.documentElement, body=document.body;
  const box=el=>{const {left,top,right,bottom}=el.getBoundingClientRect();return [left,top,right,bottom];};
  const part=el=>el&&{tag:el.tagName,id:el.id||null,box:box(el)};
  const width=root.clientWidth;
  const candidates=[];
  for (const el of body.querySelectorAll('*')) {
    const rect=box(el);
    if (rect[2]<=rect[0]||rect[3]<=rect[1]||rect[2]<=width&&rect[0]>=0) continue;
    const style=getComputedStyle(el);
    if (style.visibility!=='visible') continue;
    const clips=[];
    for (let a=el.parentElement;a&&clips.length<3;a=a.parentElement) {
      const {overflowX}=getComputedStyle(a);
      if (overflowX!=='visible') clips.push({...part(a),overflowX});
    }
    candidates.push({...part(el),display:style.display,position:style.position,
      excess:Math.max(rect[2]-width,-rect[0]),clips});
  }
  candidates.sort((a,b)=>b.excess-a.excess);
  const trigger=document.querySelector(triggerSelector),content=document.querySelector(contentSelector);
  return {viewport:[innerWidth,innerHeight],scroll:[scrollX,scrollY],document:[width,root.scrollWidth],
    body:[body.clientWidth,body.scrollWidth],trigger:part(trigger),content:part(content),
    fixture:part(trigger?.closest('section')),portal:part(content?.closest('[data-radix-popper-content-wrapper]')),
    candidates:candidates.slice(0,12)};
}

async function runTooltip(api, opts) {
  const {evaluate,send,poll,viewport}=api;
  const snapshot=()=>evaluate('window.__ariseTooltipProbe.read()');
  const galleryLayout=opts.surface==='System'?()=>evaluate('('+readTooltipGalleryMediaGeometry.toString()+')('+
    JSON.stringify(opts.trigger)+','+JSON.stringify(opts.content)+')'):null;
  const wait=(label,fn)=>poll(label,fn,api.health??(()=>{}));
  const setMedia=api.setMedia??(async(forced,reduced)=>{
    await send('Emulation.setEmulatedMedia',{features:[{name:'forced-colors',value:forced?'active':'none'},{name:'prefers-reduced-motion',value:reduced?'reduce':'no-preference'}]});
    await evaluate(sleepFrames);
  });
  const press=async(name,n)=>{await send('Input.dispatchKeyEvent',{type:'keyDown',...key(name,n)});await send('Input.dispatchKeyEvent',{type:'keyUp',...key(name,n)});};
  const reset=(pause=false)=>evaluate('('+setupTooltipProbe.toString()+')('+JSON.stringify(opts.trigger)+','+JSON.stringify(opts.content)+','+JSON.stringify(animationName)+','+JSON.stringify(pause)+')');
  const enter=async()=>{
    await evaluate('((selector)=>{const t=document.querySelector(selector);if(!t)throw Error("expected native Tooltip trigger");t.scrollIntoView({block:"center",behavior:"instant"});})('+JSON.stringify(opts.trigger)+')');
    // Radix closes on ancestor scroll. Drain this setup scroll before opening.
    await evaluate(sleepFrames);
    await evaluate('((selector)=>{const t=document.querySelector(selector);const tab=[...document.querySelectorAll("button:not([disabled]),a[href],input:not([disabled]),[tabindex]")].filter(el=>el.tabIndex>=0&&el.getClientRects().length>0);const before=tab[tab.indexOf(t)-1];if(!before)throw Error("no actual prior focus element");before.focus({preventScroll:true});})('+JSON.stringify(opts.trigger)+')');
    await press('Tab',9);
    return wait('actual Tooltip keyboard disclosure',async()=>{const s=await snapshot();return s.t?.focus&&s.owned?s:null;});
  };
  const report=async(mode,phase)=>{
    try {
      console.error('Default Tooltip native decoration diagnostic',JSON.stringify({
        surface:opts.surface,mode,phase,...await evaluate('window.__ariseTooltipProbe.diagnostic()'),
      }));
    } catch(reportError) {
      console.error('Default Tooltip diagnostic unavailable',String(reportError));
    }
  };
  const finish=async mode=>{
    let complete;
    try {
      complete=mode==='normal'
        ?await wait('whole actual native Tooltip decoration',async()=>{const s=await snapshot();return s.events.some(e=>e.type==='animationend')&&!s.c?.marker?s:null;})
        :await wait('actual native Tooltip positioned with quiet paint',async()=>{const s=await snapshot();return s.owned&&s.c&&!s.c.marker&&s.c.box[2]>0&&s.c.box[1]>=0&&s.c.box[1]+s.c.box[3]<=s.height+1?s:null;});
    } catch(error) {
      if(mode==='normal')await report(mode,'animation-completion');
      throw error;
    }
    try {verifyTooltipOwnership(complete,mode,opts.surface+' '+mode+' '+complete.width,opts);}
    catch(error) {
      if (complete.scroll>complete.width) {
        try {
          const geometry=await evaluate('('+readTooltipHorizontalOverflow.toString()+')('+
            JSON.stringify(opts.trigger)+','+JSON.stringify(opts.content)+')');
          console.error('Default Tooltip native horizontal overflow',JSON.stringify(geometry));
        } catch(diagnosticError) {console.error('Default Tooltip overflow diagnostic unavailable',String(diagnosticError));}
      }
      throw error;
    }
  };
  const close=async()=>{
    await press('Escape',27);
    await wait('actual Tooltip Escape closure and retained focus',async()=>{const s=await snapshot();return s.t?.focus&&!s.t?.id&&!s.c;});
  };
  try{
    await setMedia(false,false);
    await opts.setEffects(true);
    for(const width of [1440,320]){
      await viewport(width);await reset();await enter();await finish('normal');
      const same=await evaluate('window.__ariseTooltipProbe.pin()');assert.equal(same,true);
      const normalLayout=galleryLayout&&await galleryLayout();
      if(galleryLayout)await assertPreviewNoticeAccessibility(send,false);
      await setMedia(false,true);
      const reducedLayout=galleryLayout&&await galleryLayout();
      if(galleryLayout){
        await assertPreviewNoticeAccessibility(send,true);
        assert.equal(await evaluate('window.__ariseTooltipNode===document.querySelector('+JSON.stringify(opts.content)+')'),true,'same native Tooltip during reduced motion');
        const reduced=await snapshot();
        assert.ok(reduced.t?.focus&&reduced.owned&&!reduced.c?.marker,'native Tooltip stays focused and owned while reduced');
      }
      await setMedia(false,false);await evaluate(rest(170));
      try {
        assert.equal(await evaluate('window.__ariseTooltipNode===document.querySelector('+JSON.stringify(opts.content)+')'),true,'same open native Tooltip after media restore');
      } catch(error) {
        await report('normal','post-media-restore-identity');
        throw error;
      }
      if(galleryLayout){
        await assertPreviewNoticeAccessibility(send,false);
        verifyTooltipGalleryMediaGeometry(normalLayout,reducedLayout,await galleryLayout());
      }
      assert.equal((await snapshot()).events.filter(e=>e.type==='animationstart').length,1,'restoring media cannot replay a consumed open');
      await close();
      for(const [forced,reduced] of [[false,true],[true,false]]){
        await setMedia(forced,reduced);await reset();await enter();await finish('quiet');
        const actualMedia=await snapshot();assert.deepEqual([actualMedia.forced,actualMedia.reduced],[forced,reduced],'actual browser preference state');
        const suppressedLayout=galleryLayout&&await galleryLayout();
        if(galleryLayout){
          await assertPreviewNoticeAccessibility(send,true);
          assert.equal(await evaluate('window.__ariseTooltipProbe.pin()'),true,'pin native Tooltip opened under display preference');
        }
        await setMedia(false,false);await evaluate(rest(170));await finish('quiet');
        if(galleryLayout){
          await assertPreviewNoticeAccessibility(send,false);
          assert.equal(await evaluate('window.__ariseTooltipNode===document.querySelector('+JSON.stringify(opts.content)+')'),true,'same quiet native Tooltip after media restore');
          verifyTooltipGalleryMediaGeometry(await galleryLayout(),suppressedLayout);
        }
        await close();
      }
      await opts.setEffects(false);await reset();await enter();await finish('quiet');await close();await opts.setEffects(true);
    }
    if(opts.pointer){
      // This fixture CSS describes the caller's after:content/animate-none
      // contract without requiring the standalone SDK consumer to run Tailwind.
      const toggleCallerAfter=async on=>{
        await evaluate('((on)=>{const b=document.querySelector("#consumer-tooltip-initial-toggle");if(!(b instanceof HTMLButtonElement))throw Error("expected existing native fixture control");if(b.hasAttribute("data-tooltip-caller-after")!==on)b.dispatchEvent(new MouseEvent("click",{bubbles:true,shiftKey:true}));return true;})('+on+')');
        await evaluate(sleepFrames);
        assert.equal(await evaluate('document.querySelector("#consumer-tooltip-initial-toggle").hasAttribute("data-tooltip-caller-after")'),on);
      };
      const callerPaint=()=>evaluate('((selector)=>{const c=document.querySelector(selector);if(!c)return null;const s=getComputedStyle(c,"::after");return {enabled:c.hasAttribute("data-tooltip-caller-after"),content:s.content,animation:s.animationName,background:s.backgroundImage,position:s.position,pointer:s.pointerEvents};})('+JSON.stringify(opts.content)+')');
      try {
        await toggleCallerAfter(true);await reset();await enter();await finish('quiet');
        assert.equal(await evaluate('window.__ariseTooltipProbe.pin()'),true);
        const before=await snapshot();
        assert.equal(before.t.focus,true);
        assert.deepEqual(await callerPaint(),{enabled:true,content:'"Caller ink"',animation:'none',background:'none',position:'static',pointer:'auto'},'caller keeps their actual pseudo content without stock rim paint');
        await toggleCallerAfter(false);await evaluate(rest(170));await finish('quiet');
        const after=await snapshot();
        assert.equal(await evaluate('window.__ariseTooltipNode===document.querySelector('+JSON.stringify(opts.content)+')'),true,'caller-class removal preserves exact native content node');
        assert.ok(after.t.focus&&after.owned&&!after.c.marker,'same focused native disclosure, no stock replay');
        assert.equal(after.t.id,before.t.id,'same native described-by association after caller class changes');
        assert.equal((await callerPaint()).enabled,false,'caller variant actually removed');
        await close();
        await reset();await enter();await finish('normal');await close();
        console.log('PASS: actual '+opts.surface+' Tooltip caller pseudo paint, same host/no replay and fresh stock entry at '+after.width+'px');
      } finally {await toggleCallerAfter(false);}
      await reset(true);await enter();
      await wait('mounted native Tooltip animation is paused in-flight',async()=>{const s=await snapshot();return s.c?.marker&&s.pausedState==='paused';});
      await setMedia(false,true);
      await wait('live preference consumes native Tooltip decoration',async()=>{const s=await snapshot();return s.owned&&!s.c?.marker&&s.pausedState==='idle';});
      await setMedia(false,false);await evaluate(rest(170));
      assert.equal((await snapshot()).events.filter(e=>e.type==='animationstart').length,1,'no same-open replay after actual native cancellation');
      await close();
      await reset();await enter();await finish('normal');
      await opts.setEffects(false);await opts.setEffects(true);await evaluate(rest(170));
      const restored=await snapshot();
      assert.ok(restored.owned&&restored.t?.focus&&!restored.c?.marker,'restoring FX leaves the same native disclosure');
      assert.equal(restored.events.filter(e=>e.type==='animationstart').length,1,'no same-open replay from Effects');
      await close();
      await reset();
      // Blur the previously escaped focus without triggering another tooltip, then use real pointer entry.
      await evaluate('document.querySelector("#consumer-tooltip-effects").focus({preventScroll:true})');
      const xy=await evaluate('(()=>{const r=document.querySelector('+JSON.stringify(opts.trigger)+').getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};})()');
      await send('Input.dispatchMouseEvent',{type:'mouseMoved',...xy,button:'none'});
      await wait('actual pointer opens native Tooltip',async()=>{const s=await snapshot();return s.owned?s:null;});
      await finish('normal');
      await send('Input.dispatchMouseEvent',{type:'mouseMoved',x:1,y:1,button:'none'});
      await wait('actual pointer exits native Tooltip region',async()=>!(await snapshot()).t?.id);
    }
    if(opts.initial){
      await evaluate('('+setupTooltipProbe.toString()+')("#consumer-tooltip-initial-trigger","#consumer-tooltip-initial-content",'+JSON.stringify(animationName)+')');
      await evaluate('document.querySelector("#consumer-tooltip-initial-toggle").click();true');
      await evaluate(rest(170));
      const s=await snapshot();
      assert.ok(s.owned&&s.c&&!s.c.marker,'initial controlled open exists without generated entry');
      assert.equal(s.events.length,0,'initial controlled open has no native generated animation');
      await evaluate('document.querySelector("#consumer-tooltip-initial-toggle").click();true');
    }
    console.log('PASS: actual '+opts.surface+' Default Tooltip native entry, current refs/association and Escape, explicit FX and media quiet at 1440/320');
  } finally {
    await evaluate('window.__ariseTooltipProbe?.close();delete window.__ariseTooltipProbe;delete window.__ariseTooltipNode;true');
  }
}

export async function assertPackedDefaultTooltip(api){
  const initial=await api.evaluate(mediaInfo);
  await api.evaluate('window.__ariseTooltipPriorFocus=document.activeElement;true');
  const setMedia=async(forced,reduced)=>{await api.send('Emulation.setEmulatedMedia',{features:[{name:'forced-colors',value:forced?'active':'none'},{name:'prefers-reduced-motion',value:reduced?'reduce':'no-preference'}]});await api.evaluate(sleepFrames);};
  try {
    await runTooltip({...api,setMedia},{surface:'packed/wrapper',trigger:'#consumer-tooltip-trigger',content:'#consumer-tooltip-content',tag:'DIV',ref:'DIV',caller:'owned',opacity:'0.72',transform:'scale(1)',requireClass:true,pointer:true,initial:true,
      setEffects:async on=>{await api.evaluate('(()=>{const b=document.querySelector("#consumer-tooltip-effects");if((b.getAttribute("aria-pressed")==="true")!=='+on+')b.click();return true;})()');}});
  } finally {
    await setMedia(initial.forced,initial.reduced);await api.viewport(initial.w);
    await api.evaluate('(()=>{const el=window.__ariseTooltipPriorFocus;if(el?.isConnected)el.focus({preventScroll:true});delete window.__ariseTooltipPriorFocus;window.scrollTo({left:'+initial.x+',top:'+initial.y+',behavior:"instant"});return true})()');
  }
}

export async function assertGalleryDefaultTooltip(api){
  const initial=await api.evaluate(mediaInfo);
  await api.visit('/ui/tooltip','!!document.querySelector("[data-default-tooltip-trigger]")');
  const button='.arise-docs-showcase-controls button[aria-label="Effects"]';
  const initialFX=await api.evaluate('document.querySelector('+JSON.stringify(button)+')?.getAttribute("aria-pressed")==="true"');
  const setEffects=async on=>{
    if(await api.evaluate('document.querySelector('+JSON.stringify(button)+')?.getAttribute("aria-pressed")==="true"')!==on)await api.click(button);
    await api.evaluate(sleepFrames);
  };
  try {
    await runTooltip(api,{surface:'System',trigger:'[data-default-tooltip-trigger]',content:'[data-default-tooltip-content]',tag:'DIV',ref:'DIV',caller:'showcase',setEffects});
  } finally {
    await setEffects(initialFX);await api.setMedia(initial.forced,initial.reduced);await api.viewport(initial.w);
    await api.evaluate('window.scrollTo({left:'+initial.x+',top:'+initial.y+',behavior:"instant"})');
  }
}
