import assert from 'node:assert/strict';
import { assertBrowserOutline } from './outline-pixel-contract.mjs';

const nativeOrigin='button[aria-label="Effects"]';
const galleryRoot=family=>'main [data-showcase-family="'+family+'"] [data-type][data-size][data-orientation="vertical"]';
const angular={name:'Angular',version:'angular-corner',prefix:'angular',cuts:[8,8,8,8],stroke:2,offset:-7,
  galleryOrigin:'main '+nativeOrigin};
// Padding precedes Quantum Gate in the real Accordion gallery tab order.
const quantum={name:'Quantum Gate',version:'quantum-gate',prefix:'quantum',cuts:[12,0,12,0],stroke:1,offset:-9,
  galleryOrigin:'main [data-showcase-family="padding"] [data-showcase-preview] [data-orientation="vertical"] > [data-state]:last-child > h3 > button'};
const indicator=prefix=>'[data-'+prefix+'-accordion-indicator]';

function captureAccordion(rootSelector,marker) {
  const root=document.querySelector(rootSelector);
  if (!root) return null;
  const active=document.activeElement;
  const items=[...root.querySelectorAll(':scope > [data-state]')].map(item=>{
    const header=item.querySelector(':scope > h3'),btn=header?.querySelector(':scope > button');
    const panel=btn && document.getElementById(btn.getAttribute('aria-controls'));
    const deco=btn && [...btn.querySelectorAll(marker)];
    const frame=getComputedStyle(item),ring=getComputedStyle(item,'::after');
    const focus=btn && getComputedStyle(btn),bound=item.getBoundingClientRect();
    return {
      tag:item.tagName, header:header?.tagName, buttons:header?.querySelectorAll('button').length,
      button:btn?.tagName,type:btn?.type,expanded:btn?.getAttribute('aria-expanded'),state:item.dataset.state,
      id:btn?.id,controls:btn?.getAttribute('aria-controls'),
      panel:panel && [panel.tagName,panel.getAttribute('role'),panel.getAttribute('aria-labelledby'),item.contains(panel),panel.hidden,panel.getClientRects().length>0],
      marker:deco?.map(svg=>[svg.tagName.toLowerCase(),svg.getAttribute('aria-hidden'),svg.getAttribute('focusable')]),
      focused:active===btn,focusVisible:btn?.matches(':focus-visible'),
      focus:focus && [focus.outlineStyle,parseFloat(focus.outlineWidth),parseFloat(focus.outlineOffset),focus.outlineColor],
      frame:item.classList.contains('cyber-shape-frame-after'),cuts:['tl','tr','br','bl'].map(side=>frame.getPropertyValue('--cyber-cut-'+side).trim()),
      size:frame.getPropertyValue('--cyber-border-width').trim(),ring:[ring.content,ring.backgroundColor],
      box:[bound.left,bound.right,bound.width,bound.height],
      refs:[item.dataset.accordionRef,btn?.dataset.accordionRef,panel?.dataset.accordionRef],
    };
  });
  return {items,client:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth,
    width:innerWidth,documentFocused:document.hasFocus(),forced:matchMedia('(forced-colors: active)').matches};
}

function assertAccordionState(s,width,open=-1,focused=-1,{forced=false,systemFocus,refs=false,family=angular}={}) {
  assert.ok(s,'actual public Accordion missing');
  assert.equal(s.width,width);
  assert.equal(s.forced,forced);
  assert.ok(s.client>0 && s.scroll<=s.client+1,'actual Accordion page must not overflow');
  assert.equal(s.items.length,2);
  const ids=new Set();
  for(const [i,item] of s.items.entries()){
    const on=i===open,expectFocus=i===focused;
    assert.deepEqual([item.tag,item.header,item.buttons,item.button,item.type],['DIV','H3',1,'BUTTON','button']);
    assert.ok(item.id && item.controls && item.id!==item.controls,'actual native linked IDs required');
    assert.equal(ids.has(item.id)||ids.has(item.controls),false,'each native pair owns unique IDs');
    ids.add(item.id);ids.add(item.controls);
    assert.deepEqual([item.expanded,item.state],[String(on),on?'open':'closed']);
    assert.deepEqual(item.panel,['DIV','region',item.id,true,!on,on], 'native panel is owned, labelled and only open when requested');
    assert.deepEqual(item.marker,[['svg','true','false']],'one decorative native Chevron, not a focusable control');
    assert.deepEqual([item.frame,item.size,item.cuts],[true,family.stroke+'px',family.cuts.map(n=>n+'px')]);
    assert.ok(item.ring[0] !== 'none' && item.ring[0] !== 'normal' && !['transparent','rgba(0, 0, 0, 0)'].includes(item.ring[1]),
      'existing cut ring has actual paint');
    assert.ok(item.box[0]>=-1&&item.box[1]<=s.client+1&&item.box[2]>16&&item.box[3]>16,'visible cut item fits viewport');
    if(refs) assert.deepEqual(item.refs,['DIV','BUTTON','DIV'],'real caller refs on ordinary native hosts');
    assert.equal(item.focused,expectFocus);
    if(expectFocus){
      assert.equal(s.documentFocused,true);assert.equal(item.focusVisible,true);
      assert.ok(item.focus[0]!=='none'&&item.focus[1]===2&&item.focus[2]===family.offset,
        'actual 2px focus stays inside the clipped host');
      assert.ok(item.focus[3]&&!['transparent','rgba(0, 0, 0, 0)'].includes(item.focus[3]));
      if(forced)assert.equal(item.focus[3],systemFocus,'actual forced Highlight system ink');
    }
  }
}

