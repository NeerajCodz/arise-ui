import assert from 'node:assert/strict';

const controls = {
  gallery: '[data-showcase-family="default"] button[aria-haspopup="dialog"]',
  packed: '#popover-entry-packed-trigger',
  effects: '.arise-docs-showcase-controls button[aria-label="Effects"]',
  outsideMode: '#popover-entry-packed-effects',
  insideMode: '#popover-entry-packed-inside',
  ref: '#popover-entry-ref',
};

function observePopoverEntry(triggerSelector) {
  const trace = [], input = [], nodes = new WeakMap();
  let next = 0;
  const identity = node => {
    if (!node) return null;
    if (!nodes.has(node)) nodes.set(node, ++next);
    return nodes.get(node);
  };
  const trigger = () => document.querySelector(triggerSelector);
  const linked = () => document.getElementById(trigger()?.getAttribute('aria-controls') || '');
  const record = event => {
    const node = event.target;
    if (linked() !== node) return;
    const pseudo = getComputedStyle(node, '::after');
    trace.push({
      type: event.type, name: event.propertyName ?? event.animationName, pseudo: event.pseudoElement,
      trusted: event.isTrusted, elapsed: event.elapsedTime, node: identity(node),
      opacity: +pseudo.opacity, duration: pseudo.transitionDuration,
      shadow: pseudo.boxShadow, state: node.getAttribute('data-state'),
    });
  };
  const events = ['transitionrun', 'transitionstart', 'transitionend', 'transitioncancel', 'animationstart'];
  for (const type of events) document.addEventListener(type, record, true);
  const click = event => {
    if (trigger()?.contains(event.target)) input.push({ trusted: event.isTrusted, detail: event.detail });
  };
  document.addEventListener('click', click, true);
  window.__arisePopoverEntry = {
    trace, input, identity, linked, trigger,
    cleanup() {
      for (const type of events) document.removeEventListener(type, record, true);
      document.removeEventListener('click', click, true);
      delete window.__arisePopoverEntry;
    },
  };
}

function popoverEntrySnapshot() {
  const watch = window.__arisePopoverEntry;
  const trigger = watch?.trigger(), dialog = watch?.linked();
  if (!trigger) return null;
  const rect = node => {
    const { x,y,width,height,right,bottom } = node.getBoundingClientRect();
    return {x,y,width,height,right,bottom};
  };
  const pointHit = node => {
    const box = rect(node);
    return node.contains(document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2));
  };
  const base = {
    viewport: [innerWidth,innerHeight],
    forced: matchMedia('(forced-colors: active)').matches,
    reduced: matchMedia('(prefers-reduced-motion: reduce)').matches,
    trigger: {tag:trigger.tagName, type:trigger.type, expanded:trigger.getAttribute('aria-expanded'),
      focused:document.activeElement === trigger, controls:trigger.getAttribute('aria-controls'), hit:pointHit(trigger), box:rect(trigger)},
    ref: (() => {
      const receipt=document.querySelector('#popover-entry-ref');
      return receipt && {attached:receipt.getAttribute('data-attached'),cleaned:receipt.getAttribute('data-cleaned')};
    })(),
    trace: [...watch.trace], input: [...watch.input],
    openDialogs: document.querySelectorAll('[role="dialog"][data-state="open"]').length,
  };
  if (!dialog) return {...base, dialog:null};
  const host = getComputedStyle(dialog), pseudo = getComputedStyle(dialog, '::after');
  const wrapper = dialog.closest('[data-radix-popper-content-wrapper]');
  const effectControl = dialog.querySelector('#popover-entry-packed-inside');
  return {...base, dialog:{
    tag:dialog.tagName, node:watch.identity(dialog), id:dialog.id, role:dialog.getAttribute('role'), state:dialog.dataset.state,
    entry:dialog.getAttribute('data-arise-default-popover-entry'), leakedEffects:dialog.hasAttribute('effects'),
    portal:document.body.contains(dialog)&&!document.querySelector('main')?.contains(dialog),
    focused:dialog.contains(document.activeElement), box:rect(dialog), hit:pointHit(effectControl??dialog),
    placement:wrapper && getComputedStyle(wrapper).position==='fixed' &&
      wrapper.style.transform!=='translate(0px, -200%)' && wrapper.style.transform!=='translate(0, -200%)' &&
      !!host.getPropertyValue('--radix-popover-content-transform-origin').trim(),
    side:dialog.dataset.side, hostOpacity:host.opacity, hostTransform:host.transform,
    inlineOpacity:dialog.style.opacity, inlineTransform:dialog.style.transform,
    inlineTranslate:dialog.style.translate, nativeRef:dialog.dataset.popoverEntryHostRef,
    nativeRefHost:dialog.dataset.popoverEntryRefHost, animation:host.animationName,
    pseudo:{content:pseudo.content, opacity:+pseudo.opacity, duration:pseudo.transitionDuration,
      pointer:pseudo.pointerEvents, shadow:pseudo.boxShadow},
    text:dialog.textContent?.trim(), children:dialog.childElementCount,
  }};
}

