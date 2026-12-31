import assert from 'node:assert/strict';
import { outlinePoints, relativePixelContrast } from './outline-pixel-contract.mjs';
import { localVisibleBottomReceipt } from './viewport-paint-receipt.mjs';

const card='[data-showcase-family="data-panel"] [data-type][data-size]';
const header=card+' > .arise-data-panel-header-tab';
const marker='arise-data-header-paint-probe';

// Independent physical trapezoid, not the rendered clip path. The
// right-hand slant is bounded by 16px and one quarter of the header width.
export function dataHeaderProbes([l,t,r,b],stroke) {
  const w=r-l,h=b-t,skew=Math.min(16,w/4);
  assert.ok(w>stroke+12&&h>stroke+12&&skew>4,'Data Header too small for physical probes');
  const vertices=[[l,t],[r-skew,t],[r,b],[l,b]],probes=[];
  const edges=vertices.map((a,i)=>{const q=vertices[(i+1)%4],length=Math.hypot(q[0]-a[0],q[1]-a[1]),d=[(q[0]-a[0])/length,(q[1]-a[1])/length];return {a,length,d,inward:[-d[1],d[0]]};});
  const at=(e,offset,depth)=>e.a.map((v,j)=>v+e.d[j]*offset+e.inward[j]*depth);
  const point=(kind,edge,position)=>probes.push({kind,edge,at:position,points:outlinePoints({at:position,painted:kind==='edge'||kind==='join'})});
  for(const [i,e] of edges.entries()){
    const n=Math.ceil(e.length/(i===1?1:14)),offset=Math.min(.75,e.length/3);
    for(let j=0;j<=n;j++)point('edge',i,at(e,offset+(e.length-2*offset)*j/n,stroke/2));
    for(const depth of [-2.25,stroke+2.25])point('clear',i,at(e,e.length/2,depth));
    const prev=edges[(i+3)%4],bisector=e.inward.map((v,j)=>v+prev.inward[j]),p=bisector.reduce((sum,v,j)=>sum+v*e.inward[j],0);
    point('join',i,e.a.map((v,j)=>v+.5*stroke*bisector[j]/p));
  }
  // Unoccupied interior tab backing and its removed top-right corner, with
  // only the perimeter hidden in B. This independently witnesses the fill.
  point('fill',0,[l+4,t+3]);point('cut',1,[r-2,t+2]);
  const midX=Math.floor((l+r)/2),midY=Math.floor((t+b)/2);
  const rightX=r-skew+skew*(midY+.5-t)/h,scale=Math.hypot(1,skew/h);
  const scan=(edge,low,high,horizontal,normalization)=>{
    const start=Math.floor(low)-3,end=Math.ceil(high)+3;
    probes.push({kind:'thickness',edge,stroke,normalization,points:Array.from({length:end-start+1},(_,i)=>horizontal?[start+i,midY]:[midX,start+i])});
  };
  scan(0,t,t+stroke,false,1);scan(1,rightX-stroke*scale,rightX,true,scale);
  scan(2,b-stroke,b,false,1);scan(3,l,l+stroke,true,1);
  assert.ok(probes.every(p=>p.points.length),'empty Data Header probes');
  return {skew,vertices,probes};
}

function coverage(actual,peer,ink) {
  const target=ink.slice(0,3).map((v,j)=>(v-peer[j])*ink[3]/255),norm=target.reduce((sum,v)=>sum+v*v,0);
  if(!norm)return 0;
  return Math.max(0,Math.min(1,actual.reduce((sum,v,j)=>sum+(v-peer[j])*target[j],0)/norm));
}
const delta=(a,b)=>Math.max(...a.map((v,j)=>Math.abs(v-b[j])));

export function assertDataHeaderPixels(probes,on,quiet,restored,ink,fill,filled,forced) {
  assert.ok(ink.length===4&&ink[3]>0,'Data Header paint alpha must be positive');
  assert.equal(on.length,probes.length);assert.equal(quiet.length,probes.length);
  assert.deepEqual(restored,on,'Data Header restored RGB samples changed');
  const edgeContrast=[0,0,0,0],thickness=[];
  let backing;
  for(const [i,p] of probes.entries()){
    const a=on[i],b=quiet[i],label='Data Header '+p.kind+' edge '+p.edge;
    assert.equal(a.length,p.points.length);assert.equal(b.length,p.points.length);
    const diffs=a.map((v,j)=>delta(v,b[j]));
    if(p.kind==='clear'||p.kind==='fill'||p.kind==='cut'){
      assert.ok(Math.max(...diffs)<=2,label+' unexpected ring paint '+JSON.stringify({a,b}));
      if(p.kind==='fill'){
        backing=b[0];
        if(filled&&!forced)assert.ok(b.every(rgb=>delta(rgb,fill.slice(0,3))<=2),'Data Header actual independent fill is absent '+JSON.stringify({b,fill}));
      }
      if(p.kind==='cut'&&filled&&!forced)
        assert.ok(b.every(rgb=>delta(rgb,fill.slice(0,3))>=8),'Data Header cut corner was flooded by header fill '+JSON.stringify({b,fill}));
      continue;
    }
    const values=a.map((v,j)=>coverage(v,b[j],ink));
    if(p.kind==='thickness'){
      const measured=values.reduce((sum,v)=>sum+v,0)/p.normalization;
      assert.ok(Math.abs(measured-p.stroke)<=.55,label+' wrong true-normal ring thickness '+measured+' '+JSON.stringify({a,b,values}));
      thickness[p.edge]=measured;
    }else{
      assert.ok(Math.max(...values)>=56/255&&Math.max(...diffs)>=12,label+' has a natural ring gap '+JSON.stringify({a,b,values}));
      if(p.kind==='edge')edgeContrast[p.edge]=Math.max(edgeContrast[p.edge],...a.map((rgb,j)=>relativePixelContrast(rgb,b[j])));
    }
  }
  assert.ok(edgeContrast.every(ratio=>ratio>=3),'Data Header actual edge contrast below 3:1 '+JSON.stringify(edgeContrast));
  assert.equal(thickness.length,4);assert.ok(backing);
  return {edgeContrast,thickness,backing};
}


