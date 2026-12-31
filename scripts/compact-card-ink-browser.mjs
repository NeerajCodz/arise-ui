import assert from 'node:assert/strict';
import { outlinePoints, relativePixelContrast } from './outline-pixel-contract.mjs';
import { localVisibleBottomReceipt } from './viewport-paint-receipt.mjs';

const root='[data-showcase-family="compact"] [data-type][data-size]';
const marker='arise-compact-solid-paint-peer';
const delta=(a,b)=>Math.max(...a.map((v,i)=>Math.abs(v-b[i])));

// The existing solid native border and fill share the accent; do not claim
// a separately visible stroke. Independently witness the full native square
// silhouette at every side and join, plus original clear surroundings.
export function compactSolidProbes([l,t,r,b]){
  assert.ok(r-l>=24&&b-t>=24,'Compact Card too small for native paint probes');
  const probes=[];const point=(kind,label,x,y)=>probes.push({kind,label,points:outlinePoints({at:[x,y],painted:kind==='edge'||kind==='join'})});
  for(const [side,edge,from,to,inward] of [['top',t,l,r,1],['right',r,t,b,-1],['bottom',b,l,r,-1],['left',l,t,b,1]]){
    const horizontal=side==='top'||side==='bottom',n=Math.max(1,Math.ceil((to-from-2)/14));
    for(let i=0;i<=n;i++){const at=from+1+(to-from-2)*i/n,normal=edge+inward*.5;point('edge',side,horizontal?at:normal,horizontal?normal:at);}
    const at=(from+to)/2,normal=edge-inward*2.5;point('clear',side,horizontal?at:normal,horizontal?normal:at);
  }
  for(const [name,x,y,sx,sy] of [['tl',l,t,1,1],['tr',r,t,-1,1],['br',r,b,-1,-1],['bl',l,b,1,-1]]){
    point('join',name,x+sx*.5,y+sy*.5);point('clear',name,x-sx*2.5,y-sy*2.5);
  }
  point('backing','native fill',l+4,t+4);assert.ok(probes.every(p=>p.points.length));return probes;
}
export function assertCompactSolidPixels(probes,natural,quiet,restored,fill){
  assert.ok(fill.length===4&&fill[3]===255,'Compact default solid physical witness requires opaque actual accent fill');
  assert.equal(natural.length,probes.length);assert.equal(quiet.length,probes.length);assert.deepEqual(restored,natural,'Compact restored solid pixels differ from natural paint');
  let joins=0,backing;const visible=[];
  for(const [i,p] of probes.entries()){
    const a=natural[i],b=quiet[i];assert.equal(a.length,p.points.length);assert.equal(b.length,p.points.length);
    const diffs=a.map((v,j)=>delta(v,b[j]));
    if(p.kind==='clear'){assert.ok(Math.max(...diffs)<=2,'Compact '+p.label+' unexpected native silhouette paint');continue;}
    if(p.kind==='backing'){backing=a[0];assert.ok(delta(backing,fill.slice(0,3))<=2,'Compact actual opaque solid fill differs from computed accent');continue;}
    const values=a.map((v,j)=>{const target=fill.slice(0,3).map((x,k)=>x-b[j][k]),norm=target.reduce((sum,x)=>sum+x*x,0);return norm?Math.max(0,Math.min(1,v.reduce((sum,x,k)=>sum+(x-b[j][k])*target[k],0)/norm)):0;});
    assert.ok(Math.max(...values)>=56/255&&Math.max(...diffs)>=12,'Compact '+p.kind+' '+p.label+' native silhouette gap');
    if(p.kind==='join')joins++;visible.push(Math.max(...diffs));
  }
  assert.equal(joins,4);assert.ok(backing);return {joins,backing,minVisibleDelta:Math.min(...visible),maxVisibleDelta:Math.max(...visible)};
}