export function assertPopoverEntryFrame(frame, width, effects, installed) {
  assert.deepEqual(frame.viewport.slice(0,1),[width],'actual Popover viewport');
  assert.deepEqual([frame.trigger.tag,frame.trigger.type,frame.trigger.expanded,frame.trigger.hit],['BUTTON','button','true',true],
    'linked native trigger remains visible and usable');
  const d = frame.dialog;
  assert.ok(d && d.id && d.id===frame.trigger.controls && frame.openDialogs===1,'exactly one real linked native dialog');
  assert.deepEqual([d.tag,d.role,d.state,d.entry,d.leakedEffects,d.portal,d.focused,d.placement,d.hit],
    ['DIV','dialog','open',effects,false,true,true,true,true], 'native Popper host, linked content and keyboard focus');
  const {x,y,width:w,height:h,right,bottom}=d.box;
  assert.ok([x,y,w,h,right,bottom].every(Number.isFinite) && x>=-1 && y>=-1 &&
    right<=width+1 && bottom<=frame.viewport[1]+1 && w>100 && h>25,
  'actual native Popover placement fits: '+JSON.stringify(d.box));
  assert.ok(['top','left','bottom','right'].includes(d.side), 'native placed side');
  const t = frame.trigger.box, gap = {
    top:t.y-bottom, left:t.x-right, bottom:y-t.bottom, right:x-t.right,
  }[d.side];
  assert.ok(Math.abs(gap-(installed?9:4))<=2,'caller or default side offset stays native: '+gap);
  assert.ok(d.text && d.children===1,'existing caller descendants, no semantic decoration');
  assert.deepEqual([d.pseudo.content,d.pseudo.pointer,d.pseudo.opacity,d.animation],['""','none',0,'none'],
    'settled transparent pointer-free layer and no host animation');
  if (installed) {
    assert.deepEqual([d.inlineOpacity,d.inlineTransform],['0.91','translateY(1px)'],
      'actual caller-owned opacity and transform are untouched');
    assert.match(d.inlineTranslate,/^1px(?: 0px)?$/,'actual caller-owned independent translate is untouched');
    assert.equal(d.nativeRef,'DIV','ref receives the actual native content, not the Popper wrapper');
    assert.ok(frame.ref && Number(frame.ref.attached)===Number(frame.ref.cleaned)+1,
      'ref is attached to the same currently connected native Content');
  } else assert.equal(d.hostOpacity,'1','gallery native panel never fades');
}

export function assertPopoverEntryTrace(before, after, expectsPulse) {
  const events=after.trace.slice(before.trace.length);
  assert.equal(after.input.length,before.input.length+1,'exactly one real native trigger activation');
  assert.deepEqual(after.input.at(-1),{trusted:true,detail:0},'trusted keyboard click, not synthetic or pointer');
  if(!expectsPulse) {
    assert.deepEqual(events,[],'explicit Effects-off, reduced and forced host must have no entry');
    assert.equal(after.dialog.pseudo.duration,'0s','entry transition is genuinely disabled');
    return;
  }
  assert.deepEqual(events.map(({type})=>type),['transitionrun','transitionstart','transitionend'],
    'one complete native decorative transition, without host animation or replay: '+JSON.stringify(events));
  assert.ok(events.every(event=>event.trusted && event.name==='opacity' && event.pseudo==='::after' &&
    event.node===after.dialog.node && event.state==='open' && event.duration==='0.18s' && event.shadow!=='none'),
  'trusted finite pulse is scoped to the actual same connected native dialog pseudo');
  assert.ok(events.slice(0,2).some(event=>event.opacity>0 && event.opacity<=0.71),'actual emitted rim paint is visible during entry');
  assert.ok(Math.abs(events.at(-1).elapsed-.18)<.015 && events.at(-1).opacity===0,'actual .18s entry settles with no residual paint');
}

