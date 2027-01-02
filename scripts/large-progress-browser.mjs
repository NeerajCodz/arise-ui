import assert from 'node:assert/strict';
import { relativePixelContrast } from './outline-pixel-contract.mjs';

const railSelector='[data-large-progress-demo] [role=progressbar]';
const sampleSelector='[data-large-progress-demo] select';
const variantSelector='.arise-docs-showcase-controls select:has(option[value="neutral"])';
const witness='__ariseLargeRail';
const variants=['default','primary','secondary','success','warning','destructive','info','neutral'];
const samples=['0','13','20','unknown'];
const equalRgb=(a,b,tolerance=2)=>a.length===3&&b.length===3&&a.every((n,i)=>Math.abs(n-b[i])<=tolerance);
const validRgb=rgb=>Array.isArray(rgb)&&rgb.length===3&&rgb.every(n=>Number.isInteger(n)&&n>=0&&n<=255);
const rgba=color=>Array.isArray(color)&&color.length===4&&validRgb(color.slice(0,3))&&Number.isInteger(color[3])&&color[3]>=0&&color[3]<=255;
const composite=(source,back)=>back.map((channel,i)=>Math.round((source[i]*source[3]+channel*(255-source[3]))/255));

function readLargeRail(railSelector,sampleSelector,variantSelector,key) {
  const rail=document.querySelector(railSelector),sample=document.querySelector(sampleSelector),variant=document.querySelector(variantSelector);
  const fill=rail?.querySelector(':scope > [data-arise-progress-fill]');
  if(!(rail instanceof HTMLDivElement)||!(fill instanceof HTMLElement)||!(sample instanceof HTMLSelectElement)||!(variant instanceof HTMLSelectElement))return null;
  if(!window[key]){
    const events=[];
    const changed=event=>events.push([event.target.value,event.isTrusted]);
    sample.addEventListener('change',changed);
    window[key]={rail,fill,sample,events,stop:()=>sample.removeEventListener('change',changed)};
  }
  const canvas=document.createElement('canvas');canvas.width=canvas.height=1;
  const context=canvas.getContext('2d');
  const decode=value=>{
    if(!CSS.supports('color',value))return null;
    context.clearRect(0,0,1,1);context.fillStyle=value;context.fillRect(0,0,1,1);
    return Array.from(context.getImageData(0,0,1,1).data);
  };
  const probe=document.createElement('i');
  probe.style.cssText='position:fixed;visibility:hidden;pointer-events:none;forced-color-adjust:none';
  document.body.append(probe);
  const system={}, systemCss={};
  try{
    for(const role of ['Canvas','CanvasText','Highlight']){
      probe.style.color=role;systemCss[role]=getComputedStyle(probe).color;system[role]=decode(systemCss[role]);
    }
  }finally{probe.remove();}
  const box=node=>{const b=node.getBoundingClientRect();return [b.left,b.top,b.right,b.bottom];};
  const style=getComputedStyle(rail),range=getComputedStyle(fill),bounds=box(rail),fillBounds=box(fill);
  const token=name=>decode(style.getPropertyValue(name).trim());
  const hit=document.elementFromPoint((bounds[0]+bounds[2])/2,(bounds[1]+bounds[3])/2);
  return {
    width:innerWidth,height:innerHeight,dpr:devicePixelRatio,scrollWidth:document.documentElement.scrollWidth,
    forced:matchMedia('(forced-colors: active)').matches,reduced:matchMedia('(prefers-reduced-motion: reduce)').matches,
    variant:variant.value,variantOptions:[...variant.options].map(o=>o.value),sample:sample.value,sampleOptions:[...sample.options].map(o=>o.value),
    select:[sample.tagName,sample.getAttribute('aria-label'),sample.tabIndex],same:rail===window[key].rail&&fill===window[key].fill&&sample===window[key].sample,
    events:window[key].events.slice(),
    native:[rail.tagName,rail.dataset.largeProgressRef,rail.getAttribute('role'),rail.tabIndex,rail.contains(hit),fill.tagName],
    counts:[rail.closest('[data-showcase-family]').querySelectorAll('[role=progressbar]').length,rail.querySelectorAll('[data-arise-progress-fill]').length,rail.hasAttribute('data-arise-progress-fill')],
    aria:['label','valuemin','valuemax','valuenow','valuetext'].map(name=>rail.getAttribute('aria-'+name)),
    state:[rail.dataset.state,fill.dataset.state],bounds,fillBounds,offset:new DOMMatrixReadOnly(range.transform==='none'?undefined:range.transform).m41,
    edges:['Top','Right','Bottom','Left'].map(side=>[parseFloat(style['border'+side+'Width']),style['border'+side+'Style'],decode(style['border'+side+'Color'])]),
    radii:['TopLeft','TopRight','BottomRight','BottomLeft'].map(side=>parseFloat(style['border'+side+'Radius'])),
    overflow:style.overflowX,track:decode(style.backgroundColor),fill:decode(range.backgroundColor),fillVisibility:range.visibility,
    transition:range.transitionProperty,duration:range.transitionDuration,adjust:range.forcedColorAdjust,
    pending:fill.getAnimations().some(a=>a.pending||a.playState==='running'),
    roles:{accent:token('--lg-accent'),bg:token('--lg-border'),neutral:token('--df-accent-foreground'),edge:token('--df-ring')},system,systemCss,
    css:{track:style.backgroundColor,fill:range.backgroundColor,transform:range.transform,clip:style.clipPath,fillClip:range.clipPath,overflow:[style.overflowX,style.overflowY],
      borders:['Top','Right','Bottom','Left'].map(side=>[style['border'+side+'Width'],style['border'+side+'Style'],style['border'+side+'Color']]),
      radii:['TopLeft','TopRight','BottomRight','BottomLeft'].map(side=>style['border'+side+'Radius']),trackAdjust:style.forcedColorAdjust,fillAdjust:range.forcedColorAdjust},
  };
}

