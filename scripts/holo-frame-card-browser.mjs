import assert from 'node:assert/strict';
import { outlinePoints, relativePixelContrast } from './outline-pixel-contract.mjs';
import { localVisibleBottomReceipt } from './viewport-paint-receipt.mjs';

const holo='[data-showcase-family="holo-frame"] .arise-holo-card-frame';
const rootCard='[data-showcase-family="holo-frame"] [data-type][data-size]';
const ringClass='arise-holo-card-frame__ring';
const paintMarker='arise-holo-frame-paint-probe';

// Expected geometry comes from the physical design, never the actual CSS
// clip-path under test. A 16px slant is bounded by one quarter of the width.
export function holoPerimeterSamples(box,stroke) {
  const [l,t,r,b]=box,w=r-l,h=b-t,skew=Math.min(16,w/4);
  assert.ok(w>stroke+12&&h>stroke+12&&skew>4,'Holo Card is too small for physical witness');
  const vertices=[[l+skew,t],[r,t],[r-skew,b],[l,b]];
  const edges=vertices.map((a,i)=>{
    const end=vertices[(i+1)%4],length=Math.hypot(end[0]-a[0],end[1]-a[1]);
    const direction=[(end[0]-a[0])/length,(end[1]-a[1])/length];
    return {a,length,direction,inward:[-direction[1],direction[0]]};
  });
  const probes=[];
  const at=(edge,offset,depth)=>edge.a.map((v,j)=>v+edge.direction[j]*offset+edge.inward[j]*depth);
  function point(kind,edge,position,painted) {
    const points=outlinePoints({at:position,painted});
    assert.ok(points.length,'empty Holo pixel witness');
    probes.push({kind,edge,at:position,points});
  }
  for(const [i,edge] of edges.entries()) {
    const step=i%2?1:14,n=Math.ceil(edge.length/step),offset=Math.min(.75,edge.length/3);
    for(let j=0;j<=n;j++) point('edge',i,at(edge,offset+(edge.length-2*offset)*j/n,stroke/2),true);
    for(const depth of [-2.25,stroke+2.25]) point('clear',i,at(edge,edge.length/2,depth),false);
    const prev=edges[(i+3)%4],bisector=edge.inward.map((v,j)=>v+prev.inward[j]);
    const projection=bisector.reduce((sum,value,j)=>sum+value*edge.inward[j],0);
    point('join',i,edge.a.map((v,j)=>v+.5*stroke*bisector[j]/projection),true);
  }
  // Outside the skew at the opposing acute cut-outs, not merely outside bounds.
  point('clear',0,[l+2,t+2],false);point('clear',2,[r-2,b-2],false);

  const midX=Math.floor((l+r)/2),midY=Math.floor((t+b)/2);
  const leftX=l+skew*(1-(midY+.5-t)/h),rightX=r-skew*(midY+.5-t)/h;
  const scale=Math.hypot(1,skew/h),projected=stroke*scale;
  const scan=(edge,low,high,isHorizontal,normalization)=>{
    const start=Math.floor(low)-3,end=Math.ceil(high)+3;
    const points=Array.from({length:end-start+1},(_,i)=>isHorizontal?[start+i,midY]:[midX,start+i]);
    probes.push({kind:'thickness',edge,points,stroke,normalization});
  };
  // Sum fractional pixel coverage across each scanline, and divide the slant's
  // horizontal projection by sqrt(1+(s/h)^2) to measure its true normal width.
  scan(0,t,t+stroke,false,1);scan(1,rightX-projected,rightX,true,scale);
  scan(2,b-stroke,b,false,1);scan(3,leftX,leftX+projected,true,scale);
  return {skew,vertices,probes};
}

function pixelCoverage(actual,peer,ink) {
  // Use the actual native paint alpha on the same quiet backing. OS
  // Highlight/CanvasText can be translucent; ordinary Holo ink stays opaque.
  const target=ink.slice(0,3).map((v,j)=>(v-peer[j])*ink[3]/255),denom=target.reduce((sum,v)=>sum+v*v,0);
  if(denom===0) return 0;
  const dot=actual.reduce((sum,v,j)=>sum+(v-peer[j])*target[j],0);
  return Math.max(0,Math.min(1,dot/denom));
}