const call = (fn,args=[]) => '('+fn.toString()+')('+args.map(v=>JSON.stringify(v)).join(',')+')';
const observe = api => () => api.evaluate(call(popoverEntrySnapshot));
const key = async (api,name,code,native) => {
  if (api.key && name !== 'Enter') return api.key(name,code,native);
  const params = {key:name,code,windowsVirtualKeyCode:native,nativeVirtualKeyCode:native};
  // Match native button activation: Enter keyDown needs the character event.
  // Keep the existing trusted CDP path and do not attach text to keyUp.
  const text = name === 'Enter' ? {text:'\r',unmodifiedText:'\r'} : {};
  await api.send('Input.dispatchKeyEvent',{type:'keyDown',...params,...text});
  await api.send('Input.dispatchKeyEvent',{type:'keyUp',...params});
};
export { key as dispatchPopoverEntryKey };
const waitQuiet = api => api.evaluate('new Promise(resolve => { const start=performance.now();const frame=()=>performance.now()-start>=220?resolve(true):requestAnimationFrame(frame);requestAnimationFrame(frame);})');
const media = async (api,forced,reduced) => {
  if (api.setMedia) return api.setMedia(forced,reduced);
  await api.send('Emulation.setEmulatedMedia',{features:[
    {name:'forced-colors',value:forced?'active':'none'},
    {name:'prefers-reduced-motion',value:reduced?'reduce':'no-preference'},
  ]});
  await api.settle();
};

async function prepareKeyboardOpen(api, selector) {
  await api.evaluate(call(s=>{
    const trigger=document.querySelector(s);
    if(!trigger)throw Error('actual Popover trigger missing');
    trigger.scrollIntoView({block:'center',behavior:'instant'});
  },[selector]));
  await api.settle();
  await api.evaluate(call(s=>{
    const current=document.querySelector(s);
    const order=[...document.querySelectorAll('button:not([disabled]),a[href],input:not([disabled]),[tabindex]')]
      .filter(el=>el.tabIndex>=0 && el.getClientRects().length && !el.closest('[inert],[hidden]'));
    const prior=order[order.indexOf(current)-1];
    if(!prior)throw Error('no actual preceding native focus target');
    prior.focus({preventScroll:true});
  },[selector]));
  await key(api,'Tab','Tab',9);
  assert.ok((await observe(api)()).trigger.focused,'trusted sequential Tab reaches the original native trigger');
}

async function open(api, selector, width, effects, mode, installed) {
  const snapshot=observe(api);
  const before=await snapshot();
  assert.deepEqual([before.trigger.expanded,before.dialog],['false',null],'native content is actually unmounted before fresh open');
  await prepareKeyboardOpen(api,selector);
  await key(api,'Enter','Enter',13);
  await api.poll('actual native Default Popover opened '+width+'/'+mode,async()=>{
    const s=await snapshot();
    return !!(s?.dialog?.placement && s.dialog.focused);
  },api.health);
  const pulse=effects==='on'&&mode==='ordinary';
  if(pulse) await api.poll('complete native Default Popover entry '+width,async()=>{
    const s=await snapshot();
    return s?.dialog?.pseudo.opacity===0&&s.trace.slice(before.trace.length).some(event=>event.type==='transitionend');
  },api.health);
  else await waitQuiet(api);
  const after=await snapshot();
  assert.deepEqual([after.forced,after.reduced],[mode==='forced',mode==='reduced'],'actual emulated preference');
  assertPopoverEntryFrame(after,width,effects,installed);
  assertPopoverEntryTrace(before,after,pulse);
  return after;
}

function pinPopoverEscapeOrigin() {
  const watch = window.__arisePopoverEntry, dialog = watch?.linked(), trigger = watch?.trigger();
  if (!dialog?.isConnected || !trigger?.isConnected) return null;
  watch.escapeOrigin = {dialog, trigger};
  return {node:watch.identity(dialog),host:dialog.dataset.popoverEntryRefHost};
}

function readPopoverEscapeRefs() {
  const watch = window.__arisePopoverEntry, pinned = watch?.escapeOrigin;
  if (watch) delete watch.escapeOrigin;
  const original = pinned ? {
    node:watch.identity(pinned.dialog), host:pinned.dialog.dataset.popoverEntryRefHost,
    connected:pinned.dialog.isConnected, triggerSame:pinned.trigger===watch.trigger(),
    triggerFocused:pinned.trigger===document.activeElement,
  } : null;
  const callbacks = JSON.parse(document.querySelector('#popover-entry-ref')?.dataset.refHistory??'[]');
  return {original,callbacks};
}