export function verifyLargeRail(s,{width,variant,sample,forced=false,reduced=false,changed=false}) {
  assert.ok(s,'actual Large native rail');
  assert.deepEqual([s.width,s.dpr,s.variant,s.sample,s.forced,s.reduced],[width,1,variant,sample,forced,reduced]);
  assert.ok(s.scrollWidth<=width,'Large gallery viewport has no overflow');
  assert.deepEqual(s.variantOptions,variants);assert.deepEqual(s.sampleOptions,samples);
  assert.deepEqual(s.select,['SELECT','Large objective state',0]);
  assert.equal(s.same,true,'same original native progressbar, fill and control');
  assert.ok(Array.isArray(s.events)&&s.events.every(([value,trusted])=>samples.includes(value)&&trusted===true),'native trusted select change receipts');
  if(changed||sample!=='13'||s.events.length)assert.deepEqual(s.events.at(-1),[sample,true],'native select delivered the actual sample');
  assert.deepEqual(s.native,['DIV','DIV','progressbar',-1,true,'DIV']);
  assert.deepEqual(s.counts,[1,1,false]);
  const unknown=sample==='unknown',value=unknown?0:Number(sample),fraction=value/20;
  const state=unknown?'indeterminate':value===20?'complete':'loading';
  assert.deepEqual(s.aria,['large objective progress','0','20',unknown?null:sample,unknown?null:sample+' of 20 objectives']);
  assert.deepEqual(s.state,[state,state]);
  const [l,t,r,b]=s.bounds,[fl,ft,fr,fb]=s.fillBounds;
  const inner=r-l-2,visible=Math.max(0,Math.min(r-1,fr)-Math.max(l+1,fl));
  assert.ok(l>=2&&t>=2&&r<=width-2&&b<=s.height-2&&inner>=48,'visible and measurable 24px capsule');
  assert.ok(Math.abs(b-t-24)<.1&&Math.abs(fb-ft-22)<.1&&Math.abs(fr-fl-inner)<.11,'native 24px/1px capsule and fill box');
  assert.ok(Math.abs(visible-inner*fraction)<.25&&Math.abs(s.offset-inner*(fraction-1))<.25,'exact normalized visible native range');
  assert.ok(s.radii.length===4&&s.radii.every(radius=>radius>=12),'native capsule radius at least half its height');assert.equal(s.overflow,'hidden');
  assert.ok(s.edges.length===4&&s.edges.every(([w,style,color])=>w===1&&style==='solid'&&rgba(color)&&color[3]===255),'continuous native capsule 1px edge');
  assert.ok(s.edges.every(edge=>JSON.stringify(edge[2])===JSON.stringify(s.edges[0][2])),'same physical edge role on all sides');
  assert.ok(rgba(s.track)&&s.track[3]===255&&rgba(s.fill)&&s.fill[3]>0,'visible resolved track and fill source');
  assert.equal(s.fillVisibility,unknown?'hidden':'visible');
  assert.equal(s.pending,false);
  if(unknown||forced||reduced)assert.equal(s.transition,'none');
  else {assert.equal(s.transition,'transform');assert.equal(s.duration,'0.15s');}
  if(forced){
    assert.deepEqual([s.track,s.edges[0][2],s.fill],[s.system.Canvas,s.system.CanvasText,s.system.Highlight],'actual independent native system paint roles');
    assert.equal(s.adjust,'none');
  }else{
    const {accent,bg,neutral,edge}=s.roles;
    assert.ok([accent,bg,neutral,edge].every(c=>rgba(c)&&c[3]===255),'known opaque selected stock roles');
    assert.deepEqual(s.fill,accent);
    assert.deepEqual(s.edges[0][2],edge);
    const mixed=bg.slice(0,3).map((n,i)=>Math.round(n*.15+neutral[i]*.85));
    assert.ok(equalRgb(s.track.slice(0,3),mixed,1),'actual independent paired quiet color');
    assert.ok(relativePixelContrast(s.fill.slice(0,3),s.track.slice(0,3))>=3,'resolved stock track/fill contrast');
  }
  return fraction;
}

