import assert from 'node:assert/strict';
import { assertOutlinePixels, outlinePoints, relativePixelContrast } from './outline-pixel-contract.mjs';

const peer = 'data-arise-honey-action-paint-peer';

// Source design is independent of the computed CSS/paint under test. The
// top-left segment runs between 2% of the width and 20% of the height.
export function honeyActionWitnesses({left,top,width:w,height:h}) {
  assert.ok(w >= 16 && h >= 16, 'expected a real menu row, not a collapsed witness');
  const vertices=[[.02*w,0],[w,0],[w,h],[0,h],[0,.2*h]].map(([x,y])=>[x+left,y+top]);
  const edges=vertices.map((a,i)=>{
    const b=vertices[(i+1)%vertices.length], dx=b[0]-a[0],dy=b[1]-a[1],length=Math.hypot(dx,dy);
    const direction=[dx/length,dy/length];
    return {a,length,direction,inward:[-direction[1],direction[0]],diagonal:i===4};
  });
  return edges.flatMap((edge,i)=>{
    const label=(edge.diagonal?'bevel':'straight')+' edge '+i;
    const at=(t,d)=>edge.a.map((v,j)=>v+t*edge.direction[j]+d*edge.inward[j]);
    const count=Math.ceil(edge.length/(edge.diagonal?1:14)),margin=Math.min(.75,edge.length/3);
    const marks=Array.from({length:count+1},(_,n)=>({at:at(margin+(edge.length-2*margin)*n/count,1),label,painted:true}));
    const prev=edges[(i+edges.length-1)%edges.length], bisector=edge.inward.map((v,j)=>v+prev.inward[j]);
    const product=bisector.reduce((sum,v,j)=>sum+v*edge.inward[j],0);
    marks.push({at:edge.a.map((v,j)=>v+bisector[j]/product),label:'join '+i,painted:true});
    for (const depth of [-2.5,5]) marks.push({at:at(edge.length/2,depth),label:label+(depth<0?' exterior':' interior'),painted:false});
    if(!edge.diagonal) marks.push({at:at(edge.length/2,0),label:label+' thickness',painted:true,thickness:2,inward:edge.inward});
    return marks;
  });
}

function actionSnapshot(selector, expectedHost) {
  const el=document.querySelector(selector);
  if(!el) return null;
  const r=el.getBoundingClientRect(), s=getComputedStyle(el), p=getComputedStyle(el,'::before');
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=1;
  const ctx=canvas.getContext('2d',{willReadFrequently:true});
  ctx.fillStyle=p.backgroundColor;ctx.fillRect(0,0,1,1);
  const rgba=[...ctx.getImageData(0,0,1,1).data];
  const system=document.createElement('span');
  system.style.cssText='position:absolute;visibility:hidden;color:Highlight;forced-color-adjust:none';
  document.body.append(system);
  const highlight=getComputedStyle(system).color;
  system.remove();
  const transitions=el.getAnimations().filter(animation=>
    (animation.transitionProperty==='background-color'||animation.transitionProperty==='color')&&
    (animation.pending||animation.playState==='running'||animation.playState==='paused')
  ).map(animation=>animation.transitionProperty).sort();
  const restore=window.__ariseHoneyActionHost;
  if(expectedHost && !restore) window.__ariseHoneyActionHost=el;
  return {box:{left:r.left,top:r.top,width:r.width,height:r.height},viewport:[innerWidth,innerHeight],dpr:devicePixelRatio,
    role:el.getAttribute('role'), tag:el.tagName, text:el.textContent.trim(),focus:el===document.activeElement,
    focusVisible:el.matches(':focus-visible'),highlighted:el.hasAttribute('data-highlighted'),
    owned:el.classList.contains('arise-honey-dropdown-action'), same:!restore||restore===el,
    clip:s.clipPath, ring:p.clipPath, content:p.content, pointer:p.pointerEvents, outline:s.outlineStyle,
    color:p.backgroundColor,rgba,highlight,forced:matchMedia('(forced-colors: active)').matches,
    focusPaint:{fill:s.backgroundColor,ink:s.color,transitions},
    hit:el.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)),
    menuId:el.closest('[role="menu"]')?.id??null,ref:el.dataset.honeyActionRef??null,
    href:el.getAttribute('href'), callerOutline:s.outlineWidth, callerClip:s.clipPath};
}

