import assert from 'node:assert/strict';
import { opaqueColor } from './sdk-consumer-browser-contract.mjs';
import { localVisibleBottomReceipt } from './viewport-paint-receipt.mjs';

const neon='[data-showcase-family="neon"] div[version="neon"][variant]';

function neonSnapshot(selector,effectsButton) {
  const c=document.querySelector(selector), button=document.querySelector(effectsButton);
  if(!c||!button) return null;
  const style=getComputedStyle(c), title=getComputedStyle(c.querySelector('h3')), r=c.getBoundingClientRect();
  const canvas=document.createElement('canvas');canvas.width=canvas.height=1;
  const context=canvas.getContext('2d');
  function rgba(color) {
    context.clearRect(0,0,1,1);context.fillStyle='#010203';context.fillStyle=color;
    context.fillRect(0,0,1,1);return Array.from(context.getImageData(0,0,1,1).data);
  }
  // Split the actual computed shadow list, not comma-separated color arguments.
  const pieces=[];let depth=0,start=0;
  for(let i=0;i<style.boxShadow.length;i++){
    const char=style.boxShadow[i];
    if(char==='(') depth++;else if(char===')') depth--;else if(char===','&&depth===0){pieces.push(style.boxShadow.slice(start,i));start=i+1;}
  }
  pieces.push(style.boxShadow.slice(start));
  const layers=pieces.map(piece=>{
    const color=piece.match(/(?:rgba?|hsla?|color|lab|lch|oklab|oklch)\([^)]*\)/)?.[0];
    if(!color) return null;
    const lengths=[...piece.replace(color,'').matchAll(/(-?[\d.]+)px/g)].map(m=>Number(m[1]));
    return {inset:/\binset\b/.test(piece),lengths,rgba:rgba(color)};
  }).filter(layer=>layer&&layer.rgba[3]>0&&layer.lengths.length>=3);
  return {
    type:c.getAttribute('type'),variant:c.getAttribute('variant'),pressed:button.getAttribute('aria-pressed'),
    forced:matchMedia('(forced-colors: active)').matches,reduced:matchMedia('(prefers-reduced-motion: reduce)').matches,
    shadow:style.boxShadow,twShadow:style.getPropertyValue('--tw-shadow').trim(),layers,
    fill:style.backgroundColor,ink:style.color,titleInk:title.color,fillRgba:rgba(style.backgroundColor),
    titleRgba:rgba(title.color),primary:rgba(style.getPropertyValue('--ne-primary').trim()),
    edges:['Top','Right','Bottom','Left'].map(side=>[style['border'+side+'Width'],style['border'+side+'Style'],style['border'+side+'Color']]),
    corners:['TopLeft','TopRight','BottomRight','BottomLeft'].map(corner=>style['border'+corner+'Radius']),
    clip:style.clipPath,animation:style.animationName,role:c.getAttribute('role'),tabIndex:c.getAttribute('tabindex'),
    backgrounds:[style.backgroundImage,style.backgroundSize,style.backgroundPosition,style.backgroundRepeat],
    size:[r.width,r.height],box:[r.left,r.top,r.right,r.bottom],viewport:[innerWidth,innerHeight],dpr:devicePixelRatio,
  };
}
// Observe actual paint dependencies, not configured transition durations or a
// guessed sleep. The Card sits inside a transitioning gallery filter wrapper;
// scrolling and font/layout settling can also move its screenshot sample.
function neonFrameContext(selector,effectsButton,snapshot,points=[]) {
  const c=document.querySelector(selector),state=snapshot(selector,effectsButton);
  if(!c||!state) throw Error('Missing actual Neon Card during paint observation');
  const rect=element=>{const r=element.getBoundingClientRect();return [r.left,r.top,r.right,r.bottom];};
  // The same raw DOM nodes must own the ancestor/hit-stack receipt. A
  // per-document weak identity map survives fresh CDP evaluations, without
  // marking, replacing or otherwise changing any actual product element.
  const identities=window.__ariseNeonFrameNodeIds??={nodes:new WeakMap(),next:0};
  const nodeId=element=>{
    if(!identities.nodes.has(element)) identities.nodes.set(element,++identities.next);
    return identities.nodes.get(element);
  };
  const label=element=>({
    nodeId:nodeId(element),tag:element.tagName,id:element.id,family:element.getAttribute('data-showcase-family')??element.closest('[data-showcase-family]')?.getAttribute('data-showcase-family')??null,
    type:element.getAttribute('data-type')??element.getAttribute('type'),classes:[...element.classList].slice(0,3),
  });
  const paint=element=>{
    const style=getComputedStyle(element);
    return {
      filter:style.filter,backdropFilter:style.backdropFilter,transform:style.transform,opacity:style.opacity,
      translate:style.translate,rotate:style.rotate,scale:style.scale,offsetPath:style.offsetPath,
      contentVisibility:style.contentVisibility,
      transitionProperty:style.transitionProperty,transitionDuration:style.transitionDuration,
      transitionDelay:style.transitionDelay,animationName:style.animationName,
      clipPath:style.clipPath,clip:style.clip,maskImage:style.maskImage,perspective:style.perspective,contain:style.contain,
      overflowX:style.overflowX,overflowY:style.overflowY,
      visibility:style.visibility,display:style.display,position:style.position,
      color:style.color,backgroundColor:style.backgroundColor,backgroundImage:style.backgroundImage,
      backgroundSize:style.backgroundSize,backgroundPosition:style.backgroundPosition,
      mixBlendMode:style.mixBlendMode,isolation:style.isolation,pointerEvents:style.pointerEvents,
    };
  };
  const ancestorElements=[];
  for(let e=c.parentElement;e;e=e.parentElement) ancestorElements.push(e);
  const view=window.visualViewport,root=document.documentElement;
  const active=document.activeElement;
  const context={
    focus:{active:active?{...label(active),ariaLabel:active.getAttribute('aria-label')}:null,
      activeInCard:!!active&&c.contains(active),activeVisible:!!active&&active.matches(':focus-visible'),
      hostFocused:c.matches(':focus'),hostVisible:c.matches(':focus-visible'),within:c.matches(':focus-within')},
    scroll:[scrollX,scrollY,root.clientWidth,root.clientHeight,root.scrollWidth,root.scrollHeight],
    visualViewport:view?[view.offsetLeft,view.offsetTop,view.pageLeft,view.pageTop,view.width,view.height,view.scale]:null,
    host:{label:label(c),paint:paint(c)},
    ancestors:ancestorElements.map(e=>({label:label(e),box:rect(e),scroll:[e.scrollLeft,e.scrollTop,e.clientWidth,e.clientHeight,e.scrollWidth,e.scrollHeight],paint:paint(e)})),
    content:[...c.querySelectorAll('*')].map(e=>{
      const style=getComputedStyle(e);
      return {label:label(e),box:rect(e),text:e.textContent,paint:paint(e),font:[style.fontFamily,style.fontSize,style.fontWeight,style.lineHeight]};
    }),
  };
  const motion={fonts:document.fonts.status,finite:[],infinite:[],unknown:[]};
  const animations=new Set(c.getAnimations({subtree:true}));
  for(const e of ancestorElements) for(const animation of e.getAnimations()) animations.add(animation);
  for(const animation of animations) {
    if(!(animation.pending||(animation.playState==='running'&&animation.playbackRate!==0))) continue;
    const timing=animation.effect?.getComputedTiming(),endTime=timing?.endTime,target=animation.effect?.target;
    const entry={kind:animation.constructor.name,name:animation.transitionProperty??animation.animationName??animation.id,
      target:target instanceof Element?label(target):null,playState:animation.playState,
      currentTime:animation.currentTime,pending:animation.pending,endTime:Number.isFinite(endTime)?endTime:String(endTime)};
    if(Number.isFinite(endTime)) motion.finite.push(entry);
    else if(endTime===Infinity) motion.infinite.push(entry);
    else motion.unknown.push(entry);
  }
  // Capture all nine hit stacks around each actual pixel probe only for the
  // screenshot boundaries, not during every RAF stability observation.
  const hits=points.map(([x,y])=>{
    const unique=[],indexes=[],seen=new Map();
    for(let dy=-1;dy<=1;dy++) for(let dx=-1;dx<=1;dx++) {
      const stack=document.elementsFromPoint(Math.floor(x)+dx+.5,Math.floor(y)+dy+.5)
        .slice(0,5).map(element=>({label:label(element),box:rect(element)}));
      const key=JSON.stringify(stack);
      if(!seen.has(key)){seen.set(key,unique.length);unique.push(stack);}
      indexes.push(seen.get(key));
    }
    return {point:[x,y],unique,indexes};
  });
  return {state,context,motion,hits};
}

