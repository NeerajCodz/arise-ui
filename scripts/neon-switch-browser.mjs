import assert from 'node:assert/strict';
import { relativePixelContrast } from './outline-pixel-contract.mjs';

const id='switch-neon';
const exact=(a,b)=>Array.isArray(a)&&Array.isArray(b)&&a.length===4&&b.length===4&&a.every((v,i)=>v===b[i]);
const near=(a,b)=>Array.isArray(a)&&Array.isArray(b)&&a.length===4&&b.length===4&&a[3]===255&&b[3]===255&&a.slice(0,3).every((v,i)=>Math.abs(v-b[i])<=2);
const contrast=(a,b)=>relativePixelContrast(a.slice(0,3),b.slice(0,3));
const center=([l,t,r,b])=>[Math.floor((l+r)/2),Math.floor((t+b)/2)];

// Forced-color-adjust:none keeps Tailwind's composed, zero-extent shadow
// serialization on the native thumb. Only those CSSOM layers with four
// exactly zero pixel lengths are equivalent to no outer glow.
function hasNoForcedThumbGlow(value){
  if(value==='none')return true;
  if(typeof value!=='string')return false;
  return value.split(/, (?=rgba?\()/).every(layer=>{
    const match=/^(rgb|rgba)\((0|[1-9]\d{0,2}), (0|[1-9]\d{0,2}), (0|[1-9]\d{0,2})(?:, (0(?:\.\d+)?|1(?:\.0+)?))?\) 0px 0px 0px 0px$/.exec(layer);
    return !!match&&(match[1]==='rgba')===(match[5]!==undefined)
      &&match.slice(2,5).every(channel=>Number(channel)<=255);
  });
}

function readSwitch(install=false) {
  const root=document.getElementById('switch-neon'),thumb=root?.querySelector(':scope > [data-state]');
  if(!root||!thumb)return null;
  if(install){
    const events=[],on=e=>events.push([e.type,e.code??null,e.isTrusted,e.detail??null]);
    const transition=e=>{if(e.target===thumb&&['translate','transform'].includes(e.propertyName))events.push([e.type,e.propertyName,e.isTrusted,e.elapsedTime]);};
    const types=['transitionrun','transitionstart','transitionend','transitioncancel'];
    root.addEventListener('keydown',on);root.addEventListener('click',on);
    for(const t of types)thumb.addEventListener(t,transition);
    window.__ariseNeonSwitch={root,thumb,events,cleanup:()=>{
      root.removeEventListener('keydown',on);root.removeEventListener('click',on);
      for(const t of types)thumb.removeEventListener(t,transition);
    }};
  }
  const held=window.__ariseNeonSwitch,cs=getComputedStyle(root),ts=getComputedStyle(thumb);
  const canvas=document.createElement('canvas');canvas.width=canvas.height=1;
  const ctx=canvas.getContext('2d'),rgba=value=>{ctx.clearRect(0,0,1,1);ctx.fillStyle='transparent';ctx.fillStyle=value;ctx.fillRect(0,0,1,1);return [...ctx.getImageData(0,0,1,1).data];};
  const rect=node=>{const {left,top,right,bottom}=node.getBoundingClientRect();return [left,top,right,bottom];};
  const box=rect(root),middle=[(box[0]+box[2])/2,(box[1]+box[3])/2],hit=document.elementFromPoint(...middle);
  const label=root.labels?.[0],form=root.form,proxy=form?.elements.namedItem('neon-signal');
  const swatch=document.createElement('i');swatch.style.cssText='position:fixed;visibility:hidden;forced-color-adjust:none';root.parentElement.append(swatch);
  const system=['ButtonFace','ButtonText','Highlight'].map(value=>{swatch.style.color=value;return rgba(getComputedStyle(swatch).color);});swatch.remove();
  const palette=['--ne-primary','--ne-text-primary','--ne-choice-selected-foreground','--df-ring'].map(k=>rgba(cs.getPropertyValue(k).trim()));
  return {
    same:held?.root===root&&held?.thumb===thumb,tag:root.tagName,type:root.type,role:root.getAttribute('role'),ref:root.dataset.neonRef,
    linked:label?.control===root&&label.htmlFor===root.id,proxy:proxy instanceof HTMLInputElement&&proxy.type==='checkbox'&&proxy.form===form,
    data:form?[...new FormData(form)]:null,checked:root.getAttribute('aria-checked'),state:root.dataset.state,thumbState:thumb.dataset.state,
    width:innerWidth,height:innerHeight,page:document.documentElement.scrollWidth,dpr:devicePixelRatio,scroll:[scrollX,scrollY],box,thumbBox:rect(thumb),
    hit:hit===root||root.contains(hit),focus:document.activeElement===root&&root.matches(':focus-visible'),marker:root.dataset.ariseSwitchMotion,
    border:[cs.borderTopWidth,cs.borderRightWidth,cs.borderBottomWidth,cs.borderLeftWidth],
    radius:[cs.borderTopLeftRadius,cs.borderTopRightRadius,cs.borderBottomRightRadius,cs.borderBottomLeftRadius,ts.borderTopLeftRadius,ts.borderTopRightRadius,ts.borderBottomRightRadius,ts.borderBottomLeftRadius],
    outline:[cs.outlineStyle,cs.outlineWidth,cs.outlineOffset],focusInk:rgba(cs.outlineColor),ringInk:rgba(cs.getPropertyValue('--tw-ring-color').trim()),
    track:rgba(cs.backgroundColor),ink:rgba(ts.backgroundColor),edge:rgba(cs.borderTopColor),palette,system,
    forced:matchMedia('(forced-colors: active)').matches,reduced:matchMedia('(prefers-reduced-motion: reduce)').matches,
    transition:[cs.transitionProperty,ts.transitionProperty],duration:[cs.transitionDuration,ts.transitionDuration],
    pending:[root,thumb].some(node=>node.getAnimations().some(a=>a.pending||a.playState==='running')),
    adjust:ts.forcedColorAdjust,shadow:[cs.boxShadow,ts.boxShadow],events:held?.events??[],
  };
}

function points(s){
  const [l,t,r,b]=s.box,[pl,,pr]=s.thumbBox,[x,y]=center(s.box),[px,py]=center(s.thumbBox),p=(x,y)=>[Math.floor(x),Math.floor(y)];
  const left=l+1.25,right=r-1.25,top=t+1.25,bottom=b-1.25;
  const result={pad:[[px,py]],track:[p(px<x?(pr+r)/2:(l+pl)/2,y)],
    edges:[[left,top],[x,top],[right,top],[right,y],[right,bottom],[x,bottom],[left,bottom],[left,y]].map(q=>p(...q)),
    focus:[p(l-3,y)],quiet:[p(l-6,y)]};
  if(s.forced){result.focus.push(p(l-4,y));result.quiet.push(p(l-7,y),p(l-5,y));result.gap=[p(l-2,y),p(l-1,y)];}
  return result;
}
async function screenshotPixels(png,width,height,probes){
  const image=await createImageBitmap(new Blob([Uint8Array.from(atob(png),c=>c.charCodeAt(0))],{type:'image/png'}));
  try{
    if(image.width!==width||image.height!==height)throw Error('Neon Switch viewport PNG size');
    const all=Object.values(probes).flat(),left=Math.min(...all.map(p=>p[0])),top=Math.min(...all.map(p=>p[1]));
    const w=Math.max(...all.map(p=>p[0]))-left+1,h=Math.max(...all.map(p=>p[1]))-top+1;
    const c=document.createElement('canvas');c.width=w;c.height=h;const ctx=c.getContext('2d');ctx.drawImage(image,-left,-top);
    const pixels=ctx.getImageData(0,0,w,h).data;
    return Object.fromEntries(Object.entries(probes).map(([key,rows])=>[key,rows.map(([x,y])=>{const i=4*((y-top)*w+x-left);return [...pixels.slice(i,i+4)];})]));
  }finally{image.close();}
}

export function assertNeonSwitchPaint(s,p,{checked,width,variant='default',reduced=false,forced=false},after){
  const name='Neon Switch '+variant+' '+width+' '+(checked?'on':'off');
  assert.deepEqual([s.same,s.tag,s.type,s.role,s.ref,s.linked,s.proxy,s.marker,s.dpr,s.width],
    [true,'BUTTON','button','switch','BUTTON',true,true,'auto',1,width],name+' linked actual native ref and form');
  assert.deepEqual([s.checked,s.state,s.thumbState,s.data],[String(checked),...Array(2).fill(checked?'checked':'unchecked'),checked?[['neon-signal','enabled']]:[]],name+' actual state and FormData');
  assert.deepEqual([s.reduced,s.forced,s.pending,s.focus,s.hit],[reduced,forced,false,true,true],name+' settled native keyboard focus and media');
  assert.deepEqual(after,s,name+' same full native observation after PNG');
  const [l,t,r,b]=s.box,[pl,pt,pr,pb]=s.thumbBox;
  assert.ok(l>=0&&r<=width&&t>=0&&b<=s.height&&s.page<=width,name+' contained and no overflow');
  assert.ok([r-l-44,b-t-24,pr-pl-16,pb-pt-16,pl-l-(checked?24:4),pt-t-4].every(n=>Math.abs(n)<.51),name+' 44×24 square and inset 16px native thumb');
  assert.deepEqual([s.border,s.radius],[Array(4).fill('2px'),Array(8).fill('0px')],name+' exact continuous square geometry');
  if(forced||reduced)assert.deepEqual(s.transition,['none','none'],name+' quiet native motion');
  else {
    assert.ok(s.transition[0].includes('background-color')&&s.transition[1].includes('translate'),name+' original motion properties');
    assert.deepEqual(s.duration,['0.15s','0.15s'],name+' original .15s native cadence');
  }
  assert.ok(p.edges?.length===8&&p.edges.every(pixel=>near(pixel,s.edge)),name+' actual eight physical square edge pixels');
  assert.ok(p.pad?.length===1&&near(p.pad[0],s.ink)&&p.track?.length===1&&p.track[0][3]===255&&contrast(p.pad[0],p.track[0])>=3,name+' actual pad contrast');
  assert.ok(p.quiet?.length===(forced?3:1)&&p.quiet.every(pixel=>pixel[3]===255)&&contrast(p.edges[0],p.quiet[0])>=3,name+' actual edge contrast with quiet surroundings');
  const [accent,light,onInk,ring]=s.palette;
  assert.deepEqual(accent,variant==='primary'?[6,182,212,255]:[100,116,139,255],name+' selected authored variant');
  if(forced){
    const [face,text,highlight]=s.system;
    assert.ok(exact(s.track,face)&&exact(s.edge,text)&&exact(s.ink,text)&&near(p.track[0],face),name+' system ButtonFace and ButtonText');
    assert.equal(s.adjust,'none',name+' system pad role');
    assert.ok(Array.isArray(s.shadow)&&s.shadow.length===2&&s.shadow[0]==='none'&&hasNoForcedThumbGlow(s.shadow[1]),name+' no generated forced glow: '+JSON.stringify(s.shadow));
    assert.deepEqual(s.outline,['solid','2px','2px'],name+' actual native outline width and gap');
    assert.ok(exact(s.focusInk,highlight),name+' native computed Highlight');
    const white=[255,255,255,255];
    assert.deepEqual([p.quiet,p.gap],[Array(3).fill(white),Array(2).fill(white)],name+' measured opaque quiet backing and clear gap');
    const sourceOver=[...white.slice(0,3).map((v,i)=>Math.round((highlight[i]*highlight[3]+v*(255-highlight[3]))/255)),255];
    assert.ok(p.focus?.length===2&&p.focus.every(pixel=>near(pixel,sourceOver)&&contrast(pixel,white)>=3),name+' physical two-pixel forced Highlight focus');
  }else{
    assert.ok(exact(s.edge,ring)&&exact(s.ringInk,ring),name+' exact contrast-qualified edge and focus role');
    assert.ok(exact(s.ink,checked?onInk:light),name+' paired generated pad ink');
    if(checked)assert.ok(exact(s.track,accent)&&near(p.track[0],accent),name+' original opaque on track');
    else assert.ok(s.track[3]===51&&s.track.slice(0,3).every((v,i)=>Math.abs(v-accent[i])<=2),name+' original 20% off tint');
    assert.ok(p.focus?.length===1&&near(p.focus[0],ring)&&contrast(p.focus[0],p.quiet[0])>=3,name+' actual ordinary focus ring');
  }
  return {padContrast:+contrast(p.pad[0],p.track[0]).toFixed(3),edgeContrast:+contrast(p.edges[0],p.quiet[0]).toFixed(3),focusContrast:+contrast(p.focus[0],p.quiet[0]).toFixed(3)};
}

export async function assertGalleryNeonSwitch({send,evaluate,poll,settle,setMedia,viewport}){
  const read=install=>evaluate('('+readSwitch.toString()+')('+!!install+')');
  const key=async(name,code,n,text)=>{
    const data={key:name,code,windowsVirtualKeyCode:n,nativeVirtualKeyCode:n};
    await send('Input.dispatchKeyEvent',{type:'keyDown',...data,...(text?{text,unmodifiedText:text}:{})});
    await send('Input.dispatchKeyEvent',{type:'keyUp',...data});
  };
  const inView=async()=>{await evaluate('document.getElementById("switch-neon").scrollIntoView({block:"center",inline:"nearest",behavior:"instant"})');await settle();};
  const focus=async()=>{
    await evaluate('(()=>{const root=document.getElementById("switch-neon");if(document.activeElement===root&&root.matches(":focus-visible"))return;const tabs=[...document.querySelectorAll("button:not([disabled]),a[href],input:not([disabled]),select:not([disabled]),[tabindex]")].filter(e=>e.tabIndex>=0&&e.getClientRects().length>0);const before=tabs[tabs.indexOf(root)-1];if(!before)throw Error("missing native prior tab stop");before.focus({preventScroll:true});})()');
    if(!(await read(false)).focus)await key('Tab','Tab',9);
  };
  const select=async value=>{await evaluate('(()=>{const label=[...document.querySelectorAll(".arise-docs-showcase-controls label")].find(e=>e.textContent.trim()==="Variant");const control=label?.control;if(!(control instanceof HTMLSelectElement)||![...control.options].some(o=>o.value==='+JSON.stringify(value)+'))throw Error("missing actual Variant");control.value='+JSON.stringify(value)+';control.dispatchEvent(new Event("change",{bubbles:true}));})()');await settle();};
  const observed=[];
  const capture=async(settings,afterEvent=-1)=>{
    const s=await poll('settled real Neon Switch '+JSON.stringify(settings),async()=>{
      await settle();const row=await read(false);
      return row?.same&&row.focus&&row.hit&&!row.pending&&row.checked===String(settings.checked)&&row.data?.length===Number(settings.checked)
        &&(afterEvent<0||row.events.slice(afterEvent).some(e=>e[0]==='transitionend'))?row:null;
    });
    const probes=points(s);
    assert.ok(Object.values(probes).flat().every(([x,y])=>x>=0&&x<s.width&&y>=0&&y<s.height),'actual Neon pixel sample coordinates within viewport');
    const {data}=await send('Page.captureScreenshot',{format:'png',fromSurface:true,captureBeyondViewport:false});
    const pixels=await evaluate('('+screenshotPixels.toString()+')('+[data,s.width,s.height,probes].map(x=>JSON.stringify(x)).join(',')+')');
    observed.push({...settings,...assertNeonSwitchPaint(s,pixels,settings,await read(false))});
    return s;
  };
  const toggle=async(before,settings)=>{
    await key(' ','Space',32,' ');
    const quiet=settings.reduced||settings.forced,after=await capture(settings,quiet?-1:before.events.length);
    const events=after.events.slice(before.events.length),motion=events.filter(e=>e[0].startsWith('transition'));
    assert.deepEqual(events.filter(e=>e[0]==='keydown'||e[0]==='click'),[['keydown','Space',true,0],['click',null,true,0]],'one actual trusted Neon native Space activation');
    if(quiet)assert.deepEqual(motion,[],'quiet media no Neon thumb transition');
    else {
      assert.deepEqual(motion.map(e=>e[0]),['transitionrun','transitionstart','transitionend'],'actual Neon native thumb transition');
      assert.ok(motion.every(e=>e[2]&&['translate','transform'].includes(e[1]))&&Math.abs(motion.at(-1)[3]-.15)<.015,'actual .15s Neon thumb motion');
    }
    return after;
  };
  try{
    await viewport(1440);await setMedia(false,false);await inView();
    assert.ok((await read(true)).same,'mounted native Neon Switch and generated thumb identity');await focus();
    const defaultOff=await capture({checked:false,width:1440});
    await toggle(defaultOff,{checked:true,width:1440});
    await select('primary');await inView();await focus();
    await capture({checked:true,width:1440,variant:'primary'});
    await viewport(320);await inView();await focus();
    await capture({checked:true,width:320,variant:'primary'});
    await setMedia(false,true);await inView();await focus();
    const reducedOn=await capture({checked:true,width:320,variant:'primary',reduced:true});
    await toggle(reducedOn,{checked:false,width:320,variant:'primary',reduced:true});
    await setMedia(true,true);await inView();await focus();
    const forcedOff=await capture({checked:false,width:320,variant:'primary',reduced:true,forced:true});
    const forcedOn=await toggle(forcedOff,{checked:true,width:320,variant:'primary',reduced:true,forced:true});
    await toggle(forcedOn,{checked:false,width:320,variant:'primary',reduced:true,forced:true});
    console.log('PASS: native Neon Switch square tube, actual pad/edge/focus contrast, native motion/quiet and trusted Space/FormData 1440/320 '+JSON.stringify(observed));
  }finally{
    try{await evaluate('(()=>{window.__ariseNeonSwitch?.cleanup();delete window.__ariseNeonSwitch;})()');}
    finally{try{await select('default');}finally{try{await setMedia(false,false);}finally{await viewport(1440);}}}
  }
}
