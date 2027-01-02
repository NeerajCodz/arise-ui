import assert from 'node:assert/strict';
import { relativePixelContrast } from './outline-pixel-contract.mjs';

const selector='[data-raised-radio-form]';
const ids=['r1-raised','locked-raised','r2-raised'];
const values=['option1','locked','option2'];
const opaque=p=>Array.isArray(p)&&p.length===4&&p[3]===255&&p.every(x=>Number.isInteger(x)&&x>=0&&x<=255);
const exact=(a,b)=>Array.isArray(a)&&Array.isArray(b)&&a.length===4&&b.length===4&&a.every((x,i)=>x===b[i]);
const near=(a,b)=>opaque(a)&&opaque(b)&&a.slice(0,3).every((x,i)=>Math.abs(x-b[i])<=2);
const contrast=(a,b)=>relativePixelContrast(a.slice(0,3),b.slice(0,3));
const center=([l,t,r,b])=>[(l+r)/2,(t+b)/2];

function shadowLayers(value) {
  if(value==='none')return [];
  if(typeof value!=='string'||!value)return null;
  const layers=value.split(/, (?=rgba?\()/).map(layer=>{
    const m=/^rgba?\([^)]*\) (-?[\d.]+)px (-?[\d.]+)px (-?[\d.]+)px (-?[\d.]+)px$/.exec(layer);
    return m?m.slice(1).map(Number):null;
  });
  return layers.every(layer=>layer?.every(Number.isFinite))?layers.filter(layer=>layer.some(n=>n!==0)):null;
}

// Passive chronology only: no focus, DOM writes, layout read or timers. The
// bounded trace is copied into the existing observation and stripped before
// the original readiness and physical equality oracles see that observation.
export function observeRaisedFocusTransitions(doc,forced,reduced,limit=96){
  const events=[];let sequence=0;
  const describe=node=>typeof node?.tagName==='string'?{
    tag:node.tagName,id:node.id||null,role:node.getAttribute('role'),tab:node.tabIndex??null
  }:null;
  const record=(event,name=event.type,media=false)=>{
    try{
      if(name==='keydown'&&event.key!=='Tab')return;
      const entry={sequence:++sequence,event:name,key:name==='keydown'?event.key:null,
        button:typeof event.button==='number'?event.button:null,trusted:event.isTrusted===true,
        target:media?null:describe(event.target),related:media?null:describe(event.relatedTarget),
        active:describe(doc.activeElement),forced:forced.matches,reduced:reduced.matches};
      if(events.length>=limit)events.shift();
      events.push(entry);
    }catch{/* A passive diagnostic cannot interrupt native event handling. */}
  };
  const types=['pointerdown','pointerup','keydown','focusin','focusout'];
  const native=event=>record(event),forcedChange=event=>record(event,'media:forced',true),reducedChange=event=>record(event,'media:reduced',true);
  for(const type of types)doc.addEventListener(type,native,{capture:true,passive:true});
  forced.addEventListener('change',forcedChange,{passive:true});
  reduced.addEventListener('change',reducedChange,{passive:true});
  return {snapshot:()=>events.slice(),cleanup:()=>{
    for(const type of types)doc.removeEventListener(type,native,true);
    forced.removeEventListener('change',forcedChange);reduced.removeEventListener('change',reducedChange);
  }};
}

export function createRaisedReadinessTrace(read,emit=console.error){
  let lastTrace=[],lastEntry=null;
  const nativeRead=async(...args)=>{
    const observation=await read(...args);
    if(!observation){lastTrace=[];lastEntry=null;return observation;}
    const {transitionTrace,entryBoundary,...native}=observation;lastTrace=transitionTrace??[];lastEntry=entryBoundary??null;
    return native;
  };
  return {read:nativeRead,readEntry:async(...args)=>({native:await nativeRead(...args),entry:lastEntry}),emitFailure:line=>{
    emit(line);
    emit('FAILURE RECEIPT: original Raised transition chronology '+JSON.stringify(lastTrace));
  }};
}