function snapshot(selector,typeField,variantField,effectsButton){
  const host=document.querySelector(selector),type=document.querySelector(typeField),variant=document.querySelector(variantField),button=document.querySelector(effectsButton);
  if(!host||!type||!variant||!button)return null;
  const ids=window.__ariseCompactInkIds??={nodes:new WeakMap(),next:0};const nodeId=el=>{if(!el)return null;if(!ids.nodes.has(el))ids.nodes.set(el,++ids.next);return ids.nodes.get(el);};
  const rect=el=>{const r=el.getBoundingClientRect();return [r.left,r.top,r.right,r.bottom];};const css=el=>getComputedStyle(el),s=css(host),sides=['Top','Right','Bottom','Left'];
  const canvas=document.createElement('canvas');canvas.width=canvas.height=1;const context=canvas.getContext('2d');const rgba=color=>{context.clearRect(0,0,1,1);context.fillStyle=color;context.fillRect(0,0,1,1);return Array.from(context.getImageData(0,0,1,1).data);};
  const colors=sides.map(side=>s['border'+side+'Color']),token=name=>s.getPropertyValue(name).trim(),accent=token('--cp-accent'),providerAccent=token('--df-accent'),foreground=token('--df-accent-foreground');
  const ancestors=[],animations=new Set(host.getAnimations({subtree:true}));const grid=host.closest('[data-showcase-motion-grid]');for(const a of grid?.getAnimations({subtree:true})||[])animations.add(a);
  for(let el=host.parentElement;el;el=el.parentElement){const c=css(el);ancestors.push({nodeId:nodeId(el),tag:el.tagName,box:rect(el),scroll:[el.scrollLeft,el.scrollTop,el.scrollWidth,el.scrollHeight],
    overflowX:c.overflowX,overflowY:c.overflowY,filter:c.filter,transform:c.transform,translate:c.translate,rotate:c.rotate,scale:c.scale,offsetPath:c.offsetPath,contentVisibility:c.contentVisibility,
    opacity:c.opacity,clipPath:c.clipPath,maskImage:c.maskImage,backdropFilter:c.backdropFilter,perspective:c.perspective,contain:c.contain,clip:c.clip,position:c.position,
    backgroundColor:c.backgroundColor,backgroundImage:c.backgroundImage,backgroundSize:c.backgroundSize,backgroundPosition:c.backgroundPosition,backgroundRepeat:c.backgroundRepeat,mixBlendMode:c.mixBlendMode,visibility:c.visibility,display:c.display});for(const a of el.getAnimations())animations.add(a);}
  const finite=[];for(const a of animations){if(!(a.pending||(a.playState==='running'&&a.playbackRate!==0)))continue;const end=a.effect?.getComputedTiming()?.endTime;if(end!==Infinity)finite.push({name:a.transitionProperty??a.animationName??a.id,end:String(end)});}
  const view=window.visualViewport,active=document.activeElement;
  return {type:host.dataset.type,controlType:type.value,variant:host.dataset.variant,controlVariant:variant.value,pressed:button.getAttribute('aria-pressed'),box:rect(host),viewport:[innerWidth,innerHeight],dpr:devicePixelRatio,
    scroll:[scrollX,scrollY,document.documentElement.scrollWidth,document.documentElement.scrollHeight],visualViewport:view?[view.offsetLeft,view.offsetTop,view.pageLeft,view.pageTop,view.width,view.height,view.scale]:null,
    forced:matchMedia('(forced-colors: active)').matches,reduced:matchMedia('(prefers-reduced-motion: reduce)').matches,focus:{active:nodeId(active),visible:!!active&&active.matches(':focus-visible'),within:host.matches(':focus-within')},
    host:{nodeId:nodeId(host),tag:host.tagName,role:host.getAttribute('role'),tabIndex:host.getAttribute('tabindex'),clip:s.clipPath,radius:['TopLeft','TopRight','BottomRight','BottomLeft'].map(side=>s['border'+side+'Radius']),
      opacity:s.opacity,filter:s.filter,mixBlendMode:s.mixBlendMode,fill:s.backgroundColor,fillRGBA:rgba(s.backgroundColor),ink:s.color,inkRGBA:rgba(s.color),backgrounds:[s.backgroundImage,s.backgroundSize,s.backgroundPosition,s.backgroundRepeat]},
    border:{widths:sides.map(side=>s['border'+side+'Width']),styles:sides.map(side=>s['border'+side+'Style']),colors,rgba:colors.map(rgba)},
    tokens:{accent,providerAccent,foreground,accentRGBA:rgba(accent),foregroundRGBA:rgba(foreground)},
    content:[...host.querySelectorAll('h3,p')].map(el=>({nodeId:nodeId(el),tag:el.tagName,box:rect(el),text:el.textContent,rgba:rgba(css(el).color)})),ancestors,motion:{finite,fonts:document.fonts.status}};
}
const visual=s=>{const {motion,...rest}=s;return rest;};const visualKey=s=>{const {motion,...rest}=s;return JSON.stringify(rest);};
function assertCapture(stage,a,b,label){for(const f of [a,b])assert.ok(f.motion.fonts==='loaded'&&!f.motion.finite.length,'Compact '+label+' actual finite motion/fonts changed');
  assert.deepEqual(stage==='A'?localVisibleBottomReceipt(visual(a),visual(b),'flat-scroll'):visual(b),visual(a),'Compact '+label+' geometry/paint context changed');}
