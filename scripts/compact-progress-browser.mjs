import assert from 'node:assert/strict';
import { relativePixelContrast } from './outline-pixel-contract.mjs';

const railSelector='[data-compact-progress-demo] [role=progressbar]';
const sampleSelector='[data-compact-progress-demo] select';
const variantSelector='.arise-docs-showcase-controls select:has(option[value="neutral"])';
const witness='__ariseCompactRail';
const variants=['default','primary','secondary','success','warning','destructive','info','neutral'];
const samples=['0','13','20','unknown'];
const equalRgb=(a,b,tolerance=2)=>a.length===3&&b.length===3&&a.every((n,i)=>Math.abs(n-b[i])<=tolerance);
const validRgb=rgb=>Array.isArray(rgb)&&rgb.length===3&&rgb.every(n=>Number.isInteger(n)&&n>=0&&n<=255);
const rgba=color=>Array.isArray(color)&&color.length===4&&validRgb(color.slice(0,3))&&Number.isInteger(color[3])&&color[3]>=0&&color[3]<=255;
const composite=(source,back)=>back.map((channel,i)=>Math.round((source[i]*source[3]+channel*(255-source[3]))/255));

function readCompactRail(railSelector,sampleSelector,variantSelector,key) {
  const rail=document.querySelector(railSelector),sample=document.querySelector(sampleSelector),variant=document.querySelector(variantSelector);
  const fill=rail?.querySelector(':scope > [data-arise-progress-fill]'),effects=document.querySelector('.arise-docs-showcase-controls button[aria-label="Effects"]');
  if(!(rail instanceof HTMLDivElement)||!(fill instanceof HTMLElement)||!(sample instanceof HTMLSelectElement)||!(variant instanceof HTMLSelectElement)||
     !(effects instanceof HTMLButtonElement)||!['true','false'].includes(effects.getAttribute('aria-pressed')))return null;
  window[key]??={rail,fill,sample};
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
  const system={};
  try{
    for(const role of ['Canvas','CanvasText','Highlight']){
      probe.style.color=role;system[role]=decode(getComputedStyle(probe).color);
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
    effects:effects.getAttribute('aria-pressed')==='true',
    native:[rail.tagName,rail.dataset.compactProgressRef,rail.getAttribute('role'),rail.tabIndex,rail.contains(hit),fill.tagName,rail.hasAttribute('tabindex')],
    counts:[rail.closest('[data-showcase-family]').querySelectorAll('[role=progressbar]').length,rail.querySelectorAll('[data-arise-progress-fill]').length,rail.hasAttribute('data-arise-progress-fill')],
    aria:['label','valuemin','valuemax','valuenow','valuetext'].map(name=>rail.getAttribute('aria-'+name)),
    state:[rail.dataset.state,fill.dataset.state],bounds,fillBounds,offset:new DOMMatrixReadOnly(range.transform==='none'?undefined:range.transform).m41,
    edges:['Top','Right','Bottom','Left'].map(side=>[parseFloat(style['border'+side+'Width']),style['border'+side+'Style'],decode(style['border'+side+'Color'])]),
    radii:['TopLeft','TopRight','BottomRight','BottomLeft'].map(side=>parseFloat(style['border'+side+'Radius'])),
    overflow:style.overflowX,track:decode(style.backgroundColor),fill:decode(range.backgroundColor),fillVisibility:range.visibility,
    transition:range.transitionProperty,duration:range.transitionDuration,adjust:range.forcedColorAdjust,
    pending:fill.getAnimations().some(a=>a.pending||a.playState==='running'),
    roles:{accent:token('--cp-accent'),bg:token('--cp-bg'),neutral:token('--df-accent-foreground'),edge:token('--df-ring')},system,
  };
}

export function verifyCompactRail(s,{width,variant,sample,forced=false,reduced=false}) {
  assert.ok(s,'actual Compact native rail');
  assert.deepEqual([s.width,s.dpr,s.variant,s.sample,s.forced,s.reduced],[width,1,variant,sample,forced,reduced]);
  assert.ok(s.scrollWidth<=width,'Compact gallery viewport has no overflow');
  assert.deepEqual(s.variantOptions,variants);assert.deepEqual(s.sampleOptions,samples);
  assert.deepEqual(s.select,['SELECT','Compact objective state',0]);
  assert.equal(s.same,true,'same original native progressbar, fill and control');
  assert.equal(s.effects,false,'unpowered Compact native rail witness');
  assert.deepEqual(s.native,['DIV','DIV','progressbar',-1,true,'DIV',false]);
  assert.deepEqual(s.counts,[1,1,false]);
  const unknown=sample==='unknown',value=unknown?0:Number(sample),fraction=value/20;
  const state=unknown?'indeterminate':value===20?'complete':'loading';
  assert.deepEqual(s.aria,['compact objective progress','0','20',unknown?null:sample,unknown?null:sample+' of 20 objectives']);
  assert.deepEqual(s.state,[state,state]);
  const [l,t,r,b]=s.bounds,[fl,ft,fr,fb]=s.fillBounds;
  const inner=r-l-2,visible=Math.max(0,Math.min(r-1,fr)-Math.max(l+1,fl));
  assert.ok(l>=2&&t>=2&&r<=width-2&&b<=s.height-2&&inner>=32,'visible and measurable 16px Compact rail');
  assert.ok(Math.abs(b-t-16)<.1&&Math.abs(fb-ft-14)<.1&&Math.abs(fr-fl-inner)<.11,'native 16px/1px rail and fill box');
  assert.ok(Math.abs(visible-inner*fraction)<.25&&Math.abs(s.offset-inner*(fraction-1))<.25,'exact normalized visible native range');
  assert.deepEqual(s.radii,[0,0,0,0],'original public Compact geometry (direct inline radius is separately retained)');assert.equal(s.overflow,'hidden');
  assert.ok(s.edges.every(([w,style,color])=>w===1&&style==='solid'&&rgba(color)&&color[3]===255),'square continuous native 1px edge');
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

export function compactRailPoints(s) {
  const [l,t,r,b]=s.bounds,w=r-l-2,xL=Math.floor(l+1+w*.25),xR=Math.floor(l+1+w*.85),y=Math.floor((t+b)/2);
  const unique=n=>[...new Set([Math.floor(n),Math.ceil(n)])];
  // Test the geometrically possible raster cells of each 1px square edge,
  // positioned before seeing pixels; fractions may straddle two cells.
  const edges=[
    [...unique(t).map(py=>[xR,py]),[xR,Math.floor(t)-2]],
    [...unique(r).map(px=>[px-1,y]),[Math.ceil(r)+1,y]],
    [...unique(b).map(py=>[xR,py-1]),[xR,Math.ceil(b)+1]],
    [...unique(l).map(px=>[px,y]),[Math.floor(l)-2,y]],
  ];
  const points=[[[xL,y],[xR,y]],...edges];
  assert.ok(points.flat().every(([x,y])=>Number.isSafeInteger(x)&&Number.isSafeInteger(y)&&x>=0&&x<s.width&&y>=0&&y<s.height),'all predetermined paint samples in viewport');
  return points;
}

export function verifyCompactRailPixels(s,pixels) {
  const points=compactRailPoints(s);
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
  const edgeRatios=pixels.slice(1).map((group,index)=>{
    const outside=group.at(-1),candidates=group.slice(0,-1);
    const qualified=candidates.filter(pixel=>equalRgb(pixel,edge)&&relativePixelContrast(pixel,outside)>=3);
    assert.ok(qualified.length,'physical square edge '+index+' against actual adjacent backing');
    return Math.min(...qualified.map(pixel=>relativePixelContrast(pixel,outside)));
  });
  return {ratio,edgeRatios,left,right};
}

async function readPixels(png,width,height,points) {
  const image=await createImageBitmap(new Blob([Uint8Array.from(atob(png),c=>c.charCodeAt(0))],{type:'image/png'}));
  try{
    if(image.width!==width||image.height!==height)throw Error('actual Compact screenshot dimensions');
    const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
    const context=canvas.getContext('2d');context.drawImage(image,0,0);
    return points.map(group=>group.map(([x,y])=>{
      const rgba=Array.from(context.getImageData(x,y,1,1).data);
      if(rgba[3]!==255)throw Error('Compact physical viewport pixel not opaque');
      return rgba.slice(0,3);
    }));
  }finally{image.close();}
}


export async function assertGalleryCompactProgress({send,evaluate,poll,settle,viewport,setMedia}) {
  const call=(fn,...args)=>evaluate('('+fn.toString()+')('+args.map(a=>JSON.stringify(a)).join(',')+')');
  const read=()=>call(readCompactRail,railSelector,sampleSelector,variantSelector,witness);
  const choose=(selector,value)=>call((selector,value)=>{
    const field=document.querySelector(selector);
    if(!(field instanceof HTMLSelectElement)||![...field.options].some(option=>option.value===value))throw Error('actual Compact select option '+value);
    if(field.value!==value){field.value=value;field.dispatchEvent(new Event('change',{bubbles:true}));}
  },selector,value);
  const scroll=()=>call(selector=>document.querySelector(selector)?.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'}),railSelector);
  const prior=await evaluate('({width:innerWidth,x:scrollX,y:scrollY,forced:matchMedia("(forced-colors: active)").matches,reduced:matchMedia("(prefers-reduced-motion: reduce)").matches})');
  const initial=await read();assert.ok(initial,'initial native Compact rail');
  const previous={variant:initial.variant,sample:initial.sample,...prior};
  const receipts=[];
  const capture=async(width,variant,sample,forced=false,reduced=false)=>{
    await choose(variantSelector,variant);await choose(sampleSelector,sample);
    await scroll();await settle();
    const expected={width,variant,sample,forced,reduced};
    const state=await poll('actual Compact native range '+width+'/'+variant+'/'+sample,async()=>{
      const s=await read();if(!s||s.pending)return null;verifyCompactRail(s,expected);return s;
    });
    const points=compactRailPoints(state);
    const {data}=await send('Page.captureScreenshot',{format:'png',fromSurface:true,captureBeyondViewport:false});
    assert.ok(data,'actual Compact native progress screenshot');
    const pixels=await call(readPixels,data,state.width,state.height,points);
    assert.deepEqual(await read(),state,'same native rail state before/after original screenshot');
    const evidence=verifyCompactRailPixels(state,pixels);
    receipts.push({width,variant,sample,forced,reduced,source:state.fill,track:state.track,...evidence});
  };
  let primary;
  try{
    assert.deepEqual([initial.variant,initial.sample,initial.effects],['default','13',false]);
    await viewport(1440);await setMedia(false,false);
    await capture(1440,'default','13');await capture(1440,'primary','13');
    await viewport(320);await setMedia(false,true);
    await capture(320,'neutral','13',false,true);
    for(const sample of ['0','20','unknown'])await capture(320,'neutral',sample,false,true);
    await setMedia(true,true);await capture(320,'neutral','13',true,true);
    console.log('PASS: actual Compact native passive progress continuous rail, paired fill/quiet, 0/65/100/unknown and forced/reduced '+JSON.stringify(receipts));
  }catch(error){primary=error;throw error;}
  finally{
    try{
      try{await choose(variantSelector,previous.variant);await choose(sampleSelector,previous.sample);}
      finally{
        try{await setMedia(previous.forced,previous.reduced);}
        finally{try{await viewport(previous.width);await evaluate('window.scrollTo({left:'+previous.x+',top:'+previous.y+',behavior:"instant"})');await settle();}
          finally{await call(key=>{delete window[key]},witness);}}
      }
    }catch(cleanup){if(!primary)throw cleanup;console.error('Compact native rail cleanup failure '+String(cleanup));}
  }
}