// Powered transparent outlines contribute their alpha silhouette to the
// gallery wrapper's cyan drop-shadow. A color-only equal-alpha capture keeps
// that silhouette and all geometry fixed, allowing independent physical
// coverage; natural A versus ring-hidden C measures actual visible contrast.
export function assertDataHeaderPoweredPixels(probes,natural,colorPeer,hidden,restored,ink,replacement){
  assert.ok(ink.length===4&&replacement.length===4&&ink[3]>0&&ink[3]===replacement[3],'Data Header powered peer must have same positive alpha');
  const target=ink.slice(0,3).map((v,j)=>(v-replacement[j])*ink[3]/255),norm=target.reduce((sum,v)=>sum+v*v,0);
  assert.ok(norm>0&&Math.max(...target.map(Math.abs))>=12,'Data Header powered peer must have distinct measured RGB');
  assert.equal(natural.length,probes.length);assert.equal(colorPeer.length,probes.length);assert.equal(hidden.length,probes.length);
  assert.deepEqual(restored,natural,'Data Header powered restored RGB samples changed');
  const edgeContrast=[0,0,0,0],thickness=[];let physicalClearMax=0,ambientClearMax=0;
  for(const [i,p] of probes.entries()){
    const a=natural[i],b=colorPeer[i],c=hidden[i],label='Data Header powered '+p.kind+' edge '+p.edge;
    assert.equal(a.length,p.points.length);assert.equal(b.length,p.points.length);assert.equal(c.length,p.points.length);
    const diffs=a.map((rgb,j)=>delta(rgb,b[j]));
    if(p.kind==='clear'||p.kind==='fill'||p.kind==='cut'){
      physicalClearMax=Math.max(physicalClearMax,...diffs);ambientClearMax=Math.max(ambientClearMax,...a.map((rgb,j)=>delta(rgb,c[j])));
      assert.ok(Math.max(...diffs)<=2,label+' unexpected physical paint '+JSON.stringify({a,b,c}));continue;
    }
    const values=a.map((rgb,j)=>Math.max(0,Math.min(1,rgb.reduce((sum,v,k)=>sum+(v-b[j][k])*target[k],0)/norm)));
    if(p.kind==='thickness'){
      const measured=values.reduce((sum,v)=>sum+v,0)/p.normalization;
      assert.ok(Math.abs(measured-p.stroke)<=.55,label+' wrong true-normal ring thickness '+measured+' '+JSON.stringify({a,b,values}));
      thickness[p.edge]=measured;
    }else{
      assert.ok(Math.max(...values)>=56/255&&Math.max(...diffs)>=12,label+' has a physical ring gap '+JSON.stringify({a,b,values}));
      if(p.kind==='edge')edgeContrast[p.edge]=Math.max(edgeContrast[p.edge],...a.map((rgb,j)=>relativePixelContrast(rgb,c[j])));
    }
  }
  assert.ok(edgeContrast.every(ratio=>ratio>=3),'Data Header powered actual edge contrast below 3:1 '+JSON.stringify(edgeContrast));
  assert.equal(thickness.length,4);
  return {edgeContrast,thickness,physicalClearMax,ambientClearMax};
}


// Diagnostic-only receipt: preserve each original sample's absolute CSS-pixel
// coordinates, signed RGB differences, and exact channel count. Repeated
// positions across different physical probes remain distinct receipts.
export function dataHeaderDiagnosticDifference(probes,from,to){
  assert.equal(from.length,probes.length);assert.equal(to.length,probes.length);
  const bucket=()=>({changedChannels:0,changedSamples:0,maxDelta:0});
  const byKind={edge:bucket(),join:bucket(),thickness:bucket(),clear:bucket(),fill:bucket(),cut:bucket(),'diagnostic-grid':bucket()};
  let changedChannels=0,changedSamples=0,maxDelta=0;const changes=[];
  for(const [i,p] of probes.entries()){
    assert.equal(from[i].length,p.points.length);assert.equal(to[i].length,p.points.length);assert.ok(byKind[p.kind]);
    for(const [j,point] of p.points.entries()){
      const a=from[i][j],b=to[i][j];assert.equal(a.length,3);assert.equal(b.length,3);
      const signed=b.map((v,k)=>v-a[k]),count=signed.filter(v=>v!==0).length,maximum=Math.max(...signed.map(Math.abs));
      if(!count)continue;
      changedChannels+=count;changedSamples++;maxDelta=Math.max(maxDelta,maximum);
      const kind=byKind[p.kind];kind.changedChannels+=count;kind.changedSamples++;kind.maxDelta=Math.max(kind.maxDelta,maximum);
      changes.push({probe:i,kind:p.kind,edge:p.edge,point,from:a,to:b,signed,maxDelta:maximum});
    }
  }
  return {changedChannels,changedSamples,maxDelta,byKind,changes};
}

