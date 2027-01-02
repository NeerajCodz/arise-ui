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


function authoredGlassShadow(value){
  if(typeof value!=='string'||!value||value==='none')return false;
  const layers=value.split(/, (?=(?:rgba?|color)\()/).filter(layer=>!noShadow(layer));
  const geometry=['0px 10px 15px -3px','0px 4px 6px -4px'];
  return layers.length===geometry.length&&layers.every((layer,i)=>{
    const native=/^(?:rgba\(0, 0, 0, (0(?:\.\d+)?|1(?:\.0+)?)\)|rgb\(0 0 0 \/ (0(?:\.\d+)?|1(?:\.0+)?)\)|color\(srgb 0 0 0 \/ (0(?:\.\d+)?|1(?:\.0+)?)\)) (0px \d+px \d+px -\d+px)$/.exec(layer);
    return !!native&&Number(native[1]??native[2]??native[3])===.1&&native[4]===geometry[i];
  });
}

function readSwitch(install=false){
  const root=document.getElementById('switch-glass-morphism'),thumb=root?.querySelector(':scope > [data-state]'),lockButton=document.getElementById('glass-switch-lock');
  const form=root?.form,entry=document.getElementById('glass-switch-entry');
  if(!(root instanceof HTMLButtonElement)||!(thumb instanceof HTMLElement)||!(lockButton instanceof HTMLButtonElement)||!(form instanceof HTMLFormElement)||!(entry instanceof HTMLButtonElement))return null;
  const proxy=form.elements.namedItem('glass-signal');
  if(!(proxy instanceof HTMLInputElement))return null;
  if(install){
    const events=[],on=e=>events.push([e.type,e.code??null,e.isTrusted,e.detail??null,e.target.id]);
    const transition=e=>{if(e.target===thumb&&['translate','transform'].includes(e.propertyName))events.push([e.type,e.propertyName,e.isTrusted,e.elapsedTime]);};
    const types=['transitionrun','transitionstart','transitionend','transitioncancel'];
    form.addEventListener('keydown',on);root.addEventListener('click',on);
    for(const t of types)thumb.addEventListener(t,transition);
    window.__ariseGlassSwitch={root,thumb,lockButton,form,entry,proxy,events,cleanup:()=>{
      form.removeEventListener('keydown',on);root.removeEventListener('click',on);
      for(const t of types)thumb.removeEventListener(t,transition);
    }};
  }
  const held=window.__ariseGlassSwitch,cs=getComputedStyle(root),ts=getComputedStyle(thumb);
  const canvas=document.createElement('canvas');canvas.width=canvas.height=1;
  const ctx=canvas.getContext('2d'),rgba=value=>{
    if(!CSS.supports('color',value))return null;
    ctx.clearRect(0,0,1,1);ctx.fillStyle=value;ctx.fillRect(0,0,1,1);return [...ctx.getImageData(0,0,1,1).data];
  };
  const rect=node=>{const {left,top,right,bottom}=node.getBoundingClientRect();return [left,top,right,bottom];};
  const box=rect(root),middle=[(box[0]+box[2])/2,(box[1]+box[3])/2],hit=document.elementFromPoint(...middle);
  const label=root.labels?.[0];
  const swatch=document.createElement('i');swatch.style.cssText='position:fixed;visibility:hidden;forced-color-adjust:none';root.parentElement.append(swatch);
  const role=k=>cs.getPropertyValue(k).trim(),palette=['--df-accent','--df-text','--df-accent-foreground','--df-ring','--gl-glass-bg'].map(k=>rgba(role(k)));
  let system,authored;
  try{
    system=['ButtonFace','ButtonText','Highlight','Canvas'].map(value=>{swatch.style.color=value;return rgba(getComputedStyle(swatch).color);});
    // Resolve the original translucent role through independent actual CSSOM;
    // do not compare different canvas-parser representations of color-mix.
    authored=[['--gl-glass-bg',30],['--df-accent',80]].map(([token,alpha])=>{
      swatch.style.backgroundColor='color-mix(in oklab, '+role(token)+' '+alpha+'%, transparent)';
      return rgba(getComputedStyle(swatch).backgroundColor);
    });
  }finally{swatch.remove();}
  return {
    same:held?.root===root&&held?.thumb===thumb&&held?.lockButton===lockButton&&held?.form===form&&held?.entry===entry&&held?.proxy===proxy,tag:root.tagName,type:root.type,role:root.getAttribute('role'),ref:root.dataset.glassSwitchRef,
    linked:root.labels?.length===1&&label?.control===root&&label.htmlFor===root.id,
    proxy:proxy instanceof HTMLInputElement?[proxy.type,proxy.form===form,proxy.name,proxy.value,proxy.checked,proxy.disabled,proxy.required]:null,
    disabled:root.disabled,lockPressed:lockButton.getAttribute('aria-pressed'),required:root.getAttribute('aria-required'),valid:proxy.validity.valid,
    data:form?[...new FormData(form)]:null,checked:root.getAttribute('aria-checked'),state:root.dataset.state,thumbState:thumb.dataset.state,
    width:innerWidth,height:innerHeight,page:document.documentElement.scrollWidth,dpr:devicePixelRatio,scroll:[scrollX,scrollY],box,thumbBox:rect(thumb),
    hit:hit===root||root.contains(hit),focus:document.activeElement===root&&root.matches(':focus-visible'),marker:root.dataset.ariseSwitchMotion,
    border:[cs.borderTopWidth,cs.borderRightWidth,cs.borderBottomWidth,cs.borderLeftWidth],
    radius:[cs.borderTopLeftRadius,cs.borderTopRightRadius,cs.borderBottomRightRadius,cs.borderBottomLeftRadius,ts.borderTopLeftRadius,ts.borderTopRightRadius,ts.borderBottomRightRadius,ts.borderBottomLeftRadius],
    outline:[cs.outlineStyle,cs.outlineWidth,cs.outlineOffset],focusInk:rgba(cs.outlineColor),
    track:rgba(cs.backgroundColor),ink:rgba(ts.backgroundColor),edges:[cs.borderTopColor,cs.borderRightColor,cs.borderBottomColor,cs.borderLeftColor].map(rgba),palette,authored,system,
    forced:matchMedia('(forced-colors: active)').matches,reduced:matchMedia('(prefers-reduced-motion: reduce)').matches,
    transition:[cs.transitionProperty,ts.transitionProperty],duration:[cs.transitionDuration,ts.transitionDuration],
    pending:[root,thumb].some(node=>node.getAnimations().some(a=>a.pending||a.playState==='running')),
    direction:cs.direction,adjust:[cs.forcedColorAdjust,ts.forcedColorAdjust],shadow:[cs.boxShadow,ts.boxShadow],blur:ts.backdropFilter,events:held?.events??[],
  };
}

export function glassSwitchProbes(s){
  const [l,t,r,b]=s.box,[pl,,pr]=s.thumbBox,[x,y]=center(s.box),[px,py]=center(s.thumbBox),p=(x,y)=>[Math.floor(x),Math.floor(y)];
  const trackX=px<x?(pr+r-2)/2:(l+2+pl)/2;
  return {thumb:[[px,py]],track:[p(trackX,y),p(trackX,y-2),p(trackX,y+2)],
    edges:[[Math.ceil(l),y],[x,Math.ceil(t)],[Math.floor(r)-1,y],[x,Math.floor(b)-1]],
    outside:[[Math.floor(l-1),y],[x,Math.floor(t-1)],[Math.ceil(r),y],[x,Math.ceil(b)]],
    corners:[[Math.floor(l),Math.floor(t)],[Math.ceil(r)-1,Math.floor(t)],[Math.ceil(r)-1,Math.ceil(b)-1],[Math.floor(l),Math.ceil(b)-1]],
    focus:[p(l-3,y),p(l-4,y)],quiet:[p(l-6,y),p(l-7,y),p(l-5,y)],gap:[p(l-2,y),p(l-1,y)]};
}
async function screenshotPixels(png,width,height,probes){
  const image=await createImageBitmap(new Blob([Uint8Array.from(atob(png),c=>c.charCodeAt(0))],{type:'image/png'}));
  try{
    if(image.width!==width||image.height!==height)throw Error('Glass Switch original viewport PNG size');
    const all=Object.values(probes).flat(),left=Math.min(...all.map(p=>p[0])),top=Math.min(...all.map(p=>p[1]));
    const w=Math.max(...all.map(p=>p[0]))-left+1,h=Math.max(...all.map(p=>p[1]))-top+1;
    const c=document.createElement('canvas');c.width=w;c.height=h;const ctx=c.getContext('2d');ctx.drawImage(image,-left,-top);
    const pixels=ctx.getImageData(0,0,w,h).data;
    return Object.fromEntries(Object.entries(probes).map(([key,rows])=>[key,rows.map(([x,y])=>{const i=4*((y-top)*w+x-left);return [...pixels.slice(i,i+4)];})]));
  }finally{image.close();}
}
const rgbaRole=a=>Array.isArray(a)&&a.length===4&&a.every(v=>Number.isInteger(v)&&v>=0&&v<=255);
const expectedPalette={
  inverse:[[248,250,252,255],[15,23,42,255],[0,0,0,255],[110,128,152,255]],
  warning:[[234,179,8,255],[254,249,195,255],[0,0,0,255],[234,179,8,255]],
  accent:[[139,92,246,255],[255,255,255,255],[0,0,0,255],[255,255,255,255]]
};

export function assertGlassSwitchPaint(s,p,{checked,width,variant='inverse',reduced=false,forced=false},after){
  const name='Glass Switch '+variant+' '+width+' '+(checked?'on':'off');
  assert.deepEqual([s.same,s.tag,s.type,s.role,s.ref,s.linked,s.marker,s.dpr,s.width,s.direction],
    [true,'BUTTON','button','switch','BUTTON',true,'auto',1,width,'ltr'],name+' linked actual native ref and form');
  assert.deepEqual(s.proxy,['checkbox',true,'glass-signal','enabled',checked,false,true],name+' actual linked required checkbox proxy');
  assert.deepEqual([s.disabled,s.lockPressed,s.required,s.valid],[false,'false','true',checked],name+' enabled native required validity');
  assert.deepEqual([s.checked,s.state,s.thumbState,s.data],[String(checked),...Array(2).fill(checked?'checked':'unchecked'),checked?[['glass-signal','enabled']]:[]],name+' actual native state and successful FormData');
  assert.deepEqual([s.reduced,s.forced,s.pending,s.focus,s.hit],[reduced,forced,false,true,true],name+' settled native keyboard focus and media');
  assert.deepEqual(after,s,name+' same full native observation after original PNG');
  const [l,t,r,b]=s.box,[pl,pt,pr,pb]=s.thumbBox;
  assert.ok(l>=8&&r<=width-8&&t>=8&&b<=s.height-8&&s.page<=width,name+' contained and no overflow');
  assert.ok([r-l-44,b-t-24,pr-pl-20,pb-pt-20,pl-l-(checked?22:2),pt-t-2].every(n=>Math.abs(n)<.51),name+' original 44×24 capsule and exact 20px native thumb/travel');
  assert.deepEqual([s.border,s.outline],[Array(4).fill('2px'),['solid','2px','2px']],name+' continuous native 2px rim and focus/gap');
  assert.ok(s.radius.length===8&&s.radius.every((v,i)=>/^\d+(?:\.\d+)?(?:e\+\d+)?px$/i.test(v)&&parseFloat(v)>=(i<4?12:10)),name+' actual native capsule and circular thumb radii');
  if(forced||reduced)assert.deepEqual(s.transition,['none','none'],name+' existing quiet native motion policy');
  else{
    assert.ok(s.transition[0].includes('background-color')&&s.transition[1].includes('translate'),name+' original color/translate cadence');
    assert.deepEqual(s.duration,['0.15s','0.15s'],name+' original .15s native motion');
  }
  assert.ok(s.shadow?.length===2&&noShadow(s.shadow[0]),name+' unshadowed native track');
  if(forced){
    assert.ok(noShadow(s.shadow[1])&&s.blur==='none',name+' quiet forced native thumb');
    assert.deepEqual(s.adjust,['none','none'],name+' independent true forced system roles');
  }else{
    assert.ok(authoredGlassShadow(s.shadow[1])&&s.blur==='blur(12px)',name+' exact authored glass thumb shadow and blur');
  }
  const [accent,text,pair,ring,glass]=s.palette;
  assert.deepEqual([accent,text,pair,ring],expectedPalette[variant],name+' actual stock palette roles');
  assert.ok(opaque(glass)&&s.authored.length===2&&s.authored.every(rgbaRole),name+' actual independently resolved authored translucent faces');
  assert.ok([76,77].includes(s.authored[0][3])&&s.authored[1][3]===204,name+' original 30% quiet/80% selected alpha');
  const [face,systemText,highlight,canvas]=s.system;
  const expectedInk=forced?systemText:checked?pair:variant==='inverse'?ring:text;
  const expectedTrack=forced?face:s.authored[checked?1:0],expectedEdge=forced?systemText:ring,expectedFocus=forced?highlight:ring;
  assert.ok(exact(s.track,expectedTrack)&&exact(s.ink,expectedInk)&&s.edges?.length===4&&s.edges.every(color=>exact(color,expectedEdge))&&exact(s.focusInk,expectedFocus),name+' exact stock translucent/opaque native role state');
  assert.ok(p.edges?.length===4&&p.outside?.length===4&&p.outside.every(opaque)&&p.edges.every((pixel,i)=>near(pixel,expectedEdge)&&contrast(pixel,p.outside[i])>=3),name+' actual qualified four native rim midpoint pixels and backing');
  assert.ok(p.corners?.length===4&&p.corners.every(pixel=>opaque(pixel)&&!near(pixel,expectedEdge)),name+' original rounded capsule corners do not paint a square rim');
  assert.ok(p.thumb?.length===1&&near(p.thumb[0],expectedInk)&&p.track?.length===3&&p.track.every(pixel=>opaque(pixel)&&contrast(p.thumb[0],pixel)>=3),name+' actual thumb color and measured opposite glass track contrast');
  // Normal glass is translucent and may blend over a gallery texture or
  // thumb shadow; the CSSOM alpha above is independently checked. Do not
  // substitute an opaque assumed backing or compare to a different PNG.
  if(forced)assert.ok(p.track.every(pixel=>near(pixel,face)),name+' actual independent opaque forced ButtonFace');
  assert.ok(p.quiet?.length===3&&p.gap?.length===2&&[...p.quiet,...p.gap].every(opaque),name+' measured original quiet backing and gap');
  if(forced)assert.ok(opaque(canvas)&&[...p.quiet,...p.gap].every(pixel=>exact(pixel,canvas)),name+' true forced quiet Canvas and offset');
  const backing=p.quiet[0],sourceOver=[...backing.slice(0,3).map((v,i)=>Math.round((expectedFocus[i]*expectedFocus[3]+v*(255-expectedFocus[3]))/255)),255];
  assert.ok(p.focus?.length===2&&p.focus.every(pixel=>near(pixel,sourceOver)&&[...p.quiet,...p.gap].every(q=>contrast(pixel,q)>=3)),name+' actual role-composited native 2px focus and contrasting gap');
  return {thumbContrast:+Math.min(...p.track.map(q=>contrast(p.thumb[0],q))).toFixed(3),
    edgeContrast:+Math.min(...p.edges.map((q,i)=>contrast(q,p.outside[i]))).toFixed(3),
    focusContrast:+Math.min(...p.focus.flatMap(q=>[...p.quiet,...p.gap].map(back=>contrast(q,back)))).toFixed(3),
    actualTrack:p.track,actualThumb:p.thumb,focusSource:s.focusInk,actualFocus:p.focus};
}

export async function assertGalleryGlassSwitch({send,evaluate,poll,settle,setMedia,viewport,visit,click}){
  const read=install=>evaluate('('+readSwitch.toString()+')('+!!install+')');
  const key=async(name,code,n,text)=>{
    const data={key:name,code,windowsVirtualKeyCode:n,nativeVirtualKeyCode:n};
    await send('Input.dispatchKeyEvent',{type:'keyDown',...data,...(text?{text,unmodifiedText:text}:{})});
    await send('Input.dispatchKeyEvent',{type:'keyUp',...data});
  };
  const inView=async()=>{await evaluate('document.getElementById("switch-glass-morphism").scrollIntoView({block:"center",inline:"nearest",behavior:"instant"})');await settle();};
  const focus=async()=>{
    // The actual native 'Turn off' button is the preceding tab stop. Never focus
    // the observed switch by script or assume a disabled sibling was skipped.
    await evaluate('document.getElementById("glass-switch-entry").focus({preventScroll:true})');
    const before=await read(false);await key('Tab','Tab',9);
    const after=await poll('trusted Glass Tab entry',async()=>{await settle();const row=await read(false);return row?.same&&row.focus?row:null;});
    assert.ok(after.events.slice(before.events.length).some(e=>e[0]==='keydown'&&e[1]==='Tab'&&e[2]===true&&e[4]==='glass-switch-entry'),'actual trusted Tab from native predecessor');
  };
  const value=()=>evaluate('(()=>{const control=[...document.querySelectorAll(".arise-docs-showcase-controls label")].find(e=>e.textContent.trim()==="Variant")?.control;if(!(control instanceof HTMLSelectElement))throw Error("missing actual Glass Variant");return control.value;})()');
  const select=async variant=>{await evaluate('(()=>{const control=[...document.querySelectorAll(".arise-docs-showcase-controls label")].find(e=>e.textContent.trim()==="Variant")?.control;if(!(control instanceof HTMLSelectElement)||![...control.options].some(o=>o.value==='+JSON.stringify(variant)+'))throw Error("missing actual Glass Variant");if(control.value!=='+JSON.stringify(variant)+'){control.value='+JSON.stringify(variant)+';control.dispatchEvent(new Event("change",{bubbles:true}));}})()');await settle();};
  let previous;const observed=[];
  const capture=async(settings,afterEvent=-1)=>{
    const s=await poll('settled real Glass Switch '+JSON.stringify(settings),async()=>{
      await settle();const row=await read(false);
      return row?.same&&row.focus&&row.hit&&!row.pending&&row.checked===String(settings.checked)&&row.data?.length===Number(settings.checked)
        &&(afterEvent<0||row.events.slice(afterEvent).some(e=>e[0]==='transitionend'))?row:null;
    });
    const probes=glassSwitchProbes(s);
    assert.ok(Object.values(probes).flat().every(([x,y])=>x>=0&&x<s.width&&y>=0&&y<s.height),'actual Glass Switch pixel coordinates in viewport');
    const {data}=await send('Page.captureScreenshot',{format:'png',fromSurface:true,captureBeyondViewport:false});
    assert.ok(data,'actual original Glass viewport PNG');
    const pixels=await evaluate('('+screenshotPixels.toString()+')('+[data,s.width,s.height,probes].map(x=>JSON.stringify(x)).join(',')+')');
    observed.push({...settings,...assertGlassSwitchPaint(s,pixels,settings,await read(false))});
    return s;
  };
  const toggle=async(before,settings)=>{
    await key(' ','Space',32,' ');
    const quiet=settings.reduced||settings.forced,after=await capture(settings,quiet?-1:before.events.length);
    const events=after.events.slice(before.events.length),motion=events.filter(e=>e[0].startsWith('transition'));
    assert.deepEqual(events.filter(e=>e[0]==='keydown'||e[0]==='click'),[['keydown','Space',true,0,'switch-glass-morphism'],['click',null,true,0,'switch-glass-morphism']],'one actual trusted Glass native Space activation');
    if(quiet)assert.deepEqual(motion,[],'shared quiet media has no Glass thumb transition');
    else{
      assert.deepEqual(motion.map(e=>e[0]),['transitionrun','transitionstart','transitionend'],'actual native Glass thumb transition');
      assert.ok(motion.every(e=>e[2]&&['translate','transform'].includes(e[1]))&&Math.abs(motion.at(-1)[3]-.15)<.015,'actual authored .15s Glass thumb motion');
    }
    return after;
  };
  try{
    await viewport(1440);await setMedia(false,false);
    await visit('/ui/switch','Boolean(document.getElementById("switch-glass-morphism"))');
    previous=await value();await select('inverse');await inView();
    assert.ok((await read(true)).same,'mounted actual Glass native root/track/thumb and form');await focus();
    const desktop=await capture({checked:false,width:1440,variant:'inverse'});
    await toggle(desktop,{checked:true,width:1440,variant:'inverse'});
    await select('warning');await viewport(320);await setMedia(false,true);await inView();await focus();
    const warning=await capture({checked:true,width:320,variant:'warning',reduced:true});
    await toggle(warning,{checked:false,width:320,variant:'warning',reduced:true});
    await select('accent');await inView();await focus();
    const off=await read(false);await toggle(off,{checked:true,width:320,variant:'accent',reduced:true});
    await setMedia(true,true);await inView();await focus();
    await capture({checked:true,width:320,variant:'accent',reduced:true,forced:true});
    // Lock the same original native host while selected. No extra role=switch
    // is added to the canonical 21-family gallery.
    await click('#glass-switch-lock');
    const locked=await poll('actual disabled selected Glass Switch',async()=>{
      const row=await read(false);return row?.same&&row.disabled&&row.proxy?.[5]&&row.required==='true'&&row.valid&&row.lockPressed==='true'&&row.checked==='true'&&row.data?.length===0?row:null;
    });
    assert.deepEqual(locked.proxy,['checkbox',true,'glass-signal','enabled',true,true,true],'actual disabled native proxy omits successful FormData');
    await evaluate('document.getElementById("glass-switch-entry").focus({preventScroll:true})');
    const beforeSkip=await read(false);await key('Tab','Tab',9);
    assert.equal(await evaluate('document.activeElement===document.getElementById("glass-switch-lock")'),true,'trusted Tab skips the actual disabled Glass Switch');
    const skipped=await read(false);assert.ok(skipped.events.slice(beforeSkip.events.length).some(e=>e[0]==='keydown'&&e[1]==='Tab'&&e[2]===true&&e[4]==='glass-switch-entry'),'actual trusted disabled-skip Tab');
    await click('#glass-switch-lock');
    await poll('same enabled checked Glass Switch restored',async()=>{
      const row=await read(false);return row?.same&&!row.disabled&&row.proxy?.[4]&&!row.proxy?.[5]&&row.lockPressed==='false'&&JSON.stringify(row.data)===JSON.stringify([['glass-signal','enabled']])?row:null;
    });
    await inView();await focus();
    await toggle(await read(false),{checked:false,width:320,variant:'accent',reduced:true,forced:true});
    console.log('PASS: native Glass Morphism Switch original capsule/20px travel, translucent faces, physical thumb/rim/focus, trusted Tab/Space/FormData, actual shared motion and quiet media at1440/320 '+JSON.stringify(observed));
  }finally{
    try{await evaluate('(()=>{window.__ariseGlassSwitch?.cleanup();delete window.__ariseGlassSwitch;})()');}
    finally{try{if(previous!==undefined)await select(previous);}finally{try{await setMedia(false,false);}finally{await viewport(1440);}}}
  }
}