export function assertHoloNaturalPixels(probes,on,quiet,restored,ink) {
  assert.ok(ink.length===4&&ink[3]>0,'Holo natural ink must have positive alpha');
  assert.equal(on.length,probes.length);assert.equal(quiet.length,probes.length);
  assert.deepEqual(restored,on,'Holo restored ring pixels did not return to the original natural paint');
  const edgeContrast=[0,0,0,0],thickness=[],coverage=[];
  for(const [i,probe] of probes.entries()) {
    const label='Holo '+probe.kind+' edge '+probe.edge;
    const actual=on[i],peer=quiet[i];
    assert.equal(actual.length,probe.points.length);assert.equal(peer.length,probe.points.length);
    const values=actual.map((rgb,j)=>pixelCoverage(rgb,peer[j],ink));
    const deltas=actual.map((rgb,j)=>Math.max(...rgb.map((v,k)=>Math.abs(v-peer[j][k]))));
    const evidence=JSON.stringify({probe,actual,peer,ink,values,deltas});
    if(probe.kind==='clear') {
      assert.ok(Math.max(...deltas)<=2,label+' unexpected paint '+evidence);
    } else if(probe.kind==='thickness') {
      const normal=values.reduce((sum,v)=>sum+v,0)/probe.normalization;
      assert.ok(Math.abs(normal-probe.stroke)<=.55,label+' wrong true-normal thickness '+normal.toFixed(2)+' '+evidence);
      thickness[probe.edge]=normal;
    } else {
      assert.ok(Math.max(...values)>=56/255&&Math.max(...deltas)>=12,label+' has a natural paint gap '+evidence);
      coverage.push(Math.max(...values));
      if(probe.kind==='edge') edgeContrast[probe.edge]=Math.max(edgeContrast[probe.edge],
        ...actual.map((rgb,j)=>relativePixelContrast(rgb,peer[j])));
    }
  }
  assert.ok(edgeContrast.every(ratio=>ratio>=3),'Holo visible edge natural contrast below 3:1 '+JSON.stringify(edgeContrast));
  assert.equal(thickness.length,4);
  return {minCoverage:Math.min(...coverage),thickness,edgeContrast};
}

export function assertHoloSystemPaint(actual,system) {
  assert.equal(actual.color,system.color,'Holo forced system-color CSS paint');
  assert.deepEqual(actual.rgba,system.rgba,'Holo forced system-color RGBA');
  assert.ok(system.rgba.length===4&&system.rgba[3]>0,'Holo forced system ink must have positive alpha');
}