function assertPeer(a,b,restored){assert.equal(b.host.fillRGBA[3],0);assert.ok(b.border.rgba.every(rgb=>rgb[3]===0));
  const quiet={...visual(b),host:{...b.host,fill:a.host.fill,fillRGBA:a.host.fillRGBA},border:{...b.border,colors:a.border.colors,rgba:a.border.rgba}};
  assert.deepEqual(localVisibleBottomReceipt(visual(a),quiet,'flat-scroll'),visual(a),'Compact surface peer changed unrelated local state');
  assert.deepEqual(localVisibleBottomReceipt(visual(a),visual(restored),'flat-scroll'),visual(a),'Compact full native state did not restore');assert.deepEqual(quiet,visual(restored),'Compact raw surface peer and restored context differ');}
async function observeFrame(selector,typeField,variantField,effectsButton,read,key,timeout){const deadline=performance.now()+timeout;let last=null,previous='',streak=0,frames=0;
  while(performance.now()<deadline){const tick=await new Promise(resolve=>{const id=requestAnimationFrame(()=>{clearTimeout(watchdog);resolve(true);});const watchdog=setTimeout(()=>{cancelAnimationFrame(id);resolve(false);},Math.max(0,deadline-performance.now()));});
    if(!tick)break;last=read(selector,typeField,variantField,effectsButton);if(!last)throw Error('actual Compact Card disappeared');frames++;const current=key(last);streak=last.motion.finite.length||last.motion.fonts!=='loaded'?0:current===previous?streak+1:1;
    if(streak>=3)return {frame:last,frames};previous=current;}return {frame:null,last,frames,streak};}
async function screenshotPixels(png,probes,viewport){const bitmap=await createImageBitmap(new Blob([Uint8Array.from(atob(png),c=>c.charCodeAt(0))],{type:'image/png'}));
  try{if(bitmap.width!==viewport[0]||bitmap.height!==viewport[1])throw Error('Compact screenshot viewport mismatch');const canvas=document.createElement('canvas');canvas.width=bitmap.width;canvas.height=bitmap.height;const context=canvas.getContext('2d');context.drawImage(bitmap,0,0);const data=context.getImageData(0,0,bitmap.width,bitmap.height).data;
    return probes.map(p=>p.points.map(([x,y])=>{const offset=4*(y*bitmap.width+x);if(data[offset+3]!==255)throw Error('Compact screenshot not opaque');return Array.from(data.slice(offset,offset+3));}));}finally{bitmap.close();}}
function assertNative(s){assert.equal(s.type,'solid');assert.equal(s.controlType,'solid');assert.equal(s.variant,s.controlVariant);assert.equal(s.host.tag,'DIV');assert.equal(s.host.role,null);assert.equal(s.host.tabIndex,null);
  assert.equal(s.host.clip,'none');assert.deepEqual(s.host.radius,Array(4).fill('0px'));assert.deepEqual(s.border.widths,Array(4).fill('1px'));assert.deepEqual(s.border.styles,Array(4).fill('solid'));
  assert.deepEqual(s.content.map(c=>c.tag),['H3','P','P']);}
function assertRolePaint(s){assert.equal(s.tokens.accent,s.tokens.providerAccent,'Compact actual family and provider accent are not the same role');assert.deepEqual(s.host.fillRGBA,s.tokens.accentRGBA);
  assert.ok(s.border.rgba.every(c=>c.every((v,i)=>v===s.tokens.accentRGBA[i])),'Compact actual native accent edge changed');assert.deepEqual(s.host.inkRGBA,s.tokens.foregroundRGBA);
  for(const c of [s.content[0],s.content[2]])assert.deepEqual(c.rgba,s.host.inkRGBA,'Compact actual inherited title/body ink differs from computed root');}