export function advanceNeonStability(previous,frame) {
  const key=JSON.stringify({state:frame.state,context:frame.context});
  const blocked=frame.motion.fonts!=='loaded'||frame.motion.finite.length>0||frame.motion.unknown.length>0;
  return {key,streak:blocked?0:previous?.key===key?previous.streak+1:1};
}

// Only actual repeated, settled RAF observations qualify a screenshot. Keep a
// bounded watchdog for the real transition or layout, not a fixed paint delay.
async function observeNeonFrame(selector,effectsButton,snapshot,context,advance,maxMs) {
  const start=performance.now(),deadline=start+maxMs,history=[],fonts=new Set(),seenFinite=new Map(),seenInfinite=new Map();
  let stage=null,count=0,frame=null;
  while(performance.now()<deadline) {
    const tick=await new Promise(resolve=>{
      const frameId=requestAnimationFrame(()=>{clearTimeout(watchdog);resolve(true);});
      const watchdog=setTimeout(()=>{cancelAnimationFrame(frameId);resolve(false);},Math.max(0,deadline-performance.now()));
    });
    if(!tick) break;
    frame=context(selector,effectsButton,snapshot);count++;
    fonts.add(frame.motion.fonts);
    for(const [entries,seen] of [[frame.motion.finite,seenFinite],[frame.motion.infinite,seenInfinite]]) {
      for(const entry of entries) {
        const key=JSON.stringify([entry.kind,entry.name,entry.target]);
        if(!seen.has(key)) seen.set(key,entry);
      }
    }
    stage=advance(stage,frame);
    history.push({box:frame.state.box,scroll:frame.context.scroll,
      filters:frame.context.ancestors.map(a=>[a.label,a.paint.filter,a.box]),motion:frame.motion,streak:stage.streak});
    if(history.length>3) history.shift();
    if(stage.streak>=3) return {frame,observed:{frames:count,fonts:[...fonts],finite:[...seenFinite.values()],infinite:[...seenInfinite.values()],elapsed:performance.now()-start}};
  }
  return {frame:null,observed:{frames:count,fonts:[...fonts],finite:[...seenFinite.values()],infinite:[...seenInfinite.values()],elapsed:performance.now()-start},history};
}

