import assert from 'node:assert/strict';
import { outlinePoints, relativePixelContrast, assertForcedFocus } from './outline-pixel-contract.mjs';
import { localVisibleBottomReceipt } from './viewport-paint-receipt.mjs';

const tactical='[data-showcase-family="tactical-hud"] .arise-tactical-card-brackets';
const tacticalRoot='[data-showcase-family="tactical-hud"] [data-type][data-size]';
const marker='arise-tactical-paint-probe';

// Derive expected mark positions and dimensions from the design, rather than
// inspecting the CSS under test. No continuous border belongs to this family.
export function tacticalMarkProbes([l,t,r,b],withPips) {
  const w=r-l,h=b-t,armW=Math.min(15,w/4),armH=Math.min(15,h/4),pipW=Math.min(4,w/10),pipH=Math.min(4,h/10);
  assert.ok(w>=32&&h>=32,'Tactical Card too small for four independent marks');
  const probes=[];
  const point=(kind,label,x,y,ink)=>probes.push({kind,label,ink,points:outlinePoints({at:[x,y],painted:kind==='mark'})});
  const scan=(label,ink,x,y,low,high,horizontal,width)=>{
    const start=Math.floor(low)-3,end=Math.ceil(high)+3;
    probes.push({kind:'thickness',label,ink,width,points:Array.from({length:end-start+1},(_,i)=>horizontal?[start+i,Math.floor(y)]:[Math.floor(x),start+i])});
  };
  for(const [name,x,y,sx,sy] of [['tl',l,t,1,1],['tr',r,t,-1,1],['bl',l,b,1,-1],['br',r,b,-1,-1]]) {
    for(const [axis,length] of [['horizontal',armW],['vertical',armH]]) {
      const offsets=Array.from({length:Math.floor((length-1)/2)},(_,i)=>1+2*i).concat(length-.75);
      for(const offset of offsets) point('mark',name+' '+axis,x+sx*(axis==='horizontal'?offset:1),y+sy*(axis==='vertical'?offset:1),'corner');
    }
    point('mark',name+' join',x+sx,y+sy,'corner');
    point('clear',name+' open L interior',x+sx*5,y+sy*5);
    point('clear',name+' clear horizontal continuation',x+sx*(armW+3),y+sy);
    point('clear',name+' clear vertical continuation',x+sx,y+sy*(armH+3));
    scan(name+' horizontal 2px','corner',x+sx*armW/2,y,Math.min(y,y+sy*2),Math.max(y,y+sy*2),false,2);
    scan(name+' vertical 2px','corner',x,y+sy*armH/2,Math.min(x,x+sx*2),Math.max(x,x+sx*2),true,2);
  }
  for(const [name,x,y] of [['top',(l+r)/2,t+pipH/2],['right',r-pipW/2,(t+b)/2],['bottom',(l+r)/2,b-pipH/2],['left',l+pipW/2,(t+b)/2]]) {
    point(withPips?'mark':'clear',name+' midpoint',x,y,withPips?'pip':undefined);
    if(withPips) {
      scan(name+' pip width','pip',x,y,x-pipW/2,x+pipW/2,true,pipW);
      scan(name+' pip height','pip',x,y,y-pipH/2,y+pipH/2,false,pipH);
    }
    const horizontal=name==='top'||name==='bottom';
    point('clear',name+' midpoint surroundings',x+(horizontal?pipW/2+3:0),y+(horizontal?0:pipH/2+3));
  }
  assert.ok(probes.every(p=>p.points.length),'empty Tactical Card probe');
  return probes;
}

function coverage(actual,peer,ink) {
  assert.equal(ink.length,4);
  assert.ok(ink[3]>0,'Tactical mark must have positive alpha');
  // Native forced-color ink can be translucent. Project measured RGB against
  // the actual same-host quiet base, including that alpha, rather than assuming
  // an opaque black/white OS palette.
  const target=ink.slice(0,3).map((v,j)=>(v-peer[j])*ink[3]/255);
  const denominator=target.reduce((sum,v)=>sum+v*v,0);
  if(!denominator)return 0;
  return Math.max(0,Math.min(1,actual.reduce((sum,v,j)=>sum+(v-peer[j])*target[j],0)/denominator));
}

