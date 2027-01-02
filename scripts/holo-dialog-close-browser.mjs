import assert from 'node:assert/strict';
import { overlaySnapshot, assertOverlaySnapshot, assertOverlayClosed } from './overlay-browser-contract.mjs';
import { assertForcedFocus, relativePixelContrast } from './outline-pixel-contract.mjs';

const trigger='[data-showcase-family="holo-frame"] button';
const selector='[role="dialog"][data-state="open"] > button';
const field='.arise-docs-showcase-controls select:has(option[value="neutral"])';

function beginHoloCloseIdentity(trigger){
 const node=document.querySelector(trigger);
 if(!node?.isConnected||document.querySelectorAll(trigger).length!==1)throw Error('missing original native Holo Dialog trigger');
 window.__ariseHoloCloseIdentity={trigger:node,pointer:null,keyboard:null};
 return true;
}
function holdHoloCloseIncarnation(trigger,selector,phase){
 const held=window.__ariseHoloCloseIdentity,close=document.querySelector(selector),modal=close?.closest('[role="dialog"]');
 if(!held||held.trigger!==document.querySelector(trigger)||!held.trigger.isConnected||
    !close?.isConnected||!modal?.isConnected||document.querySelectorAll(selector).length!==1||
    !['pointer','keyboard'].includes(phase)||held[phase])throw Error('invalid native Holo Close incarnation');
 const dialogs=[...document.querySelectorAll('[role="dialog"],[role="alertdialog"]')];
 const backdrops=[...document.querySelectorAll('[data-state="open"]')].filter(el=>{
   if(dialogs.some(dialog=>dialog===el||dialog.contains(el)))return false;
   const r=el.getBoundingClientRect();
   return getComputedStyle(el).position==='fixed'&&r.left<=1&&r.top<=1&&r.right>=innerWidth-1&&r.bottom>=innerHeight-1;
 });
 if(backdrops.length!==1)throw Error('missing unique actual Holo portal backdrop');
 if(phase==='keyboard'&&(!held.pointer||[held.pointer.modal,held.pointer.close,held.pointer.backdrop].some(el=>el.isConnected)||
    held.pointer.modal===modal||held.pointer.close===close||held.pointer.backdrop===backdrops[0]))
   throw Error('keyboard modal must be a distinct native incarnation after pointer dismissal');
 held[phase]={modal,close,backdrop:backdrops[0]};
 return true;
}
function closedHoloCloseIdentity(trigger,phase){
 const held=window.__ariseHoloCloseIdentity,entry=held?.[phase];
 if(!entry)return null;
 return {phase,trigger:held.trigger===document.querySelector(trigger)&&held.trigger.isConnected&&
   document.querySelectorAll(trigger).length===1&&held.trigger===document.activeElement,
   modal:!entry.modal.isConnected,close:!entry.close.isConnected,backdrop:!entry.backdrop.isConnected,
   previousDisconnected:phase==='keyboard'?[held.pointer.modal,held.pointer.close,held.pointer.backdrop].every(el=>!el.isConnected):null};
}
function snapshot(trigger,selector,field,phase){
 const button=document.querySelector(selector), modal=button?.closest('[role="dialog"]');
 if(!button||!modal||document.querySelectorAll(selector).length!==1)throw Error('missing unique generated Close');
 const style=getComputedStyle(button), box=el=>{const r=el.getBoundingClientRect();return [r.left,r.top,r.right,r.bottom];};
 const canvas=document.createElement('canvas');canvas.width=canvas.height=1;
 const ctx=canvas.getContext('2d');
 const decode=color=>{if(!CSS.supports('color',color))throw Error('bad focus color '+color);ctx.clearRect(0,0,1,1);ctx.fillStyle=color;ctx.fillRect(0,0,1,1);return [...ctx.getImageData(0,0,1,1).data];};
 const forced=matchMedia('(forced-colors: active)').matches;
 const role=style.getPropertyValue('--hf-dialog-close-focus').trim()||style.getPropertyValue('--hf-bg').trim();
 const finite=modal.getAnimations({subtree:true}).some(a=>a.effect?.getTiming().iterations!==Infinity&&(a.pending||a.playState==='running'));
 const triggerEl=document.querySelector(trigger);
 const held=window.__ariseHoloCloseIdentity,entry=held?.[phase];
 const dialogs=[...document.querySelectorAll('[role="dialog"],[role="alertdialog"]')];
 const backdrops=[...document.querySelectorAll('[data-state="open"]')].filter(el=>{
   if(dialogs.some(dialog=>dialog===el||dialog.contains(el)))return false;
   const r=el.getBoundingClientRect();
   return getComputedStyle(el).position==='fixed'&&r.left<=1&&r.top<=1&&r.right>=innerWidth-1&&r.bottom>=innerHeight-1;
 });
 const actualBackdrop=backdrops.length===1?backdrops[0]:null;
 const inPortal=el=>!!el&&document.body.contains(el)&&!document.querySelector('main')?.contains(el);
 const identity={trigger:!!held&&held.trigger===triggerEl&&triggerEl.isConnected&&document.querySelectorAll(trigger).length===1,
   modal:!!entry&&entry.modal===modal&&modal.isConnected,
   close:!!entry&&entry.close===button&&button.isConnected,
   backdrop:!!entry&&entry.backdrop===actualBackdrop&&entry.backdrop.isConnected,
   portal:inPortal(modal)&&inPortal(actualBackdrop),
   previousDisconnected:phase==='keyboard'?!!held?.pointer&&[held.pointer.modal,held.pointer.close,held.pointer.backdrop].every(el=>!el.isConnected):null,
   distinct:phase==='keyboard'?!!held?.pointer&&held.pointer.modal!==modal&&held.pointer.close!==button&&held.pointer.backdrop!==actualBackdrop:null};
 let scoped=null;
 for(let el=triggerEl;el;el=el.parentElement){const value=el.style.getPropertyValue('--hf-dialog-close-focus').trim();if(value){scoped=value;break;}}
 return {phase,identity,tag:button.tagName,type:button.type,name:button.textContent.trim(),closeCount:[...modal.querySelectorAll('button')].length,
   active:button===document.activeElement,visible:button.matches(':focus-visible'), 
   forced,reduced:matchMedia('(prefers-reduced-motion: reduce)').matches,variant:document.querySelector(field)?.value,
   scoped,role,resolved:decode(role),paint:decode(style.outlineColor),style:style.outlineStyle,
   stroke:parseFloat(style.outlineWidth),offset:parseFloat(style.outlineOffset),opacity:Number(style.opacity),
   transition:style.transitionProperty,box:box(button),modal:box(modal),viewport:[innerWidth,innerHeight],dpr:devicePixelRatio,finite};
}

