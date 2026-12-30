import assert from 'node:assert/strict';

const entry = 'arise-collapsible-enter';

// Observe genuine native Radix nodes, CSS events and trusted inputs. Never
// create a disclosure, modify its state, or synthesize an animation.
function installDisclosureObserver(cases) {
  const rows = cases.map(({ name, selector }) => {
    const trigger = document.querySelector(selector);
    const content = trigger && document.getElementById(trigger.getAttribute('aria-controls'));
    return trigger && content ? { name, selector, trigger, content, events: [], clicks: [] } : null;
  });
  if (rows.some(row => !row)) return false;
  const initial = [];
  const listeners = [];
  const animation = event => {
    const row = rows.find(sample => sample.content === event.target);
    const isInitial = event.target.getAttribute?.('data-collapsible-motion-case') === 'initial-open';
    if (!row && !isInitial) return;
    const node = event.target, style = getComputedStyle(node), rect = node.getBoundingClientRect();
    const sample = {
      type: event.type, name: event.animationName, trusted: event.isTrusted, elapsed: event.elapsedTime,
      state: node.dataset.state, gate: node.hasAttribute('data-arise-collapsible-entry-active'),
      hidden: node.hidden, height:rect.height, measured:parseFloat(style.getPropertyValue('--radix-collapsible-content-height')) || 0,
      opacity:Number(style.opacity), overflow:style.overflowY,
      active:node.getAnimations().filter(value=>value.animationName===event.animationName)
        .map(value=>({duration:value.effect?.getComputedTiming().endTime, currentTime:value.currentTime, state:value.playState})),
    };
    (row ? row.events : initial).push(sample);
  };
  for (const type of ['animationstart','animationend','animationcancel']) {
    document.addEventListener(type,animation,true);
    listeners.push(()=>document.removeEventListener(type,animation,true));
  }
  for (const row of rows) {
    const click = event => row.clicks.push({trusted:event.isTrusted,detail:event.detail});
    row.trigger.addEventListener('click',click);
    listeners.push(()=>row.trigger.removeEventListener('click',click));
  }
  window.__ariseDisclosureMotion = {rows,initial,cleanup:()=>listeners.forEach(remove=>remove())};
  return true;
}

function disclosureSnapshot() {
  const watch = window.__ariseDisclosureMotion;
  if (!watch) return null;
  const snapshot = ({ name, selector, trigger, content, events, clicks }) => {
    const style=getComputedStyle(content),rect=content.getBoundingClientRect();
    const control=trigger.getAttribute('aria-controls');
    return {
      name,selector,same:document.querySelector(selector)===trigger&&document.getElementById(control)===content,
      connected:content.isConnected, triggerTag:trigger.tagName, tag:content.tagName,type:trigger.type,
      controls:control,id:content.id,expanded:trigger.getAttribute('aria-expanded'),
      triggerState:trigger.dataset.state,state:content.dataset.state,hidden:content.hidden,
      marker:content.getAttribute('data-arise-collapsible-motion'),gate:content.hasAttribute('data-arise-collapsible-entry-active'),
      text:content.textContent?.trim(), childCount:content.childElementCount,
      width:rect.width,height:rect.height,measured:parseFloat(style.getPropertyValue('--radix-collapsible-content-height'))||0,
      overflow:style.overflowY,opacity:Number(style.opacity),animation:style.animationName,
      active:content.getAnimations().filter(value=>value.animationName==='arise-collapsible-enter')
        .map(value=>({duration:value.effect?.getComputedTiming().endTime,state:value.playState})),
      triggerFocused:document.activeElement===trigger, rootRef:trigger.parentElement?.dataset.motionRef,
      triggerRef:trigger.dataset.motionRef,contentRef:content.dataset.motionRef,
      className:content.className,inlineAnimation:content.style.animationName,inlineColor:content.style.color,
      inlinePlayState:content.style.animationPlayState,animationPlayState:style.animationPlayState,animationDuration:style.animationDuration,
      events:[...events],clicks:[...clicks],
    };
  };
  const initialTrigger=document.getElementById('collapsible-motion-initial-trigger');
  const initialContent=initialTrigger&&document.getElementById(initialTrigger.getAttribute('aria-controls'));
  return {
    reduced:matchMedia('(prefers-reduced-motion: reduce)').matches,forced:matchMedia('(forced-colors: active)').matches,
    rows:watch.rows.map(snapshot),
    initial:initialTrigger&&initialContent?snapshot({name:'initial-open',selector:'#collapsible-motion-initial-trigger',
      trigger:initialTrigger,content:initialContent,events:watch.initial,clicks:[]}):null,
    focus:document.activeElement?.id,focusVisible:document.activeElement?.matches(':focus-visible'),
    refCount:document.getElementById('collapsible-motion-ref-count')?.textContent,
    controlled:document.getElementById('collapsible-motion-state')?.textContent,
    callerPause:document.getElementById('collapsible-motion-pause')?.getAttribute('aria-pressed'),
    callerSlow:document.getElementById('collapsible-motion-slow')?.getAttribute('aria-pressed'),
  };
}