function actionEntrySnapshot(triggerSelector,itemSelector) {
  const trigger=document.querySelector(triggerSelector),item=document.querySelector(itemSelector);
  const menu=item?.closest('[role="menu"]');
  const active=document.activeElement;
  return {
    expanded:trigger?.tagName==='BUTTON'&&trigger.getAttribute('aria-expanded')==='true',
    linked:!!menu?.id&&trigger?.getAttribute('aria-controls')===menu.id,
    open:menu?.tagName==='DIV'&&menu.getAttribute('data-state')==='open',
    target:active?.matches(':focus-visible')?(active===menu?'menu':active===item?'first':null):null,
  };
}

// Read actual initial menu/keyboard state only after the unchanged focus gate fails.
function initialActionFailure(triggerSelector,itemSelector) {
  const trigger=document.querySelector(triggerSelector),item=document.querySelector(itemSelector);
  const menu=item?.closest('[role="menu"]')??document.getElementById(trigger?.getAttribute('aria-controls')??'');
  const inspect=el=>{
    if(!el)return null;
    const r=el.getBoundingClientRect(),s=getComputedStyle(el),p=getComputedStyle(el,'::before');
    const hit=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);
    return {id:el.id,tag:el.tagName,role:el.getAttribute('role'),state:el.getAttribute('data-state'),
      expanded:el.getAttribute('aria-expanded'),controls:el.getAttribute('aria-controls'),side:el.getAttribute('data-side'),
      box:[r.left,r.top,r.width,r.height],focus:el===document.activeElement,focusVisible:el.matches(':focus-visible'),
      highlighted:el.hasAttribute('data-highlighted'),hit:!!hit&&el.contains(hit),
      hitId:hit?.id??null,hitRole:hit?.getAttribute('role')??null,
      pointer:s.pointerEvents,display:s.display,visibility:s.visibility,transform:s.transform,clip:s.clipPath,
      pseudo:p.content,inert:!!el.closest('[inert]')};
  };
  return {viewport:[innerWidth,innerHeight,devicePixelRatio],scroll:[scrollX,scrollY],
    forced:matchMedia('(forced-colors: active)').matches,reduced:matchMedia('(prefers-reduced-motion: reduce)').matches,
    trigger:inspect(trigger),menu:inspect(menu),item:inspect(item),active:inspect(document.activeElement),
    popper:inspect(menu?.closest('[data-radix-popper-content-wrapper]')),events:window.__ariseHoneyKeyTrace?.events??[]};
}

function hasStableNativeAction(s) {
  return s?.same&&s.focus&&s.focusVisible&&s.highlighted&&s.hit&&
    !!s.focusPaint?.fill&&!!s.focusPaint.ink&&s.focusPaint.transitions.length===0;
}

export async function waitForHoneyFocusedAction({poll,readEntry,enterMenu,readAction,settle,readFailure,health,report=message=>console.error(message)}) {
  let entryTarget=null;
  try {
    const row=await poll('trusted native Honey Menu focused action',async()=>{
      if(!entryTarget){
        const entry=await readEntry();
        if(!entry?.expanded||!entry.linked||!entry.open||(entry.target!=='menu'&&entry.target!=='first')) return null;
        entryTarget=entry.target;
        // When Enter leaves the linked native menu itself focused, use
        // Radix's menu-container ArrowDown path once to reach the first item.
        // If native entry already focused that item, do not advance it.
        if(entryTarget==='menu') await enterMenu();
      }
      const before=await readAction();
      if(!hasStableNativeAction(before)) return null;
      // The native focus fill and ink can still be transitioning when focus
      // arrives. Compare two painted frames without changing native styling.
      await settle();
      const after=await readAction();
      return hasStableNativeAction(after)&&before.focusPaint.fill===after.focusPaint.fill&&
        before.focusPaint.ink===after.focusPaint.ink?after:null;
    },health);
    return {row,entryTarget};
  } catch(error) {
    try {report('Honey initial native focus diagnostic: '+JSON.stringify(await readFailure()));}
    catch(diagnosticError) {report('Honey initial native focus diagnostic unavailable: '+String(diagnosticError));}
    throw error;
  }
}

