import assert from 'node:assert/strict';
import { assertBrowserOutline, relativePixelContrast } from './outline-pixel-contract.mjs';

const lab = '#relay-channels-lab';
const glow = lab + ' .arise-relay-channels__glow';
const frame = lab + ' .arise-relay-channels__frame';
const ids = ['core','locked','log'];
const labels = ['Core','Locked','Log'];

export function assertRelayReceipt(state, expected) {
  assert.equal(state.same,true,'all original tab, panel, indicator and root nodes stay mounted');
  assert.deepEqual(state.native,['DIV','tablist','DIV','tabs',true]);
  assert.deepEqual(state.tabs.map(row=>[row.id,row.tag,row.type,row.label,row.disabled,row.nativeDisabled,row.linked]),
    ids.map((id,i)=>[id,'BUTTON','button',labels[i],id==='locked',false,true]),'native tabs and linked panels');
  assert.deepEqual(state.tabs.filter(row=>row.selected).map(row=>row.id),[expected.selected]);
  assert.ok(state.tabs.every(row=>row.tabIndex===0||row.tabIndex===-1),'only native roving tab indices');
  assert.deepEqual(state.tabs.filter(row=>row.tabIndex===0).map(row=>row.id),[expected.focus],'native roving stop follows actual focus');
  assert.deepEqual(state.panels.map(row=>[row.id,row.tag,row.role,row.linked,row.hidden,row.shown]),
    ids.map(id=>[id,'DIV','tabpanel',true,id!==expected.selected,id===expected.selected]),'only selected native panel is visible');
  assert.deepEqual(state.focus,[expected.focus,true,'solid','2px','-2px'],'trusted native keyboard outline');
  assert.deepEqual(state.keys.at(-1),{key:expected.key,owner:expected.owner,trusted:true});
  const selected=state.tabs.find(row=>row.id===expected.selected);
  assert.deepEqual([state.indicator.tag,state.indicator.role,state.indicator.hidden,state.indicator.visible,state.indicator.pending],
    ['SPAN','presentation',true,true,false],'vendor indicator has settled on the selected native tab');
  const [left,,right,bottom]=selected.box,[il,it,ir,ib]=state.indicator.box;
  assert.ok(Math.abs(il-left)<=1&&Math.abs(ir-right)<=1&&Math.abs(ib-bottom)<=1&&Math.abs(ib-it-3)<=.1,
    'actual vendor rail spans the selected tab, not merely the focused tab');
}

