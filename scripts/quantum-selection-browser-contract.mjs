import assert from 'node:assert/strict';
import { relativePixelContrast } from './outline-pixel-contract.mjs';

// Runs in the actual packed fixture's Chrome document; there is no synthetic
// control or color swatch substituted for the original button/indicator.
export function quantumIrisSnapshot(id) {
  const el=document.getElementById(id),active=document.activeElement;
  const forced=matchMedia('(forced-colors: active)').matches;
  const activeElement=active?{id:active.id||null,tag:active.tagName,role:active.getAttribute('role'),
    state:active.getAttribute('data-state'),checked:active.getAttribute('aria-checked'),selected:active.getAttribute('aria-selected'),
    tabIndex:active.tabIndex,focusVisible:active.matches(':focus-visible')}:null;
  if(!el)return {id,missing:true,forced,activeElement};
  const style=getComputedStyle(el), indicator=el.querySelector('svg');
  const glyph=indicator?.querySelector('path,polyline,line');
  const canvas=document.createElement('canvas');canvas.width=canvas.height=1;
  const ctx=canvas.getContext('2d');
  const rgba=value=>{
    if(!value||!CSS.supports('color',value))return null;
    ctx.clearRect(0,0,1,1);ctx.fillStyle=value;ctx.fillRect(0,0,1,1);
    return [...ctx.getImageData(0,0,1,1).data];
  };
  let highlight=null;
  if(forced){
    const probe=document.createElement('span');probe.style.cssText='color:Highlight;forced-color-adjust:none';
    document.body.append(probe);highlight=rgba(getComputedStyle(probe).color);probe.remove();
  }
  return {id,activeElement,tag:el.tagName,type:el.type,ref:el.dataset.nativeRef,role:el.getAttribute('role'),state:el.dataset.state,
    checked:el.getAttribute('aria-checked'),selected:el.getAttribute('aria-selected'),
    focused:document.activeElement===el,focusVisible:el.matches(':focus-visible'),hover:el.matches(':hover'),active:el.matches(':active'),
    background:rgba(style.backgroundColor),ink:rgba(style.color),
    fillToken:rgba(style.getPropertyValue('--qg-iris-1').trim()),inkToken:rgba(style.getPropertyValue('--qg-iris-1-foreground').trim()),
    opacity:style.opacity,indicator:indicator?{stroke:rgba(getComputedStyle(glyph||indicator).stroke),opacity:getComputedStyle(indicator).opacity,
      strokeOpacity:getComputedStyle(glyph||indicator).strokeOpacity}:null,
    forced,forcedAdjust:style.forcedColorAdjust,highlight,outline:{style:style.outlineStyle,width:style.outlineWidth,color:rgba(style.outlineColor)}};
}

export function assertQuantumIrisPaint(state,role,expected={}) {
  assert.ok(state,'missing actual Quantum '+role);
  assert.equal(state.tag,'BUTTON');assert.equal(state.type,'button');assert.equal(state.ref,'BUTTON','native forwarded ref');
  assert.equal(state.role,role);assert.equal(state.forced,false);assert.equal(state.opacity,'1');
  assert.equal(state.state,role==='checkbox'?'checked':'active');
  assert.equal(role==='checkbox'?state.checked:state.selected,'true');
  for(const [name,value] of Object.entries(expected))assert.equal(state[name],value,name+' for '+role+': '+focusDiagnostic(state));
  for(const paint of [state.fillToken,state.inkToken,state.background,state.ink])assert.ok(paint?.length===4&&paint[3]===255,'opaque selected paint');
  assert.deepEqual(state.background,state.fillToken,'actual selected iris surface');
  assert.deepEqual(state.ink,state.inkToken,'actual selected paired text paint');
  const pixels=role==='checkbox'?state.indicator?.stroke:state.ink;
  if(role==='checkbox'){
    assert.deepEqual(pixels,state.inkToken,'actual checkmark stroke inherits paired ink');
    assert.equal(state.indicator.opacity,'1');assert.equal(state.indicator.strokeOpacity,'1');
  }
  const minimum=role==='checkbox'?3:4.5;
  const ratio=relativePixelContrast(pixels.slice(0,3),state.background.slice(0,3));
  assert.ok(ratio>=minimum,role+' selected paint contrast '+ratio.toFixed(2)+':1 < '+minimum);
  return ratio;
}

