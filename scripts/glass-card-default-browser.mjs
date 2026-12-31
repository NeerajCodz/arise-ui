import assert from 'node:assert/strict';
import { outlinePoints, relativePixelContrast } from './outline-pixel-contract.mjs';
import { localVisibleBottomReceipt } from './viewport-paint-receipt.mjs';

const root='[data-showcase-family="glass-morphism"] [version="glass-morphism"][type]';
const marker='arise-glass-card-paint-peer';
const stripeId='arise-glass-controlled-backdrop';
const delta=(a,b)=>Math.max(...a.map((v,i)=>Math.abs(v-b[i])));
const coverage=(a,b,ink)=>{const target=ink.slice(0,3).map((v,i)=>(v-b[i])*ink[3]/255),norm=target.reduce((n,v)=>n+v*v,0);return norm?Math.max(0,Math.min(1,a.reduce((n,v,i)=>n+(v-b[i])*target[i],0)/norm)):0;};

// Independent native rounded rectangle geometry. The existing 12px radius
// surrounds a physical one-pixel translucent stroke, not a clipped rectangle.
export function glassNativeProbes([l,t,r,b],radius){
  assert.ok(radius===12&&r-l>2*radius+12&&b-t>2*radius+12,'Glass Card too small for native rounded edge probes');
  const probes=[];
  const point=(kind,label,x,y)=>probes.push({kind,label,points:outlinePoints({at:[x,y],painted:kind==='edge'||kind==='arc'})});
  for(const [side,edge,from,to,inward] of [['top',t,l+radius,r-radius,1],['right',r,t+radius,b-radius,-1],['bottom',b,l+radius,r-radius,-1],['left',l,t+radius,b-radius,1]]){
    const horizontal=side==='top'||side==='bottom',n=Math.max(1,Math.ceil((to-from)/14));
    for(let i=0;i<=n;i++){const at=from+(to-from)*i/n,normal=edge+inward*.5;point('edge',side,horizontal?at:normal,horizontal?normal:at);}
    const at=(from+to)/2,center=Math.floor(edge+inward*.5);
    probes.push({kind:'thickness',label:side,points:Array.from({length:7},(_,i)=>{const normal=center+inward*(i-3);return horizontal?[Math.floor(at),normal]:[normal,Math.floor(at)];})});
    for(const depth of [-2.5,3.5]){const normal=edge+inward*depth;point('clear',side,horizontal?at:normal,horizontal?normal:at);}
  }
  for(const [label,cx,cy,start] of [['tl',l+radius,t+radius,180],['tr',r-radius,t+radius,270],['br',r-radius,b-radius,0],['bl',l+radius,b-radius,90]]){
    for(let degrees=start;degrees<=start+90;degrees+=15){const angle=degrees*Math.PI/180;point('arc',label,cx+(radius-.5)*Math.cos(angle),cy+(radius-.5)*Math.sin(angle));}
    const angle=(start+45)*Math.PI/180;
    for(const distance of [radius+2.5,radius-3.5])point('clear',label,cx+distance*Math.cos(angle),cy+distance*Math.sin(angle));
  }
  point('backing','native fill',l+radius+5,t+radius+2);
  assert.ok(probes.every(p=>p.points.length));return probes;
}
export function assertGlassNativePixels(probes,natural,quiet,restored,ink){
  assert.ok(ink.length===4&&ink[3]>0&&ink[3]<255,'Glass ordinary decorative native edge must be translucent');
  assert.equal(natural.length,probes.length);assert.equal(quiet.length,probes.length);assert.deepEqual(restored,natural,'Glass restored natural edge pixels changed');
  const thickness=[],visible=[];let backing,arcCount=0;
  for(const [i,p] of probes.entries()){
    const a=natural[i],b=quiet[i];assert.equal(a.length,p.points.length);assert.equal(b.length,p.points.length);
    const diffs=a.map((v,j)=>delta(v,b[j]));
    if(p.kind==='clear'||p.kind==='backing'){
      assert.ok(Math.max(...diffs)<=2,'Glass '+p.label+' unexpected edge paint');if(p.kind==='backing')backing=b[0];continue;
    }
    const values=a.map((v,j)=>coverage(v,b[j],ink));
    if(p.kind==='thickness'){
      const measured=values.reduce((sum,v)=>sum+v,0);assert.ok(Math.abs(measured-1)<=.55,'Glass '+p.label+' wrong physical native thickness '+measured);
      thickness.push(measured);
    }else{
      assert.ok(Math.max(...values)>=56/255&&Math.max(...diffs)>=5,'Glass '+p.kind+' '+p.label+' has a native paint gap');
      visible.push(Math.max(...diffs));if(p.kind==='arc')arcCount++;
    }
  }
  assert.equal(thickness.length,4);assert.ok(arcCount>=20&&backing);
  return {arcCount,thickness,backing,minVisibleDelta:Math.min(...visible),maxVisibleDelta:Math.max(...visible)};
}
// The powered gallery wrapper contributes an alpha-dependent ambient glow.
// Keep the physical border silhouette identical via a measured equal-alpha
// color peer, and measure natural decorative visibility separately.
export function assertGlassPoweredNativePixels(probes,natural,colorPeer,hidden,restored,ink,replacement){
  assert.ok(ink.length===4&&replacement.length===4&&ink[3]>0&&ink[3]===replacement[3],'Glass powered edge peer must retain positive equal alpha');
  const target=ink.slice(0,3).map((v,j)=>(v-replacement[j])*ink[3]/255),norm=target.reduce((n,v)=>n+v*v,0);
  assert.ok(Math.max(...target.map(Math.abs))>=12&&norm>0,'Glass powered edge peer color must be measurably distinct');
  assert.equal(natural.length,probes.length);assert.equal(colorPeer.length,probes.length);assert.equal(hidden.length,probes.length);assert.deepEqual(restored,natural,'Glass restored powered native edge pixels changed');
  let physicalClearMax=0,ambientClearMax=0,arcCount=0,backing;const thickness=[],visible=[];
  for(const [i,p] of probes.entries()){
    const a=natural[i],b=colorPeer[i],c=hidden[i];assert.equal(a.length,p.points.length);assert.equal(b.length,p.points.length);assert.equal(c.length,p.points.length);
    const physical=a.map((v,j)=>delta(v,b[j])),naturalDelta=a.map((v,j)=>delta(v,c[j]));
    if(p.kind==='clear'||p.kind==='backing'){
      physicalClearMax=Math.max(physicalClearMax,...physical);ambientClearMax=Math.max(ambientClearMax,...naturalDelta);
      assert.ok(Math.max(...physical)<=2,'Glass '+p.label+' unexpected physical powered edge paint');if(p.kind==='backing')backing=a[0];continue;
    }
    const values=a.map((v,j)=>Math.max(0,Math.min(1,v.reduce((sum,x,k)=>sum+(x-b[j][k])*target[k],0)/norm)));
    if(p.kind==='thickness'){
      const measured=values.reduce((sum,v)=>sum+v,0);assert.ok(Math.abs(measured-1)<=.55,'Glass '+p.label+' wrong powered physical native thickness '+measured);thickness.push(measured);
    }else{
      assert.ok(Math.max(...values)>=56/255&&Math.max(...physical)>=5,'Glass '+p.kind+' '+p.label+' powered native paint gap');
      assert.ok(Math.max(...naturalDelta)>=5,'Glass '+p.kind+' '+p.label+' natural decorative edge not visible');visible.push(Math.max(...naturalDelta));if(p.kind==='arc')arcCount++;
    }
  }
  assert.equal(thickness.length,4);assert.ok(arcCount>=20&&backing);
  return {arcCount,thickness,backing,physicalClearMax,ambientClearMax,minVisibleDelta:Math.min(...visible),maxVisibleDelta:Math.max(...visible)};
}
export function assertGlassFillPixel(actual,backing,fill){
  assert.ok(fill.length===4&&fill[3]>0&&fill[3]<255,'Glass default fill must be translucent');
  const expected=fill.slice(0,3).map((v,i)=>Math.round(v*fill[3]/255+backing[i]*(1-fill[3]/255)));
  assert.ok(delta(actual,expected)<=2&&delta(actual,backing)>=5,'Glass actual glass fill is not the measured translucent composite '+JSON.stringify({actual,backing,fill,expected}));
  return {actual,backing,expected};
}
export function glassShineProbes([l,t,r,b]){
  const probes=[];
  for(const fraction of [.25,.5,.75]){
    const x=Math.floor(l+(r-l)*fraction),y=Math.floor(t+1);
    probes.push({kind:'shine',label:String(fraction),points:[[x,y-1],[x,y],[x,y+1]]});
    for(const y of [Math.floor(t-2.5),Math.floor(t+5.5)])probes.push({kind:'clear',label:String(fraction),points:[[x,y]]});
  }
  assert.ok(b-t>20);return probes;
}
export function assertGlassShinePixels(probes,natural,colorPeer,hidden,restored,ink,replacement){
  assert.ok(ink.length===4&&replacement.length===4&&ink[3]>0&&ink[3]===replacement[3],'Glass shine color peer must retain the same positive alpha');
  assert.ok(Math.max(...ink.slice(0,3).map((v,i)=>Math.abs(v-replacement[i])*ink[3]/255))>=12,'Glass shine color peer must have distinct measured RGB');
  assert.equal(natural.length,probes.length);assert.equal(colorPeer.length,probes.length);assert.equal(hidden.length,probes.length);assert.deepEqual(restored,natural,'Glass restored shine pixels changed');
  let maxClear=0,ambientClear=0;const physical=[],visible=[];
  for(const [i,p] of probes.entries()){
    const a=natural[i],b=colorPeer[i],c=hidden[i];assert.equal(a.length,p.points.length);assert.equal(b.length,p.points.length);assert.equal(c.length,p.points.length);
    const rgb=Math.max(...a.map((v,j)=>delta(v,b[j]))),naturalChange=Math.max(...a.map((v,j)=>delta(v,c[j])));
    if(p.kind==='clear'){assert.ok(rgb<=2,'Glass shine unexpected physical paint outside top stripe');maxClear=Math.max(maxClear,rgb);ambientClear=Math.max(ambientClear,naturalChange);}
    else{assert.ok(rgb>=8,'Glass '+p.label+' physical shine color peer is not visible');assert.ok(naturalChange>=8,'Glass '+p.label+' natural shine is not visible');physical.push(rgb);visible.push(naturalChange);}
  }
  assert.equal(physical.length,3);return {physicalMin:Math.min(...physical),naturalMin:Math.min(...visible),maxClear,ambientClear};
}
export function assertGlassControlledFrostPixels(probes,frosted,unfiltered,restored){
  assert.equal(frosted.length,probes.length);assert.equal(unfiltered.length,probes.length);assert.deepEqual(restored,frosted,'Glass controlled frost restored pixels changed');
  const before=[],after=[];
  for(const [i,p] of probes.entries()){
    assert.equal(p.points.length,2);assert.equal(frosted[i].length,2);assert.equal(unfiltered[i].length,2);
    const off=delta(unfiltered[i][0],unfiltered[i][1]),on=delta(frosted[i][0],frosted[i][1]);
    assert.ok(off>=20,'Glass controlled unfiltered stripe lacks measured contrast '+off);
    assert.ok(on<=off*.35&&off-on>=12,'Glass controlled stripe attenuation insufficient '+JSON.stringify({off,on}));before.push(off);after.push(on);
  }
  assert.ok(before.length>=6,'Glass controlled frost requires six actual stripe pairs');
  return {minUnfilteredDelta:Math.min(...before),maxFilteredDelta:Math.max(...after),minReduction:Math.min(...before.map((v,i)=>v-after[i]))};
}