function assertHoloCloseNativeState(state,width,phase,{variant,role,forced,reduced}){
 assert.deepEqual(state.viewport,[width,900],'actual requested Holo Close viewport');
 assert.equal(state.dpr,1,'actual device pixel ratio');
 assert.equal(state.phase,phase);
 assert.deepEqual(state.identity,{trigger:true,modal:true,close:true,backdrop:true,portal:true,
   previousDisconnected:phase==='keyboard'?true:null,distinct:phase==='keyboard'?true:null},'held actual native Holo modal/Close/trigger/backdrop identity');
 assert.deepEqual([state.tag,state.type,state.name,state.closeCount,state.active,state.visible,state.forced,state.reduced,state.variant,state.scoped,state.role,state.finite],
   ['BUTTON','button','Close',1,true,phase==='keyboard',forced,reduced,variant,role,role,false]);
 if(phase==='keyboard')assert.deepEqual([state.style,state.stroke,state.offset,state.opacity,state.transition],['solid',2,2,1,'none']);
}
export function assertHoloCloseCaptureState(before,after,width,phase,expected){
 assertHoloCloseNativeState(before,width,phase,expected);
 assertHoloCloseNativeState(after,width,phase,expected);
 assert.deepEqual(after,before,'actual original PNG must keep the same native host, role, geometry, focus and preferences');
}
export function assertHoloCloseClosedIdentity(state,phase){
 assert.deepEqual(state,{phase,trigger:true,modal:true,close:true,backdrop:true,
   previousDisconnected:phase==='keyboard'?true:null},'dismissed native Holo modal/Close/backdrop must disconnect and original trigger retain focus');
}
export async function cleanupHoloCloseWitness(failed,steps,log=(...args)=>console.error(...args)){
 let first,hasError=false;
 for(const step of steps){try{await step();}catch(error){if(!hasError){first=error;hasError=true;}}}
 if(!hasError)return;
 if(!failed)throw first;
 try{log('Holo Close cleanup failed after primary browser assertion:',String(first));}catch{}
}