// Recover physical coverage from actual A / the identical layout with only
// the pseudo paint hidden / restored A. A source color or filled polygon is
// not a substitute for the original focused native pixels.
async function sampleAction({pngs,viewport,samples,color}) {
  const all=samples.flatMap(x=>x.points), left=Math.min(...all.map(p=>p[0])), top=Math.min(...all.map(p=>p[1]));
  const width=Math.max(...all.map(p=>p[0]))-left+1,height=Math.max(...all.map(p=>p[1]))-top+1;
  const imageData=async base64=>{
    const image=await createImageBitmap(new Blob([Uint8Array.from(atob(base64),c=>c.charCodeAt(0))],{type:'image/png'}));
    try{
      if(image.width!==viewport[0]||image.height!==viewport[1])throw Error('Unexpected native focus screenshot size');
      const c=document.createElement('canvas');c.width=width;c.height=height;
      const ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(image,-left,-top);
      return ctx.getImageData(0,0,width,height).data;
    }finally{image.close();}
  };
  const [a,b,restored]=await Promise.all(pngs.map(imageData));
  let drift=0;
  const pairs=samples.map(({points})=>points.map(([x,y])=>{
    const i=4*((y-top)*width+x-left);
    const aa=Array.from(a.slice(i,i+3)),bb=Array.from(b.slice(i,i+3));
    drift=Math.max(drift,...aa.map((v,k)=>Math.abs(v-restored[i+k])));
    const span=bb.map((v,k)=>color[k]-v), denom=span.reduce((v,n)=>v+n*n,0);
    const fraction=denom ? span.reduce((v,n,k)=>v+n*(aa[k]-bb[k]),0)/denom : 0;
    return {a:aa,b:bb,coverage:Math.round(255*Math.max(0,Math.min(1,fraction)))};
  }));
  return {pairs,drift};
}

export function assertHoneyActionSamples(probes,pairs,drift,label) {
  assert.ok(drift<=3,label+' restored native paint drift '+drift);
  const deltas=pairs.map((pix,i)=>probes[i].thickness?pix.reduce((s,p)=>s+p.coverage,0):Math.max(...pix.map(p=>p.coverage)));
  assertOutlinePixels(probes,deltas,label);
  for(const edge of ['straight edge 0','straight edge 1','straight edge 2','straight edge 3','bevel edge 4']){
    const entries=probes.flatMap((p,i)=>p.label===edge&&!p.thickness?pairs[i]:[]);
    assert.ok(entries.length>=3,label+' missing real pixels for '+edge);
    assert.ok(Math.max(...entries.map(p=>relativePixelContrast(p.a,p.b)))>=3,label+' original paint lacks distinction at '+edge);
  }
}

async function drawAction({send,evaluate,settle},selector,before) {
  const probes=honeyActionWitnesses(before.box);
  const samples=probes.map(p=>({points:outlinePoints(p)}));
  const label='actual Honey action focus @ '+before.viewport[0]+' '+(before.forced?'forced':'normal');
  assert.ok(samples.every(s=>s.points.length&&s.points.every(([x,y])=>x>=0&&y>=0&&x<before.viewport[0]&&y<before.viewport[1])),label+' offscreen samples');
  const capture=async()=>{const {data}=await send('Page.captureScreenshot',{format:'png',fromSurface:true,captureBeyondViewport:false});assert.ok(data,label);return data;};
  const args=JSON.stringify(selector), attr=JSON.stringify(peer);
  const baseline=await evaluate('('+actionSnapshot.toString()+')('+args+',true)');
  assert.deepEqual(baseline,before,label+' native focus fill changed before original capture');
  const first=await capture();
  let hidden,restored;
  try{
    await evaluate('((sel,attr)=>{const el=document.querySelector(sel);if(!el||document.getElementById(attr))throw Error("invalid paint peer");el.setAttribute(attr,"");const css=document.createElement("style");css.id=attr;css.textContent="["+attr+"]::before{background-color:transparent !important}";document.head.append(css);})('+args+','+attr+')');
    await settle();
    const state=await evaluate('('+actionSnapshot.toString()+')('+args+',true)');
    assert.deepEqual(state.box,before.box,label+' hidden paint shifted row');
    assert.equal(state.rgba[3],0,label+' peer did not isolate the pseudo');
    assert.equal(state.ring,before.ring,label+' peer changed focus geometry');
    assert.deepEqual(state.focusPaint,before.focusPaint,label+' peer changed native fill/ink');
    assert.ok(state.same&&state.focus&&state.hit,label+' hidden peer changed native focus/hit');
    hidden=await capture();
  }finally{
    await evaluate('((sel,attr)=>{document.getElementById(attr)?.remove();document.querySelector(sel)?.removeAttribute(attr);})('+args+','+attr+')');
    await settle();
  }
  const last=await evaluate('('+actionSnapshot.toString()+')('+args+',true)');
  assert.deepEqual(last,before,label+' paint and native host did not restore');
  restored=await capture();
  const {pairs,drift}=await evaluate('('+sampleAction.toString()+')('+JSON.stringify({pngs:[first,hidden,restored],viewport:before.viewport,samples,color:before.rgba.slice(0,3)})+')');
  assertHoneyActionSamples(probes,pairs,drift,label);
}