export function assertTacticalNaturalPixels(probes,on,quiet,restored,inks) {
  assert.equal(on.length,probes.length);assert.equal(quiet.length,probes.length);
  assert.deepEqual(restored,on,'Tactical restored mark pixels differ from natural paint');
  const contrast=[],thickness=[];
  for(const [i,p] of probes.entries()) {
    const a=on[i],b=quiet[i];
    assert.equal(a.length,p.points.length);assert.equal(b.length,p.points.length);
    const deltas=a.map((rgb,j)=>Math.max(...rgb.map((v,k)=>Math.abs(v-b[j][k]))));
    if(p.kind==='clear') {
      assert.ok(Math.max(...deltas)<=2,'Tactical '+p.label+' unexpected paint '+JSON.stringify({a,b}));
      continue;
    }
    const values=a.map((rgb,j)=>coverage(rgb,b[j],inks[p.ink]));
    if(p.kind==='thickness') {
      const width=values.reduce((sum,v)=>sum+v,0);thickness.push(width);
      assert.ok(Math.abs(width-p.width)<=.55,'Tactical '+p.label+' wrong physical thickness '+width+' expected '+p.width+' '+JSON.stringify({a,b,values}));
    } else {
      assert.ok(Math.max(...values)>=56/255&&Math.max(...deltas)>=12,'Tactical '+p.label+' has a paint gap '+JSON.stringify({a,b,values}));
      // Measure actual natural RGB contrast, not an extrapolated token color.
      const ratio=Math.max(...a.map((rgb,j)=>relativePixelContrast(rgb,b[j])));
      assert.ok(ratio>=3,'Tactical '+p.label+' actual visible contrast '+ratio+' below 3:1');
      contrast.push(ratio);
    }
  }
  return {minContrast:Math.min(...contrast),minThickness:Math.min(...thickness),maxThickness:Math.max(...thickness)};
}

function snapshot(selector,effectsButton) {
  const host=document.querySelector(selector),button=document.querySelector(effectsButton);
  if(!host||!button)return null;
  const layer=host.querySelector(':scope > .arise-tactical-card-markings');
  if(!layer)throw Error('Missing actual Tactical Card marks');
  const identities=window.__ariseTacticalPaintIdentities??={nodes:new WeakMap(),next:0};
  const nodeId=el=>{
    if(!el)return null;
    if(!identities.nodes.has(el))identities.nodes.set(el,++identities.next);
    return identities.nodes.get(el);
  };
  const css=el=>getComputedStyle(el),rect=el=>{const r=el.getBoundingClientRect();return [r.left,r.top,r.right,r.bottom];};
  const s=css(host),l=css(layer);
  const canvas=document.createElement('canvas');canvas.width=canvas.height=1;
  const context=canvas.getContext('2d');
  const rgba=color=>{context.clearRect(0,0,1,1);context.fillStyle=color;context.fillRect(0,0,1,1);return Array.from(context.getImageData(0,0,1,1).data);};
  const sides=['Top','Right','Bottom','Left'];
  const marks=[...layer.children].map(el=>{
    const c=css(el),corner=el.dataset.tacticalCorner,pip=el.dataset.tacticalPip;
    const paintedSide=corner?.startsWith('t')?'Top':'Bottom';
    const color=corner?c['border'+paintedSide+'Color']:c.backgroundColor;
    return {nodeId:nodeId(el),name:corner||pip,kind:corner?'corner':'pip',box:rect(el),pointer:c.pointerEvents,
      widths:sides.map(side=>c['border'+side+'Width']),styles:sides.map(side=>c['border'+side+'Style']),
      color,rgba:rgba(color),adjust:c.forcedColorAdjust,animation:c.animationName};
  });
  const ancestors=[],animations=new Set(host.getAnimations({subtree:true}));
  // Layout changes in sibling family Cards can change offscreen grid geometry.
  // Wait for their genuine finite WAAPI transitions too, never hide siblings
  // or block on unrelated ambient infinite effects.
  const grid=host.closest('[data-showcase-motion-grid]');
  for(const animation of grid?.getAnimations({subtree:true})||[])animations.add(animation);
  for(let el=host.parentElement;el;el=el.parentElement) {
    const c=css(el);
    ancestors.push({nodeId:nodeId(el),tag:el.tagName,box:rect(el),scroll:[el.scrollLeft,el.scrollTop,el.scrollWidth,el.scrollHeight],
      filter:c.filter,transform:c.transform,translate:c.translate,rotate:c.rotate,scale:c.scale,
      offsetPath:c.offsetPath,contentVisibility:c.contentVisibility,opacity:c.opacity,overflowX:c.overflowX,overflowY:c.overflowY,
      clipPath:c.clipPath,maskImage:c.maskImage,backdropFilter:c.backdropFilter,perspective:c.perspective,contain:c.contain,clip:c.clip,position:c.position,
      backgroundColor:c.backgroundColor,backgroundImage:c.backgroundImage,backgroundSize:c.backgroundSize,
      backgroundPosition:c.backgroundPosition,backgroundRepeat:c.backgroundRepeat,mixBlendMode:c.mixBlendMode,isolation:c.isolation,visibility:c.visibility,display:c.display});
    for(const animation of el.getAnimations())animations.add(animation);
  }
  const finite=[];
  for(const a of animations) {
    if(!(a.pending||(a.playState==='running'&&a.playbackRate!==0)))continue;
    const end=a.effect?.getComputedTiming()?.endTime;
    if(end!==Infinity)finite.push({name:a.transitionProperty??a.animationName??a.id,end:String(end)});
  }
  const view=window.visualViewport,active=document.activeElement;
  return {
    type:host.dataset.type,variant:host.dataset.variant,pressed:button.getAttribute('aria-pressed'),box:rect(host),
    scroll:[scrollX,scrollY,document.documentElement.scrollWidth,document.documentElement.scrollHeight],
    viewport:[innerWidth,innerHeight],dpr:devicePixelRatio,forced:matchMedia('(forced-colors: active)').matches,
    reduced:matchMedia('(prefers-reduced-motion: reduce)').matches,
    visualViewport:view?[view.offsetLeft,view.offsetTop,view.pageLeft,view.pageTop,view.width,view.height,view.scale]:null,
    focus:{active:nodeId(active),visible:!!active&&active.matches(':focus-visible'),within:host.matches(':focus-within')},
    host:{nodeId:nodeId(host),position:s.position,fill:s.backgroundColor,ink:s.color,backgrounds:[s.backgroundImage,s.backgroundSize,s.backgroundPosition,s.backgroundRepeat],
      widths:sides.map(side=>s['border'+side+'Width']),clip:s.clipPath,shadow:s.boxShadow,role:host.getAttribute('role'),tabIndex:host.getAttribute('tabindex')},
    layer:{nodeId:nodeId(layer),box:rect(layer),pointer:l.pointerEvents,visibility:l.visibility,aria:layer.getAttribute('aria-hidden')},
    content:[...host.querySelectorAll('h3,p')].map(el=>({nodeId:nodeId(el),box:rect(el),text:el.textContent})),
    marks,ancestors,motion:{finite,fonts:document.fonts.status},
  };
}
const visualKey=s=>{const {motion,...visual}=s;return JSON.stringify(visual);};
function visualState(s) {const {motion,...visual}=s;return visual;}
function withoutMarkVisibility(s) {
  const {visibility,...layer}=s.layer;
  return {...visualState(s),layer};
}