function positions(s){
 const [l,t,r,b]=s.box,[ml,mt,mr,mb]=s.modal;
 const xx=Math.floor((l+r)/2),yy=Math.floor((t+b)/2);
 const at=(edge,direction,depth)=>Math.round(edge+direction*depth-.5);
 const sides=[[t,-1,xx,true],[b,1,xx,true],[l,-1,yy,false],[r,1,yy,false]]
   .map(([edge,dir,center,vertical])=>[-1,0,1].map(delta=>{
     const point=depth=>vertical?[center+delta,at(edge,dir,depth)]:[at(edge,dir,depth),center+delta];
     return {ring:point(3),gap:point(1),outside:point(6)};
   }));
 for(const {ring,gap,outside} of sides.flat())for(const [x,y] of [ring,gap,outside]) {
   assert(x>ml&&x<mr-1&&y>mt&&y<mb-1&&x>=0&&x<s.viewport[0]&&y>=0&&y<s.viewport[1],
     'sample must be visible actual modal backing');
 }
 return sides;
}

async function decodePair(pngs,viewport,sides){
 async function decode(png){
  const bitmap=await createImageBitmap(new Blob([Uint8Array.from(atob(png),c=>c.charCodeAt(0))],{type:'image/png'}));
  try{
   if(bitmap.width!==viewport[0]||bitmap.height!==viewport[1])throw Error('original PNG dimensions');
   const canvas=document.createElement('canvas');canvas.width=bitmap.width;canvas.height=bitmap.height;
   const ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.drawImage(bitmap,0,0);
   const data=ctx.getImageData(0,0,bitmap.width,bitmap.height).data;
   return ([x,y])=>[...data.slice((y*bitmap.width+x)*4,(y*bitmap.width+x)*4+3)];
  }finally{bitmap.close();}
 }
 const [before,after]=await Promise.all(pngs.map(decode));
 return sides.map(side=>side.map(({ring,gap,outside})=>({
   actual:after(ring),peer:before(ring),gap:after(gap),peerGap:before(gap),outside:after(outside),peerOutside:before(outside)})));
}

export function assertHoloDialogClosePaint(edges,role,label){
 assert.equal(edges.length,4,label+' four independent edges');
 assert(Array.isArray(role)&&role.length===4&&role.every(v=>Number.isInteger(v)&&v>=0&&v<=255)&&role[3]>0,label+' actual resolved role RGBA');
 const close=(a,b)=>Math.max(...a.map((v,i)=>Math.abs(v-b[i])))<=2;
 const alpha=role[3]/255;
 return edges.map((samples,i)=>{
   assert.equal(samples.length,3,label+' midpoint samples');
   const ratios=samples.map(s=>{
     for(const rgb of [s.actual,s.peer,s.gap,s.peerGap,s.outside,s.peerOutside])relativePixelContrast(rgb,rgb);
     // Resolve any system Highlight alpha against this same pixel's actual
     // pointer-open backing. No global alpha or color-distance waiver.
     const expected=role.slice(0,3).map((v,k)=>Math.round(v*alpha+s.peer[k]*(1-alpha)));
     assert(close(s.gap,s.peerGap)&&close(s.outside,s.peerOutside),label+' flooded gap/backing side '+i);
     if(!close(s.actual,expected))return 0;
     return Math.min(relativePixelContrast(s.actual,s.peer),relativePixelContrast(s.actual,s.outside));
   });
   const weakest=Math.min(...ratios);
   assert(weakest>=3,label+' original PNG missing exact qualified focus paint side '+i+' samples '+JSON.stringify(samples));
   return weakest;
 });
}