// A bounded in-page rendering observation makes a 180 ms entry testable
// without depending on the slower external polling interval or sleeping.
function activeDisclosureReceipt(name, offset) {
  return new Promise(resolve => {
    let frames=0;
    const probe=()=>{
      const row=window.__ariseDisclosureMotion?.rows.find(value=>value.name===name);
      if (!row) return resolve({active:false,reason:'native content missing'});
      const events=row.events.slice(offset);
      const animation=row.content.getAnimations().find(value=>value.animationName==='arise-collapsible-enter'&&
        (value.pending||value.playState==='running'));
      if (events.some(event=>event.type==='animationstart')&&animation&&Number(animation.currentTime)<145) {
        return resolve({active:true,time:Number(animation.currentTime),events});
      }
      if (frames++>=90||events.some(event=>event.type==='animationend'||event.type==='animationcancel')) {
        return resolve({active:false,events,reason:'entry did not remain active for actual native interruption'});
      }
      requestAnimationFrame(probe);
    };
    probe();
  });
}

const close = (a,b) => Math.abs(a-b)<=1;
const idle = row => row.gate===false&&row.animation==='none'&&row.active.length===0;
const trace = (before,after) => after.events.slice(before.events.length);

export function assertDisclosureSample(row,{open,settled=true,marker='entry',tag='DIV',packed=false}) {
  const label=row.name;
  assert.deepEqual([row.same,row.connected,row.triggerTag,row.tag,row.type,row.marker],
    [true,true,'BUTTON',tag,'button',marker],label+': persistent native disclosure hosts');
  assert.ok(row.id&&row.controls===row.id,label+': native aria-controls relation');
  const state=open?'open':'closed';
  assert.deepEqual([row.expanded,row.triggerState,row.state,row.hidden],[String(open),state,state,!open],
    label+': actual native state and hidden behavior');
  if(packed)assert.deepEqual([row.rootRef,row.triggerRef,row.contentRef],['DIV','BUTTON','DIV'],label+': actual native refs');
  if(open) {
    assert.ok(row.width>0&&row.height>0&&(row.text||row.childCount>0),label+': existing visible child content');
    if(settled){
      assert.ok(idle(row),label+': completed entry must be idle '+JSON.stringify(row));
      assert.equal(row.overflow,'visible',label+': no retained overflow clipping');
      assert.equal(row.opacity,1,label+': no retained opacity');
      if(row.measured>0)assert.ok(close(row.height,row.measured),label+': measured natural height restored');
    }
  } else {
    assert.deepEqual([row.height,row.text,row.childCount],[0,'',0],label+': no closed child DOM or delayed layout');
    assert.ok(idle(row),label+': no exit animation');
  }
}

export function assertDisclosureActivation(before,after) {
  assert.notEqual(before.expanded,after.expanded,after.name+': actual native state changed');
  assert.equal(after.clicks.length,before.clicks.length+1,after.name+': exactly one activation');
  assert.equal(after.clicks.at(-1).trusted,true,after.name+': trusted activation');
}

export function assertMeasuredEntry(before,after,completed=true) {
  const events=trace(before,after),label=after.name;
  assert.deepEqual(events.map(event=>event.type),completed?['animationstart','animationend']:['animationstart','animationcancel'],
    label+': actual entry trace '+JSON.stringify(events));
  assert.ok(events.every(event=>event.trusted&&event.name===entry),label+': trusted named CSS entry only');
  const start=events[0];
  assert.deepEqual([start.state,start.gate,start.hidden,start.overflow],['open',true,false,'hidden'],label+': actual bounded native reveal');
  assert.ok(start.measured>0&&start.height<start.measured&&start.height>=0,label+': real measured height entry '+JSON.stringify(start));
  assert.ok(start.opacity>=.849&&start.opacity<=1,label+': restrained opacity');
  assert.ok(start.active.some(animation=>Math.abs(animation.duration-180)<1),label+': finite 180ms actual animation');
  if(completed)assert.ok(Math.abs(events[1].elapsed-.18)<.015,label+': original real duration');
}