function isAccordionFocusPaintReady(s,index,systemFocus,family) {
  const item=s?.items[index];
  const [style,width,offset,color]=item?.focus??[];
  return Boolean(s?.documentFocused&&item?.focused&&item.focusVisible&&style&&style!=='none'&&
    width===2&&offset===family.offset&&color&&!['transparent','rgba(0, 0, 0, 0)'].includes(color)&&
    (systemFocus===undefined||color===systemFocus));
}

export function assertAngularAccordionState(s,width,open,focused,scope) {
  assertAccordionState(s,width,open,focused,{...scope,family:angular});
}
export function assertQuantumAccordionState(s,width,open,focused,scope) {
  assertAccordionState(s,width,open,focused,{...scope,family:quantum});
}
export function isAngularAccordionFocusPaintReady(s,index,systemFocus) {
  return isAccordionFocusPaintReady(s,index,systemFocus,angular);
}
export function isQuantumAccordionFocusPaintReady(s,index,systemFocus) {
  return isAccordionFocusPaintReady(s,index,systemFocus,quantum);
}

function beginNativeTrace(rootSelector,originSelector) {
  const root=document.querySelector(rootSelector),origin=document.querySelector(originSelector);
  if(!root||!origin)throw Error('Accordion root or real keyboard origin missing');
  const events=[], types=['keydown','click'];
  const capture=event=>{
    if(event.target!==origin&&!root.contains(event.target))return;
    events.push({type:event.type,key:event instanceof KeyboardEvent ? event.key:null,id:event.target.id,
      origin:event.target===origin,trusted:event.isTrusted,detail:event.type==='click'?event.detail:null});
  };
  for(const event of types)document.addEventListener(event,capture,true);
  const items=()=>[...root.querySelectorAll(':scope > [data-state]')];
  const hosts=()=>items().flatMap(item=>{
    const header=item.querySelector(':scope > h3'),button=header?.querySelector(':scope > button');
    return [item,header,button,button&&document.getElementById(button.getAttribute('aria-controls'))];
  });
  const original=hosts();
  window.__ariseAngularAccordionTrace={events,unchanged(){const current=hosts();
    return original.length===current.length&&original.every((host,index)=>host===null||host===current[index]);},
    dispose(){for(const event of types)document.removeEventListener(event,capture,true);}};
  origin.focus();
  return document.activeElement===origin && document.hasFocus();
}

function finishNativeTrace() {
  const trace=window.__ariseAngularAccordionTrace;
  trace?.dispose(); delete window.__ariseAngularAccordionTrace;
  return {events:trace?.events??[],sameHosts:trace?.unchanged()??false};
}

const keys={Tab:[9,'Tab'],ArrowDown:[40,'ArrowDown'],' ':[32,'Space']};
async function nativeKey(send,key) {
  const [number,code]=keys[key];const data={key,code,windowsVirtualKeyCode:number,nativeVirtualKeyCode:number};
  const text=key===' '?{text:' ',unmodifiedText:' '}:{};
  await send('Input.dispatchKeyEvent',{type:'keyDown',...data,...text});
  await send('Input.dispatchKeyEvent',{type:'keyUp',...data});
}

function slotState(prefix,marker) {
  const item=document.getElementById(prefix+'-accordion-slot-item');
  const trigger=document.querySelector('[data-'+prefix+'-accordion-slot-trigger]');
  const panel=trigger&&document.getElementById(trigger.getAttribute('aria-controls'));
  return item&&trigger && {
    tag:item.tagName,owns:item.contains(trigger)&&(!panel||item.contains(panel)),marker:item.querySelectorAll(marker).length,
    trigger:[trigger.tagName,trigger.type,trigger.getAttribute('aria-expanded'),trigger.dataset.accordionRef,trigger.dataset.accordionChildRef,
      trigger.parentElement.tagName,trigger.classList.contains('caller-'+prefix+'-disclosure'),trigger.style.marginInlineStart,trigger.getAttribute('aria-label')],
    panel:panel && [panel.tagName,panel.getAttribute('role'),panel.getAttribute('aria-labelledby'),panel.hidden,panel.getClientRects().length>0,panel.dataset.accordionRef],
    active:document.activeElement===trigger,id:trigger.id,documentFocus:document.hasFocus(),
    nested:trigger.querySelector('button')!==null,raw:item.classList.contains('cyber-shape-frame-after'),
  };
}