function isHaloTarget(label,state) {
  return label==='1440 outline without pips'&&state.type==='outline'&&state.variant==='default'
    &&state.pressed==='true'&&!state.forced&&!state.reduced&&state.viewport[0]===1440;
}
export function shouldDiagnoseTacticalHalo(label,state,error) {
  return isHaloTarget(label,state)&&error instanceof assert.AssertionError
    &&error.message.startsWith('Tactical tl open L interior unexpected paint ');
}
export function tacticalHaloGrid(probe,box) {
  assert.equal(probe.label,'tl open L interior');
  const point=[Math.floor(box[0]+5),Math.floor(box[1]+5)];
  assert.deepEqual(probe.points,[point],'actual failed Tactical sample coordinate');
  return {kind:'diagnostic-grid',label:'tl open L interior 5x5',points:Array.from({length:25},(_,i)=>[point[0]+i%5-2,point[1]+Math.floor(i/5)-2])};
}
export function assertTacticalFilterOnly(before,after,index,from,to) {
  assert.equal(before.ancestors[index]?.filter,from,'Tactical diagnostic actual wrapper filter before');
  assert.equal(after.ancestors[index]?.filter,to,'Tactical diagnostic actual wrapper filter after');
  const aligned=structuredClone(visualState(after));aligned.ancestors[index].filter=from;
  assert.deepEqual(aligned,visualState(before),'Tactical diagnostic must change only the verified wrapper filter');
}

export function assertTacticalCaptureState(kind,before,after,label=kind) {
  assert.ok(['A','B','A-prime'].includes(kind),'invalid Tactical capture stage');
  for(const frame of [before,after])
    assert.ok(frame.motion.fonts==='loaded'&&!frame.motion.finite.length,'Tactical '+label+' actual finite motion or fonts changed');
  const original=visualState(before),current=visualState(after);
  assert.deepEqual(kind==='A'?localVisibleBottomReceipt(original,current,'flat-scroll'):current,original,
    'Tactical '+label+' capture geometry/paint changed '+JSON.stringify({before,after}));
}