export async function assertHoneyDropdownActions({send,evaluate,poll,settle,viewport,setMedia,visit,health=()=>{}}) {
  const gallery=!!visit, prefix=gallery?'gallery':'consumer';
  const trigger='#'+prefix+'-honey-action-trigger', item='#'+prefix+'-honey-action-first', next='#'+prefix+'-honey-action-next';
  const callerBefore='#'+prefix+'-honey-action-caller-before';
  const q=JSON.stringify;
  const call=(f,...args)=>evaluate('('+f.toString()+')('+args.map(q).join(',')+')');
  const press=async(key,code,vk)=>{
    const params={key,code,windowsVirtualKeyCode:vk,nativeVirtualKeyCode:vk};
    await send('Input.dispatchKeyEvent',{...params,type:'keyDown'});
    await send('Input.dispatchKeyEvent',{...params,type:'keyUp'});
  };
  const media=setMedia??(async(forced,reduced)=>{await send('Emulation.setEmulatedMedia',{features:[
    {name:'forced-colors',value:forced?'active':'none'},{name:'prefers-reduced-motion',value:reduced?'reduce':'no-preference'}
  ]});await settle();});
  try{
    if(visit) await visit('/ui/dropdown-menu','document.querySelectorAll("[data-showcase-family] button").length===21');
    for(const [width,forced] of [[1440,false],[320,true]]){
      await media(forced,forced);
      await viewport(width);
      await call(sel=>{const t=document.querySelector(sel);if(!t)throw Error('Missing native Honey Dropdown button');t.scrollIntoView({block:'center',behavior:'instant'});},trigger);
      await settle();
      await call(sel=>{
        const t=document.querySelector(sel);
        const tabs=[...document.querySelectorAll('button:not([disabled]),a[href],input:not([disabled]),[tabindex]')].filter(el=>el.tabIndex>=0&&el.getClientRects().length>0&&!el.closest('[inert]'));
        const before=tabs[tabs.indexOf(t)-1];
        if(!before)throw Error('Missing prior native tab stop');
        before.focus({preventScroll:true});
        const log=[]; const record=e=>{if(['Tab','Enter','ArrowDown','Escape'].includes(e.key))log.push([e.key,e.isTrusted]);};
        const events=[],types=['keydown','keyup','focusin','focusout','pointermove','pointerdown','pointerup'];
        const observe=e=>{
          const target=e.target,active=document.activeElement;
          if(e.type==='pointermove'&&events.at(-1)?.type==='pointermove'&&events.at(-1)?.target===target?.id)return;
          const event={type:e.type,time:Math.round(performance.now()*10)/10,key:e.key??null,trusted:e.isTrusted,
            target:target?.id??null,role:target?.getAttribute?.('role')??null,tag:target?.tagName??null,
            active:active?.id??null,activeRole:active?.getAttribute?.('role')??null,
            triggerExpanded:t?.getAttribute('aria-expanded')??null};
          if(e.type.startsWith('pointer'))event.point=[e.clientX,e.clientY];
          events.push(event);if(events.length>36)events.shift();
        };
        document.addEventListener('keydown',record,true);
        for(const type of types)document.addEventListener(type,observe,{capture:true,passive:true});
        window.__ariseHoneyKeyTrace={log,record,events,types,observe};
      },trigger);
      await press('Tab','Tab',9);
      assert.equal(await call(sel=>document.activeElement===document.querySelector(sel),trigger),true,'actual Tab did not reach Honey Dropdown');
      await press('Enter','Enter',13);
      const {row:state,entryTarget}=await waitForHoneyFocusedAction({
        poll,settle,readEntry:()=>call(actionEntrySnapshot,trigger,item),
        enterMenu:()=>press('ArrowDown','ArrowDown',40),
        readAction:()=>call(actionSnapshot,item,true),health,
        readFailure:()=>call(initialActionFailure,trigger,item),
      });
      assert.deepEqual([state.role,state.tag,state.owned,state.same,state.pointer,state.outline,state.forced],['menuitem','DIV',true,true,'none','none',forced]);
      assert.match(state.clip,/^polygon\(2% 0(?:px)?,\s*100% 0(?:px)?,\s*100% 100%,\s*0(?:px)? 100%,\s*0(?:px)? 20%/);
      assert.ok(state.box.width>=212&&state.box.height>=24,'active row is not a visible wide-bevel witness');
      assert.match(state.ring,/^polygon\(evenodd,/);
      assert.equal(state.content,'""');
      assert.ok(state.rgba[3]>0);
      if(forced) assert.equal(state.color,state.highlight);
      if(!gallery) assert.equal(state.ref,'DIV','caller ref did not attach to the native row');
      const linkage=await call((sel,id)=>{const t=document.querySelector(sel);return [t?.getAttribute('aria-expanded'),t?.getAttribute('aria-controls')===id];},trigger,state.menuId);
      assert.deepEqual(linkage,['true',true],'native trigger and menu portal are not linked');
      await drawAction({send,evaluate,settle},item,state);
      await press('ArrowDown','ArrowDown',40);
      const moved=await poll('trusted Honey Menu roving action',async()=>{
        const s=await call(actionSnapshot,next,false);return s?.focus&&s.hit?s:null;
      },health);
      assert.equal(moved.role,'menuitem');
      assert.equal(moved.menuId,state.menuId);
      if(!gallery){
        assert.deepEqual([moved.tag,moved.href,moved.owned,moved.callerClip],['A','#honey-action-reference',false,'none']);
        assert.equal(moved.ref,'A','caller Slot ref did not attach to the native link');
        assert.equal(await call(sel=>document.querySelector(sel)?.getAttribute('aria-disabled'),'#consumer-honey-action-blocked'),'true');
      }
      assert.equal(await call(sel=>[...document.querySelectorAll(sel)].every(el=>el!==document.activeElement&&getComputedStyle(el,'::before').content==='none'),item),true,'previous menu row retained a focus contour');
      await press('ArrowDown','ArrowDown',40);
      const decoration=await poll('trusted Honey Menu caller pseudo action',async()=>{
        const s=await call(actionSnapshot,callerBefore,false);return s?.focus&&s.hit?s:null;
      },health);
      assert.deepEqual([decoration.role,decoration.tag,decoration.menuId,decoration.owned,decoration.content,decoration.ring,decoration.pointer],
        ['menuitem','DIV',state.menuId,false,'"+"','none','auto'],'caller ::before must remain native and unclaimed by the contour');
      assert.match(decoration.clip,/^polygon\(2% 0(?:px)?,\s*100% 0(?:px)?,\s*100% 100%,\s*0(?:px)? 100%,\s*0(?:px)? 20%/);
      if(!gallery) assert.equal(decoration.ref,'DIV','caller decoration ref did not attach to the native row');
      await press('Escape','Escape',27);
      await poll('Honey Menu closes and restores native trigger',async()=>await call((t,a)=>document.querySelector(t)===document.activeElement&&!document.querySelector(a),trigger,item),health);
      const trace=await call(()=>{
        const t=window.__ariseHoneyKeyTrace;
        document.removeEventListener('keydown',t.record,true);
        for(const type of t.types)document.removeEventListener(type,t.observe,true);
        delete window.__ariseHoneyKeyTrace;delete window.__ariseHoneyActionHost;return t.log;
      });
      const firstRowEntry=entryTarget==='menu'?[['ArrowDown',true]]:[];
      assert.deepEqual(trace,[['Tab',true],['Enter',true],...firstRowEntry,['ArrowDown',true],['ArrowDown',true],['Escape',true]]);
    }
  }finally{
    await call(()=>{
      const t=window.__ariseHoneyKeyTrace;
      if(t){
        document.removeEventListener('keydown',t.record,true);
        for(const type of t.types)document.removeEventListener(type,t.observe,true);
      }
      delete window.__ariseHoneyKeyTrace;delete window.__ariseHoneyActionHost;
    });
    await media(false,false);
    await viewport(1440);
  }
}