function rawQuantumState() {
  const trigger=document.querySelector('#quantum-accordion-raw-root [data-quantum-raw-trigger]');
  const panel=trigger&&document.getElementById(trigger.getAttribute('aria-controls'));
  return trigger&&panel&&{
    trigger:[trigger.tagName,trigger.type,trigger.getAttribute('aria-expanded'),trigger.dataset.accordionRef,
      trigger.querySelector('i')?.textContent,trigger.querySelectorAll('[data-quantum-accordion-indicator]').length],
    panel:[panel.tagName,panel.getAttribute('role'),panel.getAttribute('aria-labelledby'),panel.dataset.accordionRef,
      panel.firstElementChild?.tagName,panel.firstElementChild?.textContent],
    id:trigger.id,
  };
}

export async function assertNativeAccordionFamilies({send,evaluate,poll,settle,viewport,setMedia,visit,health=()=>{}}) {
  const gallery=typeof visit==='function';
  const cases=[angular,quantum].map(family=>{
    const {name,version,prefix}=family;
    const root=gallery?galleryRoot(version):'#'+prefix+'-accordion-consumer';
    const origin=gallery?family.galleryOrigin:'#'+prefix+'-accordion-native-before';
    return {family,name,prefix,root,origin,target:root+' > .cyber-shape-frame-after'};
  });
  const call=(f,...args)=>evaluate('('+f.toString()+')('+args.map(v=>JSON.stringify(v)).join(',')+')');
  const read=({root,prefix})=>call(captureAccordion,root,indicator(prefix));
  const readSlot=({prefix})=>call(slotState,prefix,indicator(prefix));
  const spin=(entry,label,when)=>poll(entry.name+' '+label,async()=>{
    const s=await read(entry);return s&&when(s)?s:null;
  },health);
  // transition-all interpolates the native outline width/offset after trusted focus.
  // Sample the same actual focused endpoint and keep the strict ink check.
  const focusPaint=async(entry,label,index,systemFocus)=>{
    let last;
    try {
      return await spin(entry,label,s=>{
        const item=s.items[index];
        last={focused:item?.focused,focusVisible:item?.focusVisible,ink:item?.focus,documentFocused:s.documentFocused};
        return isAccordionFocusPaintReady(s,index,systemFocus,entry.family);
      });
    } catch(error) {
      throw new Error(entry.name+' '+label+' did not settle: '+JSON.stringify(last),{cause:error});
    }
  };
  const media=setMedia??(async(forced,reduced)=>{
    await send('Emulation.setEmulatedMedia',{features:[{name:'forced-colors',value:forced?'active':'none'},{name:'prefers-reduced-motion',value:reduced?'reduce':'no-preference'}]});
    await settle();
  });
  const key=name=>nativeKey(send,name);
  try {
    await viewport(1440);await media(false,false);
    if(gallery){
      const readiness=cases.flatMap(({target,origin})=>[target,origin]);
      await visit('/ui/accordion',JSON.stringify(readiness)+'.every(selector=>Boolean(document.querySelector(selector)))');
    }
    // Share one real page and each viewport/media setup across the distinct
    // families. Every physical perimeter, native key trace and focus oracle
    // still runs independently for each family at both widths.
    for(const width of [1440,320]){
      if(width===320)await viewport(width);
      for(const entry of cases){
        const {root,origin,target,family}=entry,scope={refs:!gallery,family};
        await call(selector=>document.querySelector(selector)?.focus(),origin);
        const initial=await spin(entry,'actual native Accordion at '+width,s=>s.items.length===2&&s.items.every(v=>v.button==='BUTTON'&&v.panel&&v.marker?.length===1));
        assertAccordionState(initial,width,-1,-1,scope);
        await assertBrowserOutline(send,evaluate,{selector:target,cuts:family.cuts,stroke:family.stroke,pseudo:'::after'});
        assert.equal(await call(beginNativeTrace,root,origin),true,'trusted Tab from the actual origin');
        await key('Tab');
        const first=await focusPaint(entry,'first native disclosure focus',0);
        assertAccordionState(first,width,-1,0,scope);
        await key(' ');
        const openFirst=await spin(entry,'first native disclosure open',s=>s.items[0].expanded==='true'&&s.items[0].panel?.[4]===false);
        assertAccordionState(openFirst,width,0,0,scope);
        await key('ArrowDown');
        const second=await focusPaint(entry,'ArrowDown moves actual focus without selection',1);
        assertAccordionState(second,width,0,1,scope);
        await key(' ');
        const openSecond=await spin(entry,'native single disclosure switches panel',s=>s.items[1].expanded==='true'&&s.items[0].panel?.[4]===true);
        assertAccordionState(openSecond,width,1,1,scope);
        await key(' ');
        const reset=await spin(entry,'native collapsible disclosure closes',s=>s.items.every(v=>v.expanded==='false'&&v.panel?.[4]===true));
        assertAccordionState(reset,width,-1,1,scope);
        const trace=await call(finishNativeTrace);
        assert.equal(trace.sameHosts,true,'original native item, header, trigger and panel hosts stay connected');
        assert.deepEqual(trace.events.map(({type,key,id,origin,trusted,detail})=>[type,key,origin?null:id,origin,trusted,detail]),[
          ['keydown','Tab',null,true,true,null],
          ['keydown',' ',first.items[0].id,false,true,null],['click',null,first.items[0].id,false,true,0],
          ['keydown','ArrowDown',first.items[0].id,false,true,null],
          ['keydown',' ',second.items[1].id,false,true,null],['click',null,second.items[1].id,false,true,0],
          ['keydown',' ',second.items[1].id,false,true,null],['click',null,second.items[1].id,false,true,0],
        ],'trusted Tab, arrow and actual native Space activation receipts');
      }
    }
    await media(true,true);
    const highlight=await evaluate('(()=>{const node=document.createElement("span");node.style.color="Highlight";document.body.append(node);const value=getComputedStyle(node).color;node.remove();return value})()');
    for(const entry of cases){
      const {root,origin,family}=entry;
      assert.equal(await call(beginNativeTrace,root,origin),true);
      await key('Tab');
      const focused=await focusPaint(entry,'actual forced-color disclosure focus',0,highlight);
      assertAccordionState(focused,320,-1,0,{forced:true,systemFocus:highlight,refs:!gallery,family});
      const trace=await call(finishNativeTrace);
      assert.equal(trace.sameHosts,true,'original forced native hosts stay connected');
      assert.deepEqual(trace.events.map(({type,key,origin,trusted,detail})=>[type,key,origin,trusted,detail]),
        [['keydown','Tab',true,true,null]],'actual forced-color Tab was trusted');
    }

    if(!gallery){
      await media(false,false);
      for(const entry of cases){
        const {prefix,name}=entry;
        const beforeSlot=await poll('actual native caller-owned '+name+' Accordion Slot refs',async()=>{
          const s=await readSlot(entry);return s?.trigger[3]==='BUTTON'&&s?.trigger[4]==='BUTTON'?s:null;
        },health);
        assert.deepEqual([beforeSlot.tag,beforeSlot.owns,beforeSlot.marker,beforeSlot.nested,beforeSlot.raw],['ARTICLE',true,0,false,false]);
        assert.deepEqual(beforeSlot.trigger,['BUTTON','button','false','BUTTON','BUTTON','H3',true,'2px','Caller disclosure']);
        assert.equal(beforeSlot.panel,null,'closed caller-owned Radix content is not mounted');
        assert.equal(await call(beginNativeTrace,'#'+prefix+'-accordion-slot-root','#'+prefix+'-accordion-slot-before'),true);
        await key('Tab');
        await poll('real '+name+' caller Button focus from trusted Tab',async()=>{const s=await readSlot(entry);return s?.active&&s.documentFocus?s:null;},health);
        await key(' ');
        const slotOpen=await poll('real '+name+' caller Button Space opens the caller Section',async()=>{
          const s=await readSlot(entry);return s?.trigger[2]==='true'&&s?.panel?.[3]===false&&s.panel[5]==='SECTION'?s:null;
        },health);
        assert.deepEqual(slotOpen.panel,['SECTION','region',slotOpen.id,false,true,'SECTION']);
        const trace=await call(finishNativeTrace);
        assert.equal(trace.sameHosts,true,'the actual caller-owned button/heading stays mounted');
        assert.deepEqual(trace.events.map(({type,key,origin,trusted,detail})=>[type,key,origin,trusted,detail]),
          [['keydown','Tab',true,true,null],['keydown',' ',false,true,null],['click',null,false,true,0]]);
      }
      const raw=await poll('actual installed Quantum caller raw hosts',async()=>{
        const s=await call(rawQuantumState);
        return s?.trigger[3]==='BUTTON'&&s?.panel[3]==='DIV'?s:null;
      },health);
      assert.deepEqual(raw.trigger,['BUTTON','button','true','BUTTON','Caller raw trigger',0]);
      assert.ok(raw.id);assert.deepEqual(raw.panel,['DIV','region',raw.id,'DIV','P','Caller raw panel']);
    }
  } finally {
    await call(finishNativeTrace);
    await viewport(1440);await media(false,false);
  }
}