export function dataHeaderDiagnosticNeighborhoods(probes,difference,viewport){
  assert.ok(difference.changes.length,'Data Header diagnostic requires an original changed sample');
  const greatest=difference.changes.reduce((best,c)=>c.maxDelta>best.maxDelta?c:best);
  const representative=kind=>difference.changes.find(c=>c.kind===kind)?.point??probes.find(p=>p.kind===kind).points[0];
  return [{label:'greatest',center:greatest.point},...['edge','clear','cut'].map(kind=>({label:kind,center:representative(kind)}))].map(({label,center})=>{
    const points=Array.from({length:25},(_,i)=>[center[0]+i%5-2,center[1]+Math.floor(i/5)-2]);
    assert.ok(points.every(([x,y])=>x>=0&&y>=0&&x<viewport[0]&&y<viewport[1]),'Data Header diagnostic neighborhood outside viewport '+label);
    return {kind:'diagnostic-grid',label,center,points};
  });
}


// Chrome's observed first visibility invalidation at the fractional 320px
// slant changes raster coverage, not native geometry. This conditioning is a
// fixed separate phase, never a retry: both images must pass the unchanged
// full physical oracle against their actual hidden peer. Only the measured
// slant and its exact shared endpoint samples may differ initially.
export function assertDataHeaderNarrowConditioning(probes,initial,hidden,firstRestored,ink,fill){
  const initialPhysical=assertDataHeaderPixels(probes,initial,hidden,initial,ink,fill,true,false);
  const firstRestoredPhysical=assertDataHeaderPixels(probes,firstRestored,hidden,firstRestored,ink,fill,true,false);
  const initialRestoration=dataHeaderDiagnosticDifference(probes,initial,firstRestored);
  const joinPoints=edge=>new Set(probes.filter(p=>p.kind==='join'&&p.edge===edge).flatMap(p=>p.points.map(point=>point.join(','))));
  const top=joinPoints(1),bottom=joinPoints(2);assert.ok(top.size&&bottom.size,'Data Header slant endpoint probes missing');
  for(const c of initialRestoration.changes){
    const point=c.point.join(','),slant=(c.kind==='edge'||c.kind==='thickness')&&c.edge===1;
    const endpoint=c.kind==='join'&&(c.edge===1||c.edge===2);
    // The actual changed bottom straight-edge point was also the exact
    // corresponding join sample. No arbitrary geometry radius or RGB limit.
    const adjacent=c.kind==='edge'&&((c.edge===0&&top.has(point))||(c.edge===2&&bottom.has(point)));
    assert.ok(slant||endpoint||adjacent,'Data Header initial restoration changed outside measured fractional slant '+JSON.stringify(c));
  }
  return {initialPhysical,firstRestoredPhysical,initialRestoration};
}