export async function assertGalleryHoloDialogClose({send,evaluate,click,poll,settle,tab,setMedia,viewport,visit}){
 const call=(fn,...args)=>evaluate('('+fn.toString()+')('+args.map(x=>JSON.stringify(x)).join(',')+')');
 const overlay=()=>call(overlaySnapshot,trigger);
 const read=phase=>call(snapshot,trigger,selector,field,phase);
 const config={role:'dialog',title:'Dialog Title',description:'This is a dialog description with some sample text.'};
 const capture=async()=>{const {data}=await send('Page.captureScreenshot',{format:'png',fromSurface:true,captureBeyondViewport:false});assert(data);return data;};
 const key=async(key,code,n)=>{const args={key,code,windowsVirtualKeyCode:n,nativeVirtualKeyCode:n};await send('Input.dispatchKeyEvent',{type:'keyDown',...args});await send('Input.dispatchKeyEvent',{type:'keyUp',...args});};
 const shut=async phase=>{
   await poll('Holo Close native dismissal and trigger focus return',async()=>{assertOverlayClosed(await overlay());return true;});
   assertHoloCloseClosedIdentity(await call(closedHoloCloseIdentity,trigger,phase),phase);
 };
 const opened=async(width,phase,expected)=>{
   const first=await poll('Holo first native modal',async()=>{const s=await overlay();return s.open?s:null;});
   assertOverlaySnapshot(first,config);
   assert.equal(await call(holdHoloCloseIncarnation,trigger,selector,phase),true);
   const state=await poll('Holo settled native modal and Close',async()=>{
     const s=await overlay(),n=await read(phase);assertOverlaySnapshot(s,{...config,paint:true});
     return !n.finite&&s.modal.opacity===1?n:null;
   });
   assertHoloCloseNativeState(state,width,phase,expected);
   return state;
 };
 let failed=false;
 try{
   for(const width of [1440,320]){
     await viewport(width);
     await setMedia(false,false);
     await visit('/ui/dialog','!!document.querySelector('+JSON.stringify(trigger)+')');
     for(const [variant,role,forced,reduced] of [
       ['default','#e2e8f0',false,false],['primary','#000000',false,false],
       [width===1440?'default':'primary',width===1440?'#e2e8f0':'#000000',true,true],
     ]){
       await setMedia(forced,reduced);
       await call((field,variant)=>{const el=document.querySelector(field);if(!el)throw Error('variant select');el.value=variant;el.dispatchEvent(new Event('change',{bubbles:true}));},field,variant);
       await poll('actual Holo variant provider',()=>call((trigger,role)=>{let el=document.querySelector(trigger);for(;el;el=el.parentElement) if(el.style.getPropertyValue('--hf-dialog-close-focus').trim()===role)return true;return false;},trigger,role));
       const expected={variant,role,forced,reduced};
       assert.equal(await call(beginHoloCloseIdentity,trigger),true);
       // Pointer-open peer: native autofocus may land on Close, but pointer
       // modality must not paint the new keyboard-only outline.
       await click(trigger);const openedPeer=await opened(width,'pointer',expected);
       await send('Input.dispatchMouseEvent',{type:'mouseMoved',x:Math.floor((openedPeer.modal[0]+openedPeer.modal[2])/2),y:Math.floor((openedPeer.modal[1]+openedPeer.modal[3])/2)});
       await settle();
       const peer=await poll('Holo exact settled pointer peer',async()=>{const n=await read('pointer');return !n.finite?n:null;});
       assertHoloCloseNativeState(peer,width,'pointer',expected);
       assert.deepEqual([peer.box,peer.modal],[openedPeer.box,openedPeer.modal]);
       const peerPng=await capture();
       assertHoloCloseCaptureState(peer,await read('pointer'),width,'pointer',expected);
       await key('Escape','Escape',27);await shut('pointer');
       // Actual returned trigger is already the active element. Trusted
       // Enter opens a distinct real Radix modal and must auto-focus its Close.
       await key('Enter','Enter',13);const focused=await opened(width,'keyboard',expected);
       await tab();await settle();const trapped=await read('keyboard');
       assertHoloCloseCaptureState(focused,trapped,width,'keyboard',expected);
       assert.deepEqual(trapped.box,peer.box);assert.deepEqual(trapped.modal,peer.modal);
       assert.deepEqual(trapped.viewport,peer.viewport);
       if(forced)await assertForcedFocus(evaluate,{selector});
       else assert.deepEqual(trapped.paint,trapped.resolved,'normal active outline is not actual Holo provider role');
       assertHoloCloseCaptureState(trapped,await read('keyboard'),width,'keyboard',expected);
       const focusPng=await capture();
       assertHoloCloseCaptureState(trapped,await read('keyboard'),width,'keyboard',expected);
       const ratios=assertHoloDialogClosePaint(await call(decodePair,[peerPng,focusPng],trapped.viewport,positions(trapped)),trapped.paint,width+' '+variant+' forced='+forced);
       // Actual pointer and keyboard dismissal cases cover both modalities.
       if(forced)await click(selector);else await key(' ','Space',32);
       await shut('keyboard');
       console.log('PASS Holo Dialog native Close '+width+' '+variant+' forced='+forced+' actual PNG edges '+ratios.map(n=>n.toFixed(2)).join(', '));
     }
   }
 }catch(error){failed=true;throw error;}
 finally{await cleanupHoloCloseWitness(failed,[()=>evaluate('delete window.__ariseHoloCloseIdentity'),()=>setMedia(false,false),()=>viewport(1440)]);}
}