function textContrast(s,backing){const ratios=[s.content[0],s.content[2]].map(c=>relativePixelContrast(c.rgba.slice(0,3).map((v,i)=>Math.round(v*c.rgba[3]/255+backing[i]*(1-c.rgba[3]/255))),backing));
  assert.ok(ratios.every(v=>v>=4.5),'Compact actual inherited solid title/body contrast below 4.5:1 '+JSON.stringify({variant:s.variant,ratios,backing,ink:s.host.inkRGBA}));return ratios;}

export async function assertCompactCardInk({send,evaluate,setMedia,click,poll,viewport,typeField,variantField,effectsButton}){
  const args=[root,typeField,variantField,effectsButton].map(x=>JSON.stringify(x)).join(',');const read=()=>evaluate('('+snapshot.toString()+')('+args+')');const initial=await read();assert.ok(initial,'missing actual Compact Card');
  const scroll=()=>evaluate('document.querySelector('+JSON.stringify(root)+').scrollIntoView({block:"center",behavior:"instant"})');
  const observe=async label=>{const receipt=await evaluate('('+observeFrame.toString()+')('+args+',('+snapshot.toString()+'),('+visualKey.toString()+'),2000)');assert.ok(receipt?.frame,'Compact '+label+' unstable actual paint '+JSON.stringify(receipt));return receipt.frame;};
  async function select(selector,value){await evaluate(`(() => {const e=document.querySelector(${JSON.stringify(selector)}),v=${JSON.stringify(value)};if(!e||![...e.options].some(o=>o.value===v))throw Error('missing Compact control '+v);if(e.value!==v){e.value=v;e.dispatchEvent(new Event('change',{bubbles:true}));}})()`);}
  async function choose(type,variant){await select(typeField,type);await select(variantField,variant);await poll('actual Compact Card '+type+'/'+variant,async()=>{const s=await read();return s?.type===type&&s.controlType===type&&s.variant===variant&&s.controlVariant===variant;});}
  async function effects(value){if((await read()).pressed!==value)await click(effectsButton);await poll('Compact effects '+value,async()=>(await read())?.pressed===value);}
  function bounds(s,probes){assert.ok(probes.every(p=>p.points.every(([x,y])=>x>=0&&y>=0&&x<s.viewport[0]&&y<s.viewport[1])),'Compact probes outside actual visible viewport');}
  async function capture(stage,label,probes,state){const observed=state??await observe(label),before=await read();assertCapture(stage,observed,before,label+' since stable RAFs');
    const {data}=await send('Page.captureScreenshot',{format:'png',fromSurface:true,captureBeyondViewport:false});assert.ok(data);const after=await read(),pixels=await evaluate('('+screenshotPixels.toString()+')('+JSON.stringify(data)+','+JSON.stringify(probes)+','+JSON.stringify(before.viewport)+')');assertCapture(stage,before,after,label);return {state:before,pixels};}
  async function withSurfacePeer(body){await evaluate(`(() => {if(document.getElementById(${JSON.stringify(marker)}))throw Error('Compact probe exists');const style=document.createElement('style');style.id=${JSON.stringify(marker)};style.textContent=${JSON.stringify(root+'{background-color:transparent!important;border-color:transparent!important}')};document.head.append(style);})()`);try{return await body();}finally{await evaluate('document.getElementById('+JSON.stringify(marker)+')?.remove()');}}
  async function physicalDefault(label){await scroll();const state=await observe(label+' A');assertNative(state);assertRolePaint(state);assert.equal(state.variant,'default');assert.equal(state.pressed,'false');assert.equal(state.dpr,1);
    assert.ok([state.host,...state.ancestors].every(e=>e.opacity==='1'&&e.filter==='none'&&e.mixBlendMode==='normal'),'Compact default physical native peer needs unfiltered paint');
    const probes=compactSolidProbes(state.box);bounds(state,probes);const a=await capture('A',label+' natural',probes,state);
    const b=await withSurfacePeer(()=>capture('B',label+' native surface hidden',probes)),restored=await capture('A-prime',label+' restored',probes);assertPeer(a.state,b.state,restored.state);
    const result=assertCompactSolidPixels(probes,a.pixels,b.pixels,restored.pixels,state.host.fillRGBA);return {...result,textContrast:textContrast(state,result.backing),fill:state.host.fillRGBA,ink:state.host.inkRGBA,nativeEdge:state.border.widths};}
  async function actualRole(label,{forced=false}={}){await scroll();const state=await observe(label);assertNative(state);assert.equal(state.forced,forced);assert.equal(state.dpr,1);
    if(!forced)assertRolePaint(state);
    const probes=[{kind:'backing',points:[[Math.floor(state.box[0]+4),Math.floor(state.box[1]+4)]]}];bounds(state,probes);
    const a=await capture('A',label+' actual quiet backing',probes,state),backing=a.pixels[0][0];
    if(state.host.fillRGBA[3]===255)assert.ok(delta(backing,state.host.fillRGBA.slice(0,3))<=2,'Compact actual resolved opaque fill is not visible');
    return {fill:state.host.fillRGBA,ink:state.host.inkRGBA,backing,textContrast:textContrast(state,backing),border:state.border.rgba[0]};}
  async function rememberNodes(){await evaluate(`(() => {const c=document.querySelector(${JSON.stringify(root)});if(window.__ariseCompactNativeNodes)throw Error('Compact native receipt already exists');window.__ariseCompactNativeNodes=[c,...c.querySelectorAll('h3,p')];})()`);}
  async function verifyNodes(){assert.equal(await evaluate(`(() => {const c=document.querySelector(${JSON.stringify(root)}),old=window.__ariseCompactNativeNodes,now=[c,...c.querySelectorAll('h3,p')];return old.length===now.length&&old.every((n,i)=>n===now[i]&&n.isConnected);})()`),true,'Compact actual native Card or original content remounted');}
  async function trustedHit(){const title=root+' h3';await evaluate(`(() => {const c=document.querySelector(${JSON.stringify(title)});c.addEventListener('click',e=>{if(e.isTrusted&&c.contains(e.target))c.setAttribute('data-compact-trusted-hit','');},{once:true});})()`);try{await click(title);assert.equal(await evaluate('document.querySelector('+JSON.stringify(title)+').hasAttribute("data-compact-trusted-hit")'),true);}finally{await evaluate('document.querySelector('+JSON.stringify(title)+').removeAttribute("data-compact-trusted-hit")');}}
  async function systemColor(keyword){return evaluate(`(() => {const p=document.createElement('span');p.hidden=true;p.style.forcedColorAdjust='none';p.style.backgroundColor=${JSON.stringify(keyword)};document.body.append(p);try{const canvas=document.createElement('canvas');canvas.width=canvas.height=1;const c=canvas.getContext('2d');c.fillStyle=getComputedStyle(p).backgroundColor;c.fillRect(0,0,1,1);return Array.from(c.getImageData(0,0,1,1).data);}finally{p.remove();}})()`);}
  const result={roles:{}};let final;
  try{
    await viewport(1440);await setMedia(false,false);await choose('solid','default');await effects('false');await rememberNodes();
    result.default=await physicalDefault('1440 default solid');await verifyNodes();result.roles.default={fill:result.default.fill,ink:result.default.ink,backing:result.default.backing,textContrast:result.default.textContrast};
    const roles=await evaluate('[...document.querySelector('+JSON.stringify(variantField)+').options].map(o=>o.value)');
    assert.ok(['default','primary','secondary','success','warning','destructive','info','neutral'].every(role=>roles.includes(role)),'Compact actual exposed role controls incomplete');
    for(const role of roles.filter(v=>v!=='default')){await choose('solid',role);result.roles[role]=await actualRole('actual '+role+' solid');await verifyNodes();}
    await choose('solid','default');await effects('true');result.powered=await actualRole('powered default solid');assert.deepEqual(result.powered.fill,result.default.fill);assert.deepEqual(result.powered.ink,result.default.ink);await trustedHit();await verifyNodes();
    await effects('false');await viewport(320);result.narrow=await physicalDefault('320 default solid');await verifyNodes();
    await setMedia(true,true);await scroll();const forced=await observe('forced Compact native edge');assert.equal(forced.forced,true);assertNative(forced);
    const edge=await systemColor('CanvasText'),surface=await systemColor('Canvas');assert.ok(edge[3]>0&&surface[3]>0);
    assert.ok(forced.border.rgba.every(rgb=>rgb.every((v,i)=>v===edge[i])));assert.deepEqual(forced.host.inkRGBA,edge);assert.deepEqual(forced.host.fillRGBA,surface);
    result.forced=await actualRole('forced actual default solid',{forced:true});await verifyNodes();
    console.log('PASS: actual Compact solid native paint/shape, paired opaque exposed provider foreground and inherited title/body contrast, trusted content hit, original native identity and forced system colors '+JSON.stringify(result));
  }finally{try{await setMedia(initial.forced,initial.reduced);await viewport(initial.viewport[0]);await choose(initial.type,initial.controlVariant);await effects(initial.pressed);
    await evaluate('window.scrollTo({left:'+initial.scroll[0]+',top:'+initial.scroll[1]+',behavior:"instant"})');await observe('restored original Compact gallery controls');final=await read();}
    finally{await evaluate('document.getElementById('+JSON.stringify(marker)+')?.remove();delete window.__ariseCompactInkIds;delete window.__ariseCompactNativeNodes');}}
  assert.deepEqual([final.type,final.controlVariant,final.pressed,final.forced,final.reduced,final.viewport],[initial.type,initial.controlVariant,initial.pressed,initial.forced,initial.reduced,initial.viewport]);
}