function readRaised(formSelector,ids,install=false,observeTransitions) {
  const form=document.querySelector(formSelector),group=form?.querySelector('[role=radiogroup]');
  if(!(form instanceof HTMLFormElement)||!group)return null;
  if(install){
    const keys=[],on=event=>keys.push([event.type,event.key??null,event.target.id,event.isTrusted]);
    const transitions=observeTransitions(document,matchMedia('(forced-colors: active)'),matchMedia('(prefers-reduced-motion: reduce)'));
    form.addEventListener('keydown',on);form.addEventListener('click',on);
    window.__ariseRaisedRadio={nodes:ids.map(id=>document.getElementById(id)),form,group,keys,transitions,cleanup:()=>{
      try{form.removeEventListener('keydown',on);form.removeEventListener('click',on);}
      finally{transitions.cleanup();}
    }};
  }
  const held=window.__ariseRaisedRadio;
  const c=document.createElement('canvas');c.width=c.height=1;const ctx=c.getContext('2d');
  const rgba=value=>{
    if(!CSS.supports('color',value))return null;
    ctx.clearRect(0,0,1,1);ctx.fillStyle=value;ctx.fillRect(0,0,1,1);return [...ctx.getImageData(0,0,1,1).data];
  };
  const swatch=document.createElement('i');swatch.style.cssText='position:fixed;visibility:hidden;forced-color-adjust:none';document.body.append(swatch);
  let system;
  try{system=['ButtonFace','ButtonText','Highlight','Canvas'].map(role=>{swatch.style.color=role;return rgba(getComputedStyle(swatch).color);});}
  finally{swatch.remove();}
  const box=node=>{const {left,top,right,bottom}=node.getBoundingClientRect();return [left,top,right,bottom];};
  const rows=ids.map((id,index)=>{
    const node=document.getElementById(id);
    if(!(node instanceof HTMLButtonElement))return null;
    const cs=getComputedStyle(node),mark=node.querySelector('svg.lucide-circle'),markStyle=mark&&getComputedStyle(mark),rect=box(node),x=(rect[0]+rect[2])/2,y=(rect[1]+rect[3])/2;
    const proxies=[...form.querySelectorAll('input[type=radio]')].filter(input=>input.value===node.value),proxy=proxies[0];
    const hit=document.elementFromPoint(x,y);
    return {id,tag:node.tagName,type:node.type,role:node.getAttribute('role'),value:node.value,
      checked:node.getAttribute('aria-checked'),state:node.dataset.state,disabled:node.disabled,ref:node.dataset.raisedRadioRef,
      linked:node.labels?.length===1&&node.labels[0].control===node&&node.labels[0].htmlFor===id,
      group:node.closest('[role=radiogroup]')===group,form:node.form===form,same:held?.nodes[index]===node,
      proxy:proxies.length===1&&proxy.form===form&&proxy.type==='radio'&&proxy.name==='raised-choice'&&proxy.required&&proxy.disabled===node.disabled&&proxy.checked===(node.getAttribute('aria-checked')==='true'),
      focused:document.activeElement===node,focusVisible:node.matches(':focus-visible'),tab:node.tabIndex,active:node.matches(':active'),
      hit:hit===node||node.contains(hit),box:rect,markBox:mark?box(mark):null,markFill:markStyle?rgba(markStyle.fill):null,
      border:[cs.borderTopWidth,cs.borderRightWidth,cs.borderBottomWidth,cs.borderLeftWidth],
      radius:[cs.borderTopLeftRadius,cs.borderTopRightRadius,cs.borderBottomRightRadius,cs.borderBottomLeftRadius],
      clip:cs.clipPath,outline:[cs.outlineStyle,cs.outlineWidth,cs.outlineOffset],focusInk:rgba(cs.outlineColor),edges:[cs.borderTopColor,cs.borderRightColor,cs.borderBottomColor,cs.borderLeftColor].map(rgba),
      background:rgba(cs.backgroundColor),ink:rgba(cs.color),palette:['--ra-accent','--df-accent-foreground','--df-ring'].map(k=>rgba(cs.getPropertyValue(k).trim())),
      translate:cs.translate,shadow:cs.boxShadow,adjust:cs.forcedColorAdjust,pending:node.getAnimations().some(a=>a.pending||a.playState==='running')
    };
  });
  return {width:innerWidth,height:innerHeight,page:document.documentElement.scrollWidth,dpr:devicePixelRatio,scroll:[scrollX,scrollY],
    forced:matchMedia('(forced-colors: active)').matches,reduced:matchMedia('(prefers-reduced-motion: reduce)').matches,
    group:group.getAttribute('role'),orientation:group.getAttribute('aria-orientation'),required:group.getAttribute('aria-required'),label:group.getAttribute('aria-label'),
    form:[...new FormData(form)],valid:form.checkValidity(),system,rows,keys:held?.keys??[],transitionTrace:held?.transitions.snapshot()??[],
    entryBoundary:{same:held?.form===form&&held?.group===group,groupFocused:document.activeElement===group,groupTab:group.tabIndex,groupId:group.id}};
}

