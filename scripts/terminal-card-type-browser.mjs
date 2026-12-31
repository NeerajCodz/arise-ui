import assert from 'node:assert/strict';
import { relativePixelContrast } from './outline-pixel-contract.mjs';
import { localVisibleBottomReceipt } from './viewport-paint-receipt.mjs';

const root='[data-showcase-family="terminal-window"] [data-type][data-size]';
const marker='arise-terminal-native-border-probe';
const maxDelta=(a,b)=>Math.max(...a.map((v,i)=>Math.abs(v-b[i])));

// Independently sample every integer CSS pixel along the four native edges,
// excluding their six-pixel corner neighborhoods. A complete two-pixel
// cross-section distinguishes an actual solid stroke from intentional dashes.
export function terminalNativeProbes([l,t,r,b]){
  assert.ok(r-l>=24&&b-t>=24,'Terminal Card too small for native border scans');
  const probes=[];
  for(const [side,edge,from,to,inward] of [['top',t,l,r,1],['right',r,t,b,-1],['bottom',b,l,r,-1],['left',l,t,b,1]]){
    const horizontal=side==='top'||side==='bottom',center=Math.floor(edge+inward);
    for(let at=Math.ceil(from+6);at<Math.floor(to-6);at++){
      const points=Array.from({length:8},(_,i)=>{const normal=center+inward*(i-3);return horizontal?[at,normal]:[normal,at];});
      probes.push({side,points});
    }
  }
  for(const [corner,x,y] of [['tl',l+1,t+1],['tr',r-1,t+1],['br',r-1,b-1],['bl',l+1,b-1]])
    probes.push({side:'join',corner,points:[[Math.floor(x),Math.floor(y)]]});
  probes.push({side:'backing',points:[[Math.floor(l+6),Math.floor(t+6)]]});
  return probes;
}
function coverage(rgb,peer,ink){
  const target=ink.slice(0,3).map((v,j)=>(v-peer[j])*ink[3]/255),norm=target.reduce((sum,v)=>sum+v*v,0);
  return norm?Math.max(0,Math.min(1,rgb.reduce((sum,v,j)=>sum+(v-peer[j])*target[j],0)/norm)):0;
}
export function assertTerminalNativePixels(probes,natural,quiet,restored,ink,type){
  assert.ok(['default','solid','outline'].includes(type));assert.equal(ink.length,4);assert.equal(ink[3],255,'ordinary Terminal native border ink must be opaque');
  assert.equal(natural.length,probes.length);assert.equal(quiet.length,probes.length);assert.deepEqual(restored,natural,'Terminal natural native border paint did not restore');
  const sides={top:{painted:0,clear:0,partial:0},right:{painted:0,clear:0,partial:0},bottom:{painted:0,clear:0,partial:0},left:{painted:0,clear:0,partial:0}};
  const widths=[],contrast=[];let backing,joins=0;
  for(const [i,p] of probes.entries()){
    const a=natural[i],b=quiet[i];assert.equal(a.length,p.points.length);assert.equal(b.length,p.points.length);
    const diffs=a.map((rgb,j)=>maxDelta(rgb,b[j]));
    if(p.side==='backing'){
      assert.ok(Math.max(...diffs)<=2,'Terminal native border peer changed the actual quiet backing');backing=b[0];continue;
    }
    if(p.side==='join'){
      // Dashed native corners do not promise a continuous join; solid ones do.
      if(type!=='outline'){
        assert.ok(coverage(a[0],b[0],ink)>=56/255&&diffs[0]>=12,'Terminal '+p.corner+' solid native join has a gap');
        assert.ok(relativePixelContrast(a[0],b[0])>=3,'Terminal '+p.corner+' actual native join contrast below 3:1');
        joins++;
      }
      continue;
    }
    // Samples at both ends of each normal section lie beyond the native edge.
    assert.ok(diffs[0]<=2&&diffs.at(-1)<=2,'Terminal native border leaked beyond its physical edge '+p.side);
    const values=a.map((rgb,j)=>coverage(rgb,b[j],ink)),width=values.reduce((sum,v)=>sum+v,0);
    assert.ok(width<=2.55,'Terminal '+p.side+' wrong native physical thickness '+width);
    if(Math.abs(width-2)<=.55){
      assert.ok(Math.max(...values)>=56/255&&Math.max(...diffs)>=12,'Terminal '+p.side+' native paint gap');
      const ratio=Math.max(...a.map((rgb,j)=>relativePixelContrast(rgb,b[j])));
      assert.ok(ratio>=3,'Terminal '+p.side+' actual native edge contrast below 3:1');
      widths.push(width);contrast.push(ratio);sides[p.side].painted++;
    }else if(type==='outline'){
      // A native CSS dash can have an antialiased end. Require genuine fully
      // painted and genuinely clear cross-sections on every side, while not
      // guessing the browser's dash length or endpoint distribution.
      if(Math.max(...diffs)<=2)sides[p.side].clear++;
      else {assert.ok(width>0,'Terminal '+p.side+' unexpected non-native partial dash paint');sides[p.side].partial++;}
    }else throw Error('Terminal '+p.side+' solid native paint gap / thickness '+width);
  }
  for(const [side,counts] of Object.entries(sides)){
    assert.ok(counts.painted>0,'Terminal '+side+' missing actual native paint');
    if(type==='outline')assert.ok(counts.clear>0,'Terminal '+side+' actual dashed outline lost its clear dash gaps');
    else assert.equal(counts.clear+counts.partial,0,'Terminal '+side+' native solid edge has a gap');
  }
  assert.ok(backing,'Terminal actual backing missing');
  if(type!=='outline')assert.equal(joins,4,'Terminal missing four actual solid native joins');
  return {sides,backing,joins,minThickness:Math.min(...widths),maxThickness:Math.max(...widths),minEdgeContrast:Math.min(...contrast)};
}