export function largeRailPoints(s) {
  const [l,t,r,b]=s.bounds,w=r-l-2,xL=Math.floor(l+1+w*.25),xR=Math.floor(l+1+w*.85),xMid=Math.floor((l+r)/2),y=Math.floor((t+b)/2);
  const unique=n=>[...new Set([Math.floor(n),Math.ceil(n)])];
  // Test the geometrically possible raster cells of each 1px capsule edge,
  // positioned before seeing pixels; fractions may straddle two cells.
  // Straight centerlines of each side witness the rail; the following four
  // additional pairs sample clipped corners against independent exterior.
  const edges=[
    [...unique(t).map(py=>[xMid,py]),[xMid,Math.floor(t)-2]],
    [...unique(r).map(px=>[px-1,y]),[Math.ceil(r)+1,y]],
    [...unique(b).map(py=>[xMid,py-1]),[xMid,Math.ceil(b)+1]],
    [...unique(l).map(px=>[px,y]),[Math.floor(l)-2,y]],
  ];
  // Compare each unchanged clipped corner cell to its same-row, fully
  // exterior side cell, not a different horizontal gallery grid row.
  const corners=[
    [[Math.floor(l)+1,Math.floor(t)+1],[Math.floor(l)-1,Math.floor(t)+1]],
    [[Math.ceil(r)-2,Math.floor(t)+1],[Math.ceil(r),Math.floor(t)+1]],
    [[Math.ceil(r)-2,Math.ceil(b)-2],[Math.ceil(r),Math.ceil(b)-2]],
    [[Math.floor(l)+1,Math.ceil(b)-2],[Math.floor(l)-1,Math.ceil(b)-2]],
  ];
  const points=[[[xL,y],[xR,y]],...edges,...corners];
  assert.ok(points.flat().every(([x,y])=>Number.isSafeInteger(x)&&Number.isSafeInteger(y)&&x>=0&&x<s.width&&y>=0&&y<s.height),'all predetermined paint samples in viewport');
  return points;
}