// Actual installed SDK and generated-wrapper caller fixtures, not DOM style
// mutations applied to the gallery Card after React has selected its classes.
function packedState(){
  return ['utility','inline','slot'].map(kind=>{
    const e=document.getElementById('consumer-compact-'+kind);if(!e)return null;const s=getComputedStyle(e),r=e.getBoundingClientRect(),child=e.querySelector('#consumer-compact-slot-action');
    return {kind,tag:e.tagName,rootRef:e.dataset.compactRootRef,callerRef:e.dataset.compactCallerRef??null,type:e.dataset.type,role:e.getAttribute('role'),
      classes:e.getAttribute('class')?.split(/\s+/),color:s.color,fill:s.backgroundColor,borderWidth:s.borderTopWidth,borderStyle:s.borderTopStyle,borderColor:s.borderTopColor,radius:s.borderTopLeftRadius,clip:s.clipPath,
      bounds:[r.left,r.right],count:e.children.length,child:child?.tagName??null,hits:Number(child?.dataset.compactHits??0),trusted:child?.dataset.compactTrusted??null};
  });
}
export async function assertPackedCompactCaller({evaluate,click,poll,health,width}){
  const read=()=>evaluate('('+packedState.toString()+')()');const rows=await poll('actual Compact caller native hosts and refs',async()=>{const s=await read();return s?.every(row=>row?.rootRef)&&s[2].callerRef?s:null;},health);
  const [utility,inline,slot]=rows;for(const row of rows){assert.equal(row.type,'solid');assert.equal(row.role,null);assert.ok(row.bounds[0]>=-.5&&row.bounds[1]<=width+.5,'Compact actual caller Card overflows viewport');assert.equal(row.count,1);}
  assert.equal(utility.tag,'DIV');assert.equal(utility.rootRef,'DIV');assert.ok(utility.classes.includes('text-white'));assert.ok(!utility.classes.includes('text-[color:var(--df-accent-foreground)]'));
  assert.deepEqual([utility.color,utility.fill,utility.borderWidth,utility.borderStyle,utility.borderColor],['rgb(255, 255, 255)','rgb(6, 182, 212)','1px','solid','rgb(6, 182, 212)']);
  assert.equal(inline.tag,'DIV');assert.equal(inline.rootRef,'DIV');assert.deepEqual([inline.color,inline.fill,inline.borderWidth,inline.borderStyle,inline.borderColor,inline.radius,inline.clip],['rgb(12, 34, 56)','rgb(210, 220, 230)','3px','double','rgb(10, 20, 30)','5px','none']);
  assert.equal(slot.tag,'SECTION');assert.equal(slot.rootRef,'SECTION');assert.equal(slot.callerRef,'SECTION');assert.ok(slot.classes.includes('font-bold')&&slot.classes.includes('text-lg')&&slot.classes.includes('text-black'));assert.ok(!slot.classes.includes('text-[color:var(--df-accent-foreground)]'));
  assert.deepEqual([slot.color,slot.fill,slot.borderWidth,slot.borderStyle,slot.borderColor,slot.radius,slot.clip,slot.child],['rgb(0, 0, 0)','rgb(200, 210, 220)','4px','double','rgb(10, 20, 30)','2px','none','BUTTON']);
  await click('#consumer-compact-slot-action');const clicked=await poll('actual Compact trusted caller child click',async()=>{const s=await read();return s?.[2]?.hits===slot.hits+1&&s[2].trusted==='true'?s[2]:null;},health);
  assert.equal(clicked.rootRef,'SECTION');assert.equal(clicked.callerRef,'SECTION');console.log('PASS: actual packed Compact caller utility/inline precedence, sole native SECTION and both refs, merged original styles and trusted child click at '+width+'px');
}