// Forced native inset focus is painted over its actual separately resolved
// Highlight border at the first legal pixel depth, then over measured Canvas.
function forcedRelayFocusPositions(receipt,details,rgba,source,matches) {
  const {before,focusPeer,focusStrip,railPeer}=receipt;
  assert.ok(details?.beforeCSS&&details.afterCSS&&details.beforeSystem&&details.afterSystem&&details.coordinates,
    'forced Relay paint requires original native CSSOM, role and pixel coordinates');
  const css=details.beforeCSS,system=details.beforeSystem;
  assert.deepEqual(details.afterCSS,css,'native CSSOM stays unchanged during original capture');
  assert.deepEqual(details.afterSystem,system,'independently resolved system colors stay unchanged during original capture');
  assert.ok(typeof system.highlight==='string'&&typeof system.canvas==='string'&&rgba(system.ink)&&system.ink[3]>0
    &&rgba(system.canvasInk)&&system.canvasInk[3]===255,'actual system Highlight and opaque Canvas are resolved');
  assert.deepEqual(system.ink,before.systemInk,'actual independent Highlight includes native alpha');
  assert.deepEqual(focusPeer,system.canvasInk,'actual measured quiet focus backing equals independently resolved Canvas');
  assert.deepEqual(railPeer,system.canvasInk,'actual measured quiet rail backing equals independently resolved Canvas');
  assert.deepEqual([css.focus?.background,css.focus?.borderTop,css.focus?.outline,css.focus?.forcedColorAdjust,css.focus?.opacity],
    [system.canvas,['1px','solid',system.highlight],['2px','solid','-2px',system.highlight],'auto','1'],
    'actual focused native border and outline have independent Highlight role above Canvas');
  assert.deepEqual([css.rail?.background,css.rail?.forcedColorAdjust,css.rail?.opacity],
    [system.highlight,'none','1'],'actual selected native rail has independent Highlight role');
  const [l,t,r,b]=before.box,[il,it,ir,ib]=before.rail,[width,height,dpr]=before.viewport;
  assert.ok([l,t,r,b,il,it,ir,ib].every(Number.isFinite)&&r-l>=44&&b-t>=44&&dpr===1,
    'original native focus box provides legal DPR-one depth samples');
  const x=Math.floor((l+r)/2),y=Math.floor(t),rx=Math.floor((il+ir)/2);
  const coords={focusPeer:[x,y+5],focusStrip:[0,1,2,3,4].map(i=>[x,y-1+i]),
    railPeer:[rx,Math.floor(it)-4],railPixel:[rx,Math.floor((it+ib)/2)]};
  assert.deepEqual(details.coordinates,coords,'original PNG coordinates derive from native focus and selected rail geometry');
  assert.ok([coords.focusPeer,...coords.focusStrip,coords.railPeer,coords.railPixel].every(([a,c])=>a>=0&&c>=0&&a<width&&c<height)
    &&x+.5>=l&&x+.5<r,'all actual legal pixel centers lie within viewport and native focus width');
  const legal=coords.focusStrip.map((point,index)=>({index,depth:point[1]+.5-t}))
    .filter(({depth})=>depth>=0&&depth<2);
  assert.equal(legal.length,2,'exactly two geometry-defined physical focus pixels');
  assert.ok(legal[0].depth<1&&legal[1].depth>=1,'one legal native border depth and one legal interior depth');
  const borderBacking=source(system.ink,focusPeer);
  return legal.filter(({index,depth})=>matches(focusStrip[index],depth<1?source(system.ink,borderBacking):borderBacking))
    .map(({index})=>index);
}

export function assertRelayPaint(receipt, details) {
  const {before,after,focusPeer,focusStrip,railPeer,railPixel}=receipt;
  assert.deepEqual(after,before,'native focus, selection and geometry stay unchanged during capture');
  assert.ok(before.same&&before.focus==='locked'&&['core','log'].includes(before.selected),'original focused locked and actual selected native tabs');
  assert.equal(before.viewport[2],1,'DPR-one physical capture');
  assert.deepEqual(before.focusState,['locked',true,'solid','2px','-2px'],'real native focus geometry');
  assert.deepEqual(before.railState,[true,false],'settled visible measured indicator');
  const rgba=value=>Array.isArray(value)&&value.length===4&&value.every(v=>Number.isInteger(v)&&v>=0&&v<=255);
  const source=(ink,backing)=>ink.slice(0,3).map((c,i)=>Math.round((c*ink[3]+backing[i]*(255-ink[3]))/255));
  const matches=(pixel,expected)=>pixel.slice(0,3).every((value,i)=>Math.abs(value-expected[i])<=3);
  for(const ink of [before.focusInk,before.railInk]){
    assert.ok(rgba(ink)&&ink[3]>0,'native outline and rail color are measured');
    if(before.forced)assert.deepEqual(ink,before.systemInk,'native system Highlight role including actual alpha');
    else assert.equal(ink[3],255,'ordinary paint is opaque');
  }
  assert.ok(rgba(focusPeer)&&focusPeer[3]===255&&focusStrip.length===5&&focusStrip.every(p=>rgba(p)&&p[3]===255)
    &&rgba(railPeer)&&railPeer[3]===255&&rgba(railPixel)&&railPixel[3]===255,'all actual screenshot pixels have opaque backing');
  const expected=source(before.focusInk,focusPeer);
  const positions=before.forced?forcedRelayFocusPositions(receipt,details,rgba,source,matches):
    focusStrip.map((p,i)=>matches(p,expected)?i:-1).filter(i=>i>=0);
  assert.equal(positions.length,2,'exact two-pixel native focused outline');
  assert.equal(positions[1]-positions[0],1,'continuous native focus strip');
  for(const [i,pixel] of focusStrip.entries())if(!positions.includes(i))assert.deepEqual(pixel,focusPeer,'quiet backing surrounding focused locked tab');
  const hi=positions.map(i=>relativePixelContrast(focusStrip[i].slice(0,3),focusPeer.slice(0,3)));
  assert.ok(hi.every(ratio=>ratio>=3),'actual focus paint contrasts against the measured backing');
  assert.ok(matches(railPixel,source(before.railInk,railPeer)),'actual selected rail pixel equals native source-over');
  const rail=relativePixelContrast(railPixel.slice(0,3),railPeer.slice(0,3));
  assert.ok(rail>=3,'actual selected rail paint contrasts against its measured backing');
  return {focus:Math.min(...hi),rail};
}