function paintState(frame,ignoreShadow=false) {
  const {shadow,twShadow,layers,...other}=frame.state;
  return {state:ignoreShadow?other:frame.state,context:frame.context};
}

function assertSettled(frame,label) {
  assert.equal(frame.motion.fonts,'loaded','Neon '+label+' fonts were not settled: '+JSON.stringify(frame.motion));
  assert.ok(!frame.motion.finite.length&&!frame.motion.unknown.length,
    'Neon '+label+' finite motion or unknown animation remained: '+JSON.stringify(frame.motion));
}

function localAEqual(expected,actual,stateMessage,hitMessage,ignoreShadow=false,shape='context-client-scroll') {
  const before={...paintState(expected,ignoreShadow),hits:expected.hits};
  const after={...paintState(actual,ignoreShadow),hits:actual.hits};
  const {hits:expectedHits,...expectedPaint}=before;
  const {hits:actualHits,...actualPaint}=localVisibleBottomReceipt(before,after,shape);
  assert.deepEqual(actualPaint,expectedPaint,stateMessage);
  assert.deepEqual(actualHits,expectedHits,hitMessage);
}

export function assertNeonStableCapture(label,capture,{historicalFixture=false}={}) {
  for(const frame of [capture.before,capture.after]) assertSettled(frame,label);
  const stateMessage='Neon '+label+' capture state changed: '+JSON.stringify(capture);
  const hitMessage='Neon '+label+' capture hit stack changed: '+JSON.stringify(capture);
  if(label==='A') localAEqual(capture.before,capture.after,stateMessage,hitMessage,false,
    historicalFixture===true?'legacy-context-client-scroll':'context-client-scroll');
  else {
    assert.deepEqual(paintState(capture.after),paintState(capture.before),stateMessage);
    assert.deepEqual(capture.after.hits,capture.before.hits,hitMessage);
  }
}

