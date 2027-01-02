import assert from 'node:assert/strict';
import {relativePixelContrast} from './outline-pixel-contract.mjs';

const triggerSelector='[data-showcase-family="angular-corner"] [data-angular-hover-trigger-ref]';
const contentSelector='[data-showcase-family="angular-corner"] [data-angular-hover-content-ref]';
const effectsSelector='.arise-docs-showcase-controls button[aria-label="Effects"]';
const keyName='__ariseAngularHoverEntry';
const rgba=c=>Array.isArray(c)&&c.length===4&&c.every(n=>Number.isInteger(n)&&n>=0&&n<=255);
const opaque=c=>rgba(c)&&c[3]===255;
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const near=(a,b,t=2)=>opaque(a)&&opaque(b)&&a.slice(0,3).every((v,i)=>Math.abs(v-b[i])<=t);
const contrast=(a,b)=>relativePixelContrast(a.slice(0,3),b.slice(0,3));

function installAngularHover(triggerSelector,contentSelector,keyName) {
  const trace=[],input=[],nodes=new WeakMap();let next=0;
  const trigger=()=>document.querySelector(triggerSelector),panel=()=>document.querySelector(contentSelector);
  const id=node=>{if(!node)return null;if(!nodes.has(node))nodes.set(node,++next);return nodes.get(node);};
  const eventTypes=['transitionrun','transitionstart','transitionend','transitioncancel','animationstart','animationend'];
  const transition=e=>{
    const node=panel();if(e.target!==node)return;
    const cs=getComputedStyle(node,'::after'),r=node.getBoundingClientRect(),wrapper=node.closest('[data-radix-popper-content-wrapper]');
    trace.push({type:e.type,name:e.propertyName??e.animationName,pseudo:e.pseudoElement,trusted:e.isTrusted,elapsed:e.elapsedTime,id:id(node),
      state:node.dataset.state,opacity:Number(cs.opacity),duration:cs.transitionDuration,
      placed:!!wrapper&&r.left>=0&&r.top>=0&&r.right<=innerWidth&&r.bottom<=innerHeight&&getComputedStyle(wrapper).position==='fixed'});
  };
  const inputTypes=['pointerover','pointerout','focusin','focusout','keydown'];
  const record=e=>{const node=trigger(),target=node?.contains(e.target)?'trigger':'other';
    if(target==='trigger'||e.type==='keydown'&&['Tab','Escape'].includes(e.key))
      input.push({type:e.type,key:e.key??null,trusted:e.isTrusted,target});};
  for(const type of eventTypes)document.addEventListener(type,transition,true);
  for(const type of inputTypes)document.addEventListener(type,record,true);
  window[keyName]={trace,input,trigger,panel,id,pinned:null,cleanup(){
    for(const type of eventTypes)document.removeEventListener(type,transition,true);
    for(const type of inputTypes)document.removeEventListener(type,record,true);
    delete window[keyName];
  }};
}