// Failure-only receipt around the original physical oracle; never changes acceptance.
export function assertRelayPaintWithDiagnostic(receipt, details, report=message=>console.error(message)) {
  try { return assertRelayPaint(receipt,details); }
  catch(error) {
    if(receipt.before?.forced===true) {
      try {
        const {before,after,focusPeer,focusStrip,railPeer,railPixel}=receipt;
        const expectedFocus=before.focusInk.slice(0,3).map((c,i)=>Math.round((c*before.focusInk[3]+focusPeer[i]*(255-before.focusInk[3]))/255));
        const focusMatches=focusStrip.map(pixel=>pixel.slice(0,3).every((value,i)=>Math.abs(value-expectedFocus[i])<=3));
        const expectedBorderFocus=before.focusInk.slice(0,3).map((c,i)=>Math.round((c*before.focusInk[3]+expectedFocus[i]*(255-before.focusInk[3]))/255));
        const focusDepths=details.coordinates.focusStrip.map(([,y])=>y+.5-before.box[1]);
        const depthMatches=focusStrip.map((pixel,i)=>{
          const depth=focusDepths[i],prediction=depth<1?expectedBorderFocus:expectedFocus;
          return depth>=0&&depth<2&&pixel.slice(0,3).every((value,j)=>Math.abs(value-prediction[j])<=3);
        });
        report('Relay forced native paint failure '+JSON.stringify({
          assertion:{name:error.name,message:error.message,actual:error.actual,expected:error.expected},
          coordinates:details.coordinates,before,after,beforeCSS:details.beforeCSS,afterCSS:details.afterCSS,
          beforeSystem:details.beforeSystem,afterSystem:details.afterSystem,
          focusPeer,focusStrip,railPeer,railPixel,expectedFocus,focusMatches,expectedBorderFocus,focusDepths,depthMatches,
        }),error);
      } catch { /* Diagnostic faults must not replace the original strict assertion. */ }
    }
    throw error;
  }
}