export function compareNeonPaintReceipt(receipt,{historicalFixture=false}={}) {
  const {painted,peer,restored}=receipt;
  const shape=historicalFixture===true?'legacy-context-client-scroll':'context-client-scroll';
  for(const [label,capture] of [['A',painted],['B',peer],["A-prime",restored]]) {
    assertNeonStableCapture(label,capture,{historicalFixture});
    assert.ok(Array.isArray(capture.samples)&&capture.samples.length===12&&capture.samples.every(sample=>
      Array.isArray(sample)&&sample.length===36&&sample.every(byte=>Number.isInteger(byte)&&byte>=0&&byte<=255)),
      'Neon '+label+' must provide all 12 raw 3x3 RGBA samples: '+JSON.stringify(capture));
  }
  assert.ok(painted.before.state.layers.length>0,'Neon painted host has no actual layers');
  assert.equal(peer.before.state.layers.length,0,'Neon paint-only peer did not hide the actual Card shadow');
  localAEqual(painted.before,peer.before,
    'Neon paint-only peer changed non-shadow state: '+JSON.stringify(receipt),
    'Neon paint-only peer changed hit stacks: '+JSON.stringify(receipt),true,shape);
  localAEqual(painted.before,restored.before,
    'Neon restored paint state changed: '+JSON.stringify(receipt),
    'Neon restored paint hit stacks changed: '+JSON.stringify(receipt),false,shape);
  // A may span an unrelated below-viewport layout extent change. B and A'
  // must individually be raw-stable and match each other's complete raw
  // context, including geometry-dependent background paint (e.g. gradients).
  assert.deepEqual(paintState(restored.before,true),paintState(peer.before,true),
    'Neon raw paint-only peer and restored context differ: '+JSON.stringify(receipt));
  assert.deepEqual(restored.before.hits,peer.before.hits,
    'Neon raw paint-only peer and restored hit stacks differ: '+JSON.stringify(receipt));
  assert.deepEqual(restored.samples,painted.samples,
    'Neon restored paint pixels changed: '+JSON.stringify(receipt));
  // Exact A/A' pixel equality above means using the raw-stable A' vs B is
  // mathematically the same original witness, with no threshold concession.
  const ds=restored.samples.map((values,i)=>Math.max(...values.map((v,j)=>j%4===3?0:Math.abs(v-peer.samples[i][j]))));
  return {inner:ds.slice(0,4),near:ds.slice(4,8),far:ds.slice(8,12)};
}

export function assertNeonPixels(type,p,diagnostics) {
  assert.ok([p.inner,p.near,p.far].every(values=>Array.isArray(values)&&values.length===4&&values.every(Number.isFinite)),
    'Neon must witness all four inner, near and far edges: '+JSON.stringify(p));
  const detail=JSON.stringify(p)+(diagnostics?' receipt '+JSON.stringify(diagnostics):'');
  if(type==='outline') assert.ok(p.inner.every(v=>v<=2),'outline must have no visible inward glow: '+detail);
  else assert.ok(p.inner.every(v=>v>=2),'Neon inward tube light missing: '+detail);
  assert.ok(p.near.every(v=>v>=4),'Neon concentrated exterior tube missing: '+detail);
  assert.ok(p.far.filter(v=>v>=1).length>=3,'Neon diffuse far halo missing: '+detail);
  const sum=values=>values.reduce((a,b)=>a+b,0);
  assert.ok(sum(p.near)>sum(p.far),'Neon exterior light must attenuate with distance: '+detail);
}

async function sampleNeonScreenshot(png,points,viewport) {
  const bitmap=await createImageBitmap(new Blob([Uint8Array.from(atob(png),c=>c.charCodeAt(0))],{type:'image/png'}));
  try {
    if(bitmap.width!==viewport[0]||bitmap.height!==viewport[1]) throw Error('Neon screenshot viewport mismatch');
    const canvas=document.createElement('canvas');canvas.width=bitmap.width;canvas.height=bitmap.height;
    const context=canvas.getContext('2d');context.drawImage(bitmap,0,0);
    return points.map(([x,y])=>Array.from(context.getImageData(Math.floor(x)-1,Math.floor(y)-1,3,3).data));
  } finally {bitmap.close();}
}