function readAngularHover(keyName,effectsSelector) {
  const watch=window[keyName],trigger=watch?.trigger(),panel=watch?.panel();
  if(!(trigger instanceof HTMLButtonElement))return null;
  const box=node=>{const r=node.getBoundingClientRect();return [r.left,r.top,r.right,r.bottom];};
  const hit=node=>{const r=node.getBoundingClientRect();return node.contains(document.elementFromPoint((r.left+r.right)/2,(r.top+r.bottom)/2));};
  const base={width:innerWidth,height:innerHeight,page:document.documentElement.scrollWidth,dpr:devicePixelRatio,
    forced:matchMedia('(forced-colors: active)').matches,reduced:matchMedia('(prefers-reduced-motion: reduce)').matches,
    effects:document.querySelector(effectsSelector)?.getAttribute('aria-pressed')==='true',
    trigger:{id:watch.id(trigger),tag:trigger.tagName,type:trigger.type,ref:trigger.dataset.angularHoverTriggerRef,state:trigger.dataset.state,
      focused:document.activeElement===trigger,focusVisible:trigger.matches(':focus-visible'),hit:hit(trigger),box:box(trigger)},
    trace:watch.trace.slice(),input:watch.input.slice()};
  if(!(panel instanceof HTMLDivElement))return {...base,panel:null};
  const host=getComputedStyle(panel),rim=getComputedStyle(panel,'::before'),entry=getComputedStyle(panel,'::after'),
    wrapper=panel.closest('[data-radix-popper-content-wrapper]');
  const canvas=document.createElement('canvas');canvas.width=canvas.height=1;const ctx=canvas.getContext('2d');
  const color=value=>{if(!CSS.supports('color',value))return null;ctx.clearRect(0,0,1,1);ctx.fillStyle=value;ctx.fillRect(0,0,1,1);return [...ctx.getImageData(0,0,1,1).data];};
  const swatch=document.createElement('i');swatch.style.cssText='position:fixed;visibility:hidden;pointer-events:none;forced-color-adjust:none';
  document.body.append(swatch);const system={};try{for(const role of ['Canvas','CanvasText']){swatch.style.color=role;system[role]=color(getComputedStyle(swatch).color);}}finally{swatch.remove();}
  const ancestors=[];for(let node=panel;node&&ancestors.length<8;node=node.parentElement){
    const cs=getComputedStyle(node);ancestors.push({tag:node.tagName,box:box(node),filter:cs.filter,overflow:[cs.overflowX,cs.overflowY],opacity:cs.opacity});}
  // A fixed Popper wrapper still clips if an ancestor creates its containing
  // block inside the original overflow-hidden tile. Prove the actual chain
  // and both visible side midpoints without changing the native popup.
  const placementAncestors=[];let ancestor=wrapper?.parentElement;
  for(;ancestor&&placementAncestors.length<30;ancestor=ancestor.parentElement){
    const cs=getComputedStyle(ancestor);placementAncestors.push({box:box(ancestor),filter:cs.filter,backdropFilter:cs.backdropFilter,overflow:[cs.overflowX,cs.overflowY]});
  }
  const [l,t,r,b]=box(panel),nativeHits=[[l+1.5,(t+b)/2],[(l+r)/2,b-1.5]].map(point=>
    ({point,hit:document.elementsFromPoint(...point).includes(panel)}));
  const placement={nativeFixedWrapper:!!wrapper&&getComputedStyle(wrapper).position==='fixed',
    triggerOutsidePopup:!!wrapper?.parentElement?.contains(trigger)&&!trigger.contains(wrapper)&&!wrapper.contains(trigger),
    reachedDocument:ancestor===null,ancestors:placementAncestors,hidden:placementAncestors.find(row=>row.overflow[0]==='hidden'&&row.overflow[1]==='hidden')??null,
    triggerFilter:getComputedStyle(trigger).filter,nativeHits};
  return {...base,placement,panel:{id:watch.id(panel),tag:panel.tagName,ref:panel.dataset.angularHoverContentRef,role:panel.getAttribute('role'),
    state:panel.dataset.state,side:panel.dataset.side,align:panel.dataset.align,box:box(panel),hit:hit(panel),text:panel.textContent.trim(),children:panel.childElementCount,
    marker:panel.getAttribute('data-arise-angular-hover-entry'),placed:!!wrapper&&getComputedStyle(wrapper).position==='fixed'&&
      !/translate\(0(?:px)?, -200%\)/.test(wrapper.style.transform)&&!!host.getPropertyValue('--radix-hover-card-content-transform-origin').trim(),
    host:[host.opacity,host.transform,host.animationName,host.clipPath],cuts:['tl','tr','br','bl'].map(x=>host.getPropertyValue('--cyber-cut-'+x).trim()),
    thickness:host.getPropertyValue('--cyber-border-width').trim(),background:color(host.backgroundColor),ink:color(host.color),accent:color(host.getPropertyValue('--ac-accent').trim()),system,
    rim:{content:rim.content,pointer:rim.pointerEvents,clip:rim.clipPath,color:color(rim.backgroundColor)},
    entry:{content:entry.content,pointer:entry.pointerEvents,clip:entry.clipPath,color:color(entry.backgroundColor),opacity:Number(entry.opacity),duration:entry.transitionDuration,property:entry.transitionProperty},
    ancestors}};
}