function snapshot(selector,typeField,variantField,effectsButton){
  const host=document.querySelector(selector),type=document.querySelector(typeField),variant=document.querySelector(variantField),button=document.querySelector(effectsButton);
  if(!host||!type||!variant||!button)return null;
  const ids=window.__ariseTerminalPaintIds??={nodes:new WeakMap(),next:0};
  const nodeId=el=>{if(!el)return null;if(!ids.nodes.has(el))ids.nodes.set(el,++ids.next);return ids.nodes.get(el);};
  const rect=el=>{const r=el.getBoundingClientRect();return [r.left,r.top,r.right,r.bottom];};
  const s=getComputedStyle(host),after=getComputedStyle(host,'::after'),sides=['Top','Right','Bottom','Left'];
  const canvas=document.createElement('canvas');canvas.width=canvas.height=1;const context=canvas.getContext('2d');
  const rgba=color=>{context.clearRect(0,0,1,1);context.fillStyle=color;context.fillRect(0,0,1,1);return Array.from(context.getImageData(0,0,1,1).data);};
  const colors=sides.map(side=>s['border'+side+'Color']);
  const phosphor=s.getPropertyValue('--tm-phosphor').trim(),surface=s.getPropertyValue('--tm-bg').trim();
  const ancestors=[],animations=new Set(host.getAnimations({subtree:true}));
  const grid=host.closest('[data-showcase-motion-grid]');for(const a of grid?.getAnimations({subtree:true})||[])animations.add(a);
  for(let el=host.parentElement;el;el=el.parentElement){
    const c=getComputedStyle(el);
    ancestors.push({nodeId:nodeId(el),tag:el.tagName,box:rect(el),scroll:[el.scrollLeft,el.scrollTop,el.scrollWidth,el.scrollHeight],
      overflowX:c.overflowX,overflowY:c.overflowY,filter:c.filter,transform:c.transform,translate:c.translate,rotate:c.rotate,scale:c.scale,offsetPath:c.offsetPath,
      contentVisibility:c.contentVisibility,opacity:c.opacity,clipPath:c.clipPath,maskImage:c.maskImage,backdropFilter:c.backdropFilter,perspective:c.perspective,contain:c.contain,clip:c.clip,position:c.position,
      backgroundColor:c.backgroundColor,backgroundImage:c.backgroundImage,backgroundSize:c.backgroundSize,backgroundPosition:c.backgroundPosition,backgroundRepeat:c.backgroundRepeat,mixBlendMode:c.mixBlendMode,visibility:c.visibility,display:c.display});
    for(const a of el.getAnimations())animations.add(a);
  }
  const finite=[];
  for(const a of animations){if(!(a.pending||(a.playState==='running'&&a.playbackRate!==0)))continue;const end=a.effect?.getComputedTiming()?.endTime;if(end!==Infinity)finite.push({name:a.transitionProperty??a.animationName??a.id,end:String(end)});}
  const view=window.visualViewport,active=document.activeElement;
  return {type:host.dataset.type,controlType:type.value,variant:variant.value,pressed:button.getAttribute('aria-pressed'),
    box:rect(host),viewport:[innerWidth,innerHeight],dpr:devicePixelRatio,scroll:[scrollX,scrollY,document.documentElement.scrollWidth,document.documentElement.scrollHeight],
    visualViewport:view?[view.offsetLeft,view.offsetTop,view.pageLeft,view.pageTop,view.width,view.height,view.scale]:null,
    forced:matchMedia('(forced-colors: active)').matches,reduced:matchMedia('(prefers-reduced-motion: reduce)').matches,
    focus:{active:nodeId(active),visible:!!active&&active.matches(':focus-visible'),within:host.matches(':focus-within')},
    host:{nodeId:nodeId(host),tag:host.tagName,role:host.getAttribute('role'),tabIndex:host.getAttribute('tabindex'),clip:s.clipPath,
      radius:['TopLeft','TopRight','BottomRight','BottomLeft'].map(side=>s['border'+side+'Radius']),opacity:s.opacity,filter:s.filter,mixBlendMode:s.mixBlendMode,shadow:s.boxShadow,
      fill:s.backgroundColor,fillRGBA:rgba(s.backgroundColor),ink:s.color,inkRGBA:rgba(s.color),backgrounds:[s.backgroundImage,s.backgroundSize,s.backgroundPosition,s.backgroundRepeat]},
    border:{widths:sides.map(side=>s['border'+side+'Width']),styles:sides.map(side=>s['border'+side+'Style']),colors,rgba:colors.map(rgba)},
    tokens:{phosphor,surface,phosphorRGBA:rgba(phosphor),surfaceRGBA:rgba(surface)},
    after:{image:after.backgroundImage,pointer:after.pointerEvents,content:after.content},
    content:[...host.querySelectorAll('h3,p')].map(el=>({nodeId:nodeId(el),tag:el.tagName,text:el.textContent,box:rect(el),rgba:rgba(getComputedStyle(el).color)})),
    ancestors,motion:{finite,fonts:document.fonts.status}};
}
const visual=s=>{const {motion,...rest}=s;return rest;};
const visualKey=s=>{const {motion,...rest}=s;return JSON.stringify(rest);};
function verifyCapture(stage,a,b,label){
  for(const f of [a,b])assert.ok(f.motion.fonts==='loaded'&&!f.motion.finite.length,'Terminal '+label+' actual finite motion/fonts changed');
  assert.deepEqual(stage==='A'?localVisibleBottomReceipt(visual(a),visual(b),'flat-scroll'):visual(b),visual(a),'Terminal '+label+' geometry/paint changed');
}
export function assertTerminalPeerState(a,b,restored){
  assert.ok(b.border.rgba.every(color=>color[3]===0),'Terminal peer did not remove only the native border ink');
  const normalized={...visual(b),border:{...b.border,colors:a.border.colors,rgba:a.border.rgba}};
  assert.deepEqual(localVisibleBottomReceipt(visual(a),normalized,'flat-scroll'),visual(a),'Terminal border peer changed unrelated local state');
  assert.deepEqual(localVisibleBottomReceipt(visual(a),visual(restored),'flat-scroll'),visual(a),'Terminal restored local native state changed');
  assert.deepEqual(normalized,visual(restored),'Terminal raw border peer and restored context differ');
}
async function observeFrame(selector,typeField,variantField,effectsButton,read,key,timeout){
  const deadline=performance.now()+timeout;let last=null,previous='',streak=0,frames=0;
  while(performance.now()<deadline){
    const tick=await new Promise(resolve=>{const id=requestAnimationFrame(()=>{clearTimeout(watchdog);resolve(true);});const watchdog=setTimeout(()=>{cancelAnimationFrame(id);resolve(false);},Math.max(0,deadline-performance.now()));});
    if(!tick)break;
    last=read(selector,typeField,variantField,effectsButton);if(!last)throw Error('actual Terminal Card disappeared');frames++;
    const current=key(last);streak=last.motion.finite.length||last.motion.fonts!=='loaded'?0:current===previous?streak+1:1;
    if(streak>=3)return {frame:last,frames};previous=current;
  }
  return {frame:null,last,frames,streak};
}
async function screenshotPixels(png,probes,viewport){
  const bitmap=await createImageBitmap(new Blob([Uint8Array.from(atob(png),c=>c.charCodeAt(0))],{type:'image/png'}));
  try{if(bitmap.width!==viewport[0]||bitmap.height!==viewport[1])throw Error('Terminal screenshot viewport mismatch');
    const canvas=document.createElement('canvas');canvas.width=bitmap.width;canvas.height=bitmap.height;const context=canvas.getContext('2d');context.drawImage(bitmap,0,0);
    const data=context.getImageData(0,0,bitmap.width,bitmap.height).data;
    return probes.map(p=>p.points.map(([x,y])=>{const offset=4*(y*bitmap.width+x);if(data[offset+3]!==255)throw Error('Terminal screenshot not opaque');return Array.from(data.slice(offset,offset+3));}));
  }finally{bitmap.close();}
}
function assertNative(state){
  assert.equal(state.type,state.controlType);assert.ok(['default','solid','outline'].includes(state.type));
  assert.equal(state.host.tag,'DIV');assert.equal(state.host.role,null);assert.equal(state.host.tabIndex,null);assert.equal(state.host.clip,'none');
  assert.deepEqual(state.host.radius,['0px','0px','0px','0px']);assert.deepEqual(state.border.widths,['2px','2px','2px','2px']);
  assert.deepEqual(state.border.styles,Array(4).fill(state.type==='outline'?'dashed':'solid'));
  assert.deepEqual(state.content.map(p=>p.tag),['H3','P','P']);
  if(state.pressed==='true'&&!state.forced){assert.match(state.after.image,/repeating-linear-gradient\(/);assert.equal(state.after.pointer,'none');}
  if(state.pressed==='false')assert.equal(state.after.image,'none');
  for(const rgba of state.border.rgba)assert.deepEqual(rgba,state.border.rgba[0],'Terminal four actual native edge inks differ');
}

export async function assertTerminalCardTypes({send,evaluate,setMedia,click,poll,viewport,typeField,variantField,effectsButton}){
  const args=[root,typeField,variantField,effectsButton].map(x=>JSON.stringify(x)).join(',');
  const read=()=>evaluate('('+snapshot.toString()+')('+args+')');
  const initial=await read();assert.ok(initial,'missing actual Terminal Card');
  const scroll=()=>evaluate('document.querySelector('+JSON.stringify(root)+').scrollIntoView({block:"center",behavior:"instant"})');
  const observe=async(label)=>{const receipt=await evaluate('('+observeFrame.toString()+')('+args+',('+snapshot.toString()+'),('+visualKey.toString()+'),2000)');
    assert.ok(receipt?.frame,'Terminal '+label+' unstable actual paint '+JSON.stringify(receipt));return receipt.frame;};
  async function select(selector,value){await evaluate(`(() => {const e=document.querySelector(${JSON.stringify(selector)}),v=${JSON.stringify(value)};
    if(!e||![...e.options].some(o=>o.value===v))throw Error('missing Terminal control '+v);if(e.value!==v){e.value=v;e.dispatchEvent(new Event('change',{bubbles:true}));}})()`);}
  async function choose(type,variant){await select(typeField,type);await select(variantField,variant);await poll('actual Terminal Card '+type+'/'+variant,async()=>{const s=await read();return s?.type===type&&s.controlType===type&&s.variant===variant;});}
  async function effects(value){if((await read()).pressed!==value)await click(effectsButton);await poll('Terminal effects '+value,async()=>(await read())?.pressed===value);}
  async function capture(stage,label,probes,state){
    const observed=state??await observe(label),before=await read();verifyCapture(stage,observed,before,label+' since stable RAFs');
    const {data}=await send('Page.captureScreenshot',{format:'png',fromSurface:true,captureBeyondViewport:false});assert.ok(data);
    const after=await read(),pixels=await evaluate('('+screenshotPixels.toString()+')('+JSON.stringify(data)+','+JSON.stringify(probes)+','+JSON.stringify(before.viewport)+')');
    verifyCapture(stage,before,after,label);return {state:before,pixels};
  }
  async function measuredColor(color){return evaluate(`(() => {const p=document.createElement('span');p.hidden=true;p.style.forcedColorAdjust='none';p.style.backgroundColor=${JSON.stringify(color)};document.body.append(p);
    try{const value=getComputedStyle(p).backgroundColor,canvas=document.createElement('canvas');canvas.width=canvas.height=1;const ctx=canvas.getContext('2d');ctx.fillStyle=value;ctx.fillRect(0,0,1,1);return Array.from(ctx.getImageData(0,0,1,1).data);}
    finally{p.remove();}})()`);}
  async function assertNormalFill(state){
    assert.equal(state.variant,'default');assert.equal(state.forced,false);assert.equal(state.tokens.phosphorRGBA[3],255);
    assert.deepEqual(state.border.rgba[0],state.tokens.phosphorRGBA);assert.deepEqual(state.host.inkRGBA,state.tokens.phosphorRGBA);
    if(state.type==='default')assert.deepEqual(state.host.fillRGBA,state.tokens.surfaceRGBA,'Terminal default is not actual provider surface');
    else if(state.type==='outline')assert.equal(state.host.fillRGBA[3],0,'Terminal outline must be transparent');
    else{const expected=await measuredColor('color-mix(in oklab, '+state.tokens.phosphor+' 10%, transparent)');
      assert.ok(expected[3]>0&&expected[3]<255,'Terminal independent existing solid color must be translucent');assert.deepEqual(state.host.fillRGBA,expected,'Terminal solid is not actual phosphor/10');}
  }
  async function measure(label){
    await scroll();const state=await observe(label+' A');assertNative(state);assert.equal(state.pressed,'false');assert.equal(state.dpr,1);await assertNormalFill(state);
    assert.ok([state.host,...state.ancestors].every(e=>e.filter==='none'&&e.opacity==='1'&&e.mixBlendMode==='normal'),'Terminal physical native peer requires effects-off unfiltered paint');
    const probes=terminalNativeProbes(state.box);assert.ok(probes.every(p=>p.points.every(([x,y])=>x>=0&&y>=0&&x<state.viewport[0]&&y<state.viewport[1])),'Terminal native probes outside visible viewport');
    const a=await capture('A',label+' natural',probes,state);let b;
    await evaluate(`(() => {if(document.getElementById(${JSON.stringify(marker)}))throw Error('Terminal marker exists');const style=document.createElement('style');style.id=${JSON.stringify(marker)};
      style.textContent=${JSON.stringify(root+'{border-color:transparent!important}')};document.head.append(style);})()`);
    try{b=await capture('B',label+' border-hidden',probes,await observe(label+' B'));}
    finally{await evaluate('document.getElementById('+JSON.stringify(marker)+')?.remove()');}
    const restored=await capture('A-prime',label+' restored',probes,await observe(label+' A-prime'));assertTerminalPeerState(a.state,b.state,restored.state);
    const result=assertTerminalNativePixels(probes,a.pixels,b.pixels,restored.pixels,a.state.border.rgba[0],state.type);
    if(state.type==='default')assert.ok(maxDelta(result.backing,state.host.fillRGBA.slice(0,3))<=2,'Terminal actual opaque default native fill is absent');
    const text=[state.content[0],state.content[2]].map(c=>{const rgba=c.rgba,effective=rgba.slice(0,3).map((v,i)=>Math.round(v*rgba[3]/255+result.backing[i]*(1-rgba[3]/255)));return relativePixelContrast(effective,result.backing);});
    assert.ok(text.every(v=>v>=4.5),'Terminal actual default-role title/body ink contrast below 4.5:1 '+JSON.stringify(text));
    return {...result,textContrast:text,fill:state.host.fillRGBA,styles:state.border.styles};
  }
  async function rememberNodes(){await evaluate(`(() => {const c=document.querySelector(${JSON.stringify(root)});if(window.__ariseTerminalNodes)throw Error('Terminal native identity marker exists');window.__ariseTerminalNodes=[c,...c.querySelectorAll('h3,p')];})()`);}
  async function verifyNodes(){assert.equal(await evaluate(`(() => {const c=document.querySelector(${JSON.stringify(root)}),before=window.__ariseTerminalNodes,now=[c,...c.querySelectorAll('h3,p')];return before.length===now.length&&before.every((n,i)=>n===now[i]&&n.isConnected);})()`),true,'Terminal native host and original caller content remounted');}
  async function trustedHit(){const title=root+' h3';await evaluate(`(() => {const c=document.querySelector(${JSON.stringify(title)});c.addEventListener('click',e=>{if(e.isTrusted&&c.contains(e.target))c.setAttribute('data-terminal-trusted-hit','');},{once:true});})()`);
    try{await click(title);assert.equal(await evaluate('document.querySelector('+JSON.stringify(title)+').hasAttribute("data-terminal-trusted-hit")'),true);}
    finally{await evaluate('document.querySelector('+JSON.stringify(title)+').removeAttribute("data-terminal-trusted-hit")');}}
  const results={};let final;
  try{
    await viewport(1440);await setMedia(false,false);await choose('default','default');await effects('false');await rememberNodes();
    for(const type of ['default','outline','solid']){await choose(type,'default');results[type]=await measure('1440 '+type);await verifyNodes();}
    await effects('true');
    for(const type of ['default','outline','solid']){await choose(type,'default');await scroll();const powered=await observe(type+' effects on');assertNative(powered);await assertNormalFill(powered);assert.deepEqual(powered.host.fillRGBA,results[type].fill);assert.deepEqual(powered.border.styles,results[type].styles);await verifyNodes();}
    await trustedHit();await effects('false');await viewport(320);await choose('outline','default');results.narrow=await measure('320 outline');await verifyNodes();
    await setMedia(true,true);
    const system=await measuredColor('CanvasText');assert.ok(system[3]>0);
    for(const type of ['outline','solid','default']){await choose(type,'default');await scroll();const forced=await observe(type+' forced');assert.equal(forced.forced,true);assertNative(forced);assert.deepEqual(forced.border.rgba[0],system,'Terminal actual native forced-color border does not resolve to CanvasText');await verifyNodes();}
    console.log('PASS: actual Terminal Card canonical default/outline/solid distinct backing, native 2px continuous versus dashed edges, default-role actual title/body contrast, trusted hit, preserved native nodes and forced system colors '+JSON.stringify(results));
  }finally{
    try{await setMedia(initial.forced,initial.reduced);await viewport(initial.viewport[0]);await choose(initial.type,initial.variant);await effects(initial.pressed);
      await evaluate('window.scrollTo({left:'+initial.scroll[0]+',top:'+initial.scroll[1]+',behavior:"instant"})');await observe('restored original gallery controls');final=await read();}
    finally{await evaluate('document.getElementById('+JSON.stringify(marker)+')?.remove();delete window.__ariseTerminalPaintIds;delete window.__ariseTerminalNodes');}
  }
  assert.deepEqual([final.type,final.variant,final.pressed,final.forced,final.reduced,final.viewport],[initial.type,initial.variant,initial.pressed,initial.forced,initial.reduced,initial.viewport]);
}
