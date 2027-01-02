import assert from 'node:assert/strict';
import { assertBrowserOutline, relativePixelContrast } from './outline-pixel-contract.mjs';

const lab='#dossier-split-view-lab', frame=lab+' .arise-dossier-split__frame';
const selector=name=>name==='handle'?lab+' [data-slot=resizable-handle]':lab+' [data-split-control='+name+']';
const boxOk=box=>Array.isArray(box)&&box.length===4&&box.every(Number.isFinite)&&box[0]<box[2]&&box[1]<box[3];
const within=(a,b,delta=0.1)=>Math.abs(a-b)<=delta;
const percentText=layout=>layout.map(value=>Math.round(value*10)/10+'%').join(' / ');
const rgba=value=>Array.isArray(value)&&value.length===4&&value.every(v=>Number.isInteger(v)&&v>=0&&v<=255);
const opaque=value=>rgba(value)&&value[3]===255;
const composite=(ink,backing)=>ink.slice(0,3).map((v,i)=>Math.round((ink[3]*v+(255-ink[3])*backing[i])/255));

export function assertDossierSplitReceipt(s,expected) {
  const {width,orientation,rtl,locked,layout,focused,receipt,reason,action}=expected;
  assert.ok(s.same&&s.original,'original gallery and held native split hosts remain mounted');
  assert.equal(s.path,'/ui/scroll-area');
  assert.deepEqual([s.viewport[0],s.viewport[2]],[width,1]);
  assert.ok(s.pageScroll<=s.client+1&&s.sectionFit,'original gallery and split fit the viewport');
  assert.ok(boxOk(s.sectionBox)&&boxOk(s.rootBox));
  assert.ok(s.rootBox[0]>=s.sectionBox[0]&&s.rootBox[2]<=s.sectionBox[2]&&s.sectionBox[0]>=0&&s.sectionBox[2]<=s.client);
  assert.deepEqual(s.root,['DIV','resizable',orientation,rtl?'rtl':'ltr',locked,orientation==='horizontal'?'row':'column']);
  assert.deepEqual(s.controls,[['stack','BUTTON','button',orientation==='vertical'],['mirror','BUTTON','button',rtl],['lock','BUTTON','button',locked]]);
  assert.equal(s.panels.length,2);
  assert.deepEqual(s.panels.map(p=>[p.name,p.tag,p.slot,p.orientation]),['records','detail'].map(n=>[n,'DIV','resizable-panel',orientation]));
  assert.ok(s.panels.every(p=>p.id&&boxOk(p.box))&&s.handle.id);
  assert.equal(new Set([...s.panels.map(p=>p.id),s.handle.id]).size,3,'independent real native host IDs');
  assert.ok(s.panels.every((p,i)=>Number.isFinite(p.size)&&within(p.size,layout[i],.01))&&within(s.panels[0].size+s.panels[1].size,100,.01));
  const h=s.handle;
  assert.deepEqual([h.tag,h.slot,h.role,h.label,h.described,h.orientation,h.controls,h.value,h.min,h.max,h.tab,h.disabled,h.touchAction],
    ['DIV','resizable-handle','separator','Resize dossier records',true,orientation==='horizontal'?'vertical':'horizontal',
    s.panels[0].id,Math.round(layout[0]),30,70,locked?null:'0',locked,'none']);
  assert.ok(boxOk(h.box)&&h.hit,'native separator is unobscured');
  const axis=orientation==='horizontal'?0:1,cross=1-axis;
  const span=box=>box[axis+2]-box[axis];
  assert.ok(within(span(h.box),44,.01)&&h.box[cross+2]-h.box[cross]>=44,'actual 44px native drag target');
  const total=s.panels.reduce((sum,p)=>sum+span(p.box),0);
  assert.ok(total>0&&within(total+span(h.box),span(s.rootBox),.1));
  for(const p of s.panels)assert.ok(within(span(p.box),total*p.size/100,1),'actual CSS geometry matches native bounded pane sizes');
  const ordered=orientation==='horizontal'&&rtl?[s.panels[1].box,h.box,s.panels[0].box]:[s.panels[0].box,h.box,s.panels[1].box];
  assert.ok(within(ordered[0][axis],s.rootBox[axis])&&within(ordered[2][axis+2],s.rootBox[axis+2]));
  assert.ok(within(ordered[0][axis+2],ordered[1][axis])&&within(ordered[1][axis+2],ordered[2][axis]));
  for(const b of ordered)assert.ok(within(b[cross],s.rootBox[cross])&&within(b[cross+2],s.rootBox[cross+2]));
  assert.deepEqual(s.receipt,['OUTPUT','polite',receipt,reason],'only a real native completed resize changes the readout');
  if(focused!==undefined)assert.equal(h.focus,focused);
  if(focused)assert.ok(h.focusVisible&&h.outline.join('/')==='solid/2px/2px','held native separator has a visible exterior focus role');
  if(locked)assert.ok(!h.focus&&!h.focusVisible);
  if(expected.dragging!==undefined)assert.equal(s.dragging,expected.dragging);
  if(action){
    const {from,key,owner,shift=false,upOwner=owner}=action;
    assert.deepEqual(s.events.slice(from),[['keydown',owner,key,shift,true],['keyup',upOwner,key,shift,true]],'actual trusted native keyboard action');
  }
}