export function assertNoDisclosureReplay(before,after) {
  assert.deepEqual(after.events,before.events,after.name+': no late animation or entry replay');
  assert.ok(idle(after),after.name+': settled state cannot re-arm without a new native opening');
  assert.equal(after.expanded,before.expanded,after.name+': preference/focus restoration must not change native state');
  assert.equal(after.same,true,after.name+': same actual content host');
}

function mode(receipt,forced,reduced) {
  assert.deepEqual([receipt.forced,receipt.reduced],[forced,reduced],'actual emulated display preferences');
}

function watchDisclosure(evaluate,cases) {
  const snapshot=()=>evaluate('('+disclosureSnapshot.toString()+')()');
  const get=async name=>{
    const state=await snapshot(),row=state?.rows.find(value=>value.name===name);
    assert.ok(row,name+': actual native disclosure observation');return row;
  };
  return {
    install:()=>evaluate('('+installDisclosureObserver.toString()+')('+JSON.stringify(cases)+')'),
    snapshot,get,
    active:(name,offset)=>evaluate('('+activeDisclosureReceipt.toString()+')('+JSON.stringify(name)+','+offset+')'),
    cleanup:()=>evaluate('(()=>{window.__ariseDisclosureMotion?.cleanup();delete window.__ariseDisclosureMotion;})()'),
  };
}

async function normalOpen({watch,name,click,poll,packed=false,health}) {
  const before=await watch.get(name);
  assertDisclosureSample(before,{open:false,packed});
  await click(before.selector);
  const after=await poll('actual completed Collapsible entry '+name,async()=>{
    const row=await watch.get(name);
    return row.expanded==='true'&&trace(before,row).some(event=>event.type==='animationend')&&idle(row)?row:null;
  },health);
  assertDisclosureSample(after,{open:true,packed});
  assertDisclosureActivation(before,after);
  assertMeasuredEntry(before,after);
  return after;
}

async function closeNow({watch,name,click,settle,packed=false}) {
  const before=await watch.get(name);
  await click(before.selector);
  await settle();
  const after=await watch.get(name);
  assertDisclosureSample(after,{open:false,packed});
  assertDisclosureActivation(before,after);
  assert.equal(after.triggerFocused,true,name+': native trigger focus on close');
  assert.deepEqual(trace(before,after),[],name+': native close never starts an exit animation');
  return after;
}

async function openStatic({watch,name,click,settle,packed=false}) {
  const before=await watch.get(name);
  assertDisclosureSample(before,{open:false,packed});
  await click(before.selector);
  await settle();
  const after=await watch.get(name);
  assertDisclosureSample(after,{open:true,packed});
  assertDisclosureActivation(before,after);
  assert.deepEqual(trace(before,after),[],name+': static native opening must not animate');
  return after;
}

async function startEntry({watch,name,click,packed=false}) {
  const before=await watch.get(name);
  assertDisclosureSample(before,{open:false,packed});
  await click(before.selector);
  const receipt=await watch.active(name,before.events.length);
  assert.equal(receipt.active,true,name+': genuine in-flight entry '+JSON.stringify(receipt));
  return before;
}

async function interrupted({watch,name,before,poll,open,packed=false,health}) {
  const after=await poll('actual cancelled Collapsible entry '+name,async()=>{
    const row=await watch.get(name);
    return row.expanded===String(open)&&trace(before,row).some(event=>event.type==='animationcancel')&&idle(row)?row:null;
  },health);
  assertDisclosureSample(after,{open,packed});
  assertMeasuredEntry(before,after,false);
  return after;
}