export function assertTacticalPeerState(painted,peer,restored) {
  assert.equal(painted.layer.visibility,'visible');assert.equal(peer.layer.visibility,'hidden');
  assert.equal(restored.layer.visibility,'visible');
  const a=withoutMarkVisibility(painted),b=withoutMarkVisibility(peer),aPrime=withoutMarkVisibility(restored);
  // The shared receipt is A-local only. Its copy must match every remaining
  // local field strictly; the B/A-prime contexts stay raw-identical, and the
  // original pixel oracle still requires exact A/A-prime RGB restoration.
  assert.deepEqual(localVisibleBottomReceipt(a,b,'flat-scroll'),a,'Tactical peer changed other local native/ancestor state');
  assert.deepEqual(localVisibleBottomReceipt(visualState(painted),visualState(restored),'flat-scroll'),visualState(painted),'Tactical restored local state changed');
  assert.deepEqual(aPrime,b,'Tactical raw paint-only peer and restored context differ');
}
async function observeFrame(selector,button,read,key,timeout) {
  const deadline=performance.now()+timeout;let last=null,previous='',streak=0,frames=0;
  while(performance.now()<deadline) {
    const tick=await new Promise(resolve=>{
      const id=requestAnimationFrame(()=>{clearTimeout(watchdog);resolve(true);});
      const watchdog=setTimeout(()=>{cancelAnimationFrame(id);resolve(false);},Math.max(0,deadline-performance.now()));
    });
    if(!tick)break;
    last=read(selector,button);if(!last)throw Error('Actual Tactical Card disappeared');frames++;
    const current=key(last);
    streak=last.motion.finite.length||last.motion.fonts!=='loaded'?0:current===previous?streak+1:1;
    if(streak>=3)return {frame:last,frames};
    previous=current;
  }
  return {frame:null,last,frames,streak};
}
function assertGeometry(s) {
  assert.equal(s.layer.aria,'true');assert.equal(s.layer.pointer,'none');assert.deepEqual(s.layer.box,s.box);
  assert.equal(s.host.position,'relative');assert.deepEqual(s.host.widths,['0px','0px','0px','0px']);assert.equal(s.host.clip,'none');
  assert.equal(s.host.role,null);assert.equal(s.host.tabIndex,null);
  const [l,t,r,b]=s.box,w=r-l,h=b-t,armW=Math.min(15,w/4),armH=Math.min(15,h/4),pipW=Math.min(4,w/10),pipH=Math.min(4,h/10);
  const expected={tl:[l,t,l+armW,t+armH],tr:[r-armW,t,r,t+armH],bl:[l,b-armH,l+armW,b],br:[r-armW,b-armH,r,b],
    top:[(l+r-pipW)/2,t,(l+r+pipW)/2,t+pipH],right:[r-pipW,(t+b-pipH)/2,r,(t+b+pipH)/2],
    bottom:[(l+r-pipW)/2,b-pipH,(l+r+pipW)/2,b],left:[l,(t+b-pipH)/2,l+pipW,(t+b+pipH)/2]};
  assert.deepEqual(s.marks.map(m=>m.name),s.type==='default'?['tl','tr','bl','br','top','right','bottom','left']:['tl','tr','bl','br']);
  for(const m of s.marks) {
    assert.ok(m.box.every((v,i)=>Math.abs(v-expected[m.name][i])<=.05),'Tactical '+m.name+' incorrect actual physical box '+JSON.stringify(m.box));
    assert.equal(m.pointer,'none');assert.equal(m.animation,'none');
    if(m.kind==='corner') {
      const sides=[m.name[0]==='t',m.name[1]==='r',m.name[0]==='b',m.name[1]==='l'];
      assert.deepEqual(m.widths,sides.map(v=>v?'2px':'0px'));
      assert.ok(m.styles.every((style,i)=>!sides[i]||style==='solid'));
    }
    assert.ok(s.forced?m.rgba[3]>0:m.rgba[3]===255);
  }
  assert.ok(s.content.length>=3&&s.content.every(({box})=>box[0]>=l+armW&&box[2]<=r-armW&&box[1]>=t+armH&&box[3]<=b-armH),'Tactical meaningful content overlaps marks');
}
async function screenshotPixels(png,probes,viewport) {
  const bitmap=await createImageBitmap(new Blob([Uint8Array.from(atob(png),c=>c.charCodeAt(0))],{type:'image/png'}));
  try {
    if(bitmap.width!==viewport[0]||bitmap.height!==viewport[1])throw Error('Tactical screenshot viewport mismatch');
    const canvas=document.createElement('canvas');canvas.width=bitmap.width;canvas.height=bitmap.height;
    const context=canvas.getContext('2d');context.drawImage(bitmap,0,0);
    const data=context.getImageData(0,0,bitmap.width,bitmap.height).data;
    return probes.map(p=>p.points.map(([x,y])=>{const offset=4*(y*bitmap.width+x);if(data[offset+3]!==255)throw Error('Tactical screenshot not opaque');return Array.from(data.slice(offset,offset+3));}));
  } finally {bitmap.close();}
}