// Keep a timeout diagnostic small and specific to native focus state. Never
// print user text or use programmatic focus to repair a failed witness.
function focusDiagnostic(state) {
  return JSON.stringify({id:state?.id,missing:state?.missing,tag:state?.tag,role:state?.role,ref:state?.ref,
    checked:state?.checked,selected:state?.selected,state:state?.state,forced:state?.forced,
    focused:state?.focused,focusVisible:state?.focusVisible,activeElement:state?.activeElement,
    forcedAdjust:state?.forcedAdjust,outline:state?.outline,highlight:state?.highlight}).slice(0,1200);
}

export function assertQuantumNativeFocus(state,id,expected) {
  const evidence=id+': '+focusDiagnostic(state);
  assert.ok(state&&!state.missing,'actual native Quantum host missing: '+evidence);
  assert.equal(state.id,id,evidence);assert.equal(state.tag,'BUTTON',evidence);assert.equal(state.type,'button',evidence);
  assert.equal(state.role,expected.role,evidence);assert.equal(state.forced,expected.forced,evidence);
  assert.equal(state.focused,true,evidence);assert.equal(state.activeElement?.id,id,evidence);
  assert.equal(state.activeElement?.tag,'BUTTON',evidence);assert.equal(state.activeElement?.role,expected.role,evidence);
  if(expected.role!==null)assert.equal(state.ref,'BUTTON',evidence);
  for(const attr of ['checked','selected','focusVisible'])if(attr in expected){
    assert.equal(state[attr],expected[attr],evidence);assert.equal(state.activeElement?.[attr],expected[attr],evidence);
  }
  return true;
}

export function assertQuantumForcedTabFocus(state,id) {
  assertQuantumNativeFocus(state,id,{role:'tab',forced:true,selected:'true',focusVisible:true});
  const evidence=focusDiagnostic(state);
  assert.equal(state.state,'active',evidence);assert.equal(state.forcedAdjust,'auto',evidence);
  assert.equal(state.outline.style,'solid',evidence);assert.equal(state.outline.width,'2px',evidence);
  // System Highlight may include platform-chosen alpha (Chrome measured
  // [5,0,72,204]); require a visible exact OS paint, not author opacity.
  const highlight=state.highlight;
  assert.ok(Array.isArray(highlight)&&highlight.length===4&&[...highlight].every(channel=>Number.isInteger(channel)&&channel>=0&&channel<=255)&&highlight[3]>0,'visible system Highlight evidence: '+evidence);
  assert.deepEqual(state.outline.color,highlight,'forced Highlight outline: '+evidence);return true;
}