function observeRelay(selector) {
  const section=document.querySelector(selector),root=section?.querySelector('[data-slot="tabs"]');
  const list=root?.querySelector('[role="tablist"]');
  const tabs=list&&[...list.querySelectorAll('[role="tab"]')];
  const panels=root&&[...root.querySelectorAll('[role="tabpanel"]')];
  const indicator=list?.querySelector('[data-slot="tabs-indicator"]'),frame=section?.querySelector('.arise-relay-channels__frame');
  const glow=section?.querySelector('.arise-relay-channels__glow');
  if(!root||!list||tabs.length!==3||panels.length!==3||!indicator||!glow||!frame)throw Error('actual native Relay parts missing');
  const keys=[];
  const onKey=e=>{
    keys.push({key:e.key,owner:e.target===glow?'glow':e.target.closest?.('[data-relay-tab]')?.dataset.relayTab??null,trusted:e.isTrusted});
    if(keys.length>24)keys.shift();
  };
  section.addEventListener('keydown',onKey,true);
  const box=node=>{const {left,top,right,bottom}=node.getBoundingClientRect();return [left,top,right,bottom];};
  const hit=node=>{const [l,t,r,b]=box(node);const target=document.elementFromPoint((l+r)/2,(t+b)/2);return !!target&&node.contains(target);};
  const same=()=>document.querySelector(selector)===section&&section.querySelector('[data-slot="tabs"]')===root
    &&root.querySelector('[role="tablist"]')===list&&list.querySelector('[data-slot="tabs-indicator"]')===indicator
    &&tabs.every(node=>node===list.querySelector('[data-relay-tab="'+node.dataset.relayTab+'"]'))
    &&panels.every(node=>node===root.querySelector('[data-relay-panel="'+node.dataset.relayPanel+'"]'));
  const color=value=>{
    const canvas=document.createElement('canvas');canvas.width=canvas.height=1;const ctx=canvas.getContext('2d');
    ctx.clearRect(0,0,1,1);ctx.fillStyle=value;ctx.fillRect(0,0,1,1);return [...ctx.getImageData(0,0,1,1).data];
  };
  function system(){
    const probe=document.createElement('i');probe.style.cssText='position:fixed;visibility:hidden;pointer-events:none;forced-color-adjust:none;';
    section.append(probe);try{probe.style.color='Highlight';const highlight=getComputedStyle(probe).color;
      probe.style.color='CanvasText';const text=getComputedStyle(probe).color;
      probe.style.color='Canvas';const canvas=getComputedStyle(probe).color;
      return {highlight,text,ink:color(highlight),canvas,canvasInk:color(canvas),textInk:color(text)};
    }finally{probe.remove();}
  }
  const paintCSS=style=>({background:style.backgroundColor,
    borderTop:[style.borderTopWidth,style.borderTopStyle,style.borderTopColor],
    outline:[style.outlineWidth,style.outlineStyle,style.outlineOffset,style.outlineColor],
    forcedColorAdjust:style.forcedColorAdjust,opacity:style.opacity});
  const snapshot=()=>{
    const focused=tabs.find(node=>document.activeElement===node),selected=tabs.find(node=>node.getAttribute('aria-selected')==='true');
    const style=getComputedStyle(indicator),sys=system();
    const focusStyle=focused&&getComputedStyle(focused);
    return {
      same:same(),native:[list.tagName,list.getAttribute('role'),root.tagName,root.dataset.slot,
        list.getAttribute('aria-label')==='Relay channels'&&section.contains(document.getElementById(list.getAttribute('aria-describedby')))],
      tabs:tabs.map(node=>{const panel=document.getElementById(node.getAttribute('aria-controls'));return {
        id:node.dataset.relayTab,tag:node.tagName,type:node.type,label:node.textContent.trim(),selected:node.getAttribute('aria-selected')==='true',
        disabled:node.getAttribute('aria-disabled')==='true',nativeDisabled:node.disabled,tabIndex:node.tabIndex,
        linked:!!panel&&panel.dataset.relayPanel===node.dataset.relayTab&&panel.getAttribute('aria-labelledby')===node.id,
        box:box(node),hit:hit(node),
      };}),
      panels:panels.map(node=>{const tab=document.getElementById(node.getAttribute('aria-labelledby'));return {
        id:node.dataset.relayPanel,tag:node.tagName,role:node.getAttribute('role'),hidden:node.hidden,shown:node.getClientRects().length>0,
        linked:!!tab&&tab.dataset.relayTab===node.dataset.relayPanel&&tab.getAttribute('aria-controls')===node.id,
      };}),
      indicator:{tag:indicator.tagName,role:indicator.getAttribute('role'),hidden:indicator.getAttribute('aria-hidden')==='true',
        visible:indicator.hasAttribute('data-visible')&&style.visibility==='visible',box:box(indicator),
        pending:indicator.getAnimations().some(a=>a.pending||a.playState==='running')},
      focus:focused?[focused.dataset.relayTab,focused.matches(':focus-visible'),focusStyle.outlineStyle,focusStyle.outlineWidth,focusStyle.outlineOffset]:null,
      keys:[...keys],width:innerWidth,height:innerHeight,dpr:devicePixelRatio,client:document.documentElement.clientWidth,
      pageScroll:document.documentElement.scrollWidth,sectionBox:box(section),listBox:box(list),sectionWidth:section.clientWidth,
      sectionScroll:section.scrollWidth,original:!!document.querySelector('[data-showcase-family] [role="tab"]'),
      glow:[glow.tagName,glow.type,glow.getAttribute('aria-pressed')],frame:[getComputedStyle(frame).pointerEvents,getComputedStyle(frame).filter,
        getComputedStyle(frame,'::before').clipPath,getComputedStyle(frame,'::before').backgroundColor],
      duration:style.transitionDuration,transition:style.transitionProperty,forced:matchMedia('(forced-colors: active)').matches,
      reduced:matchMedia('(prefers-reduced-motion: reduce)').matches,system:sys,
      focusInk:focused&&color(focusStyle.outlineColor),railInk:color(style.backgroundColor),
      selectedEdge:selected&&getComputedStyle(selected).borderTopColor,
      paintCSS:{focus:focusStyle&&paintCSS(focusStyle),rail:paintCSS(style),
        selected:selected&&paintCSS(getComputedStyle(selected)),list:paintCSS(getComputedStyle(list))},
    };
  };
  window.__ariseRelayObservation={snapshot,stop:()=>section.removeEventListener('keydown',onKey,true)};
}