export async function assertGalleryCollapsibleMotion({ evaluate,click,poll,settle,setMedia,visit,families }) {
  const cases=families.map(name=>({name,selector:'[data-showcase-family="'+name+'"] button[aria-controls]'}));
  const watch=watchDisclosure(evaluate,cases);
  const shared={watch,click,poll,settle};
  try {
    await setMedia(false,false);
    await visit('/ui/collapsible','document.querySelectorAll("main [data-showcase-family] button[aria-controls]").length === '+families.length);
    assert.equal(await watch.install(),true,'all actual gallery native disclosure hosts');
    const initial=await watch.snapshot();
    mode(initial,false,false);
    assert.deepEqual(initial.rows.map(row=>row.name),families);
    for(const row of initial.rows)assertDisclosureSample(row,{open:false});
    await normalOpen({...shared,name:'default'});
    await closeNow({...shared,name:'default'});
    const opening=await startEntry({...shared,name:'angular-corner'});
    await click(opening.selector);
    await settle();
    const immediate=await watch.get('angular-corner');
    assertDisclosureSample(immediate,{open:false});
    const cancelled=await interrupted({...shared,name:'angular-corner',before:opening,open:false});
    assert.equal(cancelled.clicks.length,opening.clicks.length+2,'actual rapid open and immediate close');
    assert.ok(cancelled.clicks.slice(opening.clicks.length).every(event=>event.trusted),'trusted rapid native toggles');
    await normalOpen({...shared,name:'angular-corner'});
    await closeNow({...shared,name:'angular-corner'});
    const preferenceOpening=await startEntry({...shared,name:'default'});
    await setMedia(false,true);
    const stopped=await interrupted({...shared,name:'default',before:preferenceOpening,open:true});
    await setMedia(false,false);
    await settle();
    assertNoDisclosureReplay(stopped,await watch.get('default'));
    await closeNow({...shared,name:'default'});
    for(const [forced,reduced] of [[false,true],[true,false]]){
      await setMedia(forced,reduced);
      mode(await watch.snapshot(),forced,reduced);
      const opened=await openStatic({...shared,name:'default'});
      await setMedia(false,false);
      await settle();
      assertNoDisclosureReplay(opened,await watch.get('default'));
      await closeNow({...shared,name:'default'});
    }
  } finally {
    try {await watch.cleanup();} finally {await setMedia(false,false);}
  }
}