export async function assertTacticalCardBrackets({send,evaluate,setMedia,click,poll,tab,viewport,typeField,variantField,effectsButton}) {
  const read=()=>evaluate('('+snapshot.toString()+')('+JSON.stringify(tactical)+','+JSON.stringify(effectsButton)+')');
  const initial=await read();assert.ok(initial);
  const scroll=()=>evaluate('document.querySelector('+JSON.stringify(tactical)+').scrollIntoView({block:"center",behavior:"instant"})');
  const observe=async label=>{
    const result=await evaluate('('+observeFrame.toString()+')('+JSON.stringify(tactical)+','+JSON.stringify(effectsButton)+',('+snapshot.toString()+'),('+visualKey.toString()+'),2000)');
    assert.ok(result?.frame,'Tactical '+label+' actual layout/paint unstable '+JSON.stringify(result));return result.frame;
  };
  async function select(selector,value){
    await evaluate(`(() => {const e=document.querySelector(${JSON.stringify(selector)}),value=${JSON.stringify(value)};
      if(!e||![...e.options].some(o=>o.value===value))throw Error('Missing Tactical gallery option '+value);
      if(e.value!==value){e.value=value;e.dispatchEvent(new Event('change',{bubbles:true}));}})()`);
  }
  async function choose(type,variant){
    await select(typeField,type);await select(variantField,variant);
    await poll('actual Tactical Card '+type+'/'+variant,async()=>{const s=await read();return s?.type===type&&s.variant===variant;});
  }
  async function effects(value){
    if((await read()).pressed!==value)await click(effectsButton);
    await poll('Tactical effects '+value,async()=>(await read())?.pressed===value);
  }
  const capture=async(kind,label,probes,state,rawOnly=false)=>{
    const observed=state??await observe(label),before=await read();
    assertTacticalCaptureState(kind,observed,before,label+' since three stable RAFs');
    if(rawOnly)assert.deepEqual(visualState(before),visualState(observed),'Tactical diagnostic raw state moved since observation');
    const {data}=await send('Page.captureScreenshot',{format:'png',fromSurface:true,captureBeyondViewport:false});assert.ok(data);
    const after=await read();
    const pixels=await evaluate('('+screenshotPixels.toString()+')('+JSON.stringify(data)+','+JSON.stringify(probes)+','+JSON.stringify(before.viewport)+')');
    assertTacticalCaptureState(kind,before,after,label);
    if(rawOnly)assert.deepEqual(visualState(after),visualState(before),'Tactical diagnostic raw capture state moved');
    return {state:before,pixels};
  };
  async function triplet(label,probes,state,rawOnly=false){
    const a=await capture('A',label+' A',probes,state,rawOnly);let b;
    try {
      await evaluate(`(() => {if(document.getElementById(${JSON.stringify(marker)}))throw Error('Tactical marker exists');
        const style=document.createElement('style');style.id=${JSON.stringify(marker)};
        style.textContent=${JSON.stringify(tactical+' > .arise-tactical-card-markings{visibility:hidden!important}')};document.head.append(style);})()`);
      b=await capture('B',label+' B',probes,undefined,rawOnly);assert.equal(b.state.layer.visibility,'hidden');
    } finally {await evaluate('document.getElementById('+JSON.stringify(marker)+')?.remove()');}
    const restored=await capture('A-prime',label+" A-prime",probes,undefined,rawOnly);
    assertTacticalPeerState(a.state,b.state,restored.state);
    if(rawOnly){
      assert.deepEqual(withoutMarkVisibility(b.state),withoutMarkVisibility(a.state),'Tactical diagnostic raw peer state drifted');
      assert.deepEqual(visualState(restored.state),visualState(a.state),'Tactical diagnostic raw restored state drifted');
    }
    assert.deepEqual(restored.pixels,a.pixels,'Tactical restored mark and diagnostic grid RGB changed');
    return {a,b,restored};
  }
  const gridReceipt=(triplet,index)=>({
    A:triplet.a.pixels[index],B:triplet.b.pixels[index],restored:triplet.restored.pixels[index],
    signedAB:triplet.a.pixels[index].map((rgb,i)=>rgb.map((v,j)=>v-triplet.b.pixels[index][i][j])),
  });
  async function diagnoseHalo(label,originalProbes,allProbes,natural,inks){
    const state=natural.restored.state,grid=allProbes.at(-1),gridIndex=allProbes.length-1;
    const failed=originalProbes.findIndex(p=>p.label==='tl open L interior');
    assert.ok(failed>=0&&grid.kind==='diagnostic-grid');
    const wrapper=await evaluate(`(() => {
      const host=document.querySelector(${JSON.stringify(tactical)}),e=host?.parentElement;
      if(!e)throw Error('Missing actual immediate Tactical gallery wrapper');
      const test=document.createElement('span');test.hidden=true;test.style.filter='drop-shadow(0px 0px 12px rgba(34, 211, 238, 0.35))';document.body.append(test);
      try{const r=e.getBoundingClientRect();return {
        tag:e.tagName,classes:[...e.classList],style:e.getAttribute('style'),inlineFilter:e.style.getPropertyValue('filter'),priority:e.style.getPropertyPriority('filter'),
        filter:getComputedStyle(e).filter,expected:getComputedStyle(test).filter,box:[r.left,r.top,r.right,r.bottom],
        nodeId:window.__ariseTacticalPaintIdentities?.nodes.get(e)
      };}finally{test.remove();}
    })()`);
    console.log('TACTICAL DIAGNOSTIC original powered outline clear-L failure '+JSON.stringify({
      label,point:originalProbes[failed].points[0],naturalPoint:gridReceipt(natural,failed),grid:grid.points,naturalGrid:gridReceipt(natural,gridIndex),
      host:state.host,hostBox:state.box,layer:state.layer,marks:state.marks,focus:state.focus,scroll:state.scroll,viewport:state.viewport,
      wrapper,ancestorFilters:state.ancestors.map(e=>({nodeId:e.nodeId,filter:e.filter,box:e.box}))
    }));
    assert.ok(wrapper.classes.includes('drop-shadow-[0_0_12px_rgba(34,211,238,0.35)]'),'Tactical actual immediate gallery wrapper does not have expected cyan drop-shadow class');
    assert.notEqual(wrapper.expected,'none');assert.equal(wrapper.filter,wrapper.expected,'Tactical actual computed wrapper filter differs from the documented cyan drop-shadow');
    assert.equal(wrapper.nodeId,state.ancestors[0].nodeId);
    assert.deepEqual(wrapper.box,state.ancestors[0].box);assert.equal(wrapper.filter,state.ancestors[0].filter);
    const setFilter=async remove=>evaluate(`(() => {
      const e=document.querySelector(${JSON.stringify(tactical)})?.parentElement,original=${JSON.stringify(wrapper)};
      if(!e||window.__ariseTacticalPaintIdentities?.nodes.get(e)!==original.nodeId)throw Error('Tactical diagnostic wrapper changed identity');
      if(${remove?'true':'false'})e.style.setProperty('filter','none','important');
      else{if(original.style===null)e.removeAttribute('style');else e.setAttribute('style',original.style);}
      return {style:e.getAttribute('style'),filter:e.style.getPropertyValue('filter'),priority:e.style.getPropertyPriority('filter')};
    })()`);
    try {
      const override=await setFilter(true);assert.equal(override.filter,'none');assert.equal(override.priority,'important');
      const filtered=await observe(label+' diagnostic wrapper filter none');assertGeometry(filtered);
      assertTacticalFilterOnly(state,filtered,0,wrapper.filter,'none');
      const noFilter=await triplet(label+' diagnostic wrapper filter none',allProbes,filtered,true);
      assertTacticalFilterOnly(state,noFilter.a.state,0,wrapper.filter,'none');
      console.log('TACTICAL DIAGNOSTIC single-filter-none paired samples '+JSON.stringify({
        point:originalProbes[failed].points[0],noFilterPoint:gridReceipt(noFilter,failed),
        grid:grid.points,noFilterGrid:gridReceipt(noFilter,gridIndex),actualFilter:noFilter.a.state.ancestors[0].filter
      }));
      // The exact original strict physical/contrast/clear assertions operate
      // on the same fixed coordinates; this is diagnostic evidence, never a
      // substitute PASS or a retry that alters the original gallery failure.
      const observed=assertTacticalNaturalPixels(originalProbes,noFilter.a.pixels.slice(0,originalProbes.length),
        noFilter.b.pixels.slice(0,originalProbes.length),noFilter.restored.pixels.slice(0,originalProbes.length),inks);
      console.log('TACTICAL DIAGNOSTIC strict physical oracle under only wrapper filter:none '+JSON.stringify(observed));
    } finally {
      const restoredStyle=await setFilter(false);
      assert.deepEqual(restoredStyle,{style:wrapper.style,filter:wrapper.inlineFilter,priority:wrapper.priority},'Tactical diagnostic did not restore owner inline filter');
      const restoredState=await observe(label+' diagnostic natural filter restored');
      assert.deepEqual(visualState(restoredState),visualState(state),'Tactical diagnostic natural filter/local context did not restore exactly');
      const restored=await capture('A-prime',label+' diagnostic restored natural A-prime',allProbes,restoredState,true);
      assert.deepEqual(restored.pixels,natural.a.pixels,'Tactical diagnostic restored natural RGB did not return exactly');
      console.log('TACTICAL DIAGNOSTIC owner filter and exact original natural RGB restored '+JSON.stringify({filter:restored.state.ancestors[0].filter,grid:restored.pixels[gridIndex]}));
    }
  }
  async function measure(label){
    await scroll();const state=await observe(label+' A');assertGeometry(state);assert.equal(state.dpr,1);
    const probes=tacticalMarkProbes(state.box,state.type==='default');
    const allProbes=isHaloTarget(label,state)?[...probes,tacticalHaloGrid(probes.find(p=>p.label==='tl open L interior'),state.box)]:probes;
    assert.ok(allProbes.every(p=>p.points.every(([x,y])=>x>=0&&y>=0&&x<state.viewport[0]&&y<state.viewport[1])),'Tactical sample outside the visible viewport');
    const natural=await triplet(label,allProbes,state);
    const inks={corner:state.marks.find(m=>m.kind==='corner').rgba,pip:state.marks.find(m=>m.kind==='pip')?.rgba};
    assert.ok(state.marks.every(m=>m.rgba.every((v,i)=>v===inks[m.kind][i])),'Tactical marks unexpectedly disagree on ink');
    if(state.forced) {
      const system=await evaluate(`(() => {const e=document.createElement('span');e.style.forcedColorAdjust='none';e.style.backgroundColor='CanvasText';e.hidden=true;document.body.append(e);
        try{const color=getComputedStyle(e).backgroundColor,canvas=document.createElement('canvas');canvas.width=canvas.height=1;
          const context=canvas.getContext('2d');context.fillStyle=color;context.fillRect(0,0,1,1);
          return {color,rgba:Array.from(context.getImageData(0,0,1,1).data)};
        }finally{e.remove();}})()`);
      assert.ok(system.rgba[3]>0,'Tactical forced CanvasText must have positive alpha');
      for(const mark of state.marks){
        assert.equal(mark.adjust,'none');assert.equal(mark.color,system.color,'Tactical mark is not native CanvasText');
        assert.deepEqual(mark.rgba,system.rgba,'Tactical forced system-color RGBA mismatch');
      }
    }
    try {
      return assertTacticalNaturalPixels(probes,natural.a.pixels.slice(0,probes.length),natural.b.pixels.slice(0,probes.length),
        natural.restored.pixels.slice(0,probes.length),inks);
    } catch(error) {
      if(shouldDiagnoseTacticalHalo(label,state,error)){
        try{await diagnoseHalo(label,probes,allProbes,natural,inks);}
        catch(diagnostic){console.log('TACTICAL DIAGNOSTIC inconclusive '+String(diagnostic));}
      }
      throw error;
    }
  }
  async function callerBackground(){
    const original=await evaluate(`(() => {const e=document.querySelector(${JSON.stringify(tactical)});return {classes:e.getAttribute('class'),style:e.getAttribute('style')};})()`);
    try {
      const baseline=await observe('caller baseline');assert.equal(baseline.host.backgrounds[0],'none');
      const utility='bg-[linear-gradient(45deg,transparent_25%,rgba(0,255,85,0.05)_50%,transparent_75%)]';
      await evaluate('document.querySelector('+JSON.stringify(tactical)+').classList.add('+JSON.stringify(utility)+')');
      const generated=await observe('ordinary actual caller utility');
      assert.match(generated.host.backgrounds[0],/^linear-gradient\(/);
      assert.deepEqual(generated.host.backgrounds.slice(1),baseline.host.backgrounds.slice(1));
      await evaluate(`(() => {const e=document.querySelector(${JSON.stringify(tactical)});e.style.backgroundImage='linear-gradient(red, blue)';})()`);
      const inline=await observe('actual partial background');
      assert.match(inline.host.backgrounds[0],/^linear-gradient\(/);assert.notEqual(inline.host.backgrounds[0],generated.host.backgrounds[0]);
      assert.deepEqual(inline.host.backgrounds.slice(1),baseline.host.backgrounds.slice(1));
      await evaluate(`(() => {const e=document.querySelector(${JSON.stringify(tactical)});e.style.backgroundSize='17px 19px';e.style.backgroundPosition='2px 3px';e.style.backgroundRepeat='repeat-x';})()`);
      const full=await observe('actual full caller background longhands');
      assert.deepEqual(full.host.backgrounds.slice(1),['17px 19px','2px 3px','repeat-x']);
      for(const s of [generated,inline,full]) {
        assert.deepEqual(s.box,baseline.box);assert.deepEqual(s.marks,baseline.marks);assert.deepEqual(s.content,baseline.content);
      }
    } finally {
      await evaluate(`(() => {const e=document.querySelector(${JSON.stringify(tactical)}),o=${JSON.stringify(original)};
        for(const [name,value] of [['class',o.classes],['style',o.style]])if(value===null)e.removeAttribute(name);else e.setAttribute(name,value);})()`);
      await observe('restored caller backgrounds');
    }
  }
  async function trustedHit(){
    const heading=tactical+' h3',s=await read(),[l,t]=s.box;
    assert.ok(await evaluate(`(() => {const e=document.querySelector(${JSON.stringify(tactical)}),hit=document.elementFromPoint(${l+1},${t+1});
      return e.contains(hit)&&!hit.closest('.arise-tactical-card-markings');})()`),'Tactical corner marking intercepted native hits');
    await evaluate(`(() => {const h=document.querySelector(${JSON.stringify(heading)});h.addEventListener('click',e=>{if(e.isTrusted&&h.contains(e.target))h.setAttribute('data-tactical-native-hit','');},{once:true});})()`);
    try{await click(heading);assert.equal(await evaluate('document.querySelector('+JSON.stringify(heading)+').hasAttribute("data-tactical-native-hit")'),true);}
    finally{await evaluate('document.querySelector('+JSON.stringify(heading)+').removeAttribute("data-tactical-native-hit")');}
  }
  async function rememberNativeNodes(){
    await evaluate(`(() => {const host=document.querySelector(${JSON.stringify(tacticalRoot)});
      if(!host||window.__ariseTacticalNativeNodes)throw Error('Invalid Tactical native identity fixture');
      window.__ariseTacticalNativeNodes=[host,...host.querySelectorAll('h3,p')];})()`);
  }
  async function assertNativeNodes(){
    const same=await evaluate(`(() => {const host=document.querySelector(${JSON.stringify(tacticalRoot)}),before=window.__ariseTacticalNativeNodes;
      if(!host||!before)return false;const after=[host,...host.querySelectorAll('h3,p')];
      return before.length===after.length&&before.every((node,i)=>node===after[i]&&node.isConnected);})()`);
    assert.equal(same,true,'actual Tactical native Card and its original content nodes must survive real type changes');
  }
  async function verifyNativeSolid(){
    await select(typeField,'solid');
    await poll('Tactical existing native solid Card',()=>evaluate(`(() => {
      const c=document.querySelector(${JSON.stringify(tacticalRoot)});if(!c||c.dataset.type!=='solid')return false;
      return getComputedStyle(c).borderTopWidth==='1px'&&!c.querySelector('.arise-tactical-card-markings')&&!c.classList.contains('arise-tactical-card-brackets');
    })()`));
    await assertNativeNodes();
  }
  const result={};let finalState;
  try {
    await viewport(1440);await setMedia(false,false);await choose('default','default');await effects('false');
    result.defaultOff=await measure('1440 default effects off');await rememberNativeNodes();await callerBackground();
    await effects('true');result.defaultOn=await measure('1440 default effects on');await trustedHit();
    await choose('outline','default');result.outline=await measure('1440 outline without pips');await assertNativeNodes();
    await verifyNativeSolid();await choose('default','default');await assertNativeNodes();
    await viewport(320);await effects('false');result.narrow=await measure('320 default');
    await setMedia(true,true);await effects('true');result.forcedDefault=await measure('320 forced default');
    await choose('outline','default');result.forcedOutline=await measure('320 forced outline');
    const originalTab=await evaluate('document.querySelector('+JSON.stringify(tactical)+').getAttribute("tabindex")');
    try {
      await evaluate(`(() => {const c=document.querySelector(${JSON.stringify(tactical)});c.tabIndex=-1;document.querySelector(${JSON.stringify(effectsButton)}).focus({preventScroll:true});})()`);
      await tab();await evaluate('document.querySelector('+JSON.stringify(tactical)+').focus({preventScroll:true})');await scroll();
      await assertForcedFocus(evaluate,{selector:tactical});
    } finally {
      await evaluate(`(() => {const c=document.querySelector(${JSON.stringify(tactical)}),value=${JSON.stringify(originalTab)};
        if(value===null)c.removeAttribute('tabindex');else c.setAttribute('tabindex',value);
        document.querySelector(${JSON.stringify(effectsButton)}).focus({preventScroll:true});})()`);
    }
    console.log('PASS: actual Tactical HUD Card 15x2 corner Ls, distinct four default / zero outline pips, natural pixels at both widths, caller backgrounds, trusted hits, native default/outline/solid/default caller node identity and forced system colors '+JSON.stringify(result));
  } finally {
    try {
      await setMedia(initial.forced,initial.reduced);await viewport(initial.viewport[0]);
      await choose(initial.type,initial.variant);await effects(initial.pressed);
      await evaluate('window.scrollTo({left:'+initial.scroll[0]+',top:'+initial.scroll[1]+',behavior:"instant"})');
      await observe('restored original gallery controls');
      finalState=await read();
    } finally {await evaluate('delete window.__ariseTacticalPaintIdentities;delete window.__ariseTacticalNativeNodes');}
  }
  const restored=finalState;
  assert.deepEqual([restored.type,restored.variant,restored.pressed,restored.forced,restored.reduced,restored.viewport],
    [initial.type,initial.variant,initial.pressed,initial.forced,initial.reduced,initial.viewport]);
}