const profiles={
  default:[[true,6,.20],[false,4,1],[false,12,.45],[false,24,.20]],
  solid:[[true,6,.30],[false,8,1],[false,20,.55],[false,40,.20]],
  outline:[[false,8,.45],[false,20,.18]],
};
function nativeEdge(state) {
  assert.equal(state.clip,'none');assert.deepEqual(state.corners,['0px','0px','0px','0px']);
  assert.ok(state.edges.every(([width,line,color])=>width==='2px'&&line==='solid'&&opaqueColor(color)),
    'Neon native continuous tube border missing: '+JSON.stringify(state.edges));
  assert.equal(state.animation,'none','static tube must not introduce flicker or motion');
  assert.equal(state.role,null);assert.equal(state.tabIndex,null);
}
function assertTube(s,type) {
  nativeEdge(s);const expected=profiles[type];
  assert.equal(s.layers.length,expected.length,'wrong actual Neon layers '+s.shadow);
  for(const [i,[inset,blur,alpha]] of expected.entries()) {
    const l=s.layers[i];assert.equal(l.inset,inset);assert.equal(l.lengths[2],blur);
    assert.deepEqual(l.lengths.slice(0,2),[0,0]);
    assert.equal(l.lengths[3]??0,0);
    assert.ok(Math.abs(l.rgba[3]-Math.round(alpha*255))<=2,'wrong tube attenuation '+JSON.stringify(l));
    assert.ok(l.rgba.slice(0,3).every((channel,j)=>Math.abs(channel-s.primary[j])<=6),
      'Neon tube must resolve to the active family accent '+JSON.stringify([l.rgba,s.primary]));
  }
}
function edgeContrast(s) {
  assert.equal(s.fillRgba[3],255);assert.equal(s.titleRgba[3],255);
  const inset=s.layers.find(l=>l.inset), alpha=(inset?.rgba[3]??0)/255;
  const mixed=s.fillRgba.slice(0,3).map((byte,i)=>byte*(1-alpha)+(inset?.rgba[i]??byte)*alpha);
  const lum=channels=>channels.slice(0,3).reduce((sum,byte,i)=>{
    const x=byte/255;return sum+[.2126,.7152,.0722][i]*(x<=.04045?x/12.92:((x+.055)/1.055)**2.4);
  },0);
  const ls=[lum(mixed),lum(s.titleRgba)],r=(Math.max(...ls)+.05)/(Math.min(...ls)+.05);
  assert.ok(r>=4.5,'Neon actual opaque title contrast at maximum inner tube light: '+r.toFixed(2));return r;
}