function snapshot(selector,bodySelector,effectsButton) {
  const host=document.querySelector(selector),body=document.querySelector(bodySelector),button=document.querySelector(effectsButton);
  if(!host||!body||!button)return null;
  const paint=host.querySelector(':scope > .arise-data-panel-header-tab__paint');
  if(!paint)throw Error('missing actual Data Header paint');
  const ids=window.__ariseDataHeaderPaintIdentities??={nodes:new WeakMap(),next:0};
  const nodeId=el=>{if(!el)return null;if(!ids.nodes.has(el))ids.nodes.set(el,++ids.next);return ids.nodes.get(el);};
  const rect=el=>{const r=el.getBoundingClientRect();return [r.left,r.top,r.right,r.bottom];};
  const css=el=>getComputedStyle(el),s=css(host),b=css(body),layer=css(paint);
  const canvas=document.createElement('canvas');canvas.width=canvas.height=1;const context=canvas.getContext('2d');
  const rgba=color=>{context.clearRect(0,0,1,1);context.fillStyle=color;context.fillRect(0,0,1,1);return Array.from(context.getImageData(0,0,1,1).data);};
  const pseudo=name=>{const p=getComputedStyle(paint,name);return {clip:p.clipPath,pointer:p.pointerEvents,visibility:p.visibility,content:p.content,
    color:p.backgroundColor,rgba:rgba(p.backgroundColor),adjust:p.forcedColorAdjust,opacity:p.opacity,filter:p.filter,mixBlendMode:p.mixBlendMode};};
  const ancestors=[],animations=new Set(host.getAnimations({subtree:true}));
  const grid=host.closest('[data-showcase-motion-grid]');for(const a of grid?.getAnimations({subtree:true})||[])animations.add(a);
  for(let el=host.parentElement;el;el=el.parentElement){
    const c=css(el);
    ancestors.push({nodeId:nodeId(el),tag:el.tagName,box:rect(el),scroll:[el.scrollLeft,el.scrollTop,el.scrollWidth,el.scrollHeight],
      filter:c.filter,transform:c.transform,translate:c.translate,rotate:c.rotate,scale:c.scale,offsetPath:c.offsetPath,contentVisibility:c.contentVisibility,
      opacity:c.opacity,overflowX:c.overflowX,overflowY:c.overflowY,clipPath:c.clipPath,maskImage:c.maskImage,backdropFilter:c.backdropFilter,
      perspective:c.perspective,contain:c.contain,clip:c.clip,position:c.position,backgroundColor:c.backgroundColor,backgroundImage:c.backgroundImage,
      backgroundSize:c.backgroundSize,backgroundPosition:c.backgroundPosition,backgroundRepeat:c.backgroundRepeat,mixBlendMode:c.mixBlendMode,
      isolation:c.isolation,visibility:c.visibility,display:c.display});
    for(const a of el.getAnimations())animations.add(a);
  }
  const finite=[];
  for(const a of animations){if(!(a.pending||(a.playState==='running'&&a.playbackRate!==0)))continue;const end=a.effect?.getComputedTiming()?.endTime;if(end!==Infinity)finite.push({name:a.transitionProperty??a.animationName??a.id,end:String(end)});}
  const view=window.visualViewport,active=document.activeElement;
  return {
    type:body.dataset.type,variant:body.dataset.variant,headerType:host.dataset.dataPanelHeaderType,pressed:button.getAttribute('aria-pressed'),
    forced:matchMedia('(forced-colors: active)').matches,reduced:matchMedia('(prefers-reduced-motion: reduce)').matches,
    box:rect(host),viewport:[innerWidth,innerHeight],dpr:devicePixelRatio,scroll:[scrollX,scrollY,document.documentElement.scrollWidth,document.documentElement.scrollHeight],
    visualViewport:view?[view.offsetLeft,view.offsetTop,view.pageLeft,view.pageTop,view.width,view.height,view.scale]:null,
    focus:{active:nodeId(active),visible:!!active&&active.matches(':focus-visible'),within:host.matches(':focus-within')},
    body:{nodeId:nodeId(body),box:rect(body),clip:b.clipPath,border:['Top','Right','Bottom','Left'].map(side=>[b['border'+side+'Width'],b['border'+side+'Style'],b['border'+side+'Color']]),fill:b.backgroundColor},
    host:{nodeId:nodeId(host),position:s.position,isolation:s.isolation,clip:s.clipPath,transform:s.transform,opacity:s.opacity,filter:s.filter,mixBlendMode:s.mixBlendMode,minHeight:s.minHeight,padding:s.padding,rowGap:s.rowGap,
      role:host.getAttribute('role'),tabIndex:host.getAttribute('tabindex'),border:['Top','Right','Bottom','Left'].map(side=>s['border'+side+'Width']),backgrounds:[s.backgroundImage,s.backgroundSize,s.backgroundPosition,s.backgroundRepeat],color:s.color},
    layer:{nodeId:nodeId(paint),box:rect(paint),pointer:layer.pointerEvents,display:layer.display,z:layer.zIndex,container:layer.containerType,aria:paint.getAttribute('aria-hidden'),opacity:layer.opacity,filter:layer.filter,mixBlendMode:layer.mixBlendMode},
    fill:pseudo('::before'),ring:pseudo('::after'),
    content:[...host.querySelectorAll('h3,p')].map(el=>({nodeId:nodeId(el),tag:el.tagName,box:rect(el),text:el.textContent,transform:css(el).transform,rgba:rgba(css(el).color)})),
    ancestors,motion:{finite,fonts:document.fonts.status},
  };
}
const visualKey=s=>{const {motion,...visual}=s;return JSON.stringify(visual);};
const visualState=s=>{const {motion,...other}=s;return other;};
const withoutRing=s=>{const {visibility,...ring}=s.ring;return {...visualState(s),ring};};
export function assertDataHeaderCaptureState(kind,before,after,label=kind){
  assert.ok(['A','B','A-prime'].includes(kind),'invalid Data Header capture stage');
  for(const f of [before,after])assert.ok(f.motion.fonts==='loaded'&&!f.motion.finite.length,'Data Header '+label+' finite motion or fonts changed');
  const a=visualState(before),b=visualState(after);
  assert.deepEqual(kind==='A'?localVisibleBottomReceipt(a,b,'flat-scroll'):b,a,'Data Header '+label+' geometry/paint changed '+JSON.stringify({before,after}));
}
export function assertDataHeaderPeerState(a,b,restored){
  assert.equal(a.ring.visibility,'visible');assert.equal(b.ring.visibility,'hidden');assert.equal(restored.ring.visibility,'visible');
  assert.deepEqual(localVisibleBottomReceipt(withoutRing(a),withoutRing(b),'flat-scroll'),withoutRing(a),'Data Header peer changed local state');
  assert.deepEqual(localVisibleBottomReceipt(visualState(a),visualState(restored),'flat-scroll'),visualState(a),'Data Header restored local state changed');
  assert.deepEqual(withoutRing(b),withoutRing(restored),'Data Header raw B/A-prime state changed');
}


export function assertDataHeaderNarrowRawContext(reference,natural,hidden,restored){
  for(const s of [reference,natural,hidden,restored]){
    assert.equal(s.viewport[0],320,'Data Header conditioning is only the actual 320px gallery');
    assert.ok(s.type==='default'&&s.headerType==='default'&&s.pressed==='false'&&!s.forced&&!s.reduced&&s.dpr===1,
      'Data Header conditioning requires ordinary unpowered default native paint');
    assert.ok(s.motion.fonts==='loaded'&&!s.motion.finite.length,'Data Header narrow raw context has actual finite motion or fonts');
  }
  assert.equal(reference.ring.visibility,'visible');
  for(const s of [natural,hidden,restored])assert.deepEqual(withoutRing(s),withoutRing(reference),'Data Header narrow conditioning/steady raw context changed');
  assertDataHeaderPeerState(natural,hidden,restored);
}

export function assertDataHeaderNarrowSteadyPixels(firstRestored,steady){
  assert.deepEqual(steady,firstRestored,'Data Header narrow steady A pixels changed from the first-restored raster');
}

function assertDataHeaderColorContext(a,colorPeer,restored){
  assert.equal(colorPeer.ring.visibility,'visible');
  const peer={...visualState(colorPeer),ring:{...colorPeer.ring,color:a.ring.color,rgba:a.ring.rgba}};
  const natural=visualState(a),aPrime=visualState(restored);
  assert.deepEqual(localVisibleBottomReceipt(natural,peer,'flat-scroll'),natural,'Data Header powered color peer changed local state');
  assert.deepEqual(peer,aPrime,'Data Header powered raw color peer and restored state differ');
}
export function assertDataHeaderPoweredPeerState(a,colorPeer,hidden,restored,replacement){
  assertDataHeaderPeerState(a,hidden,restored);assertDataHeaderColorContext(a,colorPeer,restored);
  assert.equal(colorPeer.ring.rgba[3],a.ring.rgba[3],'Data Header powered color peer alpha changed');
  assert.deepEqual(colorPeer.ring.rgba,replacement,'Data Header powered actual color peer RGBA differs');
}