export function verifyAngularHoverFrame(s,{width,effects=true,forced=false,reduced=false,method='pointer',triggerId}){
  assert.deepEqual([s.width,s.dpr,s.effects,s.forced,s.reduced],[width,1,effects,forced,reduced]);
  assert.ok(s.page<=width&&s.trigger.id===triggerId&&Number.isSafeInteger(triggerId)&&triggerId>0,'actual same native angular HoverCard trigger');
  assert.deepEqual([s.trigger.tag,s.trigger.type,s.trigger.ref,s.trigger.state,s.trigger.hit],['BUTTON','button','BUTTON','open',true]);
  if(method==='keyboard')assert.ok(s.trigger.focused&&s.trigger.focusVisible,'actual trusted keyboard focus remains on native trigger');
  const p=s.panel;assert.ok(p&&Number.isSafeInteger(p.id)&&p.id!==triggerId,'actual native HoverCard content');
  assert.deepEqual([p.tag,p.ref,p.role,p.state,p.align,p.hit,p.placed,p.children,p.marker],
    ['DIV','DIV',null,'open','center',true,true,1,effects?'on':'off'],'original native Popper content, not a dialog or extra wrapper');
  assert.ok(p.text.includes('@username')&&p.text.includes('User profile information appears here on hover.'));
  const [l,t,r,b]=p.box,[tl,tt,tr,tb]=s.trigger.box;
  assert.ok(l>=4&&t>=4&&r<=width-4&&b<=s.height-4&&Math.abs(r-l-256)<1&&b-t>40,'actual full angular preview fits: '+JSON.stringify(p.box));
  const gap={top:tt-b,left:tl-r,bottom:t-tb,right:l-tr}[p.side];assert.ok(Number.isFinite(gap)&&Math.abs(gap-4)<=2,'native Radix side and four-pixel offset');
  assert.deepEqual(p.host.slice(0,3),['1','none','none'],'no host fade, transform or animation');
  assert.match(p.host[3],/^polygon\(/);assert.deepEqual(p.cuts,Array(4).fill('10px'));assert.equal(p.thickness,'1px');
  assert.deepEqual([p.rim.content,p.rim.pointer,p.entry.content,p.entry.pointer,p.entry.opacity],['""','none','""','none',0],'continuous quiet frame and transparent pointer-free accent');
  assert.match(p.rim.clip,/^polygon\(evenodd,/);assert.equal(p.entry.clip,p.rim.clip,'same native cut ring geometry');
  assert.ok([p.rim.color,p.background,p.ink].every(opaque),'resolved original opaque frame, surface and text roles');
  if(forced)assert.ok(opaque(p.system.CanvasText)&&same(p.rim.color,p.system.CanvasText),'actual independent CanvasText forced frame');
  else assert.ok(opaque(p.accent)&&same(p.entry.color,p.accent),'actual independently scoped Angular accent entry role');
  const on=effects&&!forced&&!reduced;
  assert.deepEqual([p.entry.property,p.entry.duration],on?['opacity','0.16s']:['none','0s'],'only bounded ordinary decorative opacity transition');
  return p;
}

export function verifyAngularHoverPlacement(s,{width,effects=true,forced=false,reduced=false,method='pointer'}){
  const p=s.placement;
  assert.deepEqual([p.nativeFixedWrapper,p.triggerOutsidePopup,p.reachedDocument],[true,true,true],'actual native fixed sibling Angular HoverCard');
  assert.ok(p.ancestors.length>0&&p.ancestors.every(row=>row.filter==='none'&&row.backdropFilter==='none'),'no filtered containing ancestor for actual native Angular HoverCard');
  const hidden=p.ancestors.find(row=>row.overflow[0]==='hidden'&&row.overflow[1]==='hidden');
  assert.ok(hidden&&same(p.hidden,hidden),'original hidden gallery tile remains');
  if(effects&&!forced){
    assert.equal((p.triggerFilter.match(/drop-shadow\(/g)??[]).length,1,'actual original scoped Angular ambient trigger glow');
    assert.match(p.triggerFilter,/drop-shadow\(rgba\(34,\s*211,\s*238,\s*0\.35\) 0px 0px 12px\)/,'unchanged authored 12px cyan ambient');
  }else assert.equal(p.triggerFilter,'none','no generated ambient for Effects off/forced');
  const [l,t,r,b]=s.panel.box;
  assert.deepEqual(p.nativeHits.map(hit=>hit.point),[[l+1.5,(t+b)/2],[(l+r)/2,b-1.5]],'native original left and bottom midpoint hit coordinates');
  assert.ok(p.nativeHits.every(row=>row.hit===true),'both native Angular HoverCard left and bottom midpoints actually hit');
  if(width===1440&&effects&&!forced&&!reduced&&method==='pointer')
    assert.ok(p.nativeHits[0].point[0]<hidden.box[0]&&p.nativeHits[1].point[1]>hidden.box[3],'actual original left and bottom native popup protrude beyond the hidden tile and remain hit-testable');
  return {triggerFilter:p.triggerFilter,filteredAncestors:0,hiddenBox:hidden.box,box:s.panel.box,nativeHits:p.nativeHits};
}

export function verifyAngularHoverTrace(before,after,method,expectsPulse){
  const inputs=after.input.slice(before.input.length);
  if(method==='pointer')assert.ok(inputs.some(e=>e.type==='pointerover'&&e.trusted&&e.target==='trigger'),'trusted native pointer entry');
  else{
    const tab=inputs.findIndex(e=>e.type==='keydown'&&e.key==='Tab'&&e.trusted);
    assert.ok(tab>=0&&inputs.slice(tab+1).some(e=>e.type==='focusin'&&e.trusted&&e.target==='trigger'),'trusted native Tab disclosure');
  }
  const trace=after.trace.slice(before.trace.length);
  if(!expectsPulse){assert.deepEqual(trace,[],'no native entry effect when Effects off/reduced/forced');return 0;}
  assert.deepEqual(trace.map(e=>e.type),['transitionrun','transitionstart','transitionend'],'one complete native decorative entry only');
  assert.ok(trace.every(e=>e.trusted&&e.id===after.panel.id&&e.state==='open'&&e.name==='opacity'&&e.pseudo==='::after'&&e.duration==='0.16s'));
  assert.ok(trace.slice(0,2).some(e=>e.opacity>0&&e.opacity<=.61&&e.placed),'actual visible finite accent layer during placement');
  assert.ok(Math.abs(trace.at(-1).elapsed-.16)<.02&&trace.at(-1).opacity===0,'entry settles to original quiet rim');
  return trace.length;
}

// The original 1px ring follows eight geometric sides. All positions are
// decided from the native bounds and ten-pixel cuts, before any RGB is read.
export function angularHoverFramePoints(s){
  const [l,t,r,b]=s.panel.box,c=10,outer=[[l+c,t],[r-c,t],[r,t+c],[r,b-c],[r-c,b],[l+c,b],[l,b-c],[l,t+c]];
  const p=(x,y)=>[Math.floor(x),Math.floor(y)],edges=outer.map((a,i)=>{
    const z=outer[(i+1)%8],len=Math.hypot(z[0]-a[0],z[1]-a[1]),dir=[(z[0]-a[0])/len,(z[1]-a[1])/len],inside=[-dir[1],dir[0]];
    return [.25,.5,.75].map(f=>{
      const x=a[0]+dir[0]*len*f,y=a[1]+dir[1]*len*f,cx=x+.5*inside[0],cy=y+.5*inside[1],samples=[];
      for(let yy=Math.floor(cy)-1;yy<=Math.floor(cy)+1;yy++)for(let xx=Math.floor(cx)-1;xx<=Math.floor(cx)+1;xx++)
        if(Math.hypot(xx+.5-cx,yy+.5-cy)<=.82)samples.push([xx,yy]);
      return {samples,backings:[p(x+3*inside[0],y+3*inside[1]),p(x-3*inside[0],y-3*inside[1])]};
    });
  });
  const corners=[
    [[Math.floor(l)+1,Math.floor(t)+1],[Math.floor(l)-1,Math.floor(t)+1]],
    [[Math.ceil(r)-2,Math.floor(t)+1],[Math.ceil(r),Math.floor(t)+1]],
    [[Math.ceil(r)-2,Math.ceil(b)-2],[Math.ceil(r),Math.ceil(b)-2]],
    [[Math.floor(l)+1,Math.ceil(b)-2],[Math.floor(l)-1,Math.ceil(b)-2]],
  ];
  const all=[...edges.flatMap(e=>e.flatMap(row=>[...row.samples,...row.backings])),...corners.flat()];
  assert.ok(edges.length===8&&edges.every(e=>e.every(row=>row.samples.length>0))&&all.every(([x,y])=>Number.isSafeInteger(x)&&Number.isSafeInteger(y)&&x>=0&&y>=0&&x<s.width&&y<s.height),'original angular geometry probes within viewport');
  return {edges,corners};
}
async function decodeAngularHover(data,width,height,points){
  const image=await createImageBitmap(new Blob([Uint8Array.from(atob(data),x=>x.charCodeAt(0))],{type:'image/png'}));
  try{
    if(image.width!==width||image.height!==height)throw Error('actual Angular HoverCard original PNG dimensions');
    const all=[...points.edges.flatMap(e=>e.flatMap(row=>[...row.samples,...row.backings])),...points.corners.flat()];
    const l=Math.min(...all.map(p=>p[0])),t=Math.min(...all.map(p=>p[1])),w=Math.max(...all.map(p=>p[0]))-l+1,h=Math.max(...all.map(p=>p[1]))-t+1;
    const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;const ctx=canvas.getContext('2d');ctx.drawImage(image,-l,-t);
    const raw=ctx.getImageData(0,0,w,h).data,at=([x,y])=>[...raw.slice(((y-t)*w+x-l)*4,((y-t)*w+x-l)*4+4)];
    return {edges:points.edges.map(edge=>edge.map(row=>({samples:row.samples.map(at),backings:row.backings.map(at)}))),corners:points.corners.map(row=>row.map(at))};
  }finally{image.close();}
}

function roleCoverage(pixel,ink,background){
  const d=ink.slice(0,3).map((v,i)=>v-background[i]),den=d.reduce((a,v)=>a+v*v,0);
  if(!den)return false;
  const alpha=d.reduce((a,v,i)=>a+v*(pixel[i]-background[i]),0)/den;
  if(alpha<.8||alpha>1.02)return false;
  const expected=[...background.slice(0,3).map((v,i)=>Math.round(v+d[i]*Math.min(alpha,1))),255];
  return near(pixel,expected,2);
}
export function verifyAngularHoverPixels(s,p){
  const points=angularHoverFramePoints(s),ink=s.panel.rim.color;assert.ok(opaque(ink));
  assert.equal(p.edges.length,8);assert.equal(p.corners.length,4);
  const measurements=p.edges.map((edge,i)=>{
    assert.equal(edge.length,3);
    return edge.map((row,j)=>{
      assert.deepEqual([row.samples.length,row.backings.length],[points.edges[i][j].samples.length,2]);
      assert.ok([...row.samples,...row.backings].every(opaque));
      const qualified=row.samples.filter(pixel=>row.backings.some(back=>roleCoverage(pixel,ink,back))&&row.backings.every(back=>contrast(pixel,back)>=3));
      assert.ok(qualified.length,'original physical Angular HoverCard edge '+i+'/'+j+' role/3:1 adjacent backing');
      return Math.min(...qualified.flatMap(pixel=>row.backings.map(back=>contrast(pixel,back))));
    });
  });
  for(const [i,row] of p.corners.entries()){
    assert.ok(row.length===2&&row.every(opaque)&&near(row[0],row[1],3)&&contrast(row[0],ink)>=3,'original clipped Angular HoverCard corner '+i+' is clear against measured side exterior');
  }
  return {edge:+Math.min(...measurements.flat()).toFixed(3),sides:measurements.map(row=>+Math.min(...row).toFixed(3)),corners:p.corners.map(row=>row[0])};
}

export async function assertGalleryAngularHoverEntry({send,evaluate,poll,settle,visit,viewport,setMedia,click}){
  const call=(fn,...args)=>evaluate('('+fn.toString()+')('+args.map(x=>JSON.stringify(x)).join(',')+')');
  const read=()=>call(readAngularHover,keyName,effectsSelector);
  const effects=()=>evaluate('document.querySelector('+JSON.stringify(effectsSelector)+')?.getAttribute("aria-pressed")==="true"');
  const setEffects=async wanted=>{if(await effects()!==wanted){await click(effectsSelector);await poll('actual Angular HoverCard Effects '+wanted,async()=>await effects()===wanted);}};
  const move=(x=1,y=1)=>send('Input.dispatchMouseEvent',{type:'mouseMoved',button:'none',buttons:0,x,y});
  const key=async(name,n)=>{const data={key:name,code:name,windowsVirtualKeyCode:n,nativeVirtualKeyCode:n};await send('Input.dispatchKeyEvent',{type:'keyDown',...data});await send('Input.dispatchKeyEvent',{type:'keyUp',...data});};
  const quiet=()=>evaluate('new Promise(resolve=>{const start=performance.now();const tick=()=>performance.now()-start>=200?resolve(true):requestAnimationFrame(tick);requestAnimationFrame(tick);})');
  const view=async()=>{await call(selector=>document.querySelector(selector)?.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'}),triggerSelector);await settle();};
  const prepareKeyboard=()=>call(selector=>{
    const node=document.querySelector(selector),tabs=[...document.querySelectorAll('button:not([disabled]),a[href],input:not([disabled]),select:not([disabled]),[tabindex]')].filter(el=>el.tabIndex>=0&&el.getClientRects().length&&!el.closest('[inert],[hidden]'));
    const before=tabs[tabs.indexOf(node)-1];if(!before)throw Error('Angular HoverCard missing prior native Tab target');before.focus({preventScroll:true});
  },triggerSelector);
  let priorEffects,triggerId;
  const receipts=[];
  const open=async settings=>{
    await view();await move();
    if(settings.method==='keyboard')await prepareKeyboard();
    const before=await read();assert.ok(before?.trigger.id===triggerId&&before.panel===null&&before.trigger.state==='closed','fresh native HoverCard Content unmounted before open');
    if(settings.method==='keyboard')await key('Tab',9);
    else{const [l,t,r,b]=before.trigger.box;await move((l+r)/2,(t+b)/2);}
    const pulse=settings.effects&&!settings.forced&&!settings.reduced;
    await poll('actual Angular HoverCard opened '+settings.width,async()=>{const s=await read();return s?.panel?.placed&&s.panel.state==='open';});
    if(pulse)await poll('actual Angular HoverCard finite native rim entry',async()=>{const s=await read();return s?.panel?.entry.opacity===0&&s.trace.slice(before.trace.length).some(e=>e.type==='transitionend');});
    else await quiet();
    const s=await read();verifyAngularHoverFrame(s,{...settings,triggerId});const events=verifyAngularHoverTrace(before,s,settings.method,pulse);
    const points=angularHoverFramePoints(s),{data}=await send('Page.captureScreenshot',{format:'png',fromSurface:true,captureBeyondViewport:false});
    assert.ok(data);const pixels=await call(decodeAngularHover,data,s.width,s.height,points);
    assert.deepEqual(await read(),s,'same live native Angular HoverCard before/after original PNG');
    try{receipts.push({...settings,node:s.panel.id,events,...verifyAngularHoverPixels(s,pixels),placement:verifyAngularHoverPlacement(s,settings)});}
    catch(error){console.log('Angular HoverCard original perimeter failure '+JSON.stringify({settings,state:s,points,pixels}));throw error;}
    return s;
  };
  const close=async opened=>{
    await call(keyName=>{const watch=window[keyName];watch.pinned=watch.panel();},keyName);
    if(opened.trigger.focused)await key('Escape',27);else await move();
    await poll('native Angular HoverCard actually removed after disclosure ends',async()=>{const s=await read();return s?.panel===null&&s.trigger.state==='closed';});
    const pinned=await call(keyName=>{const w=window[keyName],node=w.pinned;w.pinned=null;return {id:w.id(node),connected:node.isConnected,trigger:w.id(w.trigger())};},keyName);
    assert.deepEqual(pinned,{id:opened.panel.id,connected:false,trigger:triggerId},'native original Content disconnects, stable trigger ref');
    assert.deepEqual((await read()).trace,opened.trace,'no retained exit animation or replay');
  };
  const restoreQuiet=async opened=>{
    await setMedia(false,false);await quiet();const after=await read();
    assert.ok(after?.panel?.id===opened.panel.id&&after.panel.state==='open'&&after.panel.entry.opacity===0,'same live open native Content after media restore');
    assert.deepEqual(after.trace,opened.trace,'no entry replay on media restoration');return after;
  };
  try{
    await viewport(1440);await setMedia(false,false);
    await visit('/ui/hover-card','!!document.querySelector('+JSON.stringify(triggerSelector)+')');
    await call(installAngularHover,triggerSelector,contentSelector,keyName);
    priorEffects=await effects();const initial=await read();triggerId=initial?.trigger.id;assert.ok(triggerId);
    await setEffects(true);await close(await open({width:1440,effects:true,forced:false,reduced:false,method:'pointer'}));
    await setEffects(false);await close(await open({width:1440,effects:false,forced:false,reduced:false,method:'keyboard'}));
    await setEffects(true);await viewport(320);
    await close(await open({width:320,effects:true,forced:false,reduced:false,method:'keyboard'}));
    await setMedia(false,true);await close(await restoreQuiet(await open({width:320,effects:true,forced:false,reduced:true,method:'keyboard'})));
    await setMedia(true,true);await close(await restoreQuiet(await open({width:320,effects:true,forced:true,reduced:true,method:'keyboard'})));
    console.log('PASS: actual native Angular HoverCard ten-pixel continuous cut, trusted pointer/Tab/Escape, one finite rim and static Effects/reduced/forced '+JSON.stringify(receipts));
  }catch(error){console.log('Angular HoverCard boundary diagnostic '+JSON.stringify(await read().catch(()=>null)));throw error;}
  finally{
    try{await move();const state=await read();if(state?.panel&&state.trigger.focused)await key('Escape',27);}
    finally{try{await call(keyName=>window[keyName]?.cleanup(),keyName);}
      finally{try{if(priorEffects!==undefined)await setEffects(priorEffects);}finally{try{await setMedia(false,false);}finally{await viewport(1440);}}}}
  }
}