function holoSnapshot(selector,effectsButton) {
  const host=document.querySelector(selector),button=document.querySelector(effectsButton);
  if(!host||!button) return null;
  const ring=host.querySelector(':scope > .arise-holo-card-frame__ring');
  if(!ring) throw Error('Missing actual Holo ring');
  // Stable DOM identity is part of the local screenshot receipt. This map
  // belongs to this actual page, not serialized tree positions or selectors.
  const identities=window.__ariseHoloPaintIdentities??={nodes:new WeakMap(),next:0};
  const nodeId=el=>{
    if(!el)return null;
    if(!identities.nodes.has(el))identities.nodes.set(el,++identities.next);
    return identities.nodes.get(el);
  };
  const rect=el=>{const r=el.getBoundingClientRect();return [r.left,r.top,r.right,r.bottom];};
  const style=getComputedStyle(host),layer=getComputedStyle(ring),paint=getComputedStyle(ring,'::before');
  const canvas=document.createElement('canvas');canvas.width=canvas.height=1;
  const context=canvas.getContext('2d');context.fillStyle=paint.backgroundColor;context.fillRect(0,0,1,1);
  const ancestors=[],animations=new Set(host.getAnimations({subtree:true}));
  for(let el=host.parentElement;el;el=el.parentElement) {
    const css=getComputedStyle(el);
    ancestors.push({nodeId:nodeId(el),tag:el.tagName,box:rect(el),scroll:[el.scrollLeft,el.scrollTop,el.scrollWidth,el.scrollHeight],
      filter:css.filter,transform:css.transform,translate:css.translate,rotate:css.rotate,scale:css.scale,
      offsetPath:css.offsetPath,contentVisibility:css.contentVisibility,opacity:css.opacity,
      overflowX:css.overflowX,overflowY:css.overflowY,clipPath:css.clipPath,maskImage:css.maskImage,
      backdropFilter:css.backdropFilter,perspective:css.perspective,contain:css.contain,clip:css.clip,position:css.position,
      backgroundColor:css.backgroundColor,backgroundImage:css.backgroundImage,backgroundSize:css.backgroundSize,
      backgroundPosition:css.backgroundPosition,backgroundRepeat:css.backgroundRepeat,
      mixBlendMode:css.mixBlendMode,isolation:css.isolation,visibility:css.visibility,display:css.display});
    for(const animation of el.getAnimations()) animations.add(animation);
  }
  const finite=[],infinite=[];
  for(const animation of animations) {
    if(!(animation.pending||(animation.playState==='running'&&animation.playbackRate!==0)))continue;
    const endTime=animation.effect?.getComputedTiming()?.endTime;
    const info={name:animation.transitionProperty??animation.animationName??animation.id,playState:animation.playState,endTime:String(endTime)};
    if(endTime===Infinity)infinite.push(info);else finite.push(info);
  }
  const view=window.visualViewport,active=document.activeElement;
  return {
    type:host.dataset.type,variant:host.dataset.variant,pressed:button.getAttribute('aria-pressed'),
    forced:matchMedia('(forced-colors: active)').matches,reduced:matchMedia('(prefers-reduced-motion: reduce)').matches,
    box:rect(host),ringBox:rect(ring),viewport:[innerWidth,innerHeight],dpr:devicePixelRatio,
    scroll:[scrollX,scrollY,document.documentElement.scrollWidth,document.documentElement.scrollHeight],
    visualViewport:view?[view.offsetLeft,view.offsetTop,view.pageLeft,view.pageTop,view.width,view.height,view.scale]:null,
    content:[...host.querySelectorAll('h3,p')].map(el=>({nodeId:nodeId(el),box:rect(el),text:el.textContent,transform:getComputedStyle(el).transform})),
    focused:active===host&&host.matches(':focus-visible'),
    focus:{active:nodeId(active),visible:!!active&&active.matches(':focus-visible'),within:host.matches(':focus-within')},
    host:{nodeId:nodeId(host),clip:style.clipPath,fill:style.backgroundColor,ink:style.color,backgrounds:[style.backgroundImage,style.backgroundSize,style.backgroundPosition,style.backgroundRepeat],
      border:['Top','Right','Bottom','Left'].map(side=>[style['border'+side+'Width'],style['border'+side+'Style'],style['border'+side+'Color']]),
      radius:style.borderRadius,shadow:style.boxShadow,animation:style.animationName,transform:style.transform,role:host.getAttribute('role'),tabIndex:host.getAttribute('tabindex')},
    ring:{nodeId:nodeId(ring),display:layer.display,container:layer.containerType,pointer:paint.pointerEvents,clip:paint.clipPath,visibility:paint.visibility,
      content:paint.content,color:paint.backgroundColor,rgba:Array.from(context.getImageData(0,0,1,1).data),adjust:paint.forcedColorAdjust},
    ancestors,motion:{finite,infinite,fonts:document.fonts.status},
  };
}
function stableKey(s) {
  const {motion,...visual}=s;return JSON.stringify(visual);
}
function visualState(s) {
  const {motion,...visual}=s;return visual;
}
function withoutRingVisibility(s) {
  const {visibility,...ring}=s.ring;
  return {...visualState(s),ring};
}

export function assertHoloCaptureState(kind,before,after,label=kind) {
  assert.ok(['A','B','A-prime'].includes(kind),'invalid Holo capture stage');
  for(const frame of [before,after])
    assert.ok(frame.motion.fonts==='loaded'&&!frame.motion.finite.length,
      'Holo '+label+' actual finite motion or fonts changed '+JSON.stringify(frame.motion));
  const original=visualState(before),current=visualState(after);
  // Only the original A boundary can align a same-delta far-below-viewport
  // extent. The shared helper fails closed for missing or active guards;
  // its returned copy still undergoes exact full local state comparison.
  assert.deepEqual(kind==='A'?localVisibleBottomReceipt(original,current,'flat-scroll'):current,original,
    'Holo '+label+' geometry/paint/ancestor state moved during capture '+JSON.stringify({before,after}));
}