export function probesFor(row){
  const [l,t,r,b]=row.box,[x,y]=center(row.box),p=(x,y)=>[Math.floor(x),Math.floor(y)];
  return {edges:[p(l+1,y),p(x,t+1),p(r-1,y),p(x,b-1)],
    // Right/bottom start at the first whole exterior pixel cell, not a
    // fractional cell that still intersects the native host's rim.
    adjacent:[p(l-1,y),p(x,t-1),p(Math.ceil(r),y),p(x,Math.ceil(b))],
    quiet:[p(l-6,y),p(l-7,y),p(l-5,y)],gap:[p(l-1,y),p(l-2,y)],
    focus:[p(l-3,y),p(l-4,y)],mark:[p(x,y)],face:[p(x+6,y)]};
}
async function readPNG(png,w,h,requests){
  const image=await createImageBitmap(new Blob([Uint8Array.from(atob(png),x=>x.charCodeAt(0))],{type:'image/png'}));
  try{
    if(image.width!==w||image.height!==h)throw Error('actual Raised viewport PNG dimensions');
    const all=requests.flatMap(row=>Object.values(row).flat()),left=Math.min(...all.map(x=>x[0])),top=Math.min(...all.map(x=>x[1]));
    const width=Math.max(...all.map(x=>x[0]))-left+1,height=Math.max(...all.map(x=>x[1]))-top+1;
    const c=document.createElement('canvas');c.width=width;c.height=height;const ctx=c.getContext('2d');ctx.drawImage(image,-left,-top);
    const data=ctx.getImageData(0,0,width,height).data;
    return requests.map(probes=>Object.fromEntries(Object.entries(probes).map(([key,points])=>[key,points.map(([x,y])=>{const i=4*((y-top)*width+x-left);return [...data.slice(i,i+4)];})])));
  }finally{image.close();}
}