export function verifyLargeRailPixels(s,pixels) {
  const points=largeRailPoints(s);
  assert.ok(Array.isArray(pixels)&&pixels.length===points.length,'actual pixel groups');
  pixels.forEach((group,index)=>assert.ok(group.length===points[index].length&&group.every(validRgb),'complete physical RGB samples'));
  const [left,right]=pixels[0],quiet=s.track.slice(0,3),full=composite(s.fill,quiet);
  const partial=s.sample==='13',complete=s.sample==='20';
  // For forced system alpha, the right center is the measured same-rail
  // quiet backing in the original PNG, not a guessed document color.
  const actualFull=s.forced&&partial?composite(s.fill,right):full;
  const expected=[partial||complete?actualFull:quiet,complete?actualFull:quiet];
  assert.ok(equalRgb(left,expected[0])&&equalRgb(right,expected[1]),'physical range and empty paint match computed intent');
  let ratio=null;
  if(partial){ratio=relativePixelContrast(left,right);assert.ok(ratio>=3&&relativePixelContrast(actualFull,right)>=3,'actual physical fill/track contrast');}
  const edge=s.edges[0][2].slice(0,3);
  const edgeRatios=pixels.slice(1,5).map((group,index)=>{
    const outside=group.at(-1),candidates=group.slice(0,-1);
    const qualified=candidates.filter(pixel=>equalRgb(pixel,edge)&&relativePixelContrast(pixel,outside)>=3);
    assert.ok(qualified.length,'physical capsule edge '+index+' against actual adjacent backing');
    return Math.min(...qualified.map(pixel=>relativePixelContrast(pixel,outside)));
  });
  const cornerDeltas=pixels.slice(5).map(([corner,exterior],index)=>{
    assert.ok(equalRgb(corner,exterior,3)&&relativePixelContrast(corner,edge)>=3,'physical capsule clipping corner '+index+' against actual exterior');
    return Math.max(...corner.map((channel,i)=>Math.abs(channel-exterior[i])));
  });
  return {ratio,edgeRatios,cornerDeltas,left,right};
}


/** The original physical edge oracle decides acceptance. Report its actual
 * original PNG samples only when that unchanged assertion fails. */
export function verifyLargeRailPixelsWithReceipt(s,pixels,points,after,settings,log=(report)=>console.error('Large physical edge diagnostic '+JSON.stringify(report))) {
  try {
    return verifyLargeRailPixels(s,pixels);
  } catch(error) {
    if(error?.code==='ERR_ASSERTION'&&/^physical capsule edge [0-3] against actual adjacent backing$/.test(error.message)){
      try {
        const [l,t,r,b]=s.bounds;
        const intervals=[[t,t+1],[r-1,r],[b-1,b],[l,l+1]];
        const axes=[1,0,1,0];
        const edgeReports=pixels.slice(1,5).map((group,index)=>{
          const axis=axes[index],[start,end]=intervals[index];
          const exterior=group.at(-1),edge=s.edges[index][2].slice(0,3);
          return {side:['top','right','bottom','left'][index],axis,interval:[start,end],role:s.edges[index],
            exterior:{point:points[index+1].at(-1),rgb:exterior},
            candidates:group.slice(0,-1).map((rgb,i)=>{
              const point=points[index+1][i],cell=point[axis];
              return {point,rgb,normalCellOverlap:Math.max(0,Math.min(end,cell+1)-Math.max(start,cell)),
                roleDelta:rgb.map((channel,j)=>channel-edge[j]),ratio:relativePixelContrast(rgb,exterior)};
            })};
        });
        log({error:error.message,settings,before:s,after,points,pixels,edgeReports},error);
      } catch { /* Diagnostic collection cannot replace the original error. */ }
    }
    throw error;
  }
}