async function observeFrame(selector,bodySelector,button,read,key,timeout) {
  const deadline=performance.now()+timeout;let last=null,previous='',streak=0,frames=0;
  while(performance.now()<deadline){
    const tick=await new Promise(resolve=>{const id=requestAnimationFrame(()=>{clearTimeout(watchdog);resolve(true);});const watchdog=setTimeout(()=>{cancelAnimationFrame(id);resolve(false);},Math.max(0,deadline-performance.now()));});
    if(!tick)break;
    last=read(selector,bodySelector,button);if(!last)throw Error('actual Data Header disappeared');frames++;
    const current=key(last);streak=last.motion.finite.length||last.motion.fonts!=='loaded'?0:current===previous?streak+1:1;
    if(streak>=3)return {frame:last,frames};previous=current;
  }
  return {frame:null,last,frames,streak};
}
function assertShape(s){
  assert.equal(s.headerType,s.type);assert.ok(['default','outline'].includes(s.type));
  assert.equal(s.body.clip,'none');assert.ok(s.body.border.every(e=>e[0]==='1px'&&e[1]==='solid'),'Data Panel body lost its native border');
  assert.equal(s.host.position,'relative');assert.equal(s.host.isolation,'isolate');assert.equal(s.host.clip,'none');assert.equal(s.host.transform,'none');
  assert.equal(s.host.minHeight,'28px');assert.equal(s.host.padding,'6px 22px 6px 10px');assert.equal(s.host.rowGap,'6px');
  assert.equal(s.host.role,null);assert.equal(s.host.tabIndex,null);assert.deepEqual(s.host.border,['0px','0px','0px','0px']);
  assert.deepEqual(s.layer.box,s.box);assert.equal(s.layer.pointer,'none');assert.equal(s.layer.aria,'true');
  assert.equal(s.layer.container,'size');assert.equal(s.layer.z,'-1');assert.notEqual(s.layer.display,'none');
  assert.equal(s.fill.pointer,'none');assert.equal(s.ring.pointer,'none');assert.match(s.ring.clip,/^polygon\(evenodd,/);assert.match(s.fill.clip,/^polygon\(/);
  const [l,t,r,b]=s.box,[bl,bt,br,bb]=s.body.box,skew=Math.min(16,(r-l)/4);
  assert.ok(l>=bl&&t>=bt&&r<=br&&b<=bb,'Data Header must not acquire external bleed');
  assert.deepEqual(s.content.map(x=>x.tag),['H3','P']);
  assert.ok(s.content.every(({box,transform})=>transform==='none'&&box[0]>=l+9.5&&box[2]<=r-skew+.5&&box[1]>=t&&box[3]<=b),'Data Header meaningful content left its safe tab strip '+JSON.stringify(s.content));
  assert.ok(s.forced?s.ring.rgba[3]>0:s.ring.rgba[3]===255);
  assert.ok(s.type==='outline'?s.fill.rgba[3]===0:s.fill.rgba[3]>0);
}
async function screenshotPixels(png,probes,viewport){
  const bitmap=await createImageBitmap(new Blob([Uint8Array.from(atob(png),c=>c.charCodeAt(0))],{type:'image/png'}));
  try{if(bitmap.width!==viewport[0]||bitmap.height!==viewport[1])throw Error('Data Header screenshot viewport mismatch');
    const canvas=document.createElement('canvas');canvas.width=bitmap.width;canvas.height=bitmap.height;const context=canvas.getContext('2d');context.drawImage(bitmap,0,0);
    const data=context.getImageData(0,0,bitmap.width,bitmap.height).data;
    return probes.map(p=>p.points.map(([x,y])=>{const offset=4*(y*bitmap.width+x);if(data[offset+3]!==255)throw Error('Data Header screenshot not opaque');return Array.from(data.slice(offset,offset+3));}));
  }finally{bitmap.close();}
}

export async function assertDataPanelHeader({send,evaluate,setMedia,click,poll,viewport,typeField,variantField,effectsButton}){
  const read=()=>evaluate('('+snapshot.toString()+')('+[header,card,effectsButton].map(x=>JSON.stringify(x)).join(',')+')');
  const initial=await read();assert.ok(initial,'missing actual compound Data Header');
  const scroll=()=>evaluate('document.querySelector('+JSON.stringify(header)+').scrollIntoView({block:"center",behavior:"instant"})');
  const observe=async label=>{
    const r=await evaluate('('+observeFrame.toString()+')('+[header,card,effectsButton].map(x=>JSON.stringify(x)).join(',')+',('+snapshot.toString()+'),('+visualKey.toString()+'),2000)');
    assert.ok(r?.frame,'Data Header '+label+' unstable actual paint '+JSON.stringify(r));return r.frame;
  };
  async function select(selector,value){
    await evaluate(`(() => {const e=document.querySelector(${JSON.stringify(selector)}),v=${JSON.stringify(value)};if(!e||![...e.options].some(o=>o.value===v))throw Error('missing Data Header control '+v);
      if(e.value!==v){e.value=v;e.dispatchEvent(new Event('change',{bubbles:true}));}})()`);
  }
  async function choose(type,variant){await select(typeField,type);await select(variantField,variant);await poll('actual Data Header '+type+'/'+variant,async()=>{const s=await read();return s?.type===type&&s.headerType===type&&s.variant===variant;});}
  async function effects(value){if((await read()).pressed!==value)await click(effectsButton);await poll('actual Data Header effects '+value,async()=>(await read())?.pressed===value);}
  async function capture(kind,label,probes,state){
    const observed=state??await observe(label),before=await read();assertDataHeaderCaptureState(kind,observed,before,label+' since stable RAFs');
    const {data}=await send('Page.captureScreenshot',{format:'png',fromSurface:true,captureBeyondViewport:false});assert.ok(data);
    const after=await read(),samples=await evaluate('('+screenshotPixels.toString()+')('+JSON.stringify(data)+','+JSON.stringify(probes)+','+JSON.stringify(before.viewport)+')');
    assertDataHeaderCaptureState(kind,before,after,label);return {state:before,samples};
  }
  async function systemPaint(keyword){
    return evaluate(`(() => {const p=document.createElement('span');p.hidden=true;p.style.forcedColorAdjust='none';p.style.backgroundColor=${JSON.stringify(keyword)};document.body.append(p);
      try{const color=getComputedStyle(p).backgroundColor,canvas=document.createElement('canvas');canvas.width=canvas.height=1;const c=canvas.getContext('2d');c.fillStyle=color;c.fillRect(0,0,1,1);return {color,rgba:Array.from(c.getImageData(0,0,1,1).data)};}
      finally{p.remove();}})()`);
  }
  function verifyProbeBounds(state,probes){
    assert.ok(probes.every(p=>p.points.every(([x,y])=>x>=0&&y>=0&&x<state.viewport[0]&&y<state.viewport[1])),'Data Header probes outside viewport');
  }
  async function verifySystemInk(state){
    if(state.forced){
      const system=await systemPaint('CanvasText');assert.equal(state.ring.adjust,'none');assert.equal(state.ring.color,system.color);assert.deepEqual(state.ring.rgba,system.rgba);
      if(state.type==='default'){const canvas=await systemPaint('Canvas');assert.equal(state.fill.color,canvas.color);assert.deepEqual(state.fill.rgba,canvas.rgba);}
    }
  }
  const ringSelector=header+' > .arise-data-panel-header-tab__paint::after';
  async function withRingPeer(declaration,body){
    await evaluate(`(() => {if(document.getElementById(${JSON.stringify(marker)}))throw Error('Data Header marker exists');const style=document.createElement('style');style.id=${JSON.stringify(marker)};
      style.textContent=${JSON.stringify(ringSelector+'{'+declaration+'}')};document.head.append(style);})()`);
    try{return await body();}
    finally{await evaluate('document.getElementById('+JSON.stringify(marker)+')?.remove()');}
  }
  async function conditionNarrowRestoration(label,probes,state){
    // Unconditionally execute this one initial visibility cycle only for the
    // measured narrow normal default path. At no point test a failure and
    // decide to capture again. The official steady A/B/A-prime follows once.
    const initial=await capture('B',label+' conditioning natural',probes,state);
    const hidden=await withRingPeer('visibility:hidden!important',()=>capture('B',label+' conditioning ring-hidden',probes));
    const firstRestored=await capture('A-prime',label+' conditioning first restored',probes);
    assertDataHeaderNarrowRawContext(state,initial.state,hidden.state,firstRestored.state);
    const receipt=assertDataHeaderNarrowConditioning(probes,initial.samples,hidden.samples,firstRestored.samples,state.ring.rgba,state.fill.rgba);
    const {changes,...initialRestoration}=receipt.initialRestoration;
    const greatest=changes.length?changes.reduce((best,c)=>c.maxDelta>best.maxDelta?c:best):null;
    const summary={initialPhysical:receipt.initialPhysical,firstRestoredPhysical:receipt.firstRestoredPhysical,initialRestoration,greatest};
    console.log('Data Header narrow deterministic initial raster conditioning (not restoration acceptance) '+JSON.stringify({label,box:state.box,phase:state.box.map(v=>v-Math.floor(v)),rawContextExact:true,...summary}));
    const steady=await observe(label+' steady natural baseline');
    assert.deepEqual(visualState(steady),visualState(firstRestored.state),'Data Header steady primary did not start in exact first-restored raw context');
    return {state:steady,reference:firstRestored.state,referenceSamples:firstRestored.samples,summary};
  }
  async function measure(label){
    await scroll();const state=await observe(label+' A');assertShape(state);assert.equal(state.dpr,1);
    const {probes}=dataHeaderProbes(state.box,1);
    verifyProbeBounds(state,probes);
    const conditioning=label==='320 default'?await conditionNarrowRestoration(label,probes,state):null;
    const a=await capture(conditioning?'B':'A',label+' A',probes,conditioning?.state??state);
    if(conditioning)assertDataHeaderNarrowSteadyPixels(conditioning.referenceSamples,a.samples);
    const b=await withRingPeer('visibility:hidden!important',()=>capture('B',label+' B',probes));
    const restored=await capture('A-prime',label+' A-prime',probes);assertDataHeaderPeerState(a.state,b.state,restored.state);
    if(conditioning)assertDataHeaderNarrowRawContext(conditioning.reference,a.state,b.state,restored.state);
    const result=assertDataHeaderPixels(probes,a.samples,b.samples,restored.samples,a.state.ring.rgba,a.state.fill.rgba,state.type==='default',state.forced);
    if(conditioning){
      const steadyRestoration=dataHeaderDiagnosticDifference(probes,a.samples,restored.samples);
      assert.equal(steadyRestoration.changedChannels,0);
      result.conditioning={...conditioning.summary,steadyRestoration,steadyRawContextExact:true,steadyMatchesFirstRestoredRGB:true};
      console.log('Data Header narrow steady actual exact restoration receipt '+JSON.stringify({label,steadyRestoration,rawContextExact:true,steadyMatchesFirstRestoredRGB:true,physical:{edgeContrast:result.edgeContrast,thickness:result.thickness,backing:result.backing}}));
    }
    await verifySystemInk(state);
    if(state.type==='default'&&!state.forced){
      assert.equal(state.fill.rgba[3],255);
      const effective=rgba=>rgba.slice(0,3).map((v,i)=>Math.round(v*rgba[3]/255+result.backing[i]*(1-rgba[3]/255)));
      result.textContrast=state.content.map(c=>relativePixelContrast(effective(c.rgba),result.backing));
      assert.ok(result.textContrast.every(r=>r>=4.5),'Data Header actual title/description contrast below 4.5:1 '+JSON.stringify(result.textContrast));
    }
    return result;
  }
  async function verifyPoweredContext(state){
    const wrapper=await evaluate(`(() => {const body=document.querySelector(${JSON.stringify(card)}),e=body?.parentElement;if(!e)throw Error('missing powered Data gallery wrapper');
      const p=document.createElement('span');p.hidden=true;p.style.filter='drop-shadow(0px 0px 12px rgba(34,211,238,0.35))';document.body.append(p);
      try{const r=e.getBoundingClientRect();return {classes:[...e.classList],filter:getComputedStyle(e).filter,expected:getComputedStyle(p).filter,
        box:[r.left,r.top,r.right,r.bottom],nodeId:window.__ariseDataHeaderPaintIdentities?.nodes.get(e)};}finally{p.remove();}})()`);
    assert.ok(wrapper.classes.includes('drop-shadow-[0_0_12px_rgba(34,211,238,0.35)]'),'Data Header powered wrapper missing original gallery glow');
    assert.equal(state.ancestors[0].nodeId,state.body.nodeId);assert.deepEqual(state.ancestors[0].box,state.body.box);
    const owner=state.ancestors[1];assert.equal(wrapper.nodeId,owner.nodeId);assert.deepEqual(wrapper.box,owner.box);assert.equal(wrapper.filter,owner.filter);
    if(!state.forced)assert.notEqual(wrapper.expected,'none');
    assert.ok(wrapper.filter===wrapper.expected||(state.forced&&wrapper.filter==='none'),'Data Header actual powered wrapper filter not verified cyan drop-shadow');
    assert.ok([state.host,state.layer,state.fill,state.ring,state.ancestors[0],...state.ancestors.slice(2)].every(el=>el.opacity==='1'&&el.filter==='none'&&el.mixBlendMode==='normal'),
      'Data Header powered alpha-preserving witness has unexpected other opacity/filter/blend context');
    assert.equal(owner.opacity,'1');assert.equal(owner.mixBlendMode,'normal');
    return wrapper.filter;
  }
  async function colorReplacement(ink){
    const rgb=[[255,0,255],[0,255,0],[255,255,255],[0,0,0]].sort((a,b)=>b.reduce((n,v,j)=>n+(v-ink[j])**2,0)-a.reduce((n,v,j)=>n+(v-ink[j])**2,0))[0];
    return systemPaint('rgba('+rgb.join(',')+','+ink[3]/255+')');
  }
  function forcedVisibleOnly(probes,a,hidden,restored,reason,filter){
    assertDataHeaderPeerState(a.state,hidden.state,restored.state);assert.deepEqual(restored.samples,a.samples,'Data Header forced powered natural RGB did not restore');
    const edgeContrast=[0,0,0,0];let ambientClearMax=0;
    for(const [i,p] of probes.entries()){
      const actual=a.samples[i],quiet=hidden.samples[i];assert.equal(actual.length,p.points.length);assert.equal(quiet.length,p.points.length);
      const diffs=actual.map((rgb,j)=>delta(rgb,quiet[j]));
      if(p.kind==='clear'||p.kind==='fill'||p.kind==='cut'){ambientClearMax=Math.max(ambientClearMax,...diffs);continue;}
      if(p.kind==='thickness')continue;
      assert.ok(Math.max(...diffs)>=12,'Data Header forced powered natural ring ink not visible '+p.kind+' '+p.edge);
      if(p.kind==='edge')edgeContrast[p.edge]=Math.max(edgeContrast[p.edge],...actual.map((rgb,j)=>relativePixelContrast(rgb,quiet[j])));
    }
    assert.ok(edgeContrast.every(r=>r>=3),'Data Header forced powered actual edge contrast below 3:1 '+JSON.stringify(edgeContrast));
    const i=probes.findIndex(p=>p.kind==='cut');
    return {mode:'forced-powered-visible-only',reason,filter,edgeContrast,ambientClearMax,
      cut:{point:probes[i].points[0],natural:a.samples[i][0],ringHidden:hidden.samples[i][0],restored:restored.samples[i][0]}};
  }
  async function measurePoweredOutline(label){
    await scroll();const state=await observe(label+' A');assertShape(state);assert.equal(state.type,'outline');assert.equal(state.pressed,'true');assert.equal(state.dpr,1);
    await verifySystemInk(state);const filter=await verifyPoweredContext(state),ink=state.ring.rgba;
    const {probes}=dataHeaderProbes(state.box,1);verifyProbeBounds(state,probes);
    const a=await capture('A',label+' A natural',probes,state);
    const replacement=await colorReplacement(ink),eligible=replacement.rgba[3]===ink[3]&&Math.max(...replacement.rgba.slice(0,3).map((v,j)=>Math.abs(v-ink[j])*ink[3]/255))>=12;
    if(!eligible&&!state.forced)throw Error('Data Header ordinary powered peer lacks verified equal-alpha distinct RGB '+JSON.stringify({ink,replacement}));
    let colorPeer;
    if(eligible)colorPeer=await withRingPeer('background-color:'+replacement.color+'!important',()=>capture('B',label+' B color-only',probes));
    const actualEligible=!!colorPeer&&colorPeer.state.ring.rgba.every((v,j)=>v===replacement.rgba[j]);
    if(!actualEligible&&!state.forced)throw Error('Data Header ordinary powered actual ring refused equal-alpha peer');
    const hidden=await withRingPeer('visibility:hidden!important',()=>capture('B',label+' C ring-hidden',probes));
    const restored=await capture('A-prime',label+' A-prime',probes);
    if(!actualEligible){
      // If the UA genuinely disallows a measured equal-alpha replacement,
      // the separate forced-off strict physical witness remains mandatory.
      if(colorPeer)assertDataHeaderColorContext(a.state,colorPeer.state,restored.state);
      return forcedVisibleOnly(probes,a,hidden,restored,{independent:replacement,actual:colorPeer?.state.ring.rgba??null},filter);
    }
    assertDataHeaderPoweredPeerState(a.state,colorPeer.state,hidden.state,restored.state,replacement.rgba);
    const result=assertDataHeaderPoweredPixels(probes,a.samples,colorPeer.samples,hidden.samples,restored.samples,ink,replacement.rgba);
    const i=probes.findIndex(p=>p.kind==='cut');
    console.log('Data Header powered outline actual equal-alpha receipt '+JSON.stringify({label,filter,ink,replacement:replacement.rgba,
      point:probes[i].points[0],natural:a.samples[i][0],colorPeer:colorPeer.samples[i][0],ringHidden:hidden.samples[i][0],restored:restored.samples[i][0],result}));
    return {...result,filter,mode:'equal-alpha-physical-and-natural-contrast'};
  }
  async function rememberNodes(){await evaluate(`(() => {const b=document.querySelector(${JSON.stringify(card)}),h=b.querySelector('h3').parentElement;
    if(window.__ariseDataHeaderNodes)throw Error('Data Header identity marker exists');window.__ariseDataHeaderNodes=[b,h,...h.querySelectorAll('h3,p')];})()`);}
  async function assertNodes(){
    assert.equal(await evaluate(`(() => {const b=document.querySelector(${JSON.stringify(card)}),h=b.querySelector('h3').parentElement,actual=[b,h,...h.querySelectorAll('h3,p')],expected=window.__ariseDataHeaderNodes;
      return expected?.length===actual.length&&expected.every((e,i)=>e===actual[i]&&e.isConnected);})()`),true,'Data Panel compound native header/caller content remounted');
  }
  async function trustedHit(){
    const h=header+' h3';
    await evaluate(`(() => {const e=document.querySelector(${JSON.stringify(h)});e.addEventListener('click',ev=>{if(ev.isTrusted&&e.contains(ev.target))e.setAttribute('data-data-header-hit','');},{once:true});})()`);
    try{await click(h);assert.equal(await evaluate('document.querySelector('+JSON.stringify(h)+').hasAttribute("data-data-header-hit")'),true);}
    finally{await evaluate('document.querySelector('+JSON.stringify(h)+').removeAttribute("data-data-header-hit")');}
  }
  const observations={};let finalState;
  try{
    await viewport(1440);await setMedia(false,false);await choose('default','default');await effects('false');
    observations.defaultOff=await measure('1440 default');await rememberNodes();await trustedHit();
    await effects('true');observations.defaultOn=await measure('1440 default effects on');
    await effects('false');await choose('outline','default');observations.outline=await measure('1440 outline effects off');await assertNodes();
    const quietOutline=await observe('quiet outline structural reference');
    await effects('true');await scroll();const poweredOutline=await observe('powered outline structural reference');assertShape(poweredOutline);
    for(const key of ['clip','color','rgba']) {
      assert.deepEqual(poweredOutline.ring[key],quietOutline.ring[key],'Data Header effects changed its physical ring '+key);
      assert.deepEqual(poweredOutline.fill[key],quietOutline.fill[key],'Data Header effects changed its physical fill '+key);
    }
    observations.outlinePowered=await measurePoweredOutline('1440 outline effects on');await assertNodes();
    await select(typeField,'solid');
    await poll('actual native solid Data Header',()=>evaluate(`(() => {const b=document.querySelector(${JSON.stringify(card)}),h=b?.querySelector('h3')?.parentElement;return b?.dataset.type==='solid'&&h&&!h.querySelector('.arise-data-panel-header-tab__paint')&&!h.classList.contains('arise-data-panel-header-tab')&&getComputedStyle(b).borderTopWidth==='1px';})()`));
    await assertNodes();await choose('default','default');await assertNodes();
    await viewport(320);await effects('false');observations.narrow=await measure('320 default');
    await setMedia(true,true);await effects('true');observations.forced=await measure('320 forced default');
    await effects('false');await choose('outline','default');observations.forcedOutline=await measure('320 forced outline effects off');
    await effects('true');observations.forcedOutlinePowered=await measurePoweredOutline('320 forced outline effects on');
    console.log('PASS: actual Data Panel compound Header trapezoid tab, natural continuous ring and separate fill, native body/child identity, real focus-safe content hits and forced system colors '+JSON.stringify(observations));
  }finally{
    try{
      await setMedia(initial.forced,initial.reduced);await viewport(initial.viewport[0]);await choose(initial.type,initial.variant);await effects(initial.pressed);
      await evaluate('window.scrollTo({left:'+initial.scroll[0]+',top:'+initial.scroll[1]+',behavior:"instant"})');
      await observe('restored Data Header gallery controls');finalState=await read();
    }finally{await evaluate('delete window.__ariseDataHeaderPaintIdentities;delete window.__ariseDataHeaderNodes');}
  }
  assert.deepEqual([finalState.type,finalState.variant,finalState.pressed,finalState.forced,finalState.reduced,finalState.viewport],
    [initial.type,initial.variant,initial.pressed,initial.forced,initial.reduced,initial.viewport]);
}