function coordinates(s){
  const focusAxis=s.orientation==='horizontal'?1:0,gripAxis=1-focusAxis;
  const strip=(box,axis,offsets)=>{
    const edge=Math.round(box[axis]),mid=Math.floor((box[1-axis]+box[3-axis])/2);
    return offsets.map(d=>axis===0?[edge+d,mid]:[mid,edge+d]);
  };
  return {focus:strip(s.handleBox,focusAxis,[-6,-5,-4,-3,-2,-1]),grip:strip(s.gripBox,gripAxis,[-1,0,1,2,3,4])};
}

export function assertDossierSplitPaint({before:s,after,points,focusPixels,gripPixels}){
  assert.deepEqual(after,s,'same native separator, grip and preference geometry throughout the original PNG capture');
  assert.ok(s.same&&s.focus&&s.focusVisible&&s.gripVisible);
  assert.deepEqual(s.outline,['solid','2px','2px']);
  assert.equal(s.gripPointer,'none');
  const [w,h,dpr]=s.viewport;assert.equal(dpr,1);
  assert.ok(boxOk(s.handleBox)&&boxOk(s.gripBox));
  const [l,t,r,b]=s.gripBox, [hl,ht,hr,hb]=s.handleBox;
  assert.ok(l>hl&&r<hr&&t>ht&&b<hb&&within(l+r,hl+hr,.05)&&within(t+b,ht+hb,.05));
  assert.ok(s.orientation==='horizontal'?within(r-l,4,.01)&&within(b-t,32,.01):within(r-l,32,.01)&&within(b-t,4,.01));
  assert.deepEqual(points,coordinates(s),'fixed original geometry-defined pixel positions, no search');
  assert.ok([...points.focus,...points.grip].every(([x,y])=>x>=0&&x<w&&y>=0&&y<h));
  assert.ok(rgba(s.focusInk)&&s.focusInk[3]>0&&rgba(s.gripInk)&&s.gripInk[3]>0&&opaque(s.focusBacking)&&opaque(s.gripBacking));
  if(s.forced){
    assert.deepEqual(s.roles,[true,true,true,true]);
    assert.deepEqual(s.nativeAdjust,['auto','none']);
    assert.deepEqual([s.focusInk,s.gripInk,s.focusBacking,s.gripBacking],[s.system[0],s.system[1],s.system[2],s.system[2]]);
  } else {assert.equal(s.focusInk[3],255);assert.equal(s.gripInk[3],255);}
  function strip(pixels,painted,ink,backing){
    assert.equal(pixels.length,6);assert.ok(pixels.every(opaque));
    const expected=composite(ink,backing),ratios=[];
    for(const [i,p] of pixels.entries()){
      if(painted.includes(i)){
        assert.ok(p.slice(0,3).every((v,j)=>Math.abs(v-expected[j])<=2),'actual physical native ink matches source-over');
        ratios.push(relativePixelContrast(p.slice(0,3),backing.slice(0,3)));
      }else assert.deepEqual(p,backing,'actual quiet backing on both sides');
    }
    assert.ok(ratios.every(ratio=>ratio>=3),'actual physical contrast below 3:1');
    return Math.min(...ratios);
  }
  return {focus:strip(focusPixels,[2,3],s.focusInk,s.focusBacking),grip:strip(gripPixels,[1,2,3,4],s.gripInk,s.gripBacking)};
}