// Diagnostic only. Shadow nothing: compare the exact corner coordinates
// in the original unmodified PNG, against the same coordinates with only
// this native rail's paint hidden, then again after exact restoration.
function largeCornerBackingGroups(s,points) {
  const directions=[[-1,-1],[1,-1],[1,1],[-1,1]];
  const groups=points.slice(5).map(([point,exterior],index)=>{
    const [x,y]=point,[dx,dy]=directions[index];
    // Keep the previous cross-row exterior as diagnostic evidence. The
    // new same-row exterior already covers the original outward-x probe.
    const oldExterior=[x,dy<0?Math.floor(s.bounds[1])-2:Math.ceil(s.bounds[3])+1];
    return [point,exterior,oldExterior,[x,y+dy*2],[x+dx*2,y+dy*2]];
  });
  assert.ok(groups.length===4&&groups.flat().every(([x,y])=>Number.isSafeInteger(x)&&Number.isSafeInteger(y)&&x>=0&&x<s.width&&y>=0&&y<s.height),'all predetermined same-coordinate corner backing points in viewport');
  return groups;
}

// Failure-only midpoint profiles from the same three PNGs. On each curved
// side, include every original candidate column plus one on either side,
// within three rows of the predetermined tangent midpoint.
function largeSideBackingGroups(s,points) {
  const groups=[points[2],points[4]].map(group=>{
    const candidates=group.slice(0,-1),xs=candidates.map(p=>p[0]),y=candidates[0][1],out=[];
    for(let dy=-3;dy<=3;dy++)for(let x=Math.min(...xs)-1;x<=Math.max(...xs)+1;x++)out.push([x,y+dy]);
    return out;
  });
  assert.ok(groups.length===2&&groups.every(g=>g.length>=21&&g.length<=28)&&groups.flat().every(([x,y])=>Number.isSafeInteger(x)&&Number.isSafeInteger(y)&&x>=0&&x<s.width&&y>=0&&y<s.height),'all predetermined same-coordinate side backing points in viewport');
  return groups;
}

async function collectLargeBackingReceipt({state,pixels,points,originalPng,settings,read,decode,capture,hide,restore,settle},recordFailedRestore) {
  const cornerGroups=largeCornerBackingGroups(state,points),sideGroups=largeSideBackingGroups(state,points),groups=[...points,...cornerGroups,...sideGroups];
  const validate=colors=>{
    assert.ok(Array.isArray(colors)&&colors.length===groups.length&&colors.every((group,i)=>group.length===groups[i].length&&group.every(validRgb)),'complete original RGB backing samples');
    return colors;
  };
  const original=validate(await decode(originalPng,groups));
  assert.deepEqual(original.slice(0,points.length),pixels,'same original PNG coordinates and RGB');
  assert.deepEqual(await read(),state,'same original native state immediately before backing probe');
  let hiddenState,hidden;
  try {
    await hide();await settle();
    hiddenState=await read();
    const expectedHidden={...state,native:state.native.slice(),fillVisibility:'hidden'};
    expectedHidden.native[4]=false; // visibility removes paint/hit, never geometry.
    assert.deepEqual(hiddenState,expectedHidden,'backing-only phase retains original native host/ref/geometry and all non-paint state');
    hidden=validate(await decode(await capture(),groups));
    assert.deepEqual(await read(),hiddenState,'same backing-only native state before/after PNG');
  } finally {
    await restore();await settle();
  }
  const after=await read();
  assert.deepEqual(after,state,'exact original native state restored after backing probe');
  const restored=validate(await decode(await capture(),groups));
  assert.deepEqual(await read(),state,'same restored native state before/after PNG');
  const receipt={settings,before:state,hiddenState,after,points,cornerGroups,sideGroups,original,hidden,restored};
  try {
    assert.deepEqual(restored,original,'exact original A/A-prime physical sample restoration');
  }catch(error){
    // The browser captured all phases and restored native state, but the
    // original pixels did not return exactly. Retain the failed transaction
    // for diagnosis only; this is never a completed backing receipt.
    recordFailedRestore(receipt);
    throw error;
  }
  return receipt;
}