export async function assertNeonCardTube({send,evaluate,setMedia,click,poll,settle,typeField,variantField,effectsButton}) {
  const read=()=>evaluate('('+neonSnapshot.toString()+')('+JSON.stringify(neon)+','+JSON.stringify(effectsButton)+')');
  const select=async(selector,value)=>evaluate(`(() => {
    const input=document.querySelector(${JSON.stringify(selector)}),value=${JSON.stringify(value)};
    if(!input||![...input.options].some(o=>o.value===value)) throw Error('Missing Neon gallery option '+value);
    if(input.value!==value){input.value=value;input.dispatchEvent(new Event('change',{bubbles:true}));}
  })()`);
  const choose=async(type,variant)=>{
    await select(typeField,type);await select(variantField,variant);
    await poll('Neon real gallery '+type+'/'+variant,async()=>{const s=await read();return s?.type===type&&s.variant===variant;});
    await settle();
  };
  const effects=async(value)=>{
    if((await read()).pressed!==value) await click(effectsButton);
    await poll('Neon effects '+value,async()=>(await read())?.pressed===value);await settle();
  };
  async function restoreAttrs(attrs) {
    await evaluate(`(() => {const c=document.querySelector(${JSON.stringify(neon)}),attrs=${JSON.stringify(attrs)};
      for(const [key,value] of Object.entries(attrs)){if(value===null)c.removeAttribute(key);else c.setAttribute(key,value);}
    })()`);await settle();
  }
  const getAttrs=()=>evaluate(`(() => {const c=document.querySelector(${JSON.stringify(neon)});
    return {'style':c.getAttribute('style'),'class':c.getAttribute('class')};})()`);

  // Keep the actual wrapper/filter and all ancestor/layout paint intact. Capture
  // A, the same-host shadow-only peer B, and the single restored A′; if the
  // visible environment moves or A′ does not match all sampled pixels, fail
  // with the observed evidence; only a paired far-below-viewport A extent
  // change can be projected. B/A′ remain raw-stable; no retries.
  const settledFrame=async(label)=>{
    const result=await evaluate('('+observeNeonFrame.toString()+')('+JSON.stringify(neon)+','+
      JSON.stringify(effectsButton)+',('+neonSnapshot.toString()+'),('+neonFrameContext.toString()+'),('+advanceNeonStability.toString()+'),1800)');
    assert.ok(result?.frame,'Neon '+label+' actual finite motion/layout did not settle: '+JSON.stringify(result));
    return result;
  };
  const readFrame=points=>evaluate('('+neonFrameContext.toString()+')('+JSON.stringify(neon)+','+
    JSON.stringify(effectsButton)+',('+neonSnapshot.toString()+'),'+JSON.stringify(points)+')');
  async function capture(label,points,viewport,observed=undefined) {
    const stable=observed??await settledFrame(label);
    const before=await readFrame(points);
    const {data}=await send('Page.captureScreenshot',{format:'png',fromSurface:true,captureBeyondViewport:false});
    assert.ok(data);
    const after=await readFrame(points);
    let samples;
    try {
      samples=await evaluate('('+sampleNeonScreenshot.toString()+')('+JSON.stringify(data)+','+
        JSON.stringify(points)+','+JSON.stringify(viewport)+')');
    } catch (error) {
      throw new Error('Neon '+label+' capture sampling failed: '+String(error)+'; observed state '+JSON.stringify({before,after,observed:stable.observed}));
    }
    const receipt={before,after,samples,observed:stable.observed};
    assertSettled(before,label);
    const settledPaint=paintState(stable.frame), beforePaint=paintState(before);
    assert.deepEqual(label==='A'?localVisibleBottomReceipt(settledPaint,beforePaint):beforePaint,settledPaint,
      'Neon '+label+' capture moved since the three stable RAFs: '+JSON.stringify(receipt));
    assertNeonStableCapture(label,receipt);
    return receipt;
  }
  async function pixels() {
    await evaluate('document.querySelector('+JSON.stringify(neon)+').scrollIntoView({block:"center",behavior:"instant"})');
    const observed=await settledFrame('A'),s=observed.frame.state;assert.equal(s.dpr,1);
    const [l,t,r,b]=s.box,x=(l+r)/2,y=(t+b)/2;
    const near=[ [l-4,y],[r+4,y],[x,t-4],[x,b+4] ];
    const far=[ [l-12,y],[r+12,y],[x,t-12],[x,b+12] ];
    const inner=[ [l+4,y],[r-4,y],[x,t+4],[x,b-4] ];
    const points=[...inner,...near,...far];
    assert.ok(points.every(([px,py])=>px>=2&&py>=2&&px<s.viewport[0]-2&&py<s.viewport[1]-2));
    const attrs=await getAttrs(),painted=await capture('A',points,s.viewport,observed);
    let peer;
    try {
      await evaluate(`(() => {const c=document.querySelector(${JSON.stringify(neon)});
        c.style.setProperty('--tw-shadow','0 0 #0000');})()`);
      peer=await capture('B',points,s.viewport);
    } finally {await restoreAttrs(attrs);}
    const restored=await capture("A-prime",points,s.viewport);
    const receipt={painted,peer,restored},deltas=compareNeonPaintReceipt(receipt);
    return {deltas,receipt,observed:[painted,peer,restored].map(entry=>entry.observed)};
  }
  const initial=await read();assert.ok(initial,'missing actual Neon Card');assert.equal(initial.forced,false);assert.equal(initial.reduced,false);
  const observations={},contrasts={},stability={};
  try {
    for(const type of ['default','solid','outline']) {
      await choose(type,'default');await effects('false');
      const plain=await read();nativeEdge(plain);assert.equal(plain.layers.length,0);
      await effects('true');const active=await read();assertTube(active,type);
      for(const key of ['edges','fill','ink','titleInk','backgrounds','size','role','tabIndex'])assert.deepEqual(active[key],plain[key],'Neon tube must not change native '+key);
      contrasts[type]=edgeContrast(active);
      const measured=await pixels();
      observations[type]=measured.deltas;stability[type]=measured.observed;
      assertNeonPixels(type,measured.deltas,measured.receipt);
      await effects('false');const restored=await read();nativeEdge(restored);assert.equal(restored.layers.length,0);
      for(const key of ['edges','fill','ink','titleInk','backgrounds','size'])assert.deepEqual(restored[key],plain[key],'Neon off state changed '+key);
    }

    // Test the real worst-case known opaque provider pair as well as default.
    await choose('solid','warning');await effects('true');const warning=await read();
    assertTube(warning,'solid');contrasts.warning=edgeContrast(warning);
    await choose('solid','default');
    const basis=await read(),attrs=await getAttrs();assertTube(basis,'solid');
    try {
      await evaluate('document.querySelector('+JSON.stringify(neon)+').classList.add("shadow-none")');await settle();
      const none=await read();assert.equal(none.layers.length,0,'compiled caller shadow-none must win');
      nativeEdge(none);assert.deepEqual(none.edges,basis.edges);assert.deepEqual(none.backgrounds,basis.backgrounds);
      await restoreAttrs(attrs);
      await evaluate(`(() => {const c=document.querySelector(${JSON.stringify(neon)});
        c.style.boxShadow='0 1px 2px rgb(12,34,56)';c.style.backgroundImage='linear-gradient(red,blue)';
        c.style.backgroundSize='15px 17px';c.style.backgroundPosition='2px 3px';c.style.backgroundRepeat='repeat-y';})()`);
      await settle();const caller=await read();nativeEdge(caller);
      assert.equal(caller.layers.length,1);assert.deepEqual(caller.layers[0].lengths,[0,1,2,0]);
      assert.deepEqual(caller.layers[0].rgba,[12,34,56,255]);assert.deepEqual(caller.edges,basis.edges);
      assert.match(caller.backgrounds[0],/^linear-gradient\(/);
      assert.deepEqual(caller.backgrounds.slice(1),['15px 17px','2px 3px','repeat-y']);
    } finally {await restoreAttrs(attrs);}
    assertTube(await read(),'solid');

    // An actual trusted event still reaches the caller's original content.
    const heading=neon+' h3';
    await evaluate(`(() => {const c=document.querySelector(${JSON.stringify(heading)});
      c.addEventListener('click',e=>{if(e.isTrusted&&c.contains(e.target))c.setAttribute('data-arise-neon-hit','');},{once:true});})()`);
    try {await click(heading);assert.equal(await evaluate('document.querySelector('+JSON.stringify(heading)+').hasAttribute("data-arise-neon-hit")'),true);}
    finally {await evaluate('document.querySelector('+JSON.stringify(heading)+').removeAttribute("data-arise-neon-hit")');}

    await setMedia(false,true);const reduced=await read();assert.equal(reduced.reduced,true);assertTube(reduced,'solid');
    await setMedia(true,true);const forced=await read();assert.equal(forced.forced,true);assert.equal(forced.pressed,'true');
    nativeEdge(forced);assert.equal(forced.layers.length,0,'forced-colors must opt out of the optional tube paint');
    await setMedia(false,false);assertTube(await read(),'solid');
    console.log('PASS: actual Neon Card concentrated tube, attenuated halo and native border '+JSON.stringify(observations)+
      '; opaque maximum inner-light contrast '+JSON.stringify(contrasts)+'; caller shadow/background, trusted click, static reduced motion and forced-colors opt-out'+
      '; exact stable A/B/A-prime frame receipts '+JSON.stringify(stability));
  } finally {
    try {
      await setMedia(initial.forced,initial.reduced);
      await effects(initial.pressed);await choose(initial.type,initial.variant);
    } finally {await evaluate('delete window.__ariseNeonFrameNodeIds');}
  }
  const restored=await read();assert.deepEqual([restored.type,restored.variant,restored.pressed,restored.forced,restored.reduced],
    [initial.type,initial.variant,initial.pressed,initial.forced,initial.reduced]);
}