// The old Scroll Area previews contain a real Radix viewport and all 20
// numbered rows, not the native Pagination navigation links.
export function hasOriginalScrollAreaGallery(grid,expectedFamilies,styleOf=getComputedStyle){
  return grid.length===expectedFamilies.length&&grid.every((tile,i)=>{
    if(tile.dataset.showcaseFamily!==expectedFamilies[i])return false;
    const viewports=tile.querySelectorAll('[data-showcase-preview] [data-radix-scroll-area-viewport]');
    if(viewports.length!==1)return false;
    const node=viewports[0],items=[...node.querySelectorAll('div.text-sm')];
    return node.tagName==='DIV'&&node.clientHeight>0&&node.scrollHeight>node.clientHeight&&styleOf(node).overflowY==='scroll'&&
      items.length===20&&items.every((item,n)=>item.tagName==='DIV'&&item.textContent.trim()==='Item '+(n+1));
  });
}

function observeSplit(selector,expectedFamilies,originalGallery){
  const section=document.querySelector(selector),root=section?.querySelector('[data-slot=resizable]'),
    handle=root?.querySelector('[data-slot=resizable-handle]'),grip=handle?.querySelector('.arise-dossier-split__grip'),
    panels=[...root?.querySelectorAll('[data-split-panel]')??[]],controls=[...section?.querySelectorAll('[data-split-control]')??[]],
    receipt=section?.querySelector('[data-split-receipt]'),frame=section?.querySelector('.arise-dossier-split__frame');
  if(!section||!root||!handle||!grip||panels.length!==2||controls.length!==3||!receipt||!frame)throw Error('actual native split hosts missing');
  const events=[];
  const owner=target=>handle.contains(target)?'handle':controls.find(c=>c.contains(target))?.dataset.splitControl||
    panels.find(p=>p.contains(target))?.dataset.splitPanel||'outside';
  const record=e=>{if(e.type.startsWith('key')&&owner(e.target)==='outside')return;
    if(events.length<128)events.push([e.type,owner(e.target),e.key??null,e.shiftKey,e.isTrusted]);};
  const types=['keydown','keyup','pointerdown','pointerup','pointercancel'];
  for(const type of types)document.addEventListener(type,record,true);
  const rect=node=>{const r=node.getBoundingClientRect();return [r.left,r.top,r.right,r.bottom];};
  const color=value=>{const c=document.createElement('canvas');c.width=c.height=1;const ctx=c.getContext('2d');
    ctx.fillStyle=value;ctx.fillRect(0,0,1,1);return Array.from(ctx.getImageData(0,0,1,1).data);};
  const integerAttr=(node,name)=>node.hasAttribute(name)?Number(node.getAttribute(name)):null;
  function vendorRules(){
    const own=/cursor\s*:\s*(?:ew|ns|n|s|e|w)-resize\s*!important|user-select\s*:\s*none\s*!important|pointer-events\s*:\s*none\s*!important/i;
    const rules=[];
    for(const sheet of document.adoptedStyleSheets??[])for(const row of Array.from(sheet.cssRules??[])){
      if(/^\s*(?:\*|iframe)/.test(row.cssText)&&own.test(row.cssText))rules.push(row.cssText);
    }
    for(const node of document.querySelectorAll('style')){
      for(const row of Array.from(node.sheet?.cssRules??[])){
        if(/^\s*(?:\*|iframe)/.test(row.cssText)&&own.test(row.cssText))rules.push(row.cssText);
      }
    }
    return rules;
  }
  const originalRules=vendorRules();
  const cleanup=()=>({rules:vendorRules(),baseline:originalRules,bodyCursor:getComputedStyle(document.body).cursor,
    bodySelect:getComputedStyle(document.body).userSelect,connected:section.isConnected,dragging:root.hasAttribute('data-dragging')||handle.hasAttribute('data-dragging')});
  function snapshot(){
    const hs=getComputedStyle(handle),gs=getComputedStyle(grip),rs=getComputedStyle(root),fs=getComputedStyle(frame);
    const [l,t,r,b]=rect(handle),target=document.elementFromPoint((l+r)/2,(t+b)/2);
    const same=section===document.querySelector(selector)&&root===section.querySelector('[data-slot=resizable]')&&handle===root.querySelector('[data-slot=resizable-handle]')
      &&grip===handle.querySelector('.arise-dossier-split__grip')&&receipt===section.querySelector('[data-split-receipt]')
      &&panels.every((p,i)=>p===root.querySelectorAll('[data-split-panel]')[i]&&p.isConnected)
      &&controls.every((c,i)=>c===section.querySelectorAll('[data-split-control]')[i]&&c.isConnected);
    const grid=[...document.querySelectorAll('[data-showcase-family]')];
    const original=originalGallery(grid,expectedFamilies);
    const focus=handle===document.activeElement,focusVisible=handle.matches(':focus-visible');
    const border=[hs.outlineStyle,hs.outlineWidth,hs.outlineOffset];
    const forced=matchMedia('(forced-colors: active)').matches,reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
    const probe=document.createElement('span');
    probe.style.cssText='position:absolute;visibility:hidden;pointer-events:none;forced-color-adjust:none;color:Highlight;background:Canvas;border:1px solid CanvasText';
    document.body.append(probe);
    let system;
    try{const sw=getComputedStyle(probe);system={highlight:sw.color,text:sw.borderTopColor,canvas:sw.backgroundColor};}finally{probe.remove();}
    const orientation=root.dataset.orientation;
    return {same,original,path:location.pathname,viewport:[innerWidth,innerHeight,devicePixelRatio],client:document.documentElement.clientWidth,
      pageScroll:document.documentElement.scrollWidth,sectionFit:section.scrollWidth<=section.clientWidth+1,
      sectionBox:rect(section),rootBox:rect(root),root:[root.tagName,root.dataset.slot,orientation,rs.direction,root.hasAttribute('data-disabled'),rs.flexDirection],
      panels:panels.map(p=>({name:p.dataset.splitPanel,tag:p.tagName,slot:p.dataset.slot,id:p.id,orientation:p.dataset.orientation,
        size:parseFloat(getComputedStyle(p).getPropertyValue('--resizable-panel-size')),box:rect(p)})),
      handle:{tag:handle.tagName,slot:handle.dataset.slot,id:handle.id,role:handle.getAttribute('role'),label:handle.getAttribute('aria-label'),
        described:section.contains(document.getElementById(handle.getAttribute('aria-describedby'))),orientation:handle.getAttribute('aria-orientation'),
        controls:handle.getAttribute('aria-controls'),value:integerAttr(handle,'aria-valuenow'),min:integerAttr(handle,'aria-valuemin'),max:integerAttr(handle,'aria-valuemax'),
        tab:handle.getAttribute('tabindex'),disabled:handle.getAttribute('aria-disabled')==='true',box:[l,t,r,b],hit:handle.contains(target),
        touchAction:hs.touchAction,focus,focusVisible,outline:border},
      controls:controls.map(c=>[c.dataset.splitControl,c.tagName,c.type,c.getAttribute('aria-pressed')==='true']),
      receipt:[receipt.tagName,receipt.getAttribute('aria-live'),receipt.textContent.trim(),receipt.dataset.reason],
      dragging:handle.hasAttribute('data-dragging')&&root.hasAttribute('data-dragging'),events:[...events],forced,reduced,
      motion:[hs.transitionDuration,hs.animationName,hs.filter,fs.filter],
      cleanup:cleanup(),
      paint:{same,forced,reduced,viewport:[innerWidth,innerHeight,devicePixelRatio],orientation,focus,focusVisible,outline:border,
        handleBox:rect(handle),gripBox:rect(grip),gripPointer:gs.pointerEvents,gripVisible:gs.visibility==='visible'&&grip.getClientRects().length===1,
        focusInk:color(hs.outlineColor),gripInk:color(gs.backgroundColor),focusBacking:color(fs.backgroundColor),gripBacking:color(hs.backgroundColor),
        system:[color(system.highlight),color(system.text),color(system.canvas)],roles:[
          hs.outlineColor===system.highlight,gs.backgroundColor===system.text,fs.backgroundColor===system.canvas,hs.backgroundColor===system.canvas],
        nativeAdjust:[hs.forcedColorAdjust,gs.forcedColorAdjust]},
    };
  }
  window.__ariseDossierSplitObservation={snapshot,cleanup,stop:()=>{for(const type of types)document.removeEventListener(type,record,true);}};
}