// Never accept a backing-only substitute or replace the original strict
// physical error, even if the diagnostic cannot acquire or report evidence.
export async function rethrowLargeBackingOnFailure(error,callbacks,
  report=value=>console.error('Large same-coordinate backing diagnostic '+JSON.stringify(value)),
  fail=value=>console.error('Large same-coordinate backing diagnostic unavailable '+JSON.stringify(value))) {
  if(error?.code==='ERR_ASSERTION'&&/^physical capsule (?:edge [0-3] against actual adjacent backing|clipping corner [0-3] against actual exterior)$/.test(error.message)){
    let attemptedReceipt;
    try {report(await collectLargeBackingReceipt(callbacks,value=>{attemptedReceipt=value;}));}
    catch(probeError){try {fail({error:error.message,diagnostic:String(probeError?.message??probeError),
      ...(attemptedReceipt?{restorationExact:false,attemptedReceipt}:{})});}catch{}}
  }
  throw error;
}

// A reversible diagnostic lease on the already measured native host. No
// display, layout, geometry, color or product style changes; restore the
// exact original inline style attribute even if diagnostic collection fails.
function setLargeBackingHidden(railSelector,key,hidden) {
  const record=window[key],rail=record?.rail,fill=record?.fill;
  if(hidden){
    if(!(rail instanceof HTMLDivElement)||rail!==document.querySelector(railSelector)||
      fill!==rail.querySelector(':scope > [data-arise-progress-fill]')||record.backingLease)
      throw Error('actual original native Large rail unavailable for backing probe');
    record.backingLease={style:rail.getAttribute('style')};
    rail.style.setProperty('visibility','hidden','important');
    if(getComputedStyle(rail).visibility!=='hidden'||getComputedStyle(fill).visibility!=='hidden')
      throw Error('Large backing-only visibility unavailable');
  }else{
    if(!record?.backingLease)return;
    const style=record.backingLease.style;
    if(style===null)rail.removeAttribute('style');else rail.setAttribute('style',style);
    delete record.backingLease;
    if(rail.getAttribute('style')!==style)throw Error('Large backing inline snapshot not restored');
  }
}

async function readPixels(png,width,height,points) {
  const image=await createImageBitmap(new Blob([Uint8Array.from(atob(png),c=>c.charCodeAt(0))],{type:'image/png'}));
  try{
    if(image.width!==width||image.height!==height)throw Error('actual Large screenshot dimensions');
    const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
    const context=canvas.getContext('2d');context.drawImage(image,0,0);
    return points.map(group=>group.map(([x,y])=>{
      const rgba=Array.from(context.getImageData(x,y,1,1).data);
      if(rgba[3]!==255)throw Error('Large physical viewport pixel not opaque');
      return rgba.slice(0,3);
    }));
  }finally{image.close();}
}

