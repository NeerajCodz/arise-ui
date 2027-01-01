import assert from 'node:assert/strict';
import { relativePixelContrast } from './outline-pixel-contract.mjs';

const exact=(a,b)=>Array.isArray(a)&&Array.isArray(b)&&a.length===4&&b.length===4&&a.every((v,i)=>v===b[i]);
const opaque=a=>Array.isArray(a)&&a.length===4&&a[3]===255&&a.every(v=>Number.isInteger(v)&&v>=0&&v<=255);
const near=(a,b)=>opaque(a)&&opaque(b)&&a.slice(0,3).every((v,i)=>Math.abs(v-b[i])<=2);
const contrast=(a,b)=>relativePixelContrast(a.slice(0,3),b.slice(0,3));
const center=([l,t,r,b])=>[Math.floor((l+r)/2),Math.floor((t+b)/2)];

// Native forced-color-adjust:none may retain composed zero-extent CSSOM
// shadow layers in Chrome. Accept only valid rgb/rgba + four exact zero
// geometric lengths, never actual glow, inset paint or malformed values.
function noShadow(value){
  if(value==='none')return true;
  if(typeof value!=='string'||!value)return false;
  return value.split(/, (?=rgba?\()/).every(layer=>{
    const m=/^(rgb|rgba)\((0|[1-9]\d{0,2}), (0|[1-9]\d{0,2}), (0|[1-9]\d{0,2})(?:, (0(?:\.\d+)?|1(?:\.0+)?))?\) 0px 0px 0px 0px$/.exec(layer);
    return !!m&&(m[1]==='rgba')===(m[5]!==undefined)&&m.slice(2,5).every(v=>Number(v)<=255);
  });
}

function readSwitch(install=false){
  const root=document.getElementById('switch-matrix-grid'),thumb=root?.querySelector(':scope > [data-state]');
  if(!root||!thumb)return null;
  if(install){
    const events=[],on=e=>events.push([e.type,e.code??null,e.isTrusted,e.detail??null]);
    const transition=e=>{if(e.target===thumb&&['translate','transform'].includes(e.propertyName))events.push([e.type,e.propertyName,e.isTrusted,e.elapsedTime]);};
    const types=['transitionrun','transitionstart','transitionend','transitioncancel'];
    root.addEventListener('keydown',on);root.addEventListener('click',on);
    for(const t of types)thumb.addEventListener(t,transition);
    window.__ariseMatrixSwitch={root,thumb,events,cleanup:()=>{
      root.removeEventListener('keydown',on);root.removeEventListener('click',on);
      for(const t of types)thumb.removeEventListener(t,transition);
    }};
  }
  const held=window.__ariseMatrixSwitch,cs=getComputedStyle(root),ts=getComputedStyle(thumb);
  const canvas=document.createElement('canvas');canvas.width=canvas.height=1;
  const ctx=canvas.getContext('2d'),rgba=value=>{
    if(!CSS.supports('color',value))return null;
    ctx.clearRect(0,0,1,1);ctx.fillStyle=value;ctx.fillRect(0,0,1,1);return [...ctx.getImageData(0,0,1,1).data];
  };
  const rect=node=>{const {left,top,right,bottom}=node.getBoundingClientRect();return [left,top,right,bottom];};
  const box=rect(root),middle=[(box[0]+box[2])/2,(box[1]+box[3])/2],hit=document.elementFromPoint(...middle);
  const label=root.labels?.[0],form=root.form,proxy=form?.elements.namedItem('matrix-signal');
  const swatch=document.createElement('i');swatch.style.cssText='position:fixed;visibility:hidden;forced-color-adjust:none';root.parentElement.append(swatch);
  const system=['ButtonFace','ButtonText','Highlight','Canvas'].map(value=>{swatch.style.color=value;return rgba(getComputedStyle(swatch).color);});swatch.remove();
  const palette=['--mg-accent','--mg-surface','--mg-text','--df-accent-foreground','--df-ring'].map(k=>rgba(cs.getPropertyValue(k).trim()));
  return {
    same:held?.root===root&&held?.thumb===thumb,tag:root.tagName,type:root.type,role:root.getAttribute('role'),ref:root.dataset.matrixSwitchRef,
    linked:label?.control===root&&label.htmlFor===root.id,proxy:proxy instanceof HTMLInputElement&&proxy.type==='checkbox'&&proxy.form===form,
    data:form?[...new FormData(form)]:null,checked:root.getAttribute('aria-checked'),state:root.dataset.state,thumbState:thumb.dataset.state,
    width:innerWidth,height:innerHeight,page:document.documentElement.scrollWidth,dpr:devicePixelRatio,scroll:[scrollX,scrollY],box,thumbBox:rect(thumb),
    hit:hit===root||root.contains(hit),focus:document.activeElement===root&&root.matches(':focus-visible'),marker:root.dataset.ariseSwitchMotion,
    border:[cs.borderTopWidth,cs.borderRightWidth,cs.borderBottomWidth,cs.borderLeftWidth],
    radius:[cs.borderTopLeftRadius,cs.borderTopRightRadius,cs.borderBottomRightRadius,cs.borderBottomLeftRadius,ts.borderTopLeftRadius,ts.borderTopRightRadius,ts.borderBottomRightRadius,ts.borderBottomLeftRadius],
    outline:[cs.outlineStyle,cs.outlineWidth,cs.outlineOffset],focusInk:rgba(cs.outlineColor),
    track:rgba(cs.backgroundColor),ink:rgba(ts.backgroundColor),edges:[cs.borderTopColor,cs.borderRightColor,cs.borderBottomColor,cs.borderLeftColor].map(rgba),palette,system,
    forced:matchMedia('(forced-colors: active)').matches,reduced:matchMedia('(prefers-reduced-motion: reduce)').matches,
    transition:[cs.transitionProperty,ts.transitionProperty],duration:[cs.transitionDuration,ts.transitionDuration],
    pending:[root,thumb].some(node=>node.getAnimations().some(a=>a.pending||a.playState==='running')),
    direction:cs.direction,adjust:ts.forcedColorAdjust,shadow:[cs.boxShadow,ts.boxShadow],events:held?.events??[],
  };
}
function points(s){
  const [l,t,r,b]=s.box,[pl,,pr]=s.thumbBox,[x,y]=center(s.box),[px,py]=center(s.thumbBox),p=(x,y)=>[Math.floor(x),Math.floor(y)];
  const left=l+1.25,right=r-1.25,top=t+1.25,bottom=b-1.25;
  return {pad:[[px,py]],track:[p(px<x?(pr+r)/2:(l+pl)/2,y)],
    edges:[[left,top],[x,top],[right,top],[right,y],[right,bottom],[x,bottom],[left,bottom],[left,y]].map(q=>p(...q)),
    focus:[p(l-3,y),p(l-4,y)],quiet:[p(l-6,y),p(l-7,y),p(l-5,y)],gap:[p(l-2,y),p(l-1,y)]};
}
async function screenshotPixels(png,width,height,probes){
  const image=await createImageBitmap(new Blob([Uint8Array.from(atob(png),c=>c.charCodeAt(0))],{type:'image/png'}));
  try{
    if(image.width!==width||image.height!==height)throw Error('Matrix Switch viewport PNG size');
    const all=Object.values(probes).flat(),left=Math.min(...all.map(p=>p[0])),top=Math.min(...all.map(p=>p[1]));
    const w=Math.max(...all.map(p=>p[0]))-left+1,h=Math.max(...all.map(p=>p[1]))-top+1;
    const c=document.createElement('canvas');c.width=w;c.height=h;const ctx=c.getContext('2d');ctx.drawImage(image,-left,-top);
    const pixels=ctx.getImageData(0,0,w,h).data;
    return Object.fromEntries(Object.entries(probes).map(([key,rows])=>[key,rows.map(([x,y])=>{const i=4*((y-top)*w+x-left);return [...pixels.slice(i,i+4)];})]));
  }finally{image.close();}
}
export function assertMatrixSwitchPaint(s,p,{checked,width,variant='default',reduced=false,forced=false},after){
  const name='Matrix Switch '+variant+' '+width+' '+(checked?'on':'off');
  assert.deepEqual([s.same,s.tag,s.type,s.role,s.ref,s.linked,s.proxy,s.marker,s.dpr,s.width,s.direction],
    [true,'BUTTON','button','switch','BUTTON',true,true,'auto',1,width,'ltr'],name+' linked actual native ref and form');
  assert.deepEqual([s.checked,s.state,s.thumbState,s.data],[String(checked),...Array(2).fill(checked?'checked':'unchecked'),checked?[['matrix-signal','enabled']]:[]],name+' actual native state and FormData');
  assert.deepEqual([s.reduced,s.forced,s.pending,s.focus,s.hit],[reduced,forced,false,true,true],name+' settled native keyboard focus and media');
  assert.deepEqual(after,s,name+' same full native observation after PNG');
  const [l,t,r,b]=s.box,[pl,pt,pr,pb]=s.thumbBox;
  assert.ok(l>=0&&r<=width&&t>=0&&b<=s.height&&s.page<=width,name+' contained and no overflow');
  assert.ok([r-l-44,b-t-24,pr-pl-20,pb-pt-20,pl-l-(checked?22:2),pt-t-2].every(n=>Math.abs(n)<.51),name+' 44×24 square and exact 20px native thumb travel');
  assert.deepEqual([s.border,s.radius,s.outline],[Array(4).fill('2px'),Array(8).fill('0px'),['solid','2px','2px']],name+' exact continuous square geometry and native outline/gap');
  if(forced||reduced)assert.deepEqual(s.transition,['none','none'],name+' quiet native motion');
  else{
    assert.ok(s.transition[0].includes('background-color')&&s.transition[1].includes('translate'),name+' original motion properties');
    assert.deepEqual(s.duration,['0.15s','0.15s'],name+' original .15s native cadence');
  }
  assert.ok(Array.isArray(s.shadow)&&s.shadow.length===2&&s.shadow[0]==='none'&&noShadow(s.shadow[1]),name+' no generated shadow covering square edge');
  const [accent,surface,light,pair,ring]=s.palette;
  assert.deepEqual([accent,surface],variant==='primary'?[[6,182,212,255],[6,182,212,255]]:[[100,116,139,255],[30,41,59,255]],name+' selected exact authored palette');
  const [face,text,highlight,canvas]=s.system;
  const expectedInk=forced?text:checked||variant==='primary'?pair:light, expectedTrack=forced?face:checked?accent:surface, expectedEdge=forced?text:ring, expectedFocus=forced?highlight:ring;
  assert.ok(exact(s.track,expectedTrack)&&exact(s.ink,expectedInk)&&s.edges?.length===4&&s.edges.every(color=>exact(color,expectedEdge))&&exact(s.focusInk,expectedFocus),name+' exact native paint roles');
  if(forced)assert.equal(s.adjust,'none',name+' independent system pad role');
  assert.ok(p.edges?.length===8&&p.edges.every(pixel=>near(pixel,expectedEdge)),name+' actual eight physical square edge pixels');
  assert.ok(p.pad?.length===1&&near(p.pad[0],expectedInk)&&p.track?.length===1&&near(p.track[0],expectedTrack)&&contrast(p.pad[0],p.track[0])>=3,name+' actual pad/track physical contrast');
  assert.ok(p.quiet?.length===3&&p.gap?.length===2&&[...p.quiet,...p.gap].every(opaque),name+' measured opaque quiet backing and gap');
  assert.ok(p.edges.every(pixel=>p.quiet.every(quiet=>contrast(pixel,quiet)>=3)),name+' actual physical edge contrast');
  if(forced){
    assert.ok(opaque(canvas)&&[...p.quiet,...p.gap].every(pixel=>exact(pixel,canvas)),name+' clear gap over independently measured Canvas');
  }
  const backing=p.quiet[0],sourceOver=[...backing.slice(0,3).map((v,i)=>Math.round((expectedFocus[i]*expectedFocus[3]+v*(255-expectedFocus[3]))/255)),255];
  assert.ok(p.focus?.length===2&&p.focus.every(pixel=>near(pixel,sourceOver)&&p.quiet.every(quiet=>contrast(pixel,quiet)>=3)&&p.gap.every(gap=>contrast(pixel,gap)>=3)),name+' actual two-pixel role-composited focus and clear gap');
  return {
    padContrast:+contrast(p.pad[0],p.track[0]).toFixed(3),
    edgeContrast:+Math.min(...p.edges.flatMap(pixel=>p.quiet.map(q=>contrast(pixel,q)))).toFixed(3),
    focusContrast:+Math.min(...p.focus.flatMap(pixel=>[...p.quiet,...p.gap].map(q=>contrast(pixel,q)))).toFixed(3),
    focusSource:s.focusInk,actualFocus:p.focus
  };
}

export async function assertGalleryMatrixSwitch({send,evaluate,poll,settle,setMedia,viewport}){
  const read=install=>evaluate('('+readSwitch.toString()+')('+!!install+')');
  const key=async(name,code,n,text)=>{
    const data={key:name,code,windowsVirtualKeyCode:n,nativeVirtualKeyCode:n};
    await send('Input.dispatchKeyEvent',{type:'keyDown',...data,...(text?{text,unmodifiedText:text}:{})});
    await send('Input.dispatchKeyEvent',{type:'keyUp',...data});
  };
  const inView=async()=>{await evaluate('document.getElementById("switch-matrix-grid").scrollIntoView({block:"center",inline:"nearest",behavior:"instant"})');await settle();};
  const focus=async()=>{
    await evaluate('(()=>{const root=document.getElementById("switch-matrix-grid");if(document.activeElement===root&&root.matches(":focus-visible"))return;const tabs=[...document.querySelectorAll("button:not([disabled]),a[href],input:not([disabled]),select:not([disabled]),[tabindex]")].filter(e=>e.tabIndex>=0&&e.getClientRects().length>0);const before=tabs[tabs.indexOf(root)-1];if(!before)throw Error("missing native prior Matrix tab stop");before.focus({preventScroll:true});})()');
    if(!(await read(false)).focus)await key('Tab','Tab',9);
  };
  const value=async()=>evaluate('(()=>{const label=[...document.querySelectorAll(".arise-docs-showcase-controls label")].find(e=>e.textContent.trim()==="Variant");const control=label?.control;if(!(control instanceof HTMLSelectElement))throw Error("missing actual Matrix Variant");return control.value;})()');
  const select=async variant=>{await evaluate('(()=>{const label=[...document.querySelectorAll(".arise-docs-showcase-controls label")].find(e=>e.textContent.trim()==="Variant");const control=label?.control;if(!(control instanceof HTMLSelectElement)||![...control.options].some(o=>o.value==='+JSON.stringify(variant)+'))throw Error("missing actual Matrix Variant");if(control.value!=='+JSON.stringify(variant)+'){control.value='+JSON.stringify(variant)+';control.dispatchEvent(new Event("change",{bubbles:true}));}})()');await settle();};
  const previous=await value(),observed=[];
  const capture=async(settings,afterEvent=-1)=>{
    const s=await poll('settled real Matrix Switch '+JSON.stringify(settings),async()=>{
      await settle();const row=await read(false);
      return row?.same&&row.focus&&row.hit&&!row.pending&&row.checked===String(settings.checked)&&row.data?.length===Number(settings.checked)
        &&(afterEvent<0||row.events.slice(afterEvent).some(e=>e[0]==='transitionend'))?row:null;
    });
    const probes=points(s);
    assert.ok(Object.values(probes).flat().every(([x,y])=>x>=0&&x<s.width&&y>=0&&y<s.height),'actual Matrix Switch pixel coordinates in viewport');
    const {data}=await send('Page.captureScreenshot',{format:'png',fromSurface:true,captureBeyondViewport:false});
    const pixels=await evaluate('('+screenshotPixels.toString()+')('+[data,s.width,s.height,probes].map(x=>JSON.stringify(x)).join(',')+')');
    observed.push({...settings,...assertMatrixSwitchPaint(s,pixels,settings,await read(false))});
    return s;
  };
  const toggle=async(before,settings)=>{
    await key(' ','Space',32,' ');
    const quiet=settings.reduced||settings.forced,after=await capture(settings,quiet?-1:before.events.length);
    const events=after.events.slice(before.events.length),motion=events.filter(e=>e[0].startsWith('transition'));
    assert.deepEqual(events.filter(e=>e[0]==='keydown'||e[0]==='click'),[['keydown','Space',true,0],['click',null,true,0]],'one actual trusted Matrix native Space activation');
    if(quiet)assert.deepEqual(motion,[],'quiet media no Matrix thumb transition');
    else{
      assert.deepEqual(motion.map(e=>e[0]),['transitionrun','transitionstart','transitionend'],'actual Matrix native thumb transition');
      assert.ok(motion.every(e=>e[2]&&['translate','transform'].includes(e[1]))&&Math.abs(motion.at(-1)[3]-.15)<.015,'actual .15s Matrix thumb motion');
    }
    return after;
  };
  try{
    await viewport(1440);await setMedia(false,false);await select('default');await inView();
    assert.ok((await read(true)).same,'mounted native Matrix Switch and native thumb identity');await focus();
    const defaultOff=await capture({checked:false,width:1440});
    await toggle(defaultOff,{checked:true,width:1440});
    await select('primary');await viewport(320);await inView();await focus();
    await capture({checked:true,width:320,variant:'primary'});
    await setMedia(false,true);await inView();await focus();
    const reducedOn=await capture({checked:true,width:320,variant:'primary',reduced:true});
    await toggle(reducedOn,{checked:false,width:320,variant:'primary',reduced:true});
    await setMedia(true,true);await inView();await focus();
    const forcedOff=await capture({checked:false,width:320,variant:'primary',reduced:true,forced:true});
    const forcedOn=await toggle(forcedOff,{checked:true,width:320,variant:'primary',reduced:true,forced:true});
    await toggle(forcedOn,{checked:false,width:320,variant:'primary',reduced:true,forced:true});
    console.log('PASS: native Matrix Grid Switch square track/pad, physical two-pixel focus, trusted Space/FormData and motion/quiet at 1440/320 '+JSON.stringify(observed));
  }finally{
    try{await evaluate('(()=>{window.__ariseMatrixSwitch?.cleanup();delete window.__ariseMatrixSwitch;})()');}
    finally{try{await select(previous);}finally{try{await setMedia(false,false);}finally{await viewport(1440);}}}
  }
}