// The two enabled original controls share one roving radio stop. Test exact
// native geometry and real opaque screenshot pixels, including independently
// measured source-over Highlight when the system role is translucent.
export function assertRaisedRadioPaint(s,p,{width,selected,variant='default',reduced=false,forced=false},after){
  const name='Raised radio '+variant+' '+width+' '+selected;
  assert.deepEqual([s.width,s.dpr,s.reduced,s.forced,s.group,s.orientation,s.required,s.label,s.valid],
    [width,1,reduced,forced,'radiogroup','vertical','true','raised preview choices',true],name+' real radio group');
  assert.ok(s.page<=width,name+' no horizontal overflow');
  assert.deepEqual(s.form,[['raised-choice',selected]],name+' actual FormData selected only');
  assert.deepEqual(after,s,name+' same full native observation after original PNG');
  assert.equal(s.rows.length,3);assert.equal(p.length,2);
  const receipts=[];
  for(let i=0;i<3;i++){
    const row=s.rows[i],checked=row.value===selected,disabled=i===1,focused=checked;
    assert.deepEqual([row.id,row.tag,row.type,row.role,row.value,row.checked,row.state,row.disabled,row.ref,row.linked,row.group,row.form,row.same,row.proxy,row.pending],
      [ids[i],'BUTTON','button','radio',values[i],String(checked),checked?'checked':'unchecked',disabled,'BUTTON',true,true,true,true,true,false],name+' native host/label/hidden input/ref '+i);
    assert.equal(row.tab,checked?0:-1,name+' one roving stop');
    assert.deepEqual([row.focused,row.focusVisible,row.active],[focused,focused,false],name+' actual native keyboard focus');
    assert.deepEqual([row.border,row.radius,row.clip],[Array(4).fill('2px'),Array(4).fill('4px'),'none'],name+' native continuous 2px raised radius');
    if(disabled){assert.equal(row.markBox,null,name+' disabled never selected');continue;}
    const [l,t,r,b]=row.box;
    assert.ok(l>=0&&r<=width&&t>=0&&b<=s.height&&Math.abs(r-l-20)<.51&&Math.abs(b-t-20)<.51&&row.hit,name+' actual contained 20px native host');
    assert.deepEqual(shadowLayers(row.shadow),forced?[]:[[2,2,0,0]],name+' ordinary unpressed raised depth, forced quiet');
    assert.equal(row.translate,'none',name+' no unpressed translation');
    const [accent,pair,ring]=row.palette,[face,text,highlight,canvas]=s.system;
    assert.deepEqual(accent,variant==='primary'?[6,182,212,255]:[100,116,139,255],name+' unchanged authored accent');
    assert.deepEqual(pair,variant==='primary'?[0,0,0,255]:[255,255,255,255],name+' provider pair');
    const expectedEdge=forced?text:ring,expectedFace=forced?face:checked?accent:[0,0,0,0],expectedInk=forced?text:checked?pair:accent;
    assert.ok(row.edges.length===4&&row.edges.every(pixel=>exact(pixel,expectedEdge))&&exact(row.background,expectedFace)&&exact(row.ink,expectedInk),name+' exact native paint roles');
    if(forced)assert.equal(row.adjust,'none',name+' explicit true system role ownership');
    const pixels=p[i===0?0:1];
    assert.ok(pixels.edges.length===4&&pixels.edges.every(pixel=>near(pixel,expectedEdge)),name+' four actual native rim strokes');
    for(const k of ['adjacent','quiet','gap','focus','mark','face'])assert.ok(pixels[k]?.every(opaque),name+' opaque actual screenshot samples '+k);
    assert.deepEqual([pixels.adjacent.length,pixels.quiet.length,pixels.gap.length,pixels.focus.length,pixels.mark.length,pixels.face.length],[4,3,2,2,1,1]);
    const edgeContrast=Math.min(...pixels.edges.map((pixel,j)=>contrast(pixel,pixels.adjacent[j])));
    assert.ok(edgeContrast>=3,name+' actual rim/backing contrast');
    let markContrast=null,focusContrast=null;
    if(checked){
      const [mx,my]=center(row.markBox??[]),[x,y]=center(row.box);
      assert.ok(row.markBox&&row.markBox[2]-row.markBox[0]>=9&&row.markBox[3]-row.markBox[1]>=9&&Math.abs(mx-x)<.51&&Math.abs(my-y)<.51,name+' original 10px centered native SVG');
      assert.ok(exact(row.markFill,expectedInk)&&near(pixels.mark[0],expectedInk)&&near(pixels.face[0],expectedFace),name+' original PNG native mark and accent face');
      markContrast=contrast(pixels.mark[0],pixels.face[0]);
      assert.ok(markContrast>=3,name+' actual selected dot contrast');
      assert.deepEqual(row.outline,['solid','2px','2px'],name+' native focus width and clear offset');
      const focusSource=forced?highlight:ring;
      assert.ok(exact(row.focusInk,focusSource),name+' exact focus role');
      if(forced)assert.ok(opaque(canvas)&&[...pixels.quiet,...pixels.gap].every(pixel=>exact(pixel,canvas)),name+' independent system Canvas backing and clear gap');
      else assert.ok(pixels.gap.every(pixel=>!near(pixel,focusSource)),name+' clear actual focus gap');
      const quiet=pixels.quiet[0],expected=[...quiet.slice(0,3).map((v,j)=>Math.round((focusSource[j]*focusSource[3]+v*(255-focusSource[3]))/255)),255];
      assert.ok(pixels.focus.every(pixel=>near(pixel,expected)),name+' actual two opaque source-over focus pixels');
      focusContrast=Math.min(...pixels.focus.flatMap(pixel=>[...pixels.quiet,...pixels.gap].map(backing=>contrast(pixel,backing))));
      assert.ok(focusContrast>=3,name+' actual 2px focus/backing contrast');
    }else{
      assert.equal(row.markBox,null,name+' unchecked native mark absent');
      assert.equal(row.markFill,null,name+' unchecked native visual mark absent');
      if(forced)assert.ok(near(pixels.mark[0],face)&&near(pixels.face[0],face),name+' forced unchecked face has no dot');
    }
    receipts.push({value:row.value,edgeContrast:+edgeContrast.toFixed(3),markContrast:markContrast===null?null:+markContrast.toFixed(3),focusContrast:focusContrast===null?null:+focusContrast.toFixed(3),focusSource:checked?row.focusInk:null,actualFocus:checked?pixels.focus:null});
  }
  return receipts;
}