export async function assertGalleryLargeProgress({send,evaluate,poll,settle,viewport,setMedia}) {
  const call=(fn,...args)=>evaluate('('+fn.toString()+')('+args.map(a=>JSON.stringify(a)).join(',')+')');
  const read=()=>call(readLargeRail,railSelector,sampleSelector,variantSelector,witness);
  const choose=(selector,value)=>call((selector,value)=>{
    const field=document.querySelector(selector);
    if(!(field instanceof HTMLSelectElement)||![...field.options].some(option=>option.value===value))throw Error('actual Large select option '+value);
    if(field.value!==value){field.value=value;field.dispatchEvent(new Event('change',{bubbles:true}));}
  },selector,value);
  const scroll=()=>call(selector=>document.querySelector(selector)?.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'}),railSelector);
  const key=async(name,n)=>{
    const data={key:name,code:name,windowsVirtualKeyCode:n,nativeVirtualKeyCode:n};
    await send('Input.dispatchKeyEvent',{type:'keyDown',...data});
    await send('Input.dispatchKeyEvent',{type:'keyUp',...data});
  };
  // Drive the actual native closed select by trusted keys instead of
  // synthesizing a change on the demo control under test.
  const chooseSample=async(value)=>{
    const current=await read();
    if(current.sample===value)return false;
    await call(selector=>document.querySelector(selector).focus({preventScroll:true}),sampleSelector);
    assert.equal(await evaluate('document.activeElement===document.querySelector('+JSON.stringify(sampleSelector)+')'),true);
    const goal=samples.indexOf(value),start=samples.indexOf(current.sample);
    assert.ok(goal>=0&&start>=0);
    const direction=goal>start?1:-1;
    for(let i=start;i!==goal;i+=direction){
      await key(direction>0?'ArrowDown':'ArrowUp',direction>0?40:38);
      await poll('Large trusted native sample '+samples[i+direction],async()=>{
        const s=await read();return s.sample===samples[i+direction]&&JSON.stringify(s.events.at(-1))===JSON.stringify([samples[i+direction],true]);
      });
    }
    return true;
  };
  const receipts=[];
  const capture=async(width,variant,sample,forced=false,reduced=false)=>{
    await viewport(width);await setMedia(forced,reduced);
    await choose(variantSelector,variant);const changed=await chooseSample(sample);
    await scroll();await settle();
    const expected={width,variant,sample,forced,reduced,changed};
    const state=await poll('actual Large capsule '+width+'/'+variant+'/'+sample,async()=>{
      const s=await read();if(!s||s.pending)return null;verifyLargeRail(s,expected);return s;
    });
    const points=largeRailPoints(state);
    const {data}=await send('Page.captureScreenshot',{format:'png',fromSurface:true,captureBeyondViewport:false});
    assert.ok(data,'actual Large native rail screenshot');
    const pixels=await call(readPixels,data,state.width,state.height,points);
    const after=await read();
    assert.deepEqual(after,state,'same native rail state before/after original screenshot');
    try {
      const evidence=verifyLargeRailPixelsWithReceipt(state,pixels,points,after,expected);
      receipts.push({width,variant,sample,forced,reduced,source:state.fill,track:state.track,...evidence});
    }catch(error){
      await rethrowLargeBackingOnFailure(error,{state,pixels,points,originalPng:data,settings:expected,
        read,settle,decode:(png,groups)=>call(readPixels,png,state.width,state.height,groups),
        capture:async()=>{const {data}=await send('Page.captureScreenshot',{format:'png',fromSurface:true,captureBeyondViewport:false});assert.ok(data,'actual Large diagnostic PNG');return data;},
        hide:()=>call(setLargeBackingHidden,railSelector,witness,true),
        restore:()=>call(setLargeBackingHidden,railSelector,witness,false),
      });
    }
  };
  try{
    await viewport(1440);await setMedia(false,false);await scroll();
    const initial=await read();assert.ok(initial,'initial native Large capsule');
    assert.deepEqual([initial.variant,initial.sample],['default','13']);
    await capture(1440,'default','13');
    await capture(1440,'primary','20');
    await capture(1440,'primary','13');
    await capture(320,'neutral','13',false,true);
    for(const sample of ['0','unknown','20','13'])await capture(320,'neutral',sample,false,true);
    await capture(320,'neutral','13',true,true);
    console.log('PASS: actual Large 24px capsule, contrast, clipped corners, trusted native state and media '+JSON.stringify(receipts));
  }finally{
    await setMedia(false,false);await viewport(1440);
    await choose(variantSelector,'default');await choose(sampleSelector,'13');await settle();
    await call(key=>{window[key]?.stop();delete window[key]},witness);
  }
}