export function assertPopoverEntryRefClose(opened, after, report) {
  const counts = state => {
    const values = [state?.ref?.attached,state?.ref?.cleaned];
    assert.ok(values.every(value=>typeof value==='string' && /^\d+$/.test(value) && Number.isSafeInteger(Number(value))),
      'native Content callback counters are present');
    return values.map(Number);
  };
  const [attached,cleaned] = counts(opened), [finalAttached,finalCleaned] = counts(after);
  const hostToken = opened.dialog?.nativeRefHost, host = Number(hostToken);
  assert.ok(Number.isSafeInteger(host) && host>0 && String(host)===hostToken &&
    Number.isSafeInteger(opened.dialog?.node) && opened.dialog.node>0 && attached>0 && attached===cleaned+1,
  'one active native Content binding and a pinned original host before Escape');
  assert.deepEqual(report?.original,{
    node:opened.dialog.node,host:hostToken,connected:false,triggerSame:true,triggerFocused:true,
  },'Escape disconnects the actual original Content and refocuses its original trigger');

  const beforeSeq = attached+cleaned, history = report?.callbacks;
  assert.ok(Array.isArray(history) && history.length<=64 &&
    history.every((row,index)=>Number.isSafeInteger(row?.seq) && row.seq>0 && (!index || row.seq===history[index-1].seq+1)),
  'native Content callback history remains contiguous and bounded');
  const [active,...events] = history.filter(row=>row.seq>=beforeSeq);
  assert.deepEqual(active && [active.seq,active.kind,active.host,active.binding,active.connected,active.state,active.expanded,active.linked],
    [beforeSeq,'attached',host,attached,true,'open','true',true],'last open callback owns the original native Content');
  assert.ok(events.length===1 || events.length===3,'Escape has only active cleanup and at most one closed same-host binding pair');
  const [first,closedAttach,closedCleanup] = events;
  assert.deepEqual([first.seq,first.kind,first.host,first.binding,first.connected,first.expanded,first.linked],
    [beforeSeq+1,'cleaned',host,attached,true,'false',true],'Escape cleans the exact active binding after native disclosure closes');
  assert.ok(first.state==='open'||first.state==='closed','original native cleanup cannot refer to an unrelated state');

  // Radix Presence may commit the same node once in its closed state before
  // removal. Accept only the observed linked closed binding and its exact
  // cleanup, never a fresh node, reopened dialog, extra pair or lost cleanup.
  if (closedAttach) {
    const fields = row => [row.seq,row.kind,row.host,row.binding,row.connected,row.state,row.expanded,row.linked];
    assert.deepEqual(fields(closedAttach),[beforeSeq+2,'attached',host,attached+1,true,'closed','false',true],
      'optional native closed render may bind only the same connected Content');
    assert.deepEqual(fields(closedCleanup),[beforeSeq+3,'cleaned',host,attached+1,true,'closed','false',true],
      'optional closed binding receives its own exact teardown');
  }
  const matched = attached + (closedAttach ? 1 : 0);
  assert.deepEqual([finalAttached,finalCleaned],[matched,matched],'every native callback generation is attached and cleaned once');
}

async function close(api, opened, installed) {
  if (installed) {
    const pin=await api.evaluate(call(pinPopoverEscapeOrigin));
    assert.deepEqual(pin,{node:opened.dialog.node,host:opened.dialog.nativeRefHost},'pin the exact live native Content before Escape');
  }
  await key(api,'Escape','Escape',27);
  await api.settle();
  const snapshot=observe(api);
  const immediately=await snapshot();
  assert.deepEqual([immediately.openDialogs,immediately.dialog],[0,null],'ordinary native Escape has no exit-retained host');
  await api.poll('native Popover Escape focus return',async()=> (await snapshot()).trigger.focused,api.health);
  const after=await snapshot();
  assert.equal(after.trace.length,opened.trace.length,'no close animation or same-open replay');
  if(installed) {
    let report;
    try {
      report=await api.evaluate(call(readPopoverEscapeRefs));
      assertPopoverEntryRefClose(opened,after,report);
    } catch(error) {
      const before=Number(opened.ref.attached)+Number(opened.ref.cleaned);
      console.error('Default installed Popover native ref sequence: '+JSON.stringify({
        before:opened.ref,after:after.ref,browserNode:opened.dialog.node,fixtureHost:opened.dialog.nativeRefHost,
        original:report?.original,callbacks:Array.isArray(report?.callbacks)?report.callbacks.filter(sample=>sample.seq>=before-7):null,
      }));
      throw error;
    }
  }
}