export async function runQuantumForcedKeyboardJourney({send,poll,health,click,key,settle,snapshot,diagnostic=console.log},label,characterize=false) {
  const origin='quantum-iris-before',check='quantum-iris-check',tab='quantum-iris-tab-a';
  const setForced=value=>send('Emulation.setEmulatedMedia',{features:[{name:'forced-colors',value},{name:'prefers-reduced-motion',value:'no-preference'}]});
  await setForced('active');
  try {
    await settle();
    await poll(label+' forced media before input',async()=>{
      const state=await snapshot(origin);assert.equal(state?.forced,true,focusDiagnostic(state));return true;
    },health);
    await click('#'+origin);
    await poll(label+' actual native origin focus',async()=>assertQuantumNativeFocus(await snapshot(origin),origin,{role:null,forced:true}),health);
    await key('Tab','Tab',9);
    await poll(label+' actual native checkbox focus',async()=>assertQuantumNativeFocus(await snapshot(check),check,{role:'checkbox',forced:true,checked:'true',focusVisible:true}),health);
    await key('Tab','Tab',9);await settle();
    try {
      await poll(label+' first native selected tab focus and Highlight',async()=>assertQuantumForcedTabFocus(await snapshot(tab),tab),health);
    } catch(error) {
      // Locked Radix's mouse-entry bookkeeping is only a hypothesis until
      // proven. If a real re-entry stops on the list itself, characterize one
      // additional trusted Tab but NEVER accept that detour as a passing test.
      if(characterize){
        const first=await snapshot(tab);
        if(first?.activeElement?.id==='quantum-iris-list'&&first.activeElement.role==='tablist'){
          try {
            await key('Tab','Tab',9);await settle();const next=await snapshot(tab);
            diagnostic('DIAGNOSTIC '+label+' extra tab stop (strict first-Tab gate FAILED): first='+focusDiagnostic(first)+' next='+focusDiagnostic(next));
          } catch(observationError) {
            diagnostic('DIAGNOSTIC '+label+' list-root stop: '+focusDiagnostic(first)+'; next trusted Tab observation failed: '+String(observationError).slice(0,250));
          }
        }
      }
      throw error;
    }
  } finally {await setForced('none');await settle();}
}

export async function runPackedQuantumIrisCanary({send,evaluate,poll,health,click,key,settle,viewport}) {
  const snap=id=>evaluate('('+quantumIrisSnapshot.toString()+')('+JSON.stringify(id)+')');
  const checked='quantum-iris-check',tab='quantum-iris-tab-a';
  const paint=(id,role,expected)=>poll('actual Quantum '+id+' selected paint',async()=>assertQuantumIrisPaint(await snap(id),role,expected),health);
  // Run after every pre-existing width, keyboard and overlay assertion. A real
  // Tab enters the checkbox and Space toggles its native Radix state.
  await viewport(1440);
  // First entry is genuinely keyboard-driven in forced mode, before ever
  // pressing the selected tab with the mouse. Restore ordinary paint mode
  // before executing the original keyboard and pointer checks.
  const forcedJourney={send,poll,health,click,key,settle,snapshot:snap};
  await runQuantumForcedKeyboardJourney(forcedJourney,'actual Quantum first forced keyboard journey');
  console.log('PASS: actual Quantum first forced keyboard origin, checkbox, selected tab and Highlight');
  await click('#quantum-iris-before');
  await poll('actual Quantum ordinary native origin focus',async()=>assertQuantumNativeFocus(await snap('quantum-iris-before'),'quantum-iris-before',{role:null,forced:false}),health);
  await key('Tab','Tab',9);
  const checkRatio=await paint(checked,'checkbox',{focused:true,focusVisible:true});
  await key(' ','Space',32);
  await poll('actual Quantum checkbox unchecked by Space',async()=>{
    const state=await snap(checked);
    return state?.state==='unchecked'&&state.checked==='false'&&state.focused&&state.indicator===null;
  },health);
  await key(' ','Space',32);await paint(checked,'checkbox',{focused:true,focusVisible:true});
  await key('Tab','Tab',9);
  const tabRatio=await paint(tab,'tab',{focused:true,focusVisible:true});
  // Exercise real pointer hover and active press while the selected tab stays
  // on its opaque iris; assert the computed foreground from the actual host.
  const point=await evaluate(`(()=>{const el=document.getElementById('${tab}');el.scrollIntoView({block:'center',behavior:'instant'});const r=el.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;return {x,y,hit:el.contains(document.elementFromPoint(x,y))};})()`);
  assert.equal(point.hit,true,'actual Quantum tab hit target');
  const {x,y}=point;
  await send('Input.dispatchMouseEvent',{type:'mouseMoved',x,y});await paint(tab,'tab',{hover:true});
  await send('Input.dispatchMouseEvent',{type:'mousePressed',x,y,button:'left',buttons:1,clickCount:1});
  try { await paint(tab,'tab',{hover:true,active:true}); }
  finally { await send('Input.dispatchMouseEvent',{type:'mouseReleased',x,y,button:'left',clickCount:1}); }
  await paint(tab,'tab',{hover:true,active:false});
  console.log(`PASS: real Quantum checked indicator ${checkRatio.toFixed(2)}:1 and selected Tab ${tabRatio.toFixed(2)}:1, native Space/Tab/hover/press`);
  // This independent re-entry is deliberately strict after pointer press.
  // A stale roving-focus list stop is a real failure, not a reason to silently
  // add an extra Tab or replace the native target with script focus.
  await runQuantumForcedKeyboardJourney(forcedJourney,'actual Quantum post-pointer forced re-entry',true);
  console.log('PASS: actual Quantum post-pointer first native Tab re-entry and forced Highlight');
}