// This receipt never substitutes pixels or accepts another backing. It reports
// the original PNG and passive native snapshot only if the strict rim oracle
// throws, including pixel-cell geometry on the normal axis of all four sides.
export function assertRaisedRadioPaintWithRimReceipt(s,p,settings,after,requests,emit=console.log){
  try{return assertRaisedRadioPaint(s,p,settings,after);}
  catch(error){
    if(error?.code==='ERR_ASSERTION'&&String(error.message).includes(' actual rim/backing contrast')){
      try{
        const sides=['left','top','right','bottom'];
        const rows=[0,2].map((index,j)=>{
          const row=s.rows[index],pixels=p[j],coords=requests[j];
          const geometry=(point,k)=>{
            const axis=k%2,v=point[axis],low=row.box[axis],high=row.box[axis+2];
            const overlap=Math.max(0,Math.min(high,v+1)-Math.max(low,v));
            return {point,normalAxis:axis===0?'x':'y',pixelInterval:[v,v+1],hostInterval:[low,high],hostOverlap:overlap,fullyExterior:overlap===0};
          };
          return {id:row.id,role:row.edges,side:sides.map((side,k)=>({
            side,edge:{rgba:pixels.edges[k],...geometry(coords.edges[k],k)},
            adjacent:{rgba:pixels.adjacent[k],...geometry(coords.adjacent[k],k)},
            contrast:contrast(pixels.edges[k],pixels.adjacent[k]),
          }))};
        });
        emit('FAILURE RECEIPT: original Raised rim/backing '+JSON.stringify({settings,before:s,after,requests,pixels:p,rows}));
      }catch{/* The original strict assertion remains authoritative even if logging fails. */}
    }
    throw error;
  }
}

export function assertRaisedPress(before,pressed,{reduced=false,forced=false}){
  assert.ok(pressed.same&&pressed.active&&pressed.checked===before.checked,'actual same held pressed native radio');
  const moving=!reduced&&!forced;
  assert.ok(before.box.every((x,i)=>Math.abs(pressed.box[i]-x-(moving?1:0))<.51),'actual 1px authored press only in ordinary media');
  assert.equal(pressed.translate,moving?'1px 1px':'none','native press translate role');
  assert.deepEqual(shadowLayers(pressed.shadow),forced?[]:[[moving?1:2,moving?1:2,0,0]],'ordinary raised pressed depth, static preference');
}

// Preserve the exact original poll and native readiness gate. Only a failed
// readiness timeout may report the last existing snapshot; never take an
// extra read, recover focus, change media, or accept different readiness.
export async function waitForRaisedNativeRadio({poll,settle,read},{width,selected,reduced=false,forced=false},emit=console.error){
  const label='actual Raised native radio '+width+' '+selected;
  let last=null;
  try{
    return await poll(label,async()=>{
      await settle();const s=await read();last=s;const row=s?.rows.find(row=>row?.value===selected);
      return row?.same&&row.focused&&row.focusVisible&&row.checked==='true'&&!row.active&&s.width===width&&s.reduced===reduced&&s.forced===forced&&s.rows.every(r=>r?.same&&!r.pending)?s:null;
    });
  }catch(error){
    if(error?.message==='Timed out: '+label){
      try{
        const row=last?.rows?.find(row=>row?.value===selected);
        const readiness={same:!!row?.same,focused:!!row?.focused,focusVisible:!!row?.focusVisible,
          checked:row?.checked==='true',inactive:!!row&&!row.active,width:last?.width===width,
          reduced:last?.reduced===reduced,forced:last?.forced===forced,
          allRowsSameAndNotPending:!!last?.rows?.every(r=>r?.same&&!r.pending)};
        emit('FAILURE RECEIPT: original Raised native readiness '+JSON.stringify({settings:{width,selected,reduced,forced},last,readiness}));
      }catch{/* The original strict timeout remains authoritative even if logging fails. */}
    }
    throw error;
  }
}