async function pixelsFromPng(data,width,height,points){
  const bitmap=await createImageBitmap(new Blob([Uint8Array.from(atob(data),c=>c.charCodeAt(0))],{type:'image/png'}));
  try{
    if(bitmap.width!==width||bitmap.height!==height)throw Error('split view PNG viewport mismatch');
    const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
    const ctx=canvas.getContext('2d');ctx.drawImage(bitmap,0,0);return points.map(([x,y])=>Array.from(ctx.getImageData(x,y,1,1).data));
  }finally{bitmap.close();}
}

export async function assertDossierSplitViewBrowser({send,evaluate,poll,settle,viewport,setMedia,visit,click,tab,families}){
  const read=()=>evaluate('window.__ariseDossierSplitObservation.snapshot()');
  const anchor=selector('lock');
  const move=(x,y,buttons=0)=>send('Input.dispatchMouseEvent',{type:'mouseMoved',x,y,button:buttons?'left':'none',buttons});
  const press=async(key,shift=false)=>{
    const codes={ArrowRight:39,ArrowLeft:37,ArrowUp:38,ArrowDown:40,Home:36,End:35,Escape:27};
    const params={key,code:key,windowsVirtualKeyCode:codes[key],nativeVirtualKeyCode:codes[key],modifiers:shift?8:0};
    await send('Input.dispatchKeyEvent',{type:'keyDown',...params});await send('Input.dispatchKeyEvent',{type:'keyUp',...params});
  };
  const center=async()=>{
    await evaluate('document.querySelector('+JSON.stringify(lab)+').scrollIntoView({block:"center",behavior:"instant"})');await settle();
  };
  const verify=(label,expected)=>poll(label,async()=>{const s=await read();assertDossierSplitReceipt(s,expected);return s;});
  const bounds=(width,orientation='horizontal',rtl=false,locked=false,layout=[50,50],reason='initial')=>
    ({width,orientation,rtl,locked,layout,receipt:percentText(layout),reason,dragging:false});
  async function focus(expected){
    await center();
    await evaluate('document.querySelector('+JSON.stringify(anchor)+').focus()');
    const from=(await read()).events.length;await tab();
    return verify('actual native split Tab',{...expected,focused:true,action:{from,key:'Tab',owner:'lock',upOwner:'handle'}});
  }
  async function key(expected,name,shift,layout,reason='step-key'){
    const from=(await read()).events.length;await press(name,shift);
    const next={...expected,layout,receipt:percentText(layout),reason,focused:true};
    await verify('native split '+name+' '+layout[0],{...next,action:{from,key:name,owner:'handle',shift}});
    return next;
  }
  async function provePaint(expected){
    await center();const s=await verify('same native split focus before PNG',expected),before=s.paint,points=coordinates(before);
    const {data}=await send('Page.captureScreenshot',{format:'png',fromSurface:true,captureBeyondViewport:false});
    const after=(await read()).paint,pixels=await evaluate('('+pixelsFromPng.toString()+')('+[data,s.viewport[0],s.viewport[1],[...points.focus,...points.grip]].map(v=>JSON.stringify(v)).join(',')+')');
    const receipt={before,after,points,focusPixels:pixels.slice(0,6),gripPixels:pixels.slice(6)};
    try{const result=assertDossierSplitPaint(receipt);console.log('Dossier Split View '+expected.width+'px '+(s.forced?'forced':s.reduced?'reduced':'ordinary')+' native focus '+result.focus.toFixed(2)+':1 and grip '+result.grip.toFixed(2)+':1');}
    catch(error){console.error('Dossier Split View original PNG failure '+JSON.stringify(receipt));throw error;}
  }
  async function quiet(connected=true){
    await move(2,2);
    return poll('native split cursor and drag stylesheet cleanup',async()=>{
      const q=await evaluate('window.__ariseDossierSplitObservation.cleanup()');
      assert.deepEqual(q.rules,q.baseline);assert.equal(q.dragging,false);assert.equal(q.connected,connected);
      assert.doesNotMatch(q.bodyCursor,/resize/);assert.notEqual(q.bodySelect,'none');return true;
    });
  }
  async function drag(expected,target,cancel=false){
    await center();
    const s=await verify('native splitter before pointer drag',expected),box=s.handle.box;
    const x=(box[0]+box[2])/2,y=(box[1]+box[3])/2,axis=expected.orientation==='horizontal'?0:1;
    const dx=axis===0?(target>expected.layout[0]?1000:-1000)*(expected.rtl?-1:1):0,
      dy=axis===1?(target>expected.layout[0]?1000:-1000):0;
    const endX=Math.max(2,Math.min(s.viewport[0]-2,x+dx)),endY=Math.max(2,Math.min(s.viewport[1]-2,y+dy));
    // Clamp requested live size to the native bounds; actual pointer distance must cross the requested bound.
    const available=s.panels.reduce((sum,p)=>sum+p.box[axis+2]-p.box[axis],0);
    const moved=(axis===0?endX-x:endY-y)*(axis===0&&expected.rtl?-1:1);
    assert.ok(Math.abs(moved)>=Math.abs(target-expected.layout[0])/100*available,'real pointer travel crosses native requested limit');
    const from=s.events.length;await move(x,y);
    await send('Input.dispatchMouseEvent',{type:'mousePressed',x,y,button:'left',buttons:1,clickCount:1});
    await move(endX,endY,1);
    const live={...expected,layout:[target,100-target],dragging:true,focused:undefined};
    await verify('actual native split in drag before commit',live);
    const active=await read();assert.ok(active.cleanup.rules.length>active.cleanup.baseline.length&&/resize/.test(active.cleanup.bodyCursor),'intrinsic native drag cursor is active');
    if(cancel)await press('Escape');
    await send('Input.dispatchMouseEvent',{type:'mouseReleased',x:endX,y:endY,button:'left',buttons:0,clickCount:1});
    const next=cancel?{...expected,focused:undefined}:{...expected,layout:[target,100-target],receipt:percentText([target,100-target]),reason:'drag',focused:undefined};
    const done=await verify(cancel?'native split Escape cancellation restores original size and receipt':'native split release commits real size',next);
    const pointer=done.events.slice(from).filter(e=>e[0].startsWith('pointer'));
    assert.equal(pointer[0]?.[0],'pointerdown');assert.equal(pointer[0]?.[1],'handle');assert.equal(pointer[0]?.[4],true);
    assert.ok(pointer.some(e=>e[0]==='pointerup'&&e[4]),'actual trusted pointer release');
    if(cancel)assert.ok(done.events.slice(from).some(e=>e[0]==='keydown'&&e[2]==='Escape'&&e[4]),'actual trusted Escape during drag');
    await quiet();return next;
  }
  try{
    for(const width of [1440,320]){
      await viewport(width);await setMedia(false,false);
      await visit('/ui/scroll-area','!!document.querySelector("#dossier-split-view-lab [data-slot=resizable-handle][aria-valuenow]")&&!!document.querySelector("[data-showcase-family=default] [data-radix-scroll-area-viewport]")');
      await evaluate('('+observeSplit.toString()+')('+JSON.stringify(lab)+','+JSON.stringify(families)+',('+hasOriginalScrollAreaGallery.toString()+'))');
      try{
        await center();
        let expected=bounds(width);
        const initial=await verify('native split initial',expected);
        assert.deepEqual(initial.motion,['0.12s','none','none','none']);
        await assertBrowserOutline(send,evaluate,{selector:frame,cuts:[12,12,12,12],stroke:1,scroll:false});
        await focus(expected);
        if(width===1440){
          await provePaint({...expected,focused:true});
          expected=await key(expected,'ArrowRight',false,[55,45]);
          expected=await key(expected,'ArrowRight',true,[70,30]);
          expected=await key(expected,'ArrowRight',false,[70,30]);
          expected=await key(expected,'Home',false,[30,70]);
          expected=await key(expected,'End',false,[70,30]);
          await click(selector('mirror'));expected={...expected,rtl:true,focused:false};
          await center();await verify('actual RTL split',expected);await focus(expected);
          expected=await key(expected,'ArrowRight',false,[65,35]);
          await click(selector('mirror'));expected={...expected,rtl:false,focused:false};await center();await verify('restored native LTR',expected);
          expected=await drag(expected,30);expected=await drag(expected,70,true);
        }else{
          // Narrow layout keeps the same native hosts while switching the actual axis.
          await click(selector('stack'));expected={...expected,orientation:'vertical',focused:false};
          await center();await verify('actual stacked native split',expected);await focus(expected);
          expected=await key(expected,'ArrowDown',false,[55,45]);
          expected=await key(expected,'ArrowUp',false,[50,50]);
          await setMedia(false,true);await settle();
          let state=await verify('reduced-motion actual same separator',expected);assert.ok(state.reduced&&!state.forced);
          assert.deepEqual(state.motion,['0s','none','none','none']);await provePaint(expected);
          await setMedia(true,false);await settle();
          state=await verify('forced-color actual same separator',expected);assert.ok(state.forced&&!state.reduced);
          assert.deepEqual(state.motion,['0s','none','none','none']);await provePaint(expected);
          expected=await drag(expected,70);
          await click(selector('lock'));expected={...expected,locked:true,focused:false};
          await center();await verify('locked native split',expected);
          await evaluate('document.querySelector('+JSON.stringify(anchor)+').focus()');await tab();await center();
          const lockedState=await verify('locked separator absent from sequential tab order',expected);assert.equal(lockedState.handle.tab,null);
          const [l,t,r,b]=lockedState.handle.box,x=(l+r)/2,y=(t+b)/2,from=lockedState.events.length;
          await move(x,y);await send('Input.dispatchMouseEvent',{type:'mousePressed',x,y,button:'left',buttons:1,clickCount:1});
          await move(x,y-20,1);await send('Input.dispatchMouseEvent',{type:'mouseReleased',x,y:y-20,button:'left',buttons:0,clickCount:1});
          const held=await verify('locked actual pointer cannot resize or commit',expected);
          assert.ok(held.events.slice(from).some(e=>e[0]==='pointerdown'&&e[1]==='handle'&&e[4]));await quiet();
          await click(selector('lock'));expected={...expected,locked:false};await center();await verify('unlocked native split',expected);
        }
        await quiet();
        // Router link, not a page reload: disconnection and native vendor cleanup are observed in the original document.
        await click('nav[aria-label="Primary"] a[href="/ui"]');
        await poll('same document after leaving split lab',()=>evaluate('location.pathname==="/ui"&&!document.querySelector('+JSON.stringify(lab)+')&&!!window.__ariseDossierSplitObservation'));
        await quiet(false);
      }finally{
        await evaluate('window.__ariseDossierSplitObservation?.stop();delete window.__ariseDossierSplitObservation;');
      }
    }
  }finally{await viewport(1440);await setMedia(false,false);}
}
