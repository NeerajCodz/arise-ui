import assert from 'node:assert/strict';
import {outlinePoints} from './outline-pixel-contract.mjs';

// Independent Energy Shield design geometry: pointed top/bottom, 5% inset on
// the left/right verticals. Never derive acceptance vertices from the CSS.
const outerDesign=(w,h)=>[[.05*w,.25*h],[.5*w,0],[.95*w,.25*h],[.95*w,.75*h],[.5*w,h],[.05*w,.75*h],[.05*w,.25*h]];
const innerDesign=(w,h,s)=>[[.05*w+s,.25*h+s/2],[.05*w+s,.75*h-s/2],[.5*w,h-s],
  [.95*w-s,.75*h-s/2],[.95*w-s,.25*h+s/2],[.5*w,s],[.05*w+s,.25*h+s/2]];

function splitOutside(value,separator){
  let depth=0,start=0;
  const out=[],commas=separator.test(',');
  const append=part=>{
    const token=part.trim();
    if(commas)assert.ok(token,'empty Energy Shield CSS geometry argument '+value);
    if(token)out.push(token);
  };
  for(let i=0;i<value.length;i++){
    if(value[i]==='(')depth++;
    if(value[i]===')')assert.ok(--depth>=0,'unbalanced Energy Shield CSS geometry '+value);
    if(!depth&&separator.test(value[i])){
      append(value.slice(start,i));
      start=i+1;
    }
  }
  assert.equal(depth,0,'unbalanced Energy Shield CSS geometry '+value);
  append(value.slice(start));
  return out;
}
function length(value,axis){
  // This is the narrow CSSOM grammar used by the stock pointed frame:
  // px/%/number atoms, grouping and math functions, binary +/- and *.
  // Resolve percentages against this coordinate's axis, retaining the
  // number/length distinction so only scalar multiplication is admitted.
  let at=0;
  const space=c=>c!==undefined&&/\s/.test(c);
  const whitespace=()=>{while(space(value[at]))at++;};
  const take=token=>{whitespace();if(value[at]!==token)return false;at++;return true;};
  const need=token=>assert.ok(take(token),'expected '+token+' in Energy Shield CSS geometry '+value);
  const sameType=(a,b)=>assert.equal(a.dimension,b.dimension,'incompatible Energy Shield CSS geometry units '+value);
  const result=(n,dimension)=>{
    assert.ok(Number.isFinite(n),'nonfinite Energy Shield CSS geometry '+value);
    return {n,dimension};
  };
  function atom(){
    whitespace();
    if(take('(')){const inside=sum();need(')');return inside;}
    const call=/^(calc|min|max|clamp)\(/.exec(value.slice(at));
    if(call){
      at+=call[0].length;
      const first=sum();
      if(call[1]==='calc'){need(')');return first;}
      const args=[first];
      while(take(',')){const next=sum();sameType(first,next);args.push(next);}
      need(')');
      const numbers=args.map(arg=>arg.n);
      if(call[1]==='clamp'){
        assert.equal(args.length,3,'expected three Energy Shield clamp arguments '+value);
        return result(Math.max(numbers[0],Math.min(numbers[1],numbers[2])),first.dimension);
      }
      return result(call[1]==='min'?Math.min(...numbers):Math.max(...numbers),first.dimension);
    }
    const token=/^([+-]?(?:\d+(?:\.\d+)?|\.\d+))(px|%)?/.exec(value.slice(at));
    assert.ok(token,'unexpected real Energy Shield CSS geometry '+value.slice(at));
    at+=token[0].length;
    return result(Number(token[1])*(token[2]==='%'?axis/100:1),Boolean(token[2]));
  }
  function product(){
    let left=atom();
    for(;;){
      const before=at;
      if(!take('*')){at=before;return left;}
      const right=atom();
      assert.ok(!(left.dimension&&right.dimension),'Energy Shield CSS geometry product must have a scalar '+value);
      left=result(left.n*right.n,left.dimension||right.dimension);
    }
  }
  function sum(){
    let left=product();
    for(;;){
      const before=at;
      whitespace();const op=value[at];
      if(op!=='+'&&op!=='-')return left;
      assert.ok(at>before&&space(value[at+1]),'Energy Shield CSS geometry sums require operator spacing '+value);
      at++;
      const right=product();sameType(left,right);
      left=result(op==='+'?left.n+right.n:left.n-right.n,left.dimension);
    }
  }
  const parsed=sum();whitespace();
  assert.equal(at,value.length,'unexpected suffix in Energy Shield CSS geometry '+value);
  assert.ok(parsed.dimension||parsed.n===0,'expected an Energy Shield CSS length or zero '+value);
  return parsed.n;
}
function polygon(css,w,h,ring=false){
  assert.match(css,/^polygon\([\s\S]*\)$/,'expected real native polygon, not a square frame');
  const rows=splitOutside(css.slice(8,-1),/,/);
  if(ring)assert.equal(rows.shift(),'evenodd','real native hollow pseudo perimeter');
  return rows.map(row=>{
    const p=splitOutside(row,/\s/);assert.equal(p.length,2,'actual native vector pair '+row);
    return [length(p[0],w),length(p[1],h)];
  });
}
function assertVertices(actual,expected,label){
  assert.equal(actual.length,expected.length,label+' vertex count');
  for(let i=0;i<expected.length;i++)for(let axis=0;axis<2;axis++)
    assert.ok(Math.abs(actual[i][axis]-expected[i][axis])<=.08,label+' point '+i+' '+JSON.stringify({actual,expected}));
}

export function assertEnergyShieldControlShape(control,forced){
  assert.equal(control.visualType,'default','original public native Energy Shield Button type');
  assert.deepEqual(control.utilities,[true,true,true,true,true],'original native Energy Shield pointed frame and utilities');
  assert.ok(control.width>16&&control.height>16,'actual native button geometry');
  const stroke=control.focusVisible?3:1;
  assert.equal(control.ringWidth,stroke+'px','actual native Energy Shield rest/focus stroke');
  assertVertices(polygon(control.clipPath,control.width,control.height),outerDesign(control.width,control.height),'actual Energy Shield pointed host');
  assertVertices(polygon(control.ring,control.width,control.height,true),
    outerDesign(control.width,control.height).concat(innerDesign(control.width,control.height,stroke)),
    'actual Energy Shield independent closed outer/inner ring');
  assert.ok(control.ringAlpha>0&&control.ringAlpha<=255&&control.ringPaint!=='transparent','actual native ring has visible paint');
  if(forced)assert.equal(control.ringPaint,control.systemPaint,'real forced-color CanvasText/GrayText/Highlight ring');
}

export function assertEnergyShieldCarouselShape(row,packed=false){
  assert.deepEqual([row.clipPath,row.corner,row.overflow],['none','16px',['hidden','hidden']],
    'original rectangular Energy Shield viewport with inert corner token');
  assert.ok(row.energyEffects==='true'||row.energyEffects==='false','actual Energy Shield Effects state');
  assert.equal(row.energyThemedControls?.length,2,'both original Energy Shield native controls');
  for(const control of row.energyThemedControls){
    assertEnergyShieldControlShape(control,row.forced);
    if(row.energyEffects==='false')assert.equal(control.filter,'none','actual Energy Shield glow off');
    else if(!row.forced){
      assert.match(control.filter,/drop-shadow\(/,'original Energy Shield optional plasma glow on');
      assert.match(control.filter,/(?:^|\s)4px(?:\s|\)|$)/,'actual settled original native 4px plasma glow');
    }
  }
  if(packed)assert.equal(row.energyCallerTrack,true,'original native outer ref and separate inner caller attributes/class/style');
}

// Derive physical probes from independent six-point geometry and sample each
// visible edge through its length, not only the apex or rectangular sides.
export function energyShieldRingProbes(box,stroke){
  const {left,top,width:w,height:h}=box;
  const vertices=outerDesign(w,h).map(([x,y])=>[left+x,top+y]);
  const probes=[];
  for(let i=0;i<6;i++){
    const a=vertices[i],b=vertices[i+1],n=Math.hypot(b[0]-a[0],b[1]-a[1]);
    const dir=[(b[0]-a[0])/n,(b[1]-a[1])/n],inward=[-dir[1],dir[0]];
    const at=(fraction,depth)=>a.map((x,k)=>x+dir[k]*n*fraction+inward[k]*depth);
    const steps=Math.max(2,Math.ceil(n-2));
    for(let k=0;k<=steps;k++){
      const f=(1+(n-2)*k/steps)/n;
      probes.push({edge:i,painted:true,points:outlinePoints({at:at(f,stroke*.45),painted:true})});
    }
    for(const depth of [-2.25,stroke+2.25])
      probes.push({edge:i,painted:false,points:outlinePoints({at:at(.5,depth),painted:false})});
  }
  assert.ok(probes.every(p=>p.points.length),'actual independent Energy Shield pixel positions');
  return probes;
}
export function assertEnergyShieldRingPixels(probes,paint,quiet,restored,ink){
  assert.equal(ink.length,4);assert.ok(ink[3]>0);
  assert.equal(paint.length,probes.length);assert.equal(quiet.length,probes.length);
  assert.deepEqual(restored,paint,'actual Energy Shield natural ring restores pixel-for-pixel');
  const seen=new Set();
  for(const [i,probe] of probes.entries()){
    const row=paint[i],peer=quiet[i];assert.equal(row.length,probe.points.length);assert.equal(peer.length,probe.points.length);
    const deltas=row.map((p,j)=>Math.max(...p.map((n,k)=>Math.abs(n-peer[j][k]))));
    if(!probe.painted){
      assert.ok(Math.max(...deltas)<=3,'Energy Shield unexpected paint outside ring at edge '+probe.edge);
      continue;
    }
    const coverage=row.map((p,j)=>{
      const delta=ink.slice(0,3).map((n,k)=>(n-peer[j][k])*ink[3]/255);
      const norm=delta.reduce((sum,n)=>sum+n*n,0);
      if(!norm)return 0;
      return p.reduce((sum,n,k)=>sum+(n-peer[j][k])*delta[k],0)/norm;
    });
    assert.ok(coverage.some((v,k)=>v>=.20&&deltas[k]>=12),'Energy Shield natural perimeter gap at edge '+probe.edge+' '+JSON.stringify({probe,row,peer,ink,coverage}));
    seen.add(probe.edge);
  }
  assert.deepEqual([...seen].sort((a,b)=>a-b),[0,1,2,3,4,5],'actual all six independent points of the native Energy Shield silhouette');
}

function frameSnapshot(selector,scroll){
  const el=document.querySelector(selector);
  if(!el)throw Error('Missing actual Energy Shield Carousel Button '+selector);
  if(scroll)el.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'});
  const {left,top,width,height}=el.getBoundingClientRect(),style=getComputedStyle(el),pseudo=getComputedStyle(el,'::before');
  const canvas=document.createElement('canvas');canvas.width=canvas.height=1;const context=canvas.getContext('2d');
  const rgba=value=>{context.clearRect(0,0,1,1);context.fillStyle=value;context.fillRect(0,0,1,1);return Array.from(context.getImageData(0,0,1,1).data);};
  const forced=matchMedia('(forced-colors: active)').matches,focus=el===document.activeElement&&el.matches(':focus-visible');
  const system=document.createElement('span');
  system.style.cssText='position:absolute;visibility:hidden;forced-color-adjust:none';
  system.style.color=focus?'Highlight':el.disabled?'GrayText':'CanvasText';
  el.ownerDocument.body.append(system);const systemPaint=getComputedStyle(system).color;system.remove();
  const ink=rgba(pseudo.backgroundColor);
  return {box:{left,top,width,height},viewport:[innerWidth,innerHeight],dpr:devicePixelRatio,ink,forced,focus,
    control:{width,height,visualType:el.getAttribute('data-type'),
      utilities:['arise-energy-button','cyber-shape-frame','cyber-shape-hex-pointed','font-bold','rounded'].map(c=>el.classList.contains(c)),
      clipPath:style.clipPath,ring:pseudo.clipPath,ringWidth:style.getPropertyValue('--_cyber-render-width').trim(),
      ringPaint:pseudo.backgroundColor,ringAlpha:ink[3],focusVisible:focus,
      systemPaint,filter:style.filter}};
}
async function screenshotSamples(png,probes,viewport){
  const image=await createImageBitmap(new Blob([Uint8Array.from(atob(png),c=>c.charCodeAt(0))],{type:'image/png'}));
  try{
    if(image.width!==viewport[0]||image.height!==viewport[1])throw Error('Unexpected Energy Shield screenshot size');
    const all=probes.flatMap(p=>p.points),left=Math.min(...all.map(p=>p[0])),top=Math.min(...all.map(p=>p[1]));
    const width=1+Math.max(...all.map(p=>p[0]))-left,height=1+Math.max(...all.map(p=>p[1]))-top;
    const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;const context=canvas.getContext('2d');
    context.drawImage(image,-left,-top);const data=context.getImageData(0,0,width,height).data;
    return probes.map(p=>p.points.map(([x,y])=>Array.from(data.slice(4*((y-top)*width+x-left),4*((y-top)*width+x-left)+3))));
  }finally{image.close();}
}

function energyShieldFailureLayout(selector,points){
  const host=document.querySelector(selector);
  if(!host)return {missing:true};
  const label=el=>[el.tagName,el.id||null,el.getAttribute('data-showcase-family'),el.getAttribute('data-arise-energy-carousel-nav')];
  const ancestors=[];
  for(let node=host;node&&ancestors.length<12;node=node.parentElement){
    const style=getComputedStyle(node),{left,top,right,bottom}=node.getBoundingClientRect();
    ancestors.push({node:label(node),bounds:[left,top,right,bottom],overflow:[style.overflowX,style.overflowY],
      clip:style.clipPath,contain:style.contain,opacity:style.opacity,position:style.position,z:style.zIndex,
      transform:style.transform,translate:style.translate,border:[style.borderTopWidth,style.borderLeftWidth]});
  }
  const pseudo=getComputedStyle(host,'::before');
  const box=host.getBoundingClientRect(),x=box.left+box.width/2,y=box.top+box.height/2;
  return {scroll:[scrollX,scrollY],viewport:[innerWidth,innerHeight,devicePixelRatio],ancestors,
    pseudo:{box:[pseudo.left,pseudo.top,pseudo.width,pseudo.height],paint:pseudo.backgroundColor,
      opacity:pseudo.opacity,filter:pseudo.filter,transition:[pseudo.transitionProperty,pseudo.transitionDuration]},
    hits:[...points.map(([x,y])=>[x+.5,y+.5]),[x,y]].map(([x,y])=>{
      const hits=document.elementsFromPoint(x,y);
      return {x,y,host:hits.includes(host),stack:hits.slice(0,5).map(label)};
    })};
}

function energyShieldPaintTiming(selector){
  const host=document.querySelector(selector);
  if(!host)throw Error('Energy Shield paint timing host disappeared');
  const style=getComputedStyle(host),pseudo=getComputedStyle(host,'::before');
  return {scroll:[scrollX,scrollY],fill:style.backgroundColor,ink:pseudo.backgroundColor,opacity:[style.opacity,pseudo.opacity],
    animations:host.getAnimations({subtree:true}).slice(0,6).map(a=>[a.playState,a.pending,
      a.transitionProperty??a.animationName??null,a.effect?.pseudoElement??null])};
}

function setEnergyShieldSameInkProbe(selector,marker){
  const host=document.querySelector(selector);
  if(!host||host.hasAttribute(marker)||document.getElementById(marker))throw Error('Energy Shield same-ink marker collision');
  const style=document.createElement('style');style.id=marker;
  style.textContent='['+marker+']::before { background-color: var(--_cyber-render-color) !important; }';
  host.setAttribute(marker,'');
  try { document.head.append(style); }
  catch(error) { host.removeAttribute(marker);throw error; }
}

function clearEnergyShieldSameInkProbe(selector,marker){
  document.getElementById(marker)?.remove();
  document.querySelector(selector)?.removeAttribute(marker);
}

// Keep this separate from transparent hide: this changes visibility only,
// not the computed ink, stacking geometry, or native focus of the ring.
function energyShieldVisibilityAction(selector,key,action){
  const host=document.querySelector(selector),entry=window[key];
  if(action==='start'){
    if(!host||!host.isConnected||key in window||host.hasAttribute(key)||document.getElementById(key))
      throw Error('Energy Shield visibility probe collision or missing host');
    const initial=getComputedStyle(host,'::before').visibility;
    window[key]={host,style:null};
    return initial;
  }
  if(action==='finish'){
    if(entry){entry.style?.remove();entry.host.removeAttribute(key);delete window[key];}
    return;
  }
  if(!entry||entry.host!==host||!host.isConnected)throw Error('Energy Shield visibility probe native host changed');
  if(action==='hide'||action==='hide-transparent'){
    const style=document.createElement('style');style.id=key;
    style.textContent='['+key+']::before { '+(action==='hide'?'visibility: hidden':'background-color: transparent')+' !important; }';
    entry.style=style;host.setAttribute(key,'');document.head.append(style);
  }
  if(action==='show'){entry.style?.remove();entry.style=null;host.removeAttribute(key);}
  return getComputedStyle(host,'::before').visibility;
}

// Diagnostic-only first paint cycle in a newly mounted document. The caller
// must stop this replay at the same narrow case without applying another mask.
function energyShieldFreshHost(selector){
  const button=document.querySelector(selector);
  if(!(button instanceof HTMLButtonElement)||!button.isConnected)throw Error('fresh Energy Shield native button missing');
  const style=getComputedStyle(button),active=document.activeElement;
  const own=button.closest('[data-arise-energy-carousel-root]');
  if(!own)throw Error('fresh Energy Shield native Carousel missing');
  const bounds=el=>{const r=el.getBoundingClientRect();return [r.left,r.top,r.right,r.bottom];};
  return {origin:performance.timeOrigin,href:location.href,
    viewport:[innerWidth,innerHeight,devicePixelRatio],scroll:[scrollX,scrollY],
    button:[button.tagName,button.type,button.getAttribute('role'),button.getAttribute('aria-label'),
      button.disabled,button.matches(':focus-visible'),button===active,button.getAttribute('data-arise-energy-carousel-nav'),
      button.getAttribute('data-type'),button.textContent.trim()],
    owner:[own.tagName,own.getAttribute('role'),own.getAttribute('aria-roledescription'),bounds(own)],
    active:active&&[active.tagName,active.id||null,own.contains(active)],
    preferences:[matchMedia('(forced-colors: active)').matches,matchMedia('(prefers-reduced-motion: reduce)').matches],
    background:style.backgroundColor,page:[document.documentElement.scrollWidth,document.documentElement.scrollHeight]};
}

// Match the original strict probe's finite, native-host animation wait. Do not
// silence animation or relax the fresh replay's still-running/pending guard.
async function waitEnergyShieldFreshNativeAnimations(selector){
  const node=document.querySelector(selector);
  if(!node)throw Error('Energy Shield button disappeared');
  const finite=node.getAnimations().filter(a=>a.playState==='running'&&Number.isFinite(a.effect?.getComputedTiming().endTime)&&a.effect.getComputedTiming().endTime<=1000);
  await Promise.allSettled(finite.map(a=>a.finished));
}

// Controlled failure-only experiment: identical scoped rule insertion for
// both arms. Only the pseudo's outer contour changes; the native pointed
// host still clips its descendants and owns all pointer/input semantics.
function energyShieldOuterClipAction(selector,key,action,mode,positionExperiment=false){
  const host=document.querySelector(selector),entry=window[key];
  const snapshot=()=>{
    const {left,top,right,bottom}=host.getBoundingClientRect();
    const hit=(x,y)=>host.contains(document.elementFromPoint(x,y));
    return {tag:host.tagName,type:host.type,role:host.getAttribute('role'),label:host.getAttribute('aria-label'),
      name:host.name,value:host.value,disabled:host.disabled,tabIndex:host.tabIndex,
      form:host.form&&[host.form.tagName,host.form.id],
      labels:[...host.labels??[]].map(label=>[label.id,label.htmlFor]),
      pseudoPointer:getComputedStyle(host,'::before').pointerEvents,
      hit:[hit((left+right)/2,(top+bottom)/2),hit(left+.5,top+.5),hit(right-.5,top+.5),
        hit(right-.5,bottom-.5),hit(left+.5,bottom-.5)]};
  };
  const positionSnapshot=()=>{
    const css=getComputedStyle(host),parent=host.offsetParent;
    if(!parent)throw Error('Energy Shield installed position experiment has no offset parent');
    const bounds=node=>{const {left,top,right,bottom}=node.getBoundingClientRect();return [left,top,right,bottom];};
    return {bounds:bounds(host),parent:[parent.tagName,parent.id,bounds(parent)],
      position:css.position,top:css.top,translate:css.translate,transform:css.transform,
      stockUtilities:['top-1/2','-translate-y-1/2'].map(token=>host.classList.contains(token))};
  };
  if(action==='start'){
    if(!(host instanceof HTMLButtonElement)||!host.isConnected||key in window||host.hasAttribute(key)||document.getElementById(key))
      throw Error('Energy Shield outer clip experiment collision or missing native host');
    if(!['control','treatment'].includes(mode))throw Error('Unknown Energy Shield outer clip experiment arm');
    const before=snapshot(),style=document.createElement('style');
    style.id=key;
    const outer=mode==='control'?'var(--_cyber-ring-outer)':'0 0, 100% 0, 100% 100%, 0 100%, 0 0';
    style.textContent='['+key+']::before { clip-path: polygon(evenodd, '+outer+', var(--_cyber-ring-inner)) !important; }';
    const position=positionExperiment?positionSnapshot():null;
    if(positionExperiment){
      const height=position.bounds[3]-position.bounds[1];
      if(position.position!=='absolute'||position.translate!=='0px -50%'||position.transform!=='none'||
        !position.stockUtilities.every(Boolean)||!/^\d+(?:\.\d+)?px$/.test(position.top)||!Number.isFinite(height)||height<=0)
        throw Error('Energy Shield installed experiment requires the actual stock top-half percent translate');
      // Equivalent used position: translateY(-50%) resolves against the
      // measured own height. Matched control repeats the existing utilities,
      // while treatment moves that same offset into top. Native layout is
      // independently re-read and must stay pixel-coordinate exact.
      const top=mode==='control'?'50%':'calc(50% - '+height/2+'px)';
      const translate=mode==='control'?'0px -50%':'none';
      style.textContent+=' ['+key+'] { top: '+top+' !important; translate: '+translate+' !important; }';
    }
    window[key]={host,style,mode,positionExperiment,parent:positionExperiment?host.offsetParent:null};host.setAttribute(key,'');
    try {document.head.append(style);}
    catch(error){style.remove();host.removeAttribute(key);delete window[key];throw error;}
    return positionExperiment?{native:before,position}:before;
  }
  if(action==='finish'){
    if(entry){entry.style.remove();entry.host.removeAttribute(key);delete window[key];}
    return;
  }
  if(!entry||entry.host!==host||!host.isConnected||entry.mode!==mode||entry.positionExperiment!==positionExperiment||
    positionExperiment&&entry.parent!==host.offsetParent||!host.hasAttribute(key)||document.getElementById(key)!==entry.style)
    throw Error('Energy Shield outer clip experiment native owner changed');
  return positionExperiment?{native:snapshot(),position:positionSnapshot()}:snapshot();
}

// Independent post-insertion used-position receipt. Scope stays native and
// exact; a browser rounding/containing-block difference is inconclusive.
function assertEnergyShieldEquivalentPosition(before,after,mode){
  assert.deepEqual([before.position,before.translate,before.transform,before.stockUtilities],
    ['absolute','0px -50%','none',[true,true]],'actual stock installed positioning');
  const px=value=>{
    assert.match(value,/^-?\d+(?:\.\d+)?px$/,'actual used top coordinate in pixels');
    return Number.parseFloat(value);
  };
  const height=before.bounds[3]-before.bounds[1];
  assert.ok(Number.isFinite(height)&&height>0,'measured native own height');
  const {top,translate,...others}=after,{top:oldTop,translate:oldTranslate,...oldOthers}=before;
  assert.deepEqual(others,oldOthers,'equivalent position keeps exact native bbox, containing block and transform');
  assert.equal(px(top),px(oldTop)-(mode==='treatment'?height/2:0),'actual used layout offset equals measured own half-height');
  assert.equal(translate,mode==='treatment'?'none':oldTranslate,'only matched percent translation is removed');
}

function assertEnergyShieldOuterClipTreatment(stock,current,mode){
  // The stock geometry remains checked by the original oracle. The
  // alternative has its own independently derived, exact visible geometry.
  assertEnergyShieldControlShape(stock,false);
  if(mode==='control'){
    assert.deepEqual(current,stock,'matched outer clip control keeps the original computed frame');
    return;
  }
  const {width:w,height:h}=stock;
  const {ring,...other}=current,{ring:stockRing,...stockOther}=stock;
  assert.deepEqual(other,stockOther,'only the outer pseudo clipping contour may change');
  const original=polygon(stockRing,w,h,true),candidate=polygon(ring,w,h,true);
  assertVertices(candidate.slice(0,5),[[0,0],[w,0],[w,h],[0,h],[0,0]],'diagnostic rectangular pseudo outer contour');
  assert.equal(candidate.length,5+original.length-7,'diagnostic outer plus original inner vertex count');
  assert.deepEqual(candidate.slice(5),original.slice(7),'exact original resolved inner contour');
  assertVertices(candidate.slice(5),innerDesign(w,h,1),'independent unchanged diagnostic inner contour');
}

export async function captureEnergyShieldFreshCycle({send,evaluate,settle,selector,focused,method,previousOrigin,outerClip,positionExperiment=false,check=()=>{},
  reportFailure=line=>process.stderr.write(line+'\n')}){
  assert.ok(['transparent','visibility'].includes(method),'known comparison mask');
  if(outerClip)assert.ok(method==='transparent'&&['control','treatment'].includes(outerClip),'only transparent outer clip experiment arms');
  if(positionExperiment)assert.ok(outerClip&&method==='transparent','installed position experiment requires the matched transparent arm');
  const call=(fn,...args)=>evaluate('('+fn.toString()+')('+args.map(arg=>JSON.stringify(arg)).join(',')+')');
  const readHost=()=>call(energyShieldFreshHost,selector);
  const readState=scroll=>call(frameSnapshot,selector,scroll);
  const readTiming=()=>call(energyShieldPaintTiming,selector);
  const marker='data-arise-energy-carousel-fresh-probe';
  const mask=action=>call(energyShieldVisibilityAction,selector,marker,action);
  const outer=action=>call(energyShieldOuterClipAction,selector,marker+'-outer',action,outerClip,...(positionExperiment?[true]:[]));
  const capture=async(probes,viewport)=>{
    check();
    const {data}=await send('Page.captureScreenshot',{format:'png',fromSurface:true,captureBeyondViewport:false});
    assert.ok(data,'actual fresh browser screenshot');
    return call(screenshotSamples,data,probes,viewport);
  };

  check();await readState(true);
  await send('Input.dispatchMouseEvent',{type:'mouseMoved',x:0,y:0});
  check();await call(waitEnergyShieldFreshNativeAnimations,selector);check();
  await settle();
  let start=await readState(false);const host=await readHost(),timing=await readTiming();
  assert.ok(Number.isFinite(host.origin)&&Number.isFinite(previousOrigin)&&host.origin!==previousOrigin,
    'comparison requires a newly mounted document');
  try {
    assert.deepEqual([start.viewport[0],start.dpr,start.focus,focused,start.forced,host.preferences,
      timing.animations.some(([state,pending])=>state==='running'||pending),start.control.filter],
      [320,1,false,false,false,[false,false],false,'none'],'same settled narrow ordinary native case');
  } catch(error) {
    if(error instanceof assert.AssertionError&&error.code==='ERR_ASSERTION'&&error.operator==='deepStrictEqual'){
      try {
        reportFailure('Energy Shield fresh narrow precondition witness: '+JSON.stringify({method,selector,
          fields:['width','dpr','focus','focused','forced','preferences','runningOrPending','filter'],
          actual:error.actual,expected:error.expected,
          running:timing.animations.some(([state])=>state==='running'),
          pending:timing.animations.some(([,pending])=>pending),animations:timing.animations}));
      } catch { /* never replace the fresh precondition failure */ }
    }
    throw error;
  }
  assertEnergyShieldControlShape(start.control,false);
  const probes=energyShieldRingProbes(start.box,1);
  assert.ok(probes.every(p=>p.points.every(([x,y])=>x>=0&&y>=0&&x<start.viewport[0]&&y<start.viewport[1])),
    'fresh native samples are inside the viewport');

  let owned=false,outerOwned=false,outerReceipt;
  try {
    if(outerClip){
      check();const original=start,initial=await outer('start');outerOwned=true;
      const native=positionExperiment?initial.native:initial;
      await settle();check();
      const treated=await readState(false);
      const {control:treatedControl,...treatedState}=treated,{control:originalControl,...originalState}=original;
      assert.deepEqual(treatedState,originalState,'outer clip experiment keeps actual host state and ink');
      assertEnergyShieldOuterClipTreatment(originalControl,treatedControl,outerClip);
      assert.deepEqual(await readHost(),host,'outer clip experiment keeps actual document and native owner');
      assert.deepEqual(await readTiming(),timing,'outer clip experiment keeps actual timing and fill');
      const inspected=await outer('inspect');
      assert.deepEqual(positionExperiment?inspected.native:inspected,native,'outer clip experiment keeps native hit and input semantics');
      if(positionExperiment)assertEnergyShieldEquivalentPosition(initial.position,inspected.position,outerClip);
      assert.deepEqual([native.tag,native.pseudoPointer,native.hit],['BUTTON','none',[true,false,false,false,false]],
        'actual native pointed host still owns input only inside the shape');
      start=treated;outerReceipt={mode:outerClip,originalRing:originalControl.ring,native,
        ...(positionExperiment?{position:{before:initial.position,after:inspected.position}}:{})};
    }
    const visibility=await mask('start');owned=true;
    assert.equal(visibility,'visible','fresh first frame has its actual stock pseudo');
    const stable=async masked=>{
      check();
      const transparent=masked&&method==='transparent',hidden=masked&&method==='visibility';
      assert.equal(await mask('inspect'),hidden?'hidden':'visible','fresh mask affects only its intended pseudo property');
      const layout=await readState(false),now=await readTiming();
      if(transparent){
        assert.equal(layout.ink[3],0,'transparent comparator actually suppresses pseudo ink');
        assert.equal(layout.control.ringAlpha,0);
        assert.notEqual(now.ink,timing.ink);
        layout.ink=start.ink;
        layout.control.ringAlpha=start.control.ringAlpha;
        layout.control.ringPaint=start.control.ringPaint;
        now.ink=timing.ink;
      }
      assert.deepEqual(layout,start,'fresh mask preserves native focus, contour and frame geometry');
      assert.deepEqual(await readHost(),host,'same mounted document, native button and roles');
      assert.deepEqual(now,timing,'only the selected pseudo paint property is masked');
      if(outerReceipt)assert.deepEqual(await outer('inspect'),positionExperiment?
        {native:outerReceipt.native,position:outerReceipt.position.after}:outerReceipt.native,
        'outer clip experiment stays on the same native hit/role and exact used position');
    };
    await stable(false);
    const natural=await capture(probes,start.viewport);await stable(false);
    const beforeMask=await capture(probes,start.viewport);await stable(false);
    assert.deepEqual(beforeMask,natural,'fresh untouched first paint is stable before masking');
    await mask(method==='transparent'?'hide-transparent':'hide');await settle();await stable(true);
    const quiet=await capture(probes,start.viewport);await stable(true);
    await mask('show');await settle();await stable(false);
    const restored=await capture(probes,start.viewport);await stable(false);
    let oracleError=null;
    try {assertEnergyShieldRingPixels(probes,natural,quiet,restored,start.ink);}
    catch(error){oracleError=String(error.message).split('\n',1)[0].slice(0,240);}
    return {method,previousOrigin,host,start,timing,probes,natural,quiet,restored,oracleError,...(outerReceipt?{outerClip:outerReceipt}:{})};
  }finally{try {if(owned)await mask('finish');} finally {if(outerOwned)await outer('finish');}}
}

// Failure evidence only. Do not use these per-image contour results to
// accept a restoration: the original strict oracle still requires A' === A.
function energyShieldPixelDrift(probes,before,after,quiet){
  const entries=new Map();
  let samples=0;
  for(const [i,probe] of probes.entries()){
    for(const [j,point] of probe.points.entries()){
      const a=before[i][j],b=after[i][j],key=point.join(',');
      const delta=a.map((n,c)=>b[c]-n),maxDelta=Math.max(...delta.map(Math.abs));
      let row=entries.get(key);
      if(!row){row={point,edges:[],guard:false,before:a,after:b,delta,maxDelta,...(quiet?{quiet:quiet[i][j]}:{})};entries.set(key,row);}
      if(!row.edges.includes(probe.edge))row.edges.push(probe.edge);
      row.guard||=!probe.painted;
      if(maxDelta>row.maxDelta)Object.assign(row,{before:a,after:b,delta,maxDelta,...(quiet?{quiet:quiet[i][j]}:{})});
      samples++;
    }
  }
  const differences=[...entries.values()].filter(row=>row.maxDelta>0);
  const guards=differences.filter(row=>row.guard);
  return {samples,uniquePoints:entries.size,differing:differences.length,differingGuard:guards.length,
    maxDelta:Math.max(0,...differences.map(row=>row.maxDelta)),maxGuardDelta:Math.max(0,...guards.map(row=>row.maxDelta)),
    firstDifferences:differences.slice(0,8),
    firstGuardDifferences:guards.slice(0,4)};
}

function energyShieldRestorationEvidence(probes,paint,quiet,restored,ink){
  // The same measured quiet pixels are used for both real images. Reuse
  // the exact unchanged physical oracle with its equality precondition held
  // reflexively only for this report, never for the actual acceptance path.
  const contour=image=>{
    try {assertEnergyShieldRingPixels(probes,image,quiet,image,ink);return {pass:true,error:null};}
    catch(error){return {pass:false,error:String(error.message).split('\n',1)[0].slice(0,240)};}
  };
  return {contour:{initial:contour(paint),restored:contour(restored)},
    drift:energyShieldPixelDrift(probes,paint,restored,quiet)};
}

// Keep cross-document geometry comparison exact. Report the first bounded
// differing leaf fields, not full document snapshots or cross-box pixels.
function energyShieldGeometryDifferences(transparent,visibility){
  let count=0;
  const firstDifferences=[],same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
  const small=value=>value===undefined?'[missing]':value!==null&&typeof value==='object'?
    JSON.stringify(value).slice(0,160):value;
  const add=(path,a,b)=>{
    count++;
    if(firstDifferences.length<8)firstDifferences.push({path,transparent:small(a),visibility:small(b)});
  };
  const walk=(path,a,b)=>{
    if(same(a,b))return;
    if(Array.isArray(a)&&Array.isArray(b)){
      if(a.length!==b.length)add(path+'.length',a.length,b.length);
      for(let i=0;i<Math.min(a.length,b.length);i++)walk(path+'.'+i,a[i],b[i]);
    }else if(a!==null&&b!==null&&typeof a==='object'&&typeof b==='object'&&!Array.isArray(a)&&!Array.isArray(b)){
      const ka=Object.keys(a),kb=Object.keys(b);
      if(!same(ka,kb)&&ka.length===kb.length&&ka.every(k=>kb.includes(k)))add(path+'.keys',ka,kb);
      for(const key of new Set([...ka,...kb]))walk(path+'.'+key,a[key],b[key]);
    }else add(path,a,b);
  };
  for(const key of Object.keys(transparent))walk(key,transparent[key],visibility[key]);
  return {count,firstDifferences};
}

export function describeEnergyShieldFreshPair(transparent,visibility){
  const same=(left,right)=>JSON.stringify(left)===JSON.stringify(right);
  assert.deepEqual([transparent.method,visibility.method],['transparent','visibility']);
  const {origin:transparentOrigin,...transparentHost}=transparent.host;
  const {origin:visibilityOrigin,...visibilityHost}=visibility.host;
  assert.notEqual(transparentOrigin,visibilityOrigin,'fresh masks require distinct mounted documents');
  assert.equal(visibility.previousOrigin,transparentOrigin,'visibility document follows the completed transparent control');
  const geometry=same(transparent.start,visibility.start)&&same(transparent.probes,visibility.probes)&&
    same(transparentHost,visibilityHost)&&same(transparent.timing,visibility.timing);
  const naturalMatches=geometry&&same(transparent.natural,visibility.natural);
  const describeMask=cycle=>({exactRestore:same(cycle.natural,cycle.restored),oracleError:cycle.oracleError,
    settled:{box:cycle.start.box,viewport:cycle.start.viewport,dpr:cycle.start.dpr,focus:cycle.start.focus,
      forced:cycle.start.forced,preferences:cycle.host.preferences,timing:cycle.timing},
    restorationEvidence:energyShieldRestorationEvidence(cycle.probes,cycle.natural,cycle.quiet,cycle.restored,cycle.start.ink)});
  const masks={transparent:describeMask(transparent),visibility:describeMask(visibility)};
  if(!naturalMatches){
    const difference=geometry?{naturalDifferences:energyShieldPixelDrift(transparent.probes,transparent.natural,visibility.natural)}:
      {geometryDifferences:energyShieldGeometryDifferences(
        {start:transparent.start,probes:transparent.probes,host:transparentHost,timing:transparent.timing},
        {start:visibility.start,probes:visibility.probes,host:visibilityHost,timing:visibility.timing})};
    return {compared:false,geometry,naturalMatches,masks,...difference};
  }

  const differing=new Map();
  for(const [i,probe] of transparent.probes.entries())for(const [j,point] of probe.points.entries()){
    const t=transparent.quiet[i][j],v=visibility.quiet[i][j];
    if(same(t,v))continue;
    const key=point.join(',');
    if(!differing.has(key))differing.set(key,{point,edge:probe.edge,guard:!probe.painted,natural:transparent.natural[i][j],
      transparent:t,visibility:v,maxDelta:Math.max(...t.map((n,c)=>Math.abs(n-v[c])))});
    else if(!probe.painted)differing.get(key).guard=true;
  }
  const rows=[...differing.values()],guards=rows.filter(x=>x.guard);
  return {compared:true,geometry,naturalMatches,quietMatches:rows.length===0,quietGuardMatches:guards.length===0,
    differingQuiet:rows.length,differingGuard:guards.length,maxQuietDelta:Math.max(0,...rows.map(x=>x.maxDelta)),
    firstQuietDifferences:rows.slice(0,8),firstGuardDifferences:guards.slice(0,4),masks};
}

// Never use a treatment to accept the original browser gate. Classify only
// geometry-matched, same-mask cycles with a reproducing matched control.
export function describeEnergyShieldOuterClipExperiment(control,visibility,treatment,installedPositionExperiment=false){
  const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
  assert.deepEqual([control.method,visibility.method,treatment.method],['transparent','visibility','transparent']);
  assert.deepEqual([control.outerClip?.mode,treatment.outerClip?.mode],['control','treatment']);
  assert.ok(!visibility.outerClip,'untouched independent visibility control');
  assert.equal(treatment.previousOrigin,visibility.host.origin,'treatment follows existing independent controls');
  assert.equal(new Set([control.host.origin,visibility.host.origin,treatment.host.origin]).size,3,'three distinct native documents');
  const pair=describeEnergyShieldFreshPair(control,visibility);
  const host=cycle=>{const {origin,...other}=cycle.host;return other;};
  const state=cycle=>{const {control,...other}=cycle.start;const {ring,...geometry}=control;
    return {...other,control:geometry};};
  const geometry=same(state(control),state(treatment))&&same(host(control),host(treatment))&&
    same(control.probes,treatment.probes)&&same(control.timing,treatment.timing)&&
    same(control.outerClip.native,treatment.outerClip.native)&&
    control.outerClip.originalRing===treatment.outerClip.originalRing;
  const installedPosition=installedPositionExperiment||!!(control.outerClip.position||treatment.outerClip.position);
  let structure=false;
  if(geometry)try {
    assert.equal(control.start.control.ring,control.outerClip.originalRing,'matched control retains original computed ring');
    assertEnergyShieldOuterClipTreatment(control.start.control,treatment.start.control,'treatment');
    assert.deepEqual([control.outerClip.native.tag,control.outerClip.native.pseudoPointer,control.outerClip.native.hit],
      ['BUTTON','none',[true,false,false,false,false]],'actual native host hit/clip');
    if(installedPosition){
      const c=control.outerClip.position,t=treatment.outerClip.position;
      assert.ok(c&&t,'both installed arms must report actual positioning');
      assert.deepEqual(c.before,t.before,'matched control and treatment share actual stock position');
      assertEnergyShieldEquivalentPosition(c.before,c.after,'control');
      assertEnergyShieldEquivalentPosition(t.before,t.after,'treatment');
    }
    structure=true;
  }catch { /* a changed geometric treatment is inconclusive */ }
  const quiet=geometry&&same(control.quiet,treatment.quiet);
  const full=cycle=>({exactRestore:same(cycle.natural,cycle.restored),oracleError:cycle.oracleError,
    ...energyShieldRestorationEvidence(cycle.probes,cycle.natural,cycle.quiet,cycle.restored,cycle.start.ink)});
  const arms={control:full(control),visibility:full(visibility),treatment:full(treatment)};
  const continuous=arm=>arm.contour.initial.pass&&arm.contour.restored.pass;
  const strictFailure=arm=>!arm.exactRestore&&arm.oracleError==='actual Energy Shield natural ring restores pixel-for-pixel';
  const reproduces=pair.compared&&pair.quietMatches&&strictFailure(arms.control)&&strictFailure(arms.visibility)&&
    continuous(arms.control)&&continuous(arms.visibility);
  let verdict='inconclusive';
  if(reproduces&&geometry&&structure&&quiet&&continuous(arms.treatment)){
    if(arms.treatment.exactRestore&&arms.treatment.oracleError===null)
      verdict=installedPosition?'combined-outer-and-stock-offset-supported':'redundant-outer-clip-supported';
    else if(strictFailure(arms.treatment))
      verdict=installedPosition?'combined-outer-and-stock-offset-not-sufficient':'redundant-outer-clip-not-necessary';
  }
  const narrow=arm=>({exactRestore:arm.exactRestore,oracleError:arm.oracleError,contour:arm.contour,
    drift:{differing:arm.drift.differing,differingGuard:arm.drift.differingGuard,maxDelta:arm.drift.maxDelta}});
  return {verdict,geometry,structure,quiet,reproduces,originalReleaseAccepted:false,
    ...(installedPosition?{installedPosition:{control:control.outerClip.position??null,treatment:treatment.outerClip.position??null},
      // Never compare RGB coordinates across mismatched native geometry.
      quietEvidence:geometry?energyShieldPixelDrift(control.probes,control.quiet,treatment.quiet):null}:{}),
    control:narrow(arms.control),visibility:narrow(arms.visibility),treatment:narrow(arms.treatment)};
}

export async function assertEnergyShieldPointedOutline({send,evaluate,settle,selector,focused,
  reportFailure=line=>process.stderr.write(line+'\n'),diagnoseNarrowRestoration=false,diagnoseVisibilityRestoration=false}){
  const call=(fn,...args)=>evaluate('('+fn.toString()+')('+args.map(arg=>JSON.stringify(arg)).join(',')+')');
  const marker='data-arise-energy-carousel-paint-probe';
  const snap=scroll=>call(frameSnapshot,selector,scroll);
  const capture=async(probes,viewport)=>{
    const {data}=await send('Page.captureScreenshot',{format:'png',fromSurface:true,captureBeyondViewport:false});assert.ok(data);
    return call(screenshotSamples,data,probes,viewport);
  };
  await snap(true);
  // Remove pointer hover without touching native keyboard focus or selection.
  await send('Input.dispatchMouseEvent',{type:'mouseMoved',x:0,y:0});
  await call(async selector=>{
    const node=document.querySelector(selector);
    if(!node)throw Error('Energy Shield button disappeared');
    const finite=node.getAnimations().filter(a=>a.playState==='running'&&Number.isFinite(a.effect?.getComputedTiming().endTime)&&a.effect.getComputedTiming().endTime<=1000);
    await Promise.allSettled(finite.map(a=>a.finished));
  },selector);
  await settle();
  const before=await snap(false);assert.equal(before.dpr,1);assert.equal(before.focus,focused);
  assert.equal(before.control.filter,'none','natural Energy Shield physical ring probe uses original Effects-off surface');
  assertEnergyShieldControlShape(before.control,before.forced);
  const probes=energyShieldRingProbes(before.box,focused?3:1);
  assert.ok(probes.every(p=>p.points.every(([x,y])=>x>=0&&y>=0&&x<before.viewport[0]&&y<before.viewport[1])),
    'Energy Shield actual six-edge samples must all be visible '+JSON.stringify(before.box));
  const traceNarrow=diagnoseNarrowRestoration&&before.viewport[0]===320&&!before.forced&&!focused;
  const paintTiming=()=>call(energyShieldPaintTiming,selector);
  const a=await capture(probes,before.viewport);
  let unmodifiedPeer;
  if(traceNarrow)try {
    unmodifiedPeer={pixels:await capture(probes,before.viewport),timing:await paintTiming()};
  }catch(trace){unmodifiedPeer={unavailable:String(trace).slice(0,160)};}
  let quiet;
  try{
    await call((selector,marker)=>{
      const el=document.querySelector(selector);if(!el)throw Error('Energy Shield frame disappeared');
      el.setAttribute(marker,'');const style=document.createElement('style');style.id=marker;
      style.textContent='['+marker+']::before { background-color: transparent !important; }';
      document.head.append(style);
    },selector,marker);
    await settle();const peer=await snap(false);
    assert.equal(peer.ink[3],0);assert.deepEqual(peer.box,before.box);assert.equal(peer.focus,before.focus);
    assert.equal(peer.control.clipPath,before.control.clipPath);assert.equal(peer.control.ring,before.control.ring);
    quiet=await capture(probes,before.viewport);
  }finally{
    await call((selector,marker)=>{document.getElementById(marker)?.remove();document.querySelector(selector)?.removeAttribute(marker);},selector,marker);
  }
  await settle();const after=await snap(false);assert.deepEqual(after,before,'natural Energy Shield native host/paint restored');
  const restored=await capture(probes,before.viewport);
  try {
    assertEnergyShieldRingPixels(probes,a,quiet,restored,before.ink);
  } catch(error) {
    let witness;
    try {
      // A second unmodified frame distinguishes post-restoration drift from
      // a stable mismatch. Never use this frame to accept or retry the oracle.
      await settle();
      const repeat=await capture(probes,before.viewport);
      const same=(left,right)=>JSON.stringify(left)===JSON.stringify(right);
      const differing=probes.findIndex((_,i)=>!same(a[i],restored[i]));
      const match=/perimeter gap at edge \d+ (\{.*\})$/.exec(error.message);
      const failed=match?JSON.parse(match[1]).probe:null;
      const index=failed?probes.findIndex(probe=>same(probe,failed)):differing;
      const probe=probes[index];
      const layout=await call(energyShieldFailureLayout,selector,probe?.points??[]);
      let raster;
      if(traceNarrow&&differing>=0){
        raster={beforeRepeat:unmodifiedPeer&&{timing:unmodifiedPeer.timing,
          unchangedFromA:unmodifiedPeer.pixels&&same(unmodifiedPeer.pixels,a),
          matchesRestored:unmodifiedPeer.pixels&&same(unmodifiedPeer.pixels,restored),
          row:unmodifiedPeer.pixels?.[index],unavailable:unmodifiedPeer.unavailable}};
        try {
          const sameInkMarker=marker+'-same-ink';
          const paintState=await paintTiming();
          let during,withoutOverride;
          let applied=false;
          try {
            await call(setEnergyShieldSameInkProbe,selector,sameInkMarker);applied=true;
            await settle();
            assert.deepEqual(await snap(false),after,'same-ink probe must not alter the original native surface');
            assert.deepEqual(await paintTiming(),paintState,'same-ink probe preserves computed paint and timing');
            during=await capture(probes,before.viewport);
          }finally{
            if(applied)await call(clearEnergyShieldSameInkProbe,selector,sameInkMarker);
          }
          await settle();
          assert.deepEqual(await snap(false),after,'same-ink probe must restore native geometry and color');
          assert.deepEqual(await paintTiming(),paintState,'same-ink probe restores original computed paint and timing');
          withoutOverride=await capture(probes,before.viewport);
          raster.sameInk={paintState,unchangedDuring:same(during,repeat),unchangedAfter:same(withoutOverride,repeat),
            during:during[index],after:withoutOverride[index]};
        }catch(trace){raster.sameInk={unavailable:String(trace).slice(0,320)};}
      }
      let visibilityAlternate;
      if(diagnoseVisibilityRestoration&&before.viewport[0]===320&&!before.forced&&!focused&&differing>=0){
        const key=marker+'-visibility';
        const visibility=action=>call(energyShieldVisibilityAction,selector,key,action);
        let owned=false;
        try {
          const initialVisibility=await visibility('start');owned=true;
          assert.equal(initialVisibility,'visible','alternate requires the original visible pseudo');
          const timing=await paintTiming();
          const stable=async expected=>{
            assert.equal(await visibility('inspect'),expected,'alternate changes only pseudo visibility on the same host');
            assert.deepEqual(await snap(false),after,'alternate preserves native geometry/focus and computed ink');
            assert.deepEqual(await paintTiming(),timing,'alternate preserves fill, ink, opacity, timing and scroll');
          };
          await stable('visible');
          const visible=await capture(probes,before.viewport);await stable('visible');
          assert.deepEqual(visible,repeat,'alternate baseline must equal the unmodified post-transparent repeat');
          await visibility('hide');await settle();await stable('hidden');
          const invisible=await capture(probes,before.viewport);await stable('hidden');
          await visibility('show');await settle();await stable('visible');
          const final=await capture(probes,before.viewport);await stable('visible');
          let oracleError=null;
          try { assertEnergyShieldRingPixels(probes,visible,invisible,final,before.ink); }
          catch(trace){oracleError=String(trace.message).split('\n',1)[0].slice(0,240);}
          visibilityAlternate={postTransparentBaseline:true,quietMatchesTransparent:same(invisible,quiet),
            exactRestore:same(final,visible),oracleError,before:visible[index],hidden:invisible[index],after:final[index]};
        } catch(trace) {
          visibilityAlternate={unavailable:String(trace).split('\n',1)[0].slice(0,240)};
        } finally {
          if(owned)try { await visibility('finish'); }
          catch(trace){visibilityAlternate={...visibilityAlternate,cleanupError:String(trace).slice(0,240)};}
        }
      }
      const restorationEvidence={...energyShieldRestorationEvidence(probes,a,quiet,restored,before.ink),
        restoredRepeat:energyShieldPixelDrift(probes,restored,repeat),
        ...(unmodifiedPeer?.pixels?{unmodifiedRepeat:energyShieldPixelDrift(probes,a,unmodifiedPeer.pixels)}:{})};
      witness='Energy Shield physical failure witness: '+JSON.stringify({selector,
        box:before.box,viewport:before.viewport,forced:before.forced,focused,ink:before.ink,probe,
        a:a[index],quiet:quiet[index],restored:restored[index],repeat:repeat[index],
        unchangedRepeat:same(restored,repeat),unchangedState:same(after,await snap(false)),layout,raster,visibilityAlternate,restorationEvidence});
    } catch(trace) {
      witness='Energy Shield physical failure witness unavailable: '+String(trace).slice(0,320);
    }
    // Node AssertionError may cache its rendered stack before message edits.
    // A separate stderr line reaches both CLI reporters without changing the error.
    try { reportFailure(witness); } catch { /* never replace the original failure */ }
    throw error;
  }
}