// The locked native RovingFocus root may retain its click-focus flag when a
// held pointer was already on the selected item. On the first genuine Tab
// after that press the group itself can be the native stop. Complete only
// that exact group entry with one forward Tab, never script a target focus.
function isRaisedNativeSelection(s,{width,selected,reduced=false,forced=false}){
  if(!s||s.width!==width||s.reduced!==reduced||s.forced!==forced||s.dpr!==1||
    s.group!=='radiogroup'||s.orientation!=='vertical'||s.required!=='true'||s.label!=='raised preview choices'||s.valid!==true||!Array.isArray(s.keys)||
    JSON.stringify(s.form)!==JSON.stringify([['raised-choice',selected]])||s.rows?.length!==3)return false;
  return s.rows.every((row,i)=>{
    const checked=values[i]===selected,disabled=i===1;
    return row?.id===ids[i]&&row.value===values[i]&&row.tag==='BUTTON'&&row.type==='button'&&row.role==='radio'&&
      row.checked===String(checked)&&row.state===(checked?'checked':'unchecked')&&row.tab===(checked?0:-1)&&row.disabled===disabled&&
      row.same===true&&row.group===true&&row.form===true&&row.proxy===true&&row.linked===true&&row.ref==='BUTTON'&&row.pending===false&&row.active===false;
  });
}

export async function completeRaisedPressEntry({readEntry,tab,wait},settings){
  const {native,entry}=await readEntry();
  // All eligibility comes from the same existing native observation. If the
  // first Tab already reached the checked item, or is anywhere else, retain
  // the original readiness poll untouched and do not issue another Tab.
  const groupOnly=settings.selected==='option2'&&entry?.same===true&&entry.groupFocused===true&&entry.groupTab===0&&typeof entry.groupId==='string'&&
    isRaisedNativeSelection(native,settings)&&native.rows.every(row=>row.focused===false&&row.focusVisible===false);
  if(groupOnly)await tab();
  const settled=await wait(settings);
  assert.ok(isRaisedNativeSelection(settled,settings),'actual Raised native post-press selected form and roving state');
  const chosen=settled.rows.find(row=>row.value===settings.selected);
  assert.ok(chosen?.focused===true&&chosen.focusVisible===true,'actual Raised native selected keyboard focus before media');
  if(groupOnly){
    const trusted=settled.keys.slice(native.keys.length).filter(row=>row[0]==='keydown'&&row[1]==='Tab'&&row[2]===entry.groupId&&row[3]===true);
    assert.equal(trusted.length,1,'exact one trusted forward Tab from the held native Raised group');
  }
  return {additionalTab:!!groupOnly,selected:chosen.value,focused:chosen.focused,focusVisible:chosen.focusVisible,
    tab:chosen.tab,form:settled.form};
}