export async function assertPackedCollapsibleMotion({ send,evaluate,click,key,poll,settle,health }) {
  const names=['normal','class','inline','slot','force'];
  const cases=names.map(name=>({name,selector:name==='normal'?'#collapsible-motion-trigger':'#collapsible-motion-'+name+'-trigger'}));
  const watch=watchDisclosure(evaluate,cases);
  const media=async(forced,reduced)=>{
    await send('Emulation.setEmulatedMedia',{features:[
      {name:'forced-colors',value:forced?'active':'none'},
      {name:'prefers-reduced-motion',value:reduced?'reduce':'no-preference'},
    ]});
    await settle();
  };
  const shared={watch,click,poll,settle,health,packed:true,name:'normal'};
  try {
    await media(false,false);
    await poll('actual packed native disclosure controls',watch.install,health);
    const initial=await poll('actual packed native disclosure object and callback refs attached',async()=>{
      const state=await watch.snapshot(),row=state?.rows.find(value=>value.name==='normal');
      return state?.refCount==='1:0'&&row?.rootRef==='DIV'&&row.triggerRef==='BUTTON'&&row.contentRef==='DIV'?state:null;
    },health);
    mode(initial,false,false);
    assertDisclosureSample(initial.rows[0],{open:false,packed:true});
    assert.equal(initial.controlled,'false:0','initial actual controlled state');
    assert.equal(initial.refCount,'1:0','native content callback ref attached exactly once');
    const slot=initial.rows.find(row=>row.name==='slot'),force=initial.rows.find(row=>row.name==='force');
    assert.deepEqual([slot.tag,slot.contentRef,slot.marker,slot.gate,slot.expanded,slot.text,slot.inlineColor],
      ['SECTION','SECTION',null,false,'true','Caller section remains','rebeccapurple'],'actual caller-owned SECTION remains distinct');
    assert.deepEqual([force.tag,force.contentRef,force.marker,force.gate,force.expanded,force.state,force.hidden,force.text],
      ['DIV','DIV',null,false,'false','closed',false,'Force-mounted content remains caller owned'],'actual forceMount ownership unchanged');
    assert.equal(slot.active.length+force.active.length,0,'caller content has no Arise entry');

    await normalOpen(shared);
    assert.equal((await watch.snapshot()).controlled,'true:1','native controlled open callback');
    await closeNow(shared);
    assert.equal((await watch.snapshot()).controlled,'false:2','native controlled close callback');
    await key('Tab','Tab',9);
    assert.equal((await watch.snapshot()).focus,'collapsible-motion-after','closed child not tabbable from actual native trigger');

    const focusedOpening=await startEntry(shared);
    await key('Tab','Tab',9);
    const focused=await interrupted({...shared,before:focusedOpening,open:true});
    const focus=await watch.snapshot();
    assert.deepEqual([focus.focus,focus.focusVisible],['collapsible-motion-child',true],'trusted Tab reveals currently focused native child');
    await key('Tab','Tab',9);
    await settle();
    assert.equal((await watch.snapshot()).focus,'collapsible-motion-after','trusted Tab leaves actual open content');
    assertNoDisclosureReplay(focused,await watch.get('normal'));
    await closeNow(shared);

    for(const [forced,reduced] of [[false,true],[true,false]]){
      const opening=await startEntry(shared);
      await media(forced,reduced);
      const stopped=await interrupted({...shared,before:opening,open:true});
      mode(await watch.snapshot(),forced,reduced);
      await media(false,false);
      await settle();
      assertNoDisclosureReplay(stopped,await watch.get('normal'));
      await closeNow(shared);
      await media(forced,reduced);
      const stat=await openStatic(shared);
      await media(false,false);
      await settle();
      assertNoDisclosureReplay(stat,await watch.get('normal'));
      await closeNow(shared);
    }

    const rapid=await startEntry(shared);
    await click(rapid.selector);
    await settle();
    assertDisclosureSample(await watch.get('normal'),{open:false,packed:true});
    const cancelled=await interrupted({...shared,before:rapid,open:false});
    assert.equal(cancelled.clicks.length,rapid.clicks.length+2,'trusted rapid native close during entry');
    assert.ok(cancelled.clicks.slice(rapid.clicks.length).every(event=>event.trusted),'real native rapid toggles');
    await normalOpen(shared);
    await closeNow(shared);

    // Real caller React updates can change animation ownership while a CSS
    // animation is already active. Pausing need not emit an end/cancel until
    // the library consumes its marker; verify the override and same-open restore.
    for(const owner of ['pause','slow']){
      const opening=await startEntry(shared);
      const control='#collapsible-motion-'+owner;
      await click(control);
      const stopped=await interrupted({...shared,before:opening,open:true});
      const receipt=await watch.snapshot();
      assert.equal(owner==='pause'?receipt.callerPause:receipt.callerSlow,'true','actual caller owner toggle applied');
      assert.equal(stopped.clicks.length,opening.clicks.length+1,'caller styling must not activate native disclosure again');
      if(owner==='pause')assert.deepEqual([stopped.inlinePlayState,stopped.animationPlayState],['paused','paused'],'actual caller inline pause retained');
      else {
        assert.ok(stopped.className.split(/\s+/).includes('fixture-caller-slow'),'actual caller timing class retained');
        assert.equal(stopped.animationDuration,'2s','actual caller class timing retained');
      }
      await click(control);
      await settle();
      const restored=await watch.snapshot(),row=restored.rows.find(value=>value.name==='normal');
      assert.equal(owner==='pause'?restored.callerPause:restored.callerSlow,'false','actual caller owner toggle restored');
      if(owner==='pause')assert.deepEqual([row.inlinePlayState,row.animationPlayState],['','running'],'caller play state restored');
      else {
        assert.ok(!row.className.split(/\s+/).includes('fixture-caller-slow'),'caller timing class removed');
        assert.equal(row.animationDuration,'0s','no entry duration restarted from restored caller class');
      }
      assertNoDisclosureReplay(stopped,row);
      await closeNow(shared);
    }

    for(const name of ['class','inline']){
      const caller=await openStatic({...shared,name,packed:false});
      if(name==='class')assert.ok(caller.className.split(/\s+/).includes('animate-none'),'caller class override retained');
      else assert.deepEqual([caller.inlineAnimation,caller.inlineColor],['none','rebeccapurple'],'caller inline override retained');
      await closeNow({...shared,name,packed:false});
    }

    await click('#collapsible-motion-mount-open');
    const mountedOpen=await poll('actual new initially-open native content',async()=>{
      const state=await watch.snapshot();
      return state.initial?.expanded==='true'?state.initial:null;
    },health);
    assertDisclosureSample(mountedOpen,{open:true});
    await media(false,true);
    await media(false,false);
    await settle();
    const initialRestored=(await watch.snapshot()).initial;
    assert.deepEqual(initialRestored.events,[],'initially-open native mount must not start or replay an entry');
    assertNoDisclosureReplay(mountedOpen,initialRestored);

    await startEntry(shared);
    await click('#collapsible-motion-mount');
    await settle();
    const removed=await watch.get('normal');
    assert.deepEqual([removed.connected,removed.gate,(await watch.snapshot()).refCount],[false,false,'1:1'],
      'native unmount removed the gate and invoked caller React 19 cleanup once');
  } finally {
    try {await watch.cleanup();} finally {await media(false,false);}
  }
}