async function sameOpenQuiet(api, before, label) {
  await waitQuiet(api);
  const after=await observe(api)();
  assert.ok(after?.dialog?.node===before.dialog.node&&after.dialog.state==='open'&&after.dialog.pseudo.opacity===0,
    label+': original still-open on-screen host and transparent rest');
  assert.deepEqual(after.trace,before.trace,label+': no replay on the same real host');
  return after;
}

function cleanup(api) {
  return api.evaluate('window.__arisePopoverEntry?.cleanup()');
}

export async function assertGalleryDefaultPopoverEntry(api) {
  const selector=controls.gallery;
  try {
    for(const width of [1440,320]) {
      await api.viewport(width);
      await media(api,false,false);
      await api.visit('/ui/popover','!!document.querySelector('+JSON.stringify(selector)+')');
      await api.evaluate(call(observePopoverEntry,[selector]));
      const prefersOn=await api.evaluate(call(s=>document.querySelector(s)?.getAttribute('aria-pressed'),[controls.effects]));
      assert.ok(prefersOn==='true'||prefersOn==='false','real gallery Effects control');
      if(width===1440 && prefersOn==='false') await close(api,await open(api,selector,width,'off','ordinary',false),false);
      if(prefersOn==='false') await api.click(controls.effects);
      await api.poll('gallery Popover Effects on',()=>api.evaluate(call(s=>document.querySelector(s)?.getAttribute('aria-pressed')==='true',[controls.effects])));
      await close(api,await open(api,selector,width,'on','ordinary',false),false);
      const preference=width===1440?'reduced':'forced';
      await media(api,preference==='forced',preference==='reduced');
      const still=await open(api,selector,width,'on',preference,false);
      await media(api,false,false);
      await close(api,await sameOpenQuiet(api,still,'restored '+preference),false);
      await cleanup(api);
    }
  } catch(error) {
    console.log('Default gallery Popover entry diagnostic',JSON.stringify(await observe(api)().catch(()=>null)));
    throw error;
  } finally {
    await cleanup(api);
    await media(api,false,false);
    await api.viewport(1440);
  }
  console.log('PASS: real Default gallery Popover one-shot decorative rim, trusted dialog/Escape, 1440/320 and no reduced/forced restore replay');
}

export async function assertPackedDefaultPopoverEntry(api) {
  const selector=controls.packed;
  try {
    await api.evaluate(call(observePopoverEntry,[selector]));
    for(const width of [1440,320]) {
      await api.viewport(width);
      await media(api,false,false);
      const entered=await open(api,selector,width,'on','ordinary',true);
      if(width===1440) {
        const insideFocused=await api.evaluate(call(s=>document.querySelector(s)===document.activeElement,[controls.insideMode]));
        assert.ok(insideFocused,'native open autofocus lands on the actual caller control');
        await key(api,'Enter','Enter',13);
        const off=await sameOpenQuiet(api,entered,'native same-open Effects off');
        assert.equal(off.dialog.entry,'off');
        await key(api,'Enter','Enter',13);
        const restored=await sameOpenQuiet(api,off,'native same-open Effects restored');
        assert.equal(restored.dialog.entry,'on');
        await close(api,restored,true);
        await api.click(controls.outsideMode);
        await close(api,await open(api,selector,width,'off','ordinary',true),true);
        await api.click(controls.outsideMode);
      } else {
        await close(api,entered,true);
      }
      const preference=width===1440?'reduced':'forced';
      await media(api,preference==='forced',preference==='reduced');
      const still=await open(api,selector,width,'on',preference,true);
      await media(api,false,false);
      await close(api,await sameOpenQuiet(api,still,'installed restored '+preference),true);
    }
  } catch(error) {
    console.log('Default installed Popover entry diagnostic',JSON.stringify(await observe(api)().catch(()=>null)));
    throw error;
  } finally {
    await cleanup(api);
    await media(api,false,false);
    await api.viewport(1440);
  }
  console.log('PASS: packed Default Popover native linked dialog, one-shot rim, sideOffset and caller ref/style, Effects/media no replay at 1440/320');
}