export async function assertGalleryRaisedRadio({send,evaluate,poll,settle,click,visit,viewport,setMedia}){
  const call=(fn,...args)=>evaluate('('+fn.toString()+')('+args.map(x=>JSON.stringify(x)).join(',')+')');
  const {read,readEntry,emitFailure}=createRaisedReadinessTrace((install=false)=>install
    ? evaluate('('+readRaised.toString()+')('+JSON.stringify(selector)+','+JSON.stringify(ids)+',true,('+observeRaisedFocusTransitions.toString()+'))')
    : call(readRaised,selector,ids,install));
  const key=async(name,code,n,text)=>{const payload={key:name,code,windowsVirtualKeyCode:n,nativeVirtualKeyCode:n};await send('Input.dispatchKeyEvent',{type:'keyDown',...payload,...(text?{text,unmodifiedText:text}:{})});await send('Input.dispatchKeyEvent',{type:'keyUp',...payload});};
  const selectedRow=(s)=>s.rows.find(row=>row.checked==='true');
  const wait=settings=>waitForRaisedNativeRadio({poll,settle,read},settings,emitFailure);
  const enter=async()=>{
    await call(selector=>{
      const group=document.querySelector(selector+' [role=radiogroup]');
      const before=[...document.querySelectorAll('button:not([disabled]),a[href],input:not([disabled]),select:not([disabled]),[tabindex]')].filter(el=>el.tabIndex>=0&&el.getClientRects().length&&!!(group.compareDocumentPosition(el)&Node.DOCUMENT_POSITION_PRECEDING)&&!group.contains(el)).at(-1);
      if(!before)throw Error('missing preceding native Raised radio tab stop');before.focus({preventScroll:true});
    },selector);
    await key('Tab','Tab',9);
  };
  const view=async()=>{await call(selector=>document.querySelector(selector).scrollIntoView({block:'center',inline:'nearest',behavior:'instant'}),selector);await settle();};
  const variant=async()=>evaluate('(()=>{const control=[...document.querySelectorAll(".arise-docs-showcase-controls label")].find(e=>e.textContent.trim()==="Variant")?.control;if(!(control instanceof HTMLSelectElement))throw Error("missing Raised variant control");return control.value;})()');
  const choose=async(value)=>{await call(value=>{const control=[...document.querySelectorAll(".arise-docs-showcase-controls label")].find(e=>e.textContent.trim()==='Variant')?.control;if(!(control instanceof HTMLSelectElement)||![...control.options].some(o=>o.value===value))throw Error('missing actual Raised variant');if(control.value!==value){control.value=value;control.dispatchEvent(new Event('change',{bubbles:true}));}},value);await settle();};
  const receipts=[];
  const capture=async(settings)=>{
    const s=await wait(settings),requests=[probesFor(s.rows[0]),probesFor(s.rows[2])];
    assert.ok(requests.flatMap(row=>Object.values(row).flat()).every(([x,y])=>x>=0&&x<s.width&&y>=0&&y<s.height),'original Raised actual screenshot probes in viewport');
    const {data}=await send('Page.captureScreenshot',{format:'png',fromSurface:true,captureBeyondViewport:false});
    const pixels=await call(readPNG,data,s.width,s.height,requests);
    receipts.push({...settings,physical:assertRaisedRadioPaintWithRimReceipt(s,pixels,settings,await read(),requests)});return s;
  };
  const press=async(settings)=>{
    const before=selectedRow(await wait(settings)),[x,y]=center(before.box);
    await send('Input.dispatchMouseEvent',{type:'mousePressed',x,y,button:'left',buttons:1,clickCount:1});
    try{
      const held=await poll('native held Raised button',async()=>{const s=await read(),row=selectedRow(s);return row?.active?row:null;});
      assertRaisedPress(before,held,settings);
    }finally{await send('Input.dispatchMouseEvent',{type:'mouseReleased',x,y,button:'left',buttons:0,clickCount:1});}
    await enter();
    const reentry=await completeRaisedPressEntry({readEntry,tab:()=>key('Tab','Tab',9),wait},settings);
    console.log('PASS: actual Raised post-press native keyboard reentry '+JSON.stringify({settings,...reentry}));
  };
  let prior;
  try{
    await viewport(1440);await setMedia(false,false);
    await visit('/ui/radio-group','Boolean(document.querySelector('+JSON.stringify(selector+' button[role=radio]')+'))');
    prior=await variant();await choose('default');await view();
    await read(true);await enter();
    const first=await capture({width:1440,selected:'option1'});
    await key('ArrowDown','ArrowDown',40);
    const second=await capture({width:1440,selected:'option2'});
    assert.ok(second.keys.slice(first.keys.length).some(row=>row[0]==='keydown'&&row[1]==='ArrowDown'&&row[2]===ids[0]&&row[3]===true),'actual trusted native ArrowDown skips the disabled Radio');
    await key(' ','Space',32,' ');
    const space=await wait({width:1440,selected:'option2'});
    assert.ok(space.keys.slice(second.keys.length).some(row=>row[0]==='keydown'&&row[1]===' '&&row[2]===ids[2]&&row[3]===true),'trusted Space on actual selected native Radio');
    await press({width:1440,selected:'option2'});
    await viewport(320);await choose('primary');await view();await enter();
    await capture({width:320,selected:'option2',variant:'primary'});
    await setMedia(false,true);await view();
    await capture({width:320,selected:'option2',variant:'primary',reduced:true});
    await press({width:320,selected:'option2',variant:'primary',reduced:true});
    await setMedia(true,true);await view();
    await capture({width:320,selected:'option2',variant:'primary',reduced:true,forced:true});
    await press({width:320,selected:'option2',variant:'primary',reduced:true,forced:true});
    console.log('PASS: native Raised RadioGroup continuous round square rim, paired original dot, 1px ordinary press and static reduced/forced, trusted Tab/Arrow/Space/FormData 1440/320 '+JSON.stringify(receipts));
  }finally{
    try{await evaluate('(()=>{window.__ariseRaisedRadio?.cleanup();delete window.__ariseRaisedRadio;})()');}
    finally{try{if(prior!==undefined)await choose(prior);}finally{try{await setMedia(false,false);}finally{await viewport(1440);}}}
  }
}