function snapshot(selector,typeField,variantField,effectsButton,stripeId){
  const host=document.querySelector(selector),type=document.querySelector(typeField),variant=document.querySelector(variantField),button=document.querySelector(effectsButton);
  if(!host||!type||!variant||!button)return null;
  const ids=window.__ariseGlassCardIds??={nodes:new WeakMap(),next:0};
  const nodeId=el=>{if(!el)return null;if(!ids.nodes.has(el))ids.nodes.set(el,++ids.next);return ids.nodes.get(el);};
  const rect=el=>{const r=el.getBoundingClientRect();return [r.left,r.top,r.right,r.bottom];};
  const css=el=>getComputedStyle(el),s=css(host),before=getComputedStyle(host,'::before'),sides=['Top','Right','Bottom','Left'];
  const canvas=document.createElement('canvas');canvas.width=canvas.height=1;const context=canvas.getContext('2d');
  const rgba=color=>{context.clearRect(0,0,1,1);context.fillStyle=color;context.fillRect(0,0,1,1);return Array.from(context.getImageData(0,0,1,1).data);};
  const colors=sides.map(side=>s['border'+side+'Color']),token=name=>s.getPropertyValue(name).trim();
  const stripe=document.getElementById(stripeId),stripeStyle=stripe&&css(stripe);
  const ancestors=[],animations=new Set(host.getAnimations({subtree:true}));
  const grid=host.closest('[data-showcase-motion-grid]');for(const a of grid?.getAnimations({subtree:true})||[])animations.add(a);
  for(let el=host.parentElement;el;el=el.parentElement){const c=css(el);
    ancestors.push({nodeId:nodeId(el),tag:el.tagName,box:rect(el),scroll:[el.scrollLeft,el.scrollTop,el.scrollWidth,el.scrollHeight],
      overflowX:c.overflowX,overflowY:c.overflowY,filter:c.filter,transform:c.transform,translate:c.translate,rotate:c.rotate,scale:c.scale,offsetPath:c.offsetPath,
      contentVisibility:c.contentVisibility,opacity:c.opacity,clipPath:c.clipPath,maskImage:c.maskImage,backdropFilter:c.backdropFilter,perspective:c.perspective,contain:c.contain,clip:c.clip,position:c.position,
      backgroundColor:c.backgroundColor,backgroundImage:c.backgroundImage,backgroundSize:c.backgroundSize,backgroundPosition:c.backgroundPosition,backgroundRepeat:c.backgroundRepeat,mixBlendMode:c.mixBlendMode,visibility:c.visibility,display:c.display});
    for(const a of el.getAnimations())animations.add(a);
  }
  const finite=[];for(const a of animations){if(!(a.pending||(a.playState==='running'&&a.playbackRate!==0)))continue;const end=a.effect?.getComputedTiming()?.endTime;if(end!==Infinity)finite.push({name:a.transitionProperty??a.animationName??a.id,end:String(end)});}
  const view=window.visualViewport,active=document.activeElement;
  return {type:host.getAttribute('type'),controlType:type.value,variant:variant.value,pressed:button.getAttribute('aria-pressed'),
    box:rect(host),viewport:[innerWidth,innerHeight],dpr:devicePixelRatio,scroll:[scrollX,scrollY,document.documentElement.scrollWidth,document.documentElement.scrollHeight],
    visualViewport:view?[view.offsetLeft,view.offsetTop,view.pageLeft,view.pageTop,view.width,view.height,view.scale]:null,
    forced:matchMedia('(forced-colors: active)').matches,reduced:matchMedia('(prefers-reduced-motion: reduce)').matches,
    focus:{active:nodeId(active),visible:!!active&&active.matches(':focus-visible'),within:host.matches(':focus-within')},
    host:{nodeId:nodeId(host),tag:host.tagName,role:host.getAttribute('role'),tabIndex:host.getAttribute('tabindex'),classes:host.getAttribute('class'),style:host.getAttribute('style'),clip:s.clipPath,
      radius:['TopLeft','TopRight','BottomRight','BottomLeft'].map(side=>s['border'+side+'Radius']),overflow:[s.overflowX,s.overflowY],position:s.position,
      opacity:s.opacity,filter:s.filter,mixBlendMode:s.mixBlendMode,shadow:s.boxShadow,fill:s.backgroundColor,fillRGBA:rgba(s.backgroundColor),ink:s.color,inkRGBA:rgba(s.color),
      backdrop:s.backdropFilter,backgrounds:[s.backgroundImage,s.backgroundSize,s.backgroundPosition,s.backgroundRepeat]},
    border:{widths:sides.map(side=>s['border'+side+'Width']),styles:sides.map(side=>s['border'+side+'Style']),colors,rgba:colors.map(rgba)},
    before:{image:before.backgroundImage,visibility:before.visibility,content:before.content,position:before.position,height:before.height,width:before.width,top:before.top,
      pointer:before.pointerEvents,opacity:before.opacity,filter:before.filter,mixBlendMode:before.mixBlendMode},
    tokens:{bg:token('--gl-glass-bg'),border:token('--gl-glass-border'),shine:token('--gl-glass-shine')},
    controlled:stripe?{nodeId:nodeId(stripe),owner:nodeId(stripe.parentElement),box:rect(stripe),pointer:stripeStyle.pointerEvents,aria:stripe.getAttribute('aria-hidden'),position:stripeStyle.position,z:stripeStyle.zIndex,image:stripeStyle.backgroundImage}:null,
    content:[...host.querySelectorAll('h3,p')].map(el=>({nodeId:nodeId(el),tag:el.tagName,text:el.textContent,box:rect(el),rgba:rgba(css(el).color)})),
    ancestors,motion:{finite,fonts:document.fonts.status}};
}
const visual=s=>{const {motion,...rest}=s;return rest;};
const visualKey=s=>{const {motion,...rest}=s;return JSON.stringify(rest);};
function assertCapture(stage,a,b,label){
  for(const f of [a,b])assert.ok(f.motion.fonts==='loaded'&&!f.motion.finite.length,'Glass '+label+' actual finite motion/fonts changed');
  assert.deepEqual(stage==='A'?localVisibleBottomReceipt(visual(a),visual(b),'flat-scroll'):visual(b),visual(a),'Glass '+label+' geometry/paint changed');
}
function normalizedPeer(a,b,kind){
  const f=visual(b);
  switch(kind){
    case 'border':return {...f,border:{...f.border,colors:a.border.colors,rgba:a.border.rgba}};
    case 'fill':return {...f,host:{...f.host,fill:a.host.fill,fillRGBA:a.host.fillRGBA}};
    case 'shine-color':return {...f,before:{...f.before,image:a.before.image}};
    case 'shine-hidden':return {...f,before:{...f.before,visibility:a.before.visibility}};
    case 'frost':return {...f,host:{...f.host,backdrop:a.host.backdrop}};
    default:throw Error('invalid Glass peer '+kind);
  }
}
export function assertGlassPeerState(a,b,restored,kind){
  const peer=normalizedPeer(a,b,kind);
  assert.deepEqual(localVisibleBottomReceipt(visual(a),peer,'flat-scroll'),visual(a),'Glass '+kind+' peer changed other local state');
  assert.deepEqual(localVisibleBottomReceipt(visual(a),visual(restored),'flat-scroll'),visual(a),'Glass '+kind+' restored local state changed');
  assert.deepEqual(peer,visual(restored),'Glass '+kind+' raw peer and restored context differ');
}
async function observeFrame(selector,typeField,variantField,effectsButton,stripeId,read,key,timeout){
  const deadline=performance.now()+timeout;let last=null,previous='',streak=0,frames=0;
  while(performance.now()<deadline){const tick=await new Promise(resolve=>{const id=requestAnimationFrame(()=>{clearTimeout(watchdog);resolve(true);});const watchdog=setTimeout(()=>{cancelAnimationFrame(id);resolve(false);},Math.max(0,deadline-performance.now()));});
    if(!tick)break;last=read(selector,typeField,variantField,effectsButton,stripeId);if(!last)throw Error('actual Glass Card disappeared');frames++;
    const current=key(last);streak=last.motion.finite.length||last.motion.fonts!=='loaded'?0:current===previous?streak+1:1;
    if(streak>=3)return {frame:last,frames};previous=current;}
  return {frame:null,last,frames,streak};
}
async function screenshotPixels(png,probes,viewport){
  const bitmap=await createImageBitmap(new Blob([Uint8Array.from(atob(png),c=>c.charCodeAt(0))],{type:'image/png'}));
  try{if(bitmap.width!==viewport[0]||bitmap.height!==viewport[1])throw Error('Glass screenshot viewport mismatch');
    const canvas=document.createElement('canvas');canvas.width=bitmap.width;canvas.height=bitmap.height;const context=canvas.getContext('2d');context.drawImage(bitmap,0,0);
    const data=context.getImageData(0,0,bitmap.width,bitmap.height).data;
    return probes.map(p=>p.points.map(([x,y])=>{const offset=4*(y*bitmap.width+x);if(data[offset+3]!==255)throw Error('Glass screenshot not opaque');return Array.from(data.slice(offset,offset+3));}));
  }finally{bitmap.close();}
}
function assertNative(s){
  assert.equal(s.type,'default');assert.equal(s.controlType,'default');assert.equal(s.host.tag,'DIV');assert.equal(s.host.role,null);assert.equal(s.host.tabIndex,null);
  assert.ok(s.host.classes.split(' ').includes('arise-glass-card-default'));assert.equal(s.host.classes.split(' ').includes('arise-glass-card-frost'),s.pressed==='true');
  assert.equal(s.host.clip,'none');assert.deepEqual(s.host.radius,Array(4).fill('12px'));assert.deepEqual(s.host.overflow,['hidden','hidden']);
  assert.deepEqual(s.border.widths,Array(4).fill('1px'));assert.deepEqual(s.border.styles,Array(4).fill('solid'));
  assert.ok(s.border.rgba.every(c=>c.every((v,i)=>v===s.border.rgba[0][i])));assert.deepEqual(s.content.map(c=>c.tag),['H3','P','P']);
  if(s.pressed==='true'&&!s.forced){assert.equal(s.host.position,'relative');assert.match(s.host.backdrop,/^blur\(16px\) saturate\((?:1\.8|180%)\)$/);
    assert.equal(s.before.height,'1px');assert.equal(s.before.pointer,'none');assert.equal(s.before.content,'""');assert.match(s.before.image,/^linear-gradient\(/);}
  else{assert.equal(s.host.backdrop,'none');assert.equal(s.before.content,'none');assert.equal(s.before.image,'none');if(s.pressed==='false')assert.equal(s.host.position,'static');}
}

export async function assertGlassCardDefault({send,evaluate,setMedia,click,poll,viewport,typeField,variantField,effectsButton}){
  const args=[root,typeField,variantField,effectsButton,stripeId].map(x=>JSON.stringify(x)).join(',');
  const read=()=>evaluate('('+snapshot.toString()+')('+args+')');
  const initial=await read();assert.ok(initial,'missing actual Glass Card native host');
  const scroll=()=>evaluate('document.querySelector('+JSON.stringify(root)+').scrollIntoView({block:"center",behavior:"instant"})');
  const observe=async label=>{const receipt=await evaluate('('+observeFrame.toString()+')('+args+',('+snapshot.toString()+'),('+visualKey.toString()+'),2000)');
    assert.ok(receipt?.frame,'Glass '+label+' unstable actual paint '+JSON.stringify(receipt));return receipt.frame;};
  async function select(selector,value){await evaluate(`(() => {const e=document.querySelector(${JSON.stringify(selector)}),v=${JSON.stringify(value)};
    if(!e||![...e.options].some(o=>o.value===v))throw Error('missing Glass control '+v);if(e.value!==v){e.value=v;e.dispatchEvent(new Event('change',{bubbles:true}));}})()`);}
  async function choose(type,variant){await select(typeField,type);await select(variantField,variant);await poll('actual Glass Card '+type+'/'+variant,async()=>{const s=await read();return s?.type===type&&s.controlType===type&&s.variant===variant;});}
  async function effects(value){if((await read()).pressed!==value)await click(effectsButton);await poll('Glass effects '+value,async()=>(await read())?.pressed===value);}
  function verifyBounds(s,probes){assert.ok(probes.every(p=>p.points.every(([x,y])=>x>=0&&y>=0&&x<s.viewport[0]&&y<s.viewport[1])),'Glass sample outside actual viewport');}
  async function capture(stage,label,probes,state){const observed=state??await observe(label),before=await read();assertCapture(stage,observed,before,label+' since stable RAFs');
    const {data}=await send('Page.captureScreenshot',{format:'png',fromSurface:true,captureBeyondViewport:false});assert.ok(data);
    const after=await read(),pixels=await evaluate('('+screenshotPixels.toString()+')('+JSON.stringify(data)+','+JSON.stringify(probes)+','+JSON.stringify(before.viewport)+')');
    assertCapture(stage,before,after,label);return {state:before,pixels};}
  async function cssProbe(color,image='none'){return evaluate(`(() => {const p=document.createElement('span');p.hidden=true;p.style.forcedColorAdjust='none';p.style.backgroundColor=${JSON.stringify(color)};p.style.backgroundImage=${JSON.stringify(image)};document.body.append(p);
    try{const s=getComputedStyle(p),canvas=document.createElement('canvas');canvas.width=canvas.height=1;const ctx=canvas.getContext('2d');ctx.fillStyle=s.backgroundColor;ctx.fillRect(0,0,1,1);return {color:s.backgroundColor,rgba:Array.from(ctx.getImageData(0,0,1,1).data),image:s.backgroundImage};}
    finally{p.remove();}})()`);}
  const mix=(token,percentage)=>'color-mix(in oklab, '+token+' '+percentage+'%, transparent)';
  const gradient=center=>'linear-gradient(to right, transparent, '+center+', transparent)';
  async function normalPaint(s){assert.equal(s.variant,'default');assert.equal(s.forced,false);
    const fill=await cssProbe(mix(s.tokens.bg,80)),edge=await cssProbe(mix(s.tokens.border,10));
    assert.ok(fill.rgba[3]>0&&fill.rgba[3]<255&&edge.rgba[3]>0&&edge.rgba[3]<255);
    assert.deepEqual(s.host.fillRGBA,fill.rgba,'Glass actual native fill differs from existing family alpha.8 paint');
    assert.ok(s.border.rgba.every(c=>c.every((v,i)=>v===edge.rgba[i])),'Glass actual native border differs from existing family alpha.1 paint');
    return {fill,edge};}
  async function withPeer(rule,body){await evaluate(`(() => {if(document.getElementById(${JSON.stringify(marker)}))throw Error('Glass paint marker exists');const style=document.createElement('style');style.id=${JSON.stringify(marker)};style.textContent=${JSON.stringify(rule)};document.head.append(style);})()`);
    try{return await body();}finally{await evaluate('document.getElementById('+JSON.stringify(marker)+')?.remove()');}}
  const hostRule=declaration=>root+'{'+declaration+'}';const shineRule=declaration=>root+'::before{'+declaration+'}';
  function textContrast(s,backing){const ratios=[s.content[0],s.content[2]].map(c=>relativePixelContrast(c.rgba.slice(0,3).map((v,i)=>Math.round(v*c.rgba[3]/255+backing[i]*(1-c.rgba[3]/255))),backing));
    assert.ok(ratios.every(r=>r>=4.5),'Glass actual known default title/body contrast below 4.5:1 '+JSON.stringify(ratios));return ratios;}
  async function measureNativeOff(label){await scroll();const state=await observe(label+' A');assertNative(state);assert.equal(state.pressed,'false');assert.equal(state.dpr,1);
    const {fill,edge}=await normalPaint(state);assert.ok([state.host,...state.ancestors].every(e=>e.opacity==='1'&&e.filter==='none'&&e.mixBlendMode==='normal'),'Glass effects-off native peer requires unfiltered ordinary paint');
    const probes=glassNativeProbes(state.box,12);verifyBounds(state,probes);
    const a=await capture('A',label+' natural',probes,state);
    const b=await withPeer(hostRule('border-color:transparent!important'),()=>capture('B',label+' border-hidden',probes));
    assert.ok(b.state.border.rgba.every(c=>c[3]===0));
    const c=await withPeer(hostRule('background-color:transparent!important'),()=>capture('B',label+' fill-hidden',probes));assert.equal(c.state.host.fillRGBA[3],0);
    const restored=await capture('A-prime',label+' restored',probes);assertGlassPeerState(a.state,b.state,restored.state,'border');assertGlassPeerState(a.state,c.state,restored.state,'fill');
    const result=assertGlassNativePixels(probes,a.pixels,b.pixels,restored.pixels,edge.rgba),i=probes.findIndex(p=>p.kind==='backing');
    const actualFill=assertGlassFillPixel(a.pixels[i][0],c.pixels[i][0],fill.rgba);
    return {...result,actualFill,textContrast:textContrast(state,result.backing),fill:fill.rgba,edge:edge.rgba};}
  async function poweredContext(state){const expected=await evaluate(`(() => {const p=document.createElement('span');p.hidden=true;p.style.filter='drop-shadow(0px 0px 12px rgba(34,211,238,0.35))';document.body.append(p);try{return getComputedStyle(p).filter;}finally{p.remove();}})()`);
    assert.notEqual(expected,'none');assert.equal(state.ancestors[0].filter,expected,'Glass actual powered gallery wrapper glow differs');
    assert.ok([state.host,state.before,...state.ancestors.slice(1)].every(e=>e.opacity==='1'&&e.filter==='none'&&e.mixBlendMode==='normal'));
    assert.equal(state.ancestors[0].opacity,'1');assert.equal(state.ancestors[0].mixBlendMode,'normal');return expected;}
  async function measureNativeOn(){await scroll();const state=await observe('powered native A');assertNative(state);assert.equal(state.pressed,'true');assert.equal(state.dpr,1);const filter=await poweredContext(state);
    const {fill,edge}=await normalPaint(state),replacement=await cssProbe(mix('black',10));assert.equal(replacement.rgba[3],edge.rgba[3]);
    const probes=glassNativeProbes(state.box,12);verifyBounds(state,probes);
    const a=await capture('A','powered native natural',probes,state);
    const b=await withPeer(hostRule('border-color:'+replacement.color+'!important'),()=>capture('B','powered native color-only',probes));assert.ok(b.state.border.rgba.every(c=>c.every((v,i)=>v===replacement.rgba[i])));
    const c=await withPeer(hostRule('border-color:transparent!important'),()=>capture('B','powered native border-hidden',probes));assert.ok(c.state.border.rgba.every(rgb=>rgb[3]===0));
    const restored=await capture('A-prime','powered native restored',probes);assertGlassPeerState(a.state,b.state,restored.state,'border');assertGlassPeerState(a.state,c.state,restored.state,'border');
    const result=assertGlassPoweredNativePixels(probes,a.pixels,b.pixels,c.pixels,restored.pixels,edge.rgba,replacement.rgba);
    return {...result,textContrast:textContrast(state,result.backing),fill:fill.rgba,edge:edge.rgba,filter};}
  async function measureShine(){await scroll();const state=await observe('natural powered shine');assertNative(state);assert.equal(state.pressed,'true');await poweredContext(state);
    const shade=mix(state.tokens.shine,20),alternate=mix('black',20),ink=await cssProbe(shade,gradient(shade)),replacement=await cssProbe(alternate,gradient(alternate));
    assert.equal(state.before.image,ink.image,'Glass actual top-edge shine gradient differs from existing token paint');assert.equal(ink.rgba[3],replacement.rgba[3]);
    const probes=glassShineProbes(state.box);verifyBounds(state,probes);
    const a=await capture('A','natural shine',probes,state);
    const b=await withPeer(shineRule('background-image:'+replacement.image+'!important'),()=>capture('B','equal-alpha shine color-only',probes));assert.equal(b.state.before.image,replacement.image);
    const c=await withPeer(shineRule('visibility:hidden!important'),()=>capture('B','natural shine hidden',probes));assert.equal(c.state.before.visibility,'hidden');
    const restored=await capture('A-prime','natural shine restored',probes);assertGlassPeerState(a.state,b.state,restored.state,'shine-color');assertGlassPeerState(a.state,c.state,restored.state,'shine-hidden');
    return assertGlassShinePixels(probes,a.pixels,b.pixels,c.pixels,restored.pixels,ink.rgba,replacement.rgba);}
  async function controlledFrost(){await scroll();const original=await observe('natural before controlled frost');assertNative(original);assert.equal(original.pressed,'true');await poweredContext(original);
    let result;
    await evaluate(`(() => {const c=document.querySelector(${JSON.stringify(root)}),wrapper=c.parentElement;if(document.getElementById(${JSON.stringify(stripeId)}))throw Error('Glass stripe exists');
      const stripe=document.createElement('span');stripe.id=${JSON.stringify(stripeId)};stripe.setAttribute('aria-hidden','true');
      stripe.style.cssText='position:absolute;inset:0;z-index:-1;display:block;pointer-events:none;background-image:repeating-linear-gradient(90deg,#000 0px,#000 4px,#fff 4px,#fff 8px)';wrapper.insertBefore(stripe,c);})()`);
    try{
      const state=await observe('controlled stripe backing');assertNative(state);await poweredContext(state);const backing=state.controlled;
      assert.equal(backing.owner,state.ancestors[0].nodeId);assert.deepEqual(backing.box,state.ancestors[0].box);assert.equal(backing.aria,'true');assert.equal(backing.pointer,'none');assert.equal(backing.position,'absolute');assert.equal(backing.z,'-1');assert.match(backing.image,/repeating-linear-gradient\(/);
      assert.deepEqual(localVisibleBottomReceipt(visual(original),{...visual(state),controlled:null},'flat-scroll'),visual(original),'controlled Glass backing changed native host/layout');
      const [l,t,r]=state.box,[start]=backing.box,y=Math.floor(t+16);assert.ok(y+1<Math.min(...state.content.map(c=>c.box[1])),'controlled Glass sample overlaps meaningful content');
      const probes=[];for(let offset=Math.ceil((l+28-start)/8)*8;start+offset+6<r-28;offset+=8)probes.push({kind:'stripe',points:[[Math.floor(start+offset+2),y],[Math.floor(start+offset+6),y]]});
      verifyBounds(state,probes);assert.ok(probes.length>=6);
      assert.equal(await evaluate(`(() => {const c=document.querySelector(${JSON.stringify(root)}),hit=document.elementFromPoint(${probes[0].points[0][0]+.5},${y+.5});return c.contains(hit);})()`),true,'controlled stripe intercepted caller hits');
      const a=await capture('A','controlled actual frost natural',probes,state);
      const b=await withPeer(hostRule('backdrop-filter:none!important'),()=>capture('B','controlled actual no frost',probes));assert.equal(b.state.host.backdrop,'none');
      const restored=await capture('A-prime','controlled actual frost restored',probes);assertGlassPeerState(a.state,b.state,restored.state,'frost');
      result=assertGlassControlledFrostPixels(probes,a.pixels,b.pixels,restored.pixels);
    }finally{await evaluate('document.getElementById('+JSON.stringify(stripeId)+')?.remove()');}
    const after=await observe('natural after controlled frost');assert.equal(after.controlled,null);assert.deepEqual(localVisibleBottomReceipt(visual(original),visual(after),'flat-scroll'),visual(original),'controlled Glass backing did not restore the native gallery state');
    return {...result,controlledTestBacking:true};}
  async function rememberNodes(){await evaluate(`(() => {const c=document.querySelector(${JSON.stringify(root)});if(window.__ariseGlassNodes)throw Error('Glass native identity marker exists');window.__ariseGlassNodes=[c,...c.querySelectorAll('h3,p')];})()`);}
  async function verifyNodes(){assert.equal(await evaluate(`(() => {const c=document.querySelector(${JSON.stringify(root)}),old=window.__ariseGlassNodes,now=[c,...c.querySelectorAll('h3,p')];return old.length===now.length&&old.every((n,i)=>n===now[i]&&n.isConnected);})()`),true,'Glass actual native Card or original caller content remounted');}
  async function callerPrecedence(){const baseline=await observe('caller baseline'),original={classes:baseline.host.classes,style:baseline.host.style};
    try{
      await evaluate(`(() => {const c=document.querySelector(${JSON.stringify(root)});c.classList.add('bg-transparent','border-0','backdrop-filter-none','before:content-none');})()`);
      const caller=await observe('actual compiled caller utilities');assert.equal(caller.host.fillRGBA[3],0);assert.deepEqual(caller.border.widths,Array(4).fill('0px'));assert.equal(caller.host.backdrop,'none');assert.equal(caller.before.content,'none');await verifyNodes();
      await evaluate(`(() => {const c=document.querySelector(${JSON.stringify(root)});c.setAttribute('class',${JSON.stringify(original.classes)});c.style.backgroundColor='rgb(12,34,56)';c.style.border='3px double rgb(10,20,30)';c.style.backdropFilter='none';c.style.position='static';})()`);
      const inline=await observe('actual native caller inline style');assert.deepEqual(inline.host.fillRGBA,[12,34,56,255]);assert.deepEqual(inline.border.widths,Array(4).fill('3px'));assert.deepEqual(inline.border.styles,Array(4).fill('double'));
      assert.ok(inline.border.rgba.every(c=>c.every((v,i)=>v===[10,20,30,255][i])));assert.equal(inline.host.backdrop,'none');assert.equal(inline.host.position,'static');await verifyNodes();
    }finally{await evaluate(`(() => {const c=document.querySelector(${JSON.stringify(root)}),o=${JSON.stringify(original)};for(const [name,value] of [['class',o.classes],['style',o.style]])if(value===null)c.removeAttribute(name);else c.setAttribute(name,value);})()`);}
    const restored=await observe('restored native caller styles');assert.deepEqual(localVisibleBottomReceipt(visual(baseline),visual(restored),'flat-scroll'),visual(baseline),'Glass original caller style/geometry not restored');}
  async function trustedHit(){const title=root+' h3';await evaluate(`(() => {const c=document.querySelector(${JSON.stringify(title)});c.addEventListener('click',e=>{if(e.isTrusted&&c.contains(e.target))c.setAttribute('data-glass-trusted-hit','');},{once:true});})()`);
    try{await click(title);assert.equal(await evaluate('document.querySelector('+JSON.stringify(title)+').hasAttribute("data-glass-trusted-hit")'),true);}
    finally{await evaluate('document.querySelector('+JSON.stringify(title)+').removeAttribute("data-glass-trusted-hit")');}}
  const results={};let final;
  try{
    await viewport(1440);await setMedia(false,false);await choose('default','default');await effects('false');await rememberNodes();
    results.off=await measureNativeOff('1440 default effects off');await callerPrecedence();await effects('true');results.on=await measureNativeOn();
    assert.deepEqual(results.on.fill,results.off.fill);assert.deepEqual(results.on.edge,results.off.edge);
    results.shine=await measureShine();results.controlledFrost=await controlledFrost();await callerPrecedence();await trustedHit();await verifyNodes();
    await choose('outline','default');const legacy=await observe('nondefault legacy path');assert.ok(!legacy.host.classes.includes('arise-glass-card-default')&&!legacy.host.classes.includes('arise-glass-card-frost'));await verifyNodes();
    await choose('default','default');await verifyNodes();await viewport(320);await effects('false');results.narrow=await measureNativeOff('320 default effects off');await verifyNodes();
    await setMedia(true,true);await effects('true');await scroll();const forced=await observe('forced native Glass');assert.equal(forced.forced,true);assertNative(forced);
    const system=await cssProbe('CanvasText');assert.ok(system.rgba[3]>0);assert.deepEqual(forced.border.rgba[0],system.rgba,'Glass native forced-color edge differs from CanvasText');await verifyNodes();
    results.forced={edge:forced.border.rgba[0],widths:forced.border.widths,backdrop:forced.host.backdrop,shine:forced.before.content};
    console.log('PASS: actual default Glass Card persistent translucent rounded native edge/fill, real optional natural top shine, controlled actual backdrop frost pixels, caller precedence/native identity, trusted hit and forced system edge '+JSON.stringify(results));
  }finally{try{await setMedia(initial.forced,initial.reduced);await viewport(initial.viewport[0]);await choose(initial.type,initial.variant);await effects(initial.pressed);
    await evaluate('window.scrollTo({left:'+initial.scroll[0]+',top:'+initial.scroll[1]+',behavior:"instant"})');await observe('restored original Glass gallery controls');final=await read();}
    finally{await evaluate('document.getElementById('+JSON.stringify(marker)+')?.remove();document.getElementById('+JSON.stringify(stripeId)+')?.remove();delete window.__ariseGlassCardIds;delete window.__ariseGlassNodes');}}
  assert.deepEqual([final.type,final.variant,final.pressed,final.forced,final.reduced,final.viewport],[initial.type,initial.variant,initial.pressed,initial.forced,initial.reduced,initial.viewport]);
}