export function assertHoloPeerState(painted,peer,restored) {
  assert.equal(painted.ring.visibility,'visible');assert.equal(peer.ring.visibility,'hidden');
  assert.equal(restored.ring.visibility,'visible');
  const a=withoutRingVisibility(painted),b=withoutRingVisibility(peer),aPrime=withoutRingVisibility(restored);
  assert.deepEqual(localVisibleBottomReceipt(a,b,'flat-scroll'),a,'Holo paint-only peer changed other local native/ancestor state');
  assert.deepEqual(localVisibleBottomReceipt(visualState(painted),visualState(restored),'flat-scroll'),visualState(painted),
    'Holo restored local state changed');
  // B and A-prime must be raw-stable together, even if both compare locally
  // to the original A. The separate pixel oracle requires exact A/A-prime
  // natural RGB restoration and retains every original physical threshold.
  assert.deepEqual(aPrime,b,'Holo raw paint-only peer and restored context differ');
}

async function observeHoloFrame(selector,effectsButton,read,key,timeoutMs) {
  const deadline=performance.now()+timeoutMs;
  let previous='',streak=0,frame=null,frames=0;
  while(performance.now()<deadline) {
    const tick=await new Promise(resolve=>{
      const id=requestAnimationFrame(()=>{clearTimeout(watchdog);resolve(true);});
      const watchdog=setTimeout(()=>{cancelAnimationFrame(id);resolve(false);},Math.max(0,deadline-performance.now()));
    });
    if(!tick)break;
    frame=read(selector,effectsButton);if(!frame)throw Error('Actual Holo frame disappeared');frames++;
    const current=key(frame);
    streak=frame.motion.finite.length||frame.motion.fonts!=='loaded'?0:current===previous?streak+1:1;
    if(streak>=3)return {frame,frames};
    previous=current;
  }
  return {frame:null,frames,last:frame,streak};
}
function actualShape(s) {
  assert.ok(s&&s.ring.display!=='none'&&s.host.clip.startsWith('polygon('),'actual Holo parallelogram unsupported or missing '+JSON.stringify(s));
  assert.deepEqual(s.ringBox,s.box,'Holo paint container does not match host');
  assert.deepEqual(s.host.border.map(edge=>edge[0]),['0px','0px','0px','0px']);
  assert.equal(s.host.radius,'0px');assert.equal(s.host.animation,'none');assert.equal(s.host.transform,'none');
  assert.equal(s.host.role,null,'static gallery Card must not synthesize a role');
  if(!s.focused)assert.equal(s.host.tabIndex,null,'ordinary Card must not add a tab stop');
  assert.equal(s.ring.container,'size');assert.equal(s.ring.pointer,'none');assert.equal(s.ring.content,'""');
  assert.match(s.ring.clip,/^polygon\(evenodd,/);
  if(s.forced)assert.ok(s.ring.rgba[3]>0,'Holo forced system ink must have positive alpha');
  else assert.equal(s.ring.rgba[3],255,'ordinary Holo contour is opaque');
  const [l,t,r,b]=s.box,skew=Math.min(16,(r-l)/4);
  assert.ok(s.content.length>=3&&s.content.every(({box,transform})=>transform==='none'&&box[0]>=l+skew-.5&&box[2]<=r-skew+.5&&box[1]>=t&&box[3]<=b),
    'Holo meaningful content must remain in the safe unskewed strip '+JSON.stringify(s.content));
}
async function sampleHoloScreenshot(png,probes,viewport) {
  const bitmap=await createImageBitmap(new Blob([Uint8Array.from(atob(png),c=>c.charCodeAt(0))],{type:'image/png'}));
  try {
    if(bitmap.width!==viewport[0]||bitmap.height!==viewport[1])throw Error('Holo screenshot viewport mismatch');
    const canvas=document.createElement('canvas');canvas.width=bitmap.width;canvas.height=bitmap.height;
    const context=canvas.getContext('2d');context.drawImage(bitmap,0,0);
    const data=context.getImageData(0,0,bitmap.width,bitmap.height).data;
    return probes.map(probe=>probe.points.map(([x,y])=>{
      const offset=4*(y*bitmap.width+x);if(data[offset+3]!==255)throw Error('Holo screenshot probe not opaque');
      return Array.from(data.slice(offset,offset+3));
    }));
  } finally {bitmap.close();}
}

export async function assertHoloFrameCard({send,evaluate,setMedia,click,poll,settle,tab,viewport,typeField,variantField,effectsButton}) {
  const read=()=>evaluate('('+holoSnapshot.toString()+')('+JSON.stringify(holo)+','+JSON.stringify(effectsButton)+')');
  const initial=await read();assert.ok(initial,'missing real Holo Frame Card');
  const select=async(selector,value)=>evaluate(`(() => {
    const input=document.querySelector(${JSON.stringify(selector)}),value=${JSON.stringify(value)};
    if(!input||![...input.options].some(o=>o.value===value))throw Error('Missing Holo gallery option '+value);
    if(input.value!==value){input.value=value;input.dispatchEvent(new Event('change',{bubbles:true}));}
  })()`);
  const choose=async(type,variant)=>{
    await select(typeField,type);await select(variantField,variant);
    await poll('Holo actual card '+type+'/'+variant,async()=>{const s=await read();return s?.type===type&&s.variant===variant;});
  };
  const effects=async(value)=>{
    if((await read()).pressed!==value)await click(effectsButton);
    await poll('Holo structural effects '+value,async()=>(await read())?.pressed===value);
  };
  const observe=async(label)=>{
    const result=await evaluate('('+observeHoloFrame.toString()+')('+JSON.stringify(holo)+','+JSON.stringify(effectsButton)+
      ',('+holoSnapshot.toString()+'),('+stableKey.toString()+'),1800)');
    assert.ok(result?.frame,'Holo '+label+' actual layout/paint failed to settle '+JSON.stringify(result));return result.frame;
  };
  const scroll=()=>evaluate('document.querySelector('+JSON.stringify(holo)+').scrollIntoView({block:"center",behavior:"instant"})');
  const capture=async(kind,label,probes,viewportSize,stable=undefined)=>{
    const observed=stable??await observe(label);
    const before=await read();
    assertHoloCaptureState(kind,observed,before,label+' since three stable RAFs');
    const {data}=await send('Page.captureScreenshot',{format:'png',fromSurface:true,captureBeyondViewport:false});assert.ok(data);
    const after=await read();
    const samples=await evaluate('('+sampleHoloScreenshot.toString()+')('+JSON.stringify(data)+','+JSON.stringify(probes)+','+JSON.stringify(viewportSize)+')');
    assertHoloCaptureState(kind,before,after,label);
    return {state:before,samples};
  };
  async function physicalWitness(stroke,label) {
    await scroll();const before=await observe(label+' A');actualShape(before);assert.equal(before.dpr,1);
    const {skew,vertices,probes}=holoPerimeterSamples(before.box,stroke);
    assert.ok(probes.every(p=>p.points.every(([x,y])=>x>=0&&y>=0&&x<before.viewport[0]&&y<before.viewport[1])),
      'actual Holo probe must not sample a clipped or offscreen contour');
    const painted=await capture('A',label+' A',probes,before.viewport,before);
    let peer;
    try {
      await evaluate(`(() => {
        if(document.getElementById(${JSON.stringify(paintMarker)}))throw Error('Holo paint marker already exists');
        const sheet=document.createElement('style');sheet.id=${JSON.stringify(paintMarker)};
        sheet.textContent=${JSON.stringify(holo+' > .'+ringClass+'::before{visibility:hidden!important}')};document.head.append(sheet);
      })()`);
      peer=await capture('B',label+' B',probes,before.viewport);
      assert.equal(peer.state.ring.visibility,'hidden');
    } finally {await evaluate('document.getElementById('+JSON.stringify(paintMarker)+')?.remove()');}
    const restored=await capture('A-prime',label+" A-prime",probes,before.viewport);
    assertHoloPeerState(painted.state,peer.state,restored.state);
    return {skew,vertices,...assertHoloNaturalPixels(probes,painted.samples,peer.samples,restored.samples,painted.state.ring.rgba)};
  }
  async function hitCorners() {
    const s=await read(),[l,t,r,b]=s.box;
    assert.ok(await evaluate(`(() => {
      const c=document.querySelector(${JSON.stringify(holo)}),outside=${JSON.stringify([[l+2,t+2],[r-2,b-2]])};
      return outside.every(([x,y])=>!c.contains(document.elementFromPoint(x,y)));
    })()`),'Holo opposing removed corners must not intercept native hits');
  }
  async function callerFallbackProbe() {
    const c=await read(),original=await evaluate(`(() => {const host=document.querySelector(${JSON.stringify(holo)});return {className:host.getAttribute('class'),style:host.getAttribute('style')};})()`);
    try {
      // CSS-only fallback witness on the existing host. Actual caller-owned
      // prop/Slot selection is separately exercised by direct/public SSR.
      await evaluate(`(() => {const host=document.querySelector(${JSON.stringify(holo)});host.classList.remove('arise-holo-card-frame');})()`);
      // The native Card had transition-all; wait for the actual border/radius
      // transition, rather than treating its first intermediate sample as the fallback.
      const native=await poll('Holo real native fallback perimeter',()=>evaluate(`(() => {
        const host=document.querySelector(${JSON.stringify(rootCard)}),css=getComputedStyle(host),ring=host.querySelector('.'+${JSON.stringify(ringClass)});
        return css.borderTopWidth==='1px'&&css.borderTopStyle==='solid'&&css.clipPath==='none'&&css.borderRadius==='12px'&&css.boxShadow!=='none'
          &&getComputedStyle(ring).display==='none'&&{clip:css.clipPath,display:getComputedStyle(ring).display,content:host.querySelector('h3').textContent};})()`));
      assert.equal(native.clip,'none');assert.equal(native.display,'none');assert.equal(native.content,c.content[0].text);
      await evaluate(`(() => {const host=document.querySelector(${JSON.stringify(rootCard)});
        host.style.borderWidth='4px';host.style.clipPath='none';host.style.backgroundImage='linear-gradient(red,blue)';
        host.style.backgroundSize='17px 19px';host.style.backgroundPosition='2px 3px';host.style.backgroundRepeat='repeat-x';})()`);
      await poll('Holo native caller background and border longhands',()=>evaluate(`(() => {const host=document.querySelector(${JSON.stringify(rootCard)}),s=getComputedStyle(host);
        return s.borderTopWidth==='4px'&&s.clipPath==='none'&&s.backgroundImage.startsWith('linear-gradient(')&&s.backgroundSize==='17px 19px'
          &&s.backgroundPosition==='2px 3px'&&s.backgroundRepeat==='repeat-x';})()`));
    } finally {
      await evaluate(`(() => {const host=document.querySelector(${JSON.stringify(rootCard)}),original=${JSON.stringify(original)};
        for(const [name,value] of [['class',original.className],['style',original.style]]) {
          if(value===null)host.removeAttribute(name);else host.setAttribute(name,value);
        }})()`);await observe('restored shaped host after native fallback probe');
    }
  }
  async function systemPaint(keyword) {
    return evaluate(`(() => {const p=document.createElement('span');p.style.forcedColorAdjust='none';p.style.backgroundColor=${JSON.stringify(keyword)};
      p.hidden=true;document.body.append(p);try{
        const color=getComputedStyle(p).backgroundColor,canvas=document.createElement('canvas');canvas.width=canvas.height=1;
        const context=canvas.getContext('2d');context.fillStyle=color;context.fillRect(0,0,1,1);
        return {color,rgba:Array.from(context.getImageData(0,0,1,1).data)};
      }finally{p.remove();}})()`);
  }
  const observations={};let finalState;
  try {
    await viewport(1440);await setMedia(false,false);await effects('false');
    for(const type of ['default','solid','outline']) {
      await choose(type,'default');
      observations[type]=await physicalWitness(1,'1440 '+type);
      await hitCorners();
    }
    await choose('default','default');await scroll();const quiet=await observe('quiet structural shape');actualShape(quiet);
    await effects('true');await scroll();const enabled=await observe('effects enabled structural shape');actualShape(enabled);
    for(const key of ['clip','fill','ink','backgrounds','border','radius'])assert.deepEqual(enabled.host[key],quiet.host[key],'Holo effects changed '+key);
    assert.equal(enabled.ring.clip,quiet.ring.clip);assert.equal(enabled.ring.color,quiet.ring.color);
    await effects('false');await scroll();await observe('Holo effects disabled');
    await callerFallbackProbe();
    const heading=holo+' h3';
    await evaluate(`(() => {const h=document.querySelector(${JSON.stringify(heading)});
      h.addEventListener('click',e=>{if(e.isTrusted&&h.contains(e.target))h.setAttribute('data-holo-native-hit','');},{once:true});})()`);
    try{await click(heading);assert.equal(await evaluate('document.querySelector('+JSON.stringify(heading)+').hasAttribute("data-holo-native-hit")'),true);}
    finally{await evaluate('document.querySelector('+JSON.stringify(heading)+').removeAttribute("data-holo-native-hit")');}

    await viewport(320);await choose('outline','default');await effects('false');await scroll();
    observations.narrow=await physicalWitness(1,'320 outline');await hitCorners();
    await setMedia(true,true);const forced=await observe('forced narrow Holo');actualShape(forced);
    assert.equal(forced.forced,true);assert.equal(forced.ring.adjust,'none');assertHoloSystemPaint(forced.ring,await systemPaint('CanvasText'));
    observations.forced=await physicalWitness(1,'320 forced CanvasText');
    const originalTab=await evaluate('document.querySelector('+JSON.stringify(holo)+').getAttribute("tabindex")');
    try {
      // The actual gallery Card is static. Establish real keyboard modality,
      // then exercise a caller's native focus opt-in on this same host.
      await evaluate(`(() => {const host=document.querySelector(${JSON.stringify(holo)});host.tabIndex=-1;
        document.querySelector(${JSON.stringify(effectsButton)}).focus({preventScroll:true});})()`);
      await tab();await evaluate('document.querySelector('+JSON.stringify(holo)+').focus({preventScroll:true})');
      await scroll();const focus=await observe('forced Holo keyboard focus');assert.equal(focus.focused,true);
      assertHoloSystemPaint(focus.ring,await systemPaint('Highlight'));
      observations.focus=await physicalWitness(3,'320 forced Highlight focus');
    } finally {
      await evaluate(`(() => {const host=document.querySelector(${JSON.stringify(holo)}),value=${JSON.stringify(originalTab)};
        if(value===null)host.removeAttribute('tabindex');else host.setAttribute('tabindex',value);
        document.querySelector(${JSON.stringify(effectsButton)}).focus({preventScroll:true});})()`);
    }
    await effects('true');await scroll();const forcedOn=await observe('forced Holo effects on');actualShape(forcedOn);
    assert.equal(forcedOn.pressed,'true');assertHoloSystemPaint(forcedOn.ring,await systemPaint('CanvasText'));
    console.log('PASS: actual Holo Frame Card physical parallelogram with natural continuous slants/joins, true-normal 1px and 3px focus pixels, native fallback, trusted content hit and forced system ink '+JSON.stringify(observations));
  } finally {
    try {
      await setMedia(initial.forced,initial.reduced);await viewport(initial.viewport[0]);await effects(initial.pressed);await choose(initial.type,initial.variant);
      await evaluate('window.scrollTo({left:'+initial.scroll[0]+',top:'+initial.scroll[1]+',behavior:"instant"})');
      await observe('restored original gallery viewport and controls');
      finalState=await read();
    } finally {await evaluate('delete window.__ariseHoloPaintIdentities');}
  }
  const restored=finalState;
  assert.deepEqual([restored.type,restored.variant,restored.pressed,restored.forced,restored.reduced,restored.viewport],
    [initial.type,initial.variant,initial.pressed,initial.forced,initial.reduced,initial.viewport]);
}