async function relayPixels(png,width,height,points) {
  const bitmap=await createImageBitmap(new Blob([Uint8Array.from(atob(png),c=>c.charCodeAt(0))],{type:'image/png'}));
  try {
    if(bitmap.width!==width||bitmap.height!==height)throw Error('Relay screenshot viewport mismatch');
    const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
    const ctx=canvas.getContext('2d');ctx.drawImage(bitmap,0,0);
    return points.map(([x,y])=>[...ctx.getImageData(x,y,1,1).data]);
  } finally {bitmap.close();}
}

export async function assertRelayChannelsBrowser({send,evaluate,poll,settle,viewport,setMedia,visit,click,tab}) {
  const read=()=>evaluate('window.__ariseRelayObservation.snapshot()');
  const quoted=JSON.stringify(lab);
  const spin=(expected)=>poll('Relay Channels '+expected.key+' → '+expected.focus+' / '+expected.selected,async()=>{
    const state=await read();assertRelayReceipt(state,expected);return state;
  });
  const key=async name=>{
    const args={key:name==='Space'?' ':name,code:name,windowsVirtualKeyCode:({ArrowRight:39,ArrowLeft:37,Enter:13,Space:32})[name],
      nativeVirtualKeyCode:({ArrowRight:39,ArrowLeft:37,Enter:13,Space:32})[name]};
    const printable=name==='Enter'?'\r':name==='Space'?' ':undefined;
    await send('Input.dispatchKeyEvent',{type:'keyDown',...args,...(printable?{text:printable,unmodifiedText:printable}:{})});
    await send('Input.dispatchKeyEvent',{type:'keyUp',...args});
  };
  function checkLayout(s,width) {
    assert.equal(s.width,width);assert.equal(s.dpr,1);
    assert.ok(s.same&&s.original,'original versioned Tabs and native Relay remain mounted');
    assert.ok(s.pageScroll<=s.client+1&&s.sectionScroll<=s.sectionWidth+1,'no horizontal gallery or lab overflow');
    const [l,,r]=s.sectionBox;assert.ok(l>=4&&r<=s.client-4,'lab frame fits viewport');
    assert.equal(s.frame[0],'none');assert.match(s.frame[2],/^polygon\(evenodd,/,'continuous structural cut-corner frame');
    assert.deepEqual(s.glow.slice(0,2),['BUTTON','button']);
    for(const row of s.tabs){
      const [x,y,z,b]=row.box;assert.ok(x>=l&&z<=r&&z-x>=44&&b-y>=44&&row.hit,row.id+' native hit target fits');
    }
  }
  const evidence=s=>({same:s.same,forced:s.forced,focus:s.focus?.[0],selected:s.tabs.find(row=>row.selected)?.id,
    box:s.tabs.find(row=>row.id===s.focus?.[0])?.box,rail:s.indicator.box,viewport:[s.width,s.height,s.dpr],
    focusState:s.focus,railState:[s.indicator.visible,s.indicator.pending],
    focusInk:s.focusInk,railInk:s.railInk,systemInk:s.system.ink});
  async function provePaint(state) {
    const beforeState=await read(),before=evidence(beforeState);
    assert.deepEqual(before,evidence(state),'same settled native focus and selected rail');
    const [l,t,r]=before.box,[il,it,ir,ib]=before.rail;
    const x=Math.floor((l+r)/2),y=Math.floor(t),rx=Math.floor((il+ir)/2);
    const pos=[[x,y+5],...[0,1,2,3,4].map(i=>[x,y-1+i]),[rx,Math.floor(it)-4],[rx,Math.floor((it+ib)/2)]];
    assert.ok(pos.every(([a,b])=>a>=0&&b>=0&&a<state.width&&b<state.height),'all real probes within viewport');
    const {data}=await send('Page.captureScreenshot',{format:'png',fromSurface:true,captureBeyondViewport:false});
    const afterState=await read(),after=evidence(afterState);
    const [focusPeer,...pixels]=await evaluate('('+relayPixels.toString()+')('+[data,state.width,state.height,pos].map(v=>JSON.stringify(v)).join(',')+')');
    const result=assertRelayPaintWithDiagnostic({before,after,focusPeer,focusStrip:pixels.slice(0,5),railPeer:pixels[5],railPixel:pixels[6]},{
      coordinates:{focusPeer:pos[0],focusStrip:pos.slice(1,6),railPeer:pos[6],railPixel:pos[7]},
      beforeCSS:beforeState.paintCSS,afterCSS:afterState.paintCSS,beforeSystem:beforeState.system,afterSystem:afterState.system,
    });
    console.log('Relay Channels '+state.width+'px '+(state.forced?'forced':state.reduced?'reduced':'ordinary')+' native physical focus '+result.focus.toFixed(2)+':1, selected rail '+result.rail.toFixed(2)+':1');
  }
  const check=(focus,selected,key,owner)=>spin({focus,selected,key,owner});
  try {
    for(const width of [1440,320]){
      await viewport(width);await setMedia(false,false);
      await visit('/ui/tabs','!!document.querySelector("#relay-channels-lab [role=tablist]") && !!document.querySelector("[data-showcase-family] [role=tab]")');
      await evaluate('('+observeRelay.toString()+')('+quoted+')');
      try {
        await evaluate('document.querySelector('+quoted+').scrollIntoView({block:"center",behavior:"instant"})');await settle();
        const initial=await read();checkLayout(initial,width);
        assert.equal(initial.frame[1],'none');assert.equal(initial.duration,'0s');
        await assertBrowserOutline(send,evaluate,{selector:frame,cuts:[12,12,12,12],stroke:1,scroll:false});
        await click(glow);
        await poll('optional Relay glow and rail motion',async()=>{
          const s=await read();assert.equal(s.glow[2],'true');assert.match(s.frame[1],/^drop-shadow\(/);
          assert.deepEqual(s.duration.split(', '),['0.12s','0.12s','0.12s']);
          assert.deepEqual(s.transition.split(', '),['left','width','top']);return true;
        });
        await evaluate('document.querySelector('+JSON.stringify(glow)+').focus()');await tab();
        await check('core','core','Tab','glow');
        await key('ArrowRight');await check('locked','core','ArrowRight','core');
        await key('Enter');const locked=await check('locked','core','Enter','locked');await provePaint(locked);
        await key('ArrowRight');await check('log','core','ArrowRight','locked');
        await key('Space');await check('log','log',' ','log');
        await key('ArrowLeft');await check('locked','log','ArrowLeft','log');
        if(width===320){
          await setMedia(false,true);
          let state=await check('locked','log','ArrowLeft','log');checkLayout(state,width);
          assert.ok(state.reduced&&!state.forced);assert.equal(state.frame[1],'none');assert.equal(state.duration,'0s');
          await provePaint(state);
          await setMedia(true,false);
          state=await check('locked','log','ArrowLeft','log');checkLayout(state,width);
          assert.ok(state.forced&&!state.reduced);assert.equal(state.frame[1],'none');assert.equal(state.duration,'0s');
          assert.equal(state.selectedEdge,state.system.highlight);assert.equal(state.frame[3],state.system.text);
          await provePaint(state);
        }
        await key('ArrowLeft');await check('core','log','ArrowLeft','locked');
        await key('Enter');await check('core','core','Enter','core');
      } finally {await evaluate('window.__ariseRelayObservation.stop(); delete window.__ariseRelayObservation;');}
    }
  } finally {await viewport(1440);await setMedia(false,false);}
}