// Independent of the paint witness: measure the full native labels and their
// actual boxes at every existing consumer viewport, without hiding overflow.
export function quantumTabsLayoutSnapshot() {
  const describe=id=>{
    const el=document.getElementById(id);if(!el)return null;
    const box=el.getBoundingClientRect(),s=getComputedStyle(el);
    return {id,tag:el.tagName,role:el.getAttribute('role'),selected:el.getAttribute('aria-selected'),
      orientation:el.getAttribute('aria-orientation'),text:el.textContent?.trim(),
      left:box.left,right:box.right,top:box.top,bottom:box.bottom,height:box.height,
      clientWidth:el.clientWidth,scrollWidth:el.scrollWidth,clientHeight:el.clientHeight,scrollHeight:el.scrollHeight,
      flexWrap:s.flexWrap,whiteSpace:s.whiteSpace,overflowWrap:s.overflowWrap,overflowX:s.overflowX,overflowY:s.overflowY,
      textOverflow:s.textOverflow};
  };
  return {region:describe('quantum-iris-region'),list:describe('quantum-iris-list'),
    tabs:['quantum-iris-tab-a','quantum-iris-tab-b'].map(describe)};
}

export function assertQuantumTabsLayout({region,list,tabs},width) {
  assert.ok(region&&list&&tabs?.length===2&&tabs.every(Boolean),'actual Quantum tab layout hosts');
  assert.equal(list.role,'tablist');assert.equal(list.orientation,'horizontal');assert.equal(list.flexWrap,'wrap');
  assert.ok(list.height>=47,'Quantum list preserves the 48px visual floor: '+list.height);
  assert.ok(list.left>=region.left-1&&list.right<=region.right+1,'Quantum list must fit its region');
  for(const [index,tab] of tabs.entries()) {
    assert.equal(tab.tag,'BUTTON');assert.equal(tab.role,'tab');assert.equal(tab.selected,index===0?'true':'false');
    assert.equal(tab.text,index===0?'First option':'Second option','full actual caller tab label');
    assert.equal(tab.whiteSpace,'normal');assert.equal(tab.overflowWrap,'anywhere');
    assert.ok(tab.left>=list.left-1&&tab.right<=list.right+1&&tab.top>=list.top-1&&tab.bottom<=list.bottom+1,'Quantum tab must fit its list: '+tab.id);
  }
  for(const el of [list,...tabs]) {
    assert.ok(el.clientWidth>0&&el.clientHeight>0&&el.scrollWidth<=el.clientWidth+1&&el.scrollHeight<=el.clientHeight+1,'Quantum tab label/list contents overflow: '+JSON.stringify(el));
    assert.ok(!['hidden','clip'].includes(el.overflowX)&&!['hidden','clip'].includes(el.overflowY)&&el.textOverflow!=='ellipsis','Quantum tab label/list must not be clipped: '+el.id);
  }
  if(width>=768) {
    assert.ok(Math.abs(tabs[0].top-tabs[1].top)<=1,'desktop Quantum tabs must retain the original single row');
    assert.ok(Math.abs(list.height-48)<=1,'desktop Quantum tab list keeps 48px height: '+list.height);
  }
}
