import assert from 'node:assert/strict';
import { relativePixelContrast } from './outline-pixel-contract.mjs';

const formId='holo-checkbox-form';
const ids=['checkbox-holo-frame','checkbox-holo-frame-mixed'];
const key='__ariseHoloCheckbox';
const opaque=c=>Array.isArray(c)&&c.length===4&&c[3]===255&&c.every(n=>Number.isInteger(n)&&n>=0&&n<=255);
const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const near=(a,b,tolerance=2)=>opaque(a)&&opaque(b)&&a.slice(0,3).every((n,i)=>Math.abs(n-b[i])<=tolerance);
const ratio=(a,b)=>relativePixelContrast(a.slice(0,3),b.slice(0,3));
const compose=(src,back)=>[...back.slice(0,3).map((v,i)=>Math.round((src[i]*src[3]+v*(255-src[3]))/255)),255];
const pixel=value=>/^\d+(?:\.\d+)?px$/.test(value)?Number.parseFloat(value):NaN;

function readHoloCheckbox(formId,ids,key,id,install=false){
  const form=document.getElementById(formId),hosts=ids.map(v=>document.getElementById(v)),host=document.getElementById(id);
  if(!(form instanceof HTMLFormElement)||hosts.some(v=>!(v instanceof HTMLButtonElement))||!hosts.includes(host))return null;
  if(install){
    const events=[],listener=e=>{if(hosts.includes(e.target)&&e.key===' ')events.push([e.target.id,e.key,e.isTrusted]);};
    form.addEventListener('keydown',listener);window[key]={form,hosts,events,cleanup:()=>form.removeEventListener('keydown',listener)};
  }
  const held=window[key],cs=getComputedStyle(host),box=node=>{const {left,top,right,bottom}=node.getBoundingClientRect();return [left,top,right,bottom];};
  const canvas=document.createElement('canvas');canvas.width=canvas.height=1;
  const ctx=canvas.getContext('2d'),rgba=value=>{
    if(!value||!CSS.supports('color',value))return null;
    ctx.clearRect(0,0,1,1);ctx.fillStyle=value;ctx.fillRect(0,0,1,1);
    return [...ctx.getImageData(0,0,1,1).data];
  };
  const token=name=>rgba(cs.getPropertyValue(name).trim());
  const swatch=document.createElement('i');swatch.style.cssText='position:fixed;visibility:hidden;pointer-events:none;forced-color-adjust:none';
  document.body.append(swatch);
  const system={};
  try{for(const role of ['ButtonFace','ButtonText','Highlight']){swatch.style.color=role;system[role]=rgba(getComputedStyle(swatch).color);}}
  finally{swatch.remove();}
  const bounds=box(host),hit=document.elementFromPoint((bounds[0]+bounds[2])/2,(bounds[1]+bounds[3])/2);
  const indicator=host.querySelector('span[data-state]');
  const markers=[...host.querySelectorAll('svg')].map(svg=>{
    const style=getComputedStyle(svg),glyph=svg.querySelector('path,line,polyline'),ps=glyph&&getComputedStyle(glyph),r=box(svg),matrix=glyph?.getScreenCTM();
    return {kind:svg.classList.contains('lucide-check')?'check':svg.classList.contains('lucide-minus')?'minus':'unexpected',
      decoration:svg.getAttribute('aria-hidden'),state:svg.getAttribute('data-state'),display:style.display,
      visibility:style.visibility,stroke:rgba(ps?.stroke??style.stroke),opacity:[style.opacity,ps?.strokeOpacity??style.strokeOpacity],
      box:r,path:glyph&&box(glyph),matrix:matrix&&[matrix.a,matrix.b,matrix.c,matrix.d],
      origin:matrix&&[matrix.e,matrix.f],viewBox:svg.getAttribute('viewBox'),
      width:ps?.strokeWidth,cap:ps?.strokeLinecap,join:ps?.strokeLinejoin,vectorEffect:ps?.vectorEffect,
      ownStyle:svg.getAttribute('style')};
  });
  const rows=hosts.map((node,i)=>{
    const name=i===0?'holo-check':'holo-mixed',proxy=form.querySelector('input[type="checkbox"][name="'+name+'"]');
    return {native:[node.tagName,node.type,node.getAttribute('role'),node.dataset.holoCheckboxRef,node.labels?.[0]?.htmlFor===node.id,node.form===form],
      state:node.dataset.state,aria:node.getAttribute('aria-checked'),proxy:proxy instanceof HTMLInputElement&&proxy.form===form&&proxy.name===name&&proxy.value==='yes',
      checked:proxy?.checked??null,mixed:proxy?.indeterminate??null};
  });
  const variant=[...document.querySelectorAll('.arise-docs-showcase-controls label')].find(node=>node.textContent.trim()==='Variant')?.control;
  return {same:!!held&&held.form===form&&hosts.every((node,i)=>node===held.hosts[i]),id,variant:variant?.value,
    width:innerWidth,height:innerHeight,page:document.documentElement.scrollWidth,dpr:devicePixelRatio,
    box:bounds,hit:host.contains(hit),focus:document.activeElement===host&&host.matches(':focus-visible'),
    rows,data:[...new FormData(form).entries()],events:held?.events??[],
    state:host.dataset.state,indicator:indicator?.dataset.state??null,group:indicator?.classList.contains('group/choice-indicator')??false,
    type:host.dataset.type,size:host.dataset.size,markers,
    track:rgba(cs.backgroundColor),ink:rgba(cs.color),edge:rgba(cs.borderTopColor),focusInk:rgba(cs.outlineColor),
    border:['Top','Right','Bottom','Left'].map(side=>[cs['border'+side+'Width'],cs['border'+side+'Style'],rgba(cs['border'+side+'Color'])]),
    radii:['TopLeft','TopRight','BottomRight','BottomLeft'].map(side=>cs['border'+side+'Radius']),
    outline:[cs.outlineStyle,cs.outlineWidth,cs.outlineOffset],adjust:cs.forcedColorAdjust,
    fill:token('--hf-border-main'),dim:token('--hf-border-dim'),system,
    forced:matchMedia('(forced-colors: active)').matches,reduced:matchMedia('(prefers-reduced-motion: reduce)').matches,
    transition:cs.transitionProperty,pending:host.getAnimations().some(a=>(a.pending||a.playState==='running')&&Number.isFinite(a.effect?.getComputedTiming().endTime))};
}

export function verifyHoloCheckboxState(s,{width,variant,states,id,forced=false,reduced=false,focus=true,initialMixedProxy=false}){
  const label='Holo checkbox '+width+'/'+variant+'/'+id;
  assert.ok(s,label+' actual native observation');
  assert.deepEqual([s.same,s.id,s.variant,s.width,s.dpr,s.forced,s.reduced,s.pending],[true,id,variant,width,1,forced,reduced,false],label+' settled native identity and media');
  assert.ok(s.page<=width,label+' no viewport overflow');
  const current=ids.indexOf(id),wanted=states[current];assert.ok(current>=0);
  const [l,t,r,b]=s.box;
  assert.ok(l>=6&&t>=6&&r<=width-6&&b<=s.height-6&&Math.abs(r-l-20)<.01&&Math.abs(b-t-20)<.01,label+' actual 20px stock square');
  assert.deepEqual([s.type,s.size,s.state,s.hit,s.focus],['default','md',wanted,true,focus],label+' native target/actual focus');
  assert.deepEqual(s.rows.map(row=>row.native),Array(2).fill(['BUTTON','button','checkbox','BUTTON',true,true]),label+' same two native labelled form controls');
  // Radix Checkbox 1.3.3 initializes the hidden input's checked default to
  // false for mixed; its BubbleInput effect assigns indeterminate only on a
  // real checked-state transition. Require the observed initial property
  // only before the first mixed activation, then require it after reset.
  if(initialMixedProxy){
    assert.deepEqual([width,variant,forced,reduced,states[1]],[1440,'default',false,false,'indeterminate'],label+' first mounted mixed proxy lifecycle only');
    assert.ok(s.events.every(([target])=>target!==ids[1]),label+' initial mixed proxy must precede trusted mixed activation');
  }
  s.rows.forEach((row,i)=>{
    const state=states[i];
    const mixed=state==='indeterminate'&&!(initialMixedProxy&&i===1);
    assert.deepEqual([row.state,row.aria,row.proxy,row.checked,row.mixed],
      [state,state==='indeterminate'?'mixed':String(state==='checked'),true,state==='checked',mixed],label+' native aria/proxy state');
  });
  assert.deepEqual(s.data,states.flatMap((state,i)=>state==='checked'?[[i===0?'holo-check':'holo-mixed','yes']]:[]),label+' browser FormData reflects only checked native controls');
  assert.deepEqual(s.radii,Array(4).fill('0px'));
  assert.ok(s.border.every(([w,style,c])=>w==='1px'&&style==='solid'&&opaque(c)&&equal(c,s.edge)),label+' actual square native edge');
  if(focus)assert.deepEqual(s.outline,['solid','2px','2px'],label+' native focus and gap');
  if(forced||reduced)assert.equal(s.transition,'none',label+' native quiet media');
  else assert.ok(s.transition.includes('background-color'),label+' ordinary color motion');
  assert.ok(opaque(s.track)&&opaque(s.ink)&&opaque(s.edge),label+' native resolved opaque paint');
  if(forced){
    assert.deepEqual([s.track,s.ink,s.edge],[s.system.ButtonFace,s.system.ButtonText,s.system.ButtonText],label+' independent actual system role');
    if(focus)assert.deepEqual(s.focusInk,s.system.Highlight,label+' independent native Highlight focus');
    assert.equal(s.adjust,'auto',label+' native host retains forced adaptation');
  }else{
    assert.ok(opaque(s.fill)&&equal(s.fill,[0,221,255,255])&&opaque(s.dim),label+' source Holo authored cyan');
    if(wanted!=='unchecked'){
      assert.deepEqual([s.track,s.ink,s.edge],[s.fill,[10,14,20,255],s.fill],label+' original static fill and paired glyph');
      assert.ok(ratio(s.ink,s.track)>=4.5,label+' computed paired glyph contrast');
    }else{
      const dim=[...s.dim.slice(0,3).map((v,i)=>Math.round(v*.85+s.fill[i]*.15)),255];
      assert.ok(near(s.edge,dim),label+' actual qualified local dim perimeter');
    }
    if(focus)assert.deepEqual(s.focusInk,s.fill,label+' actual authored Holo focus');
  }
  if(wanted==='unchecked'){assert.equal(s.indicator,null);assert.deepEqual(s.markers,[]);return null;}
  assert.equal(s.indicator,wanted);assert.equal(s.group,true);
  assert.deepEqual(s.markers.map(m=>[m.kind,m.decoration,m.state]),[['check','true',null],['minus','true',null]]);
  const visible=s.markers.filter(m=>m.display!=='none'&&m.visibility==='visible'&&m.box[2]>m.box[0]&&m.box[3]>m.box[1]);
  assert.equal(visible.length,1,label+' exactly one visible native mark');
  const mark=visible[0];assert.equal(mark.kind,wanted==='checked'?'check':'minus');
  assert.ok(s.markers.filter(m=>m!==mark).every(m=>m.display==='none'));
  assert.deepEqual(mark.opacity,['1','1']);assert.deepEqual(mark.stroke,s.ink,label+' actual inherited glyph stroke');
  assert.ok(ratio(mark.stroke,s.track)>=3,label+' visible glyph contrast');
  return mark;
}

// Predetermined geometrically possible raster cells on each native square
// edge. Focus candidates are two adjacent cells at the real 2px offset,
// validated with their own opaque neighboring backing and gap.
export function holoCheckboxPoints(s){
  const [l,t,r,b]=s.box,x=Math.floor((l+r)/2),y=Math.floor((t+b)/2),unique=n=>[...new Set([Math.floor(n),Math.ceil(n)])];
  const groups={
    top:[...unique(t).map(n=>[x,n]),[x,Math.floor(t)-6]],
    right:[...unique(r).map(n=>[n-1,y]),[Math.ceil(r)+5,y]],
    bottom:[...unique(b).map(n=>[x,n-1]),[x,Math.ceil(b)+5]],
    left:[...unique(l).map(n=>[n,y]),[Math.floor(l)-6,y]],
  };
  unique(l).forEach((n,i)=>groups['focus'+i]=[[-4,y],[-3,y],[-2,y],[-1,y],[-6,y],[-5,y],[0,y]].map(([delta,py])=>[n+delta,py]));
  assert.ok(Object.values(groups).flat().every(([x,y])=>Number.isSafeInteger(x)&&Number.isSafeInteger(y)&&x>=0&&y>=0&&x<s.width&&y<s.height),'actual native edge/focus samples inside viewport');
  return groups;
}
export function verifyHoloCheckboxPixels(s,pixels){
  const groups=holoCheckboxPoints(s);
  assert.deepEqual(Object.keys(pixels),Object.keys(groups));
  Object.entries(groups).forEach(([name,coords])=>assert.ok(pixels[name]?.length===coords.length&&pixels[name].every(opaque),'complete opaque '+name+' native samples'));
  const edges=['top','right','bottom','left'].map(name=>{
    const outside=pixels[name].at(-1),qualified=pixels[name].slice(0,-1).filter(v=>near(v,s.edge)&&ratio(v,outside)>=3);
    assert.ok(qualified.length,'actual continuous 1px Holo edge '+name+' against measured outside');
    return Math.min(...qualified.map(v=>ratio(v,outside)));
  });
  const focus=Object.keys(groups).filter(k=>k.startsWith('focus')).map(k=>{
    const [a,b,g1,g2,q1,q2,edge]=pixels[k];
    if(!near(edge,s.edge))return null;
    // Translucent forced Highlight must use the same actually measured
    // backing at both pixels and across its clear gap. Ordinary opaque
    // focus can cross a subtle gallery backing without guessing an alpha.
    if(s.forced&&(!equal(g1,g2)||!equal(g1,q1)||!equal(g1,q2)))return null;
    const expected=compose(s.focusInk,g1);
    if(!near(a,expected)||!near(b,expected))return null;
    const contrasts=[a,b].flatMap(p=>[g1,g2,q1,q2].map(q=>ratio(p,q)));
    return Math.min(...contrasts)>=3?Math.min(...contrasts):null;
  }).filter(v=>v!==null);
  assert.ok(focus.length,'two real consecutive native focus pixels over measured opaque clear gap and backing');
  return {edgeRatios:edges,focusRatio:Math.min(...focus)};
}

export function holoGlyphClip(s,mark){
  assert.equal(s.dpr,1,'actual DPR1 native PNG geometry');
  assert.ok(mark.matrix?.length===4&&mark.matrix.every(Number.isFinite)&&
    mark.origin?.length===2&&mark.origin.every(Number.isFinite)&&
    mark.cap==='round'&&mark.join==='round'&&mark.viewBox==='0 0 24 24'&&mark.path?.length===4,
    'measured native SVG viewport and round stroke');
  const width=pixel(mark.width),[a,b,c,d]=mark.matrix,[l,t,r,bot]=mark.path,[ox,oy]=mark.origin;
  const [ml,mt,mr,mb]=mark.box,[hl,ht,hr,hb]=s.box;
  assert.ok([ml,mt,mr,mb,hl,ht,hr,hb].every(Number.isFinite)&&a>0&&d>0&&b===0&&c===0&&
    mark.vectorEffect==='none'&&width>0&&r>l&&bot>=t&&mark.path.every(Number.isFinite),
    'axis-aligned native stroke transform');
  assert.ok(ox===ml&&oy===mt&&Math.abs(a*24-(mr-ml))<.001&&Math.abs(d*24-(mb-mt))<.001,
    'native CTM origin and scale agree with measured SVG viewport');
  const [left,top,right,bottom]=[l-width*a/2,t-width*d/2,r+width*a/2,bot+width*d/2];
  assert.ok(left>=ml&&top>=mt&&right<=mr&&bottom<=mb,'complete round stroke inside native SVG viewport');
  // Chrome can rasterize this fractional SVG viewport at an adjacent
  // integral origin even though the DOM path BBox and CTM stay fractional.
  // Bound every floor/ceil viewport translation before adding the same one
  // full quiet guard cell, independent of any captured color.
  const x=Math.floor(left+Math.floor(ox)-ox)-1,y=Math.floor(top+Math.floor(oy)-oy)-1;
  const rightGuard=Math.ceil(right+Math.ceil(ox)-ox)+1,bottomGuard=Math.ceil(bottom+Math.ceil(oy)-oy)+1;
  assert.ok(x>=Math.ceil(hl+1)&&y>=Math.ceil(ht+1)&&rightGuard<=Math.floor(hr-1)&&bottomGuard<=Math.floor(hb-1),
    'whole native raster stroke envelope and one-pixel guard inside flat backing');
  return [x,y,rightGuard-x,bottomGuard-y];
}

export function verifyHoloGlyphPixels(before,quiet,restored,w,h,fill,ink){
  assert.ok(Number.isInteger(w)&&w>2&&Number.isInteger(h)&&h>2&&opaque(fill)&&opaque(ink)&&ratio(fill,ink)>=3);
  assert.deepEqual([before.length,quiet.length,restored.length],Array(3).fill(w*h));
  assert.ok([before,quiet,restored].every(rows=>rows.every(opaque)),'actual complete opaque glyph crops');
  assert.deepEqual(restored,before,'exact restored native Holo glyph');
  let count=0,min=Infinity;
  for(let i=0;i<before.length;i++){
    const x=i%w,y=Math.floor(i/w),a=before[i],q=quiet[i];
    assert.ok(near(q,fill),'actual quiet flat native backing');
    if(x===0||y===0||x===w-1||y===h-1)assert.deepEqual(a,q,'unchanged one-pixel guard around actual glyph');
    assert.ok(a.slice(0,3).every((v,j)=>v>=Math.min(q[j],ink[j])-2&&v<=Math.max(q[j],ink[j])+2),'no unrelated paint in native glyph crop');
    const contrast=ratio(a,q);if(contrast>=3){count++;min=Math.min(min,contrast);}
  }
  assert.ok(count>=3,'at least three physically contrasting native glyph pixels');
  return {glyphPixels:count,glyphContrast:min};
}

// Failure-only receipt from the unchanged quiet/restore PNG oracle. Read the
// restored native SVG's full geometry and computed paint without mutating it.
function readHoloGlyphDiagnostic(selector){
  const svg=document.querySelector(selector),glyph=svg?.querySelector('path,line,polyline'),host=svg?.closest('[role="checkbox"]');
  if(!svg||!glyph||!host)return {unavailable:'restored native glyph not found'};
  const box=node=>{const {left,top,right,bottom}=node.getBoundingClientRect();return [left,top,right,bottom];};
  const matrix=node=>{const m=node.getScreenCTM?.();return m&&[m.a,m.b,m.c,m.d,m.e,m.f];};
  const paint=node=>{
    const css=getComputedStyle(node);
    return {box:box(node),matrix:matrix(node),filter:css.filter,backdropFilter:css.backdropFilter,boxShadow:css.boxShadow,
      transform:css.transform,transformOrigin:css.transformOrigin,clip:css.clipPath,mask:css.maskImage,overflow:css.overflow,
      stroke:css.stroke,strokeWidth:css.strokeWidth,strokeLinecap:css.strokeLinecap,strokeLinejoin:css.strokeLinejoin,
      strokeMiterlimit:css.strokeMiterlimit,strokeDasharray:css.strokeDasharray,vectorEffect:css.vectorEffect,
      opacity:css.opacity,strokeOpacity:css.strokeOpacity,paintOrder:css.paintOrder};
  };
  const bbox=glyph.getBBox();
  return {svg:{...paint(svg),viewBox:svg.getAttribute('viewBox'),width:svg.getAttribute('width'),height:svg.getAttribute('height')},
    glyph:{...paint(glyph),tag:glyph.tagName,bbox:[bbox.x,bbox.y,bbox.width,bbox.height],
      attributes:[...glyph.attributes].map(a=>[a.name,a.value])},indicator:paint(svg.parentElement),host:paint(host)};
}
const holoGlyphDiagnosticReporter=receipt=>console.error('Holo checkbox glyph failure diagnostic '+JSON.stringify(receipt));
export async function verifyHoloGlyphCapture(state,mark,clip,before,quiet,restored,inspect,report=holoGlyphDiagnosticReporter){
  try{
    return verifyHoloGlyphPixels(before,quiet,restored,clip[2],clip[3],state.track,state.ink);
  }catch(error){
    // A diagnostic probe or reporter must never replace the primary strict error.
    try{
      let restoredDom;
      try{restoredDom=await inspect();}catch(probe){restoredDom={unavailable:String(probe).slice(0,300)};}
      const [x,y,w,h]=clip,guard=[];
      for(let i=0;i<before.length;i++){
        const col=i%w,row=Math.floor(i/w);
        if((col===0||row===0||col===w-1||row===h-1)&&!equal(before[i],quiet[i])){
          guard.push({index:i,crop:[col,row],point:[x+col,y+row],before:before[i],quiet:quiet[i],restored:restored[i]});
        }
      }
      await report({error:String(error).slice(0,300),clip,guard,state,mark,restoredDom,before,quiet,restored},error);
    }catch{}
    throw error;
  }
}

async function pngPixels(png,width,height,groups,clip){
  const bitmap=await createImageBitmap(new Blob([Uint8Array.from(atob(png),c=>c.charCodeAt(0))],{type:'image/png'}));
  try{
    if(bitmap.width!==width||bitmap.height!==height)throw Error('Holo Checkbox PNG viewport mismatch');
    const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
    const ctx=canvas.getContext('2d');ctx.drawImage(bitmap,0,0);
    const samples=groups?Object.fromEntries(Object.entries(groups).map(([k,coords])=>[k,coords.map(([x,y])=>[...ctx.getImageData(x,y,1,1).data])])):null;
    const flat=clip?[...ctx.getImageData(...clip).data]:null;
    return {samples,glyph:flat&&Array.from({length:flat.length/4},(_,i)=>flat.slice(i*4,i*4+4))};
  }finally{bitmap.close();}
}

export async function assertGalleryHoloCheckbox(api){
  const call=(fn,...args)=>api.evaluate('('+fn.toString()+')('+args.map(x=>JSON.stringify(x)).join(',')+')');
  const read=(id,install=false)=>call(readHoloCheckbox,formId,ids,key,id,install);
  const select=async value=>call((value)=>{
    const label=[...document.querySelectorAll('.arise-docs-showcase-controls label')].find(e=>e.textContent.trim()==='Variant');
    const control=label?.control;
    if(!(control instanceof HTMLSelectElement)||![...control.options].some(o=>o.value===value))throw Error('actual variant selection');
    if(control.value!==value){control.value=value;control.dispatchEvent(new Event('change',{bubbles:true}));}
  },value);
  const keyboard=async(key,code,n,text)=>{const params={key,code,windowsVirtualKeyCode:n,nativeVirtualKeyCode:n};
    await api.send('Input.dispatchKeyEvent',{type:'keyDown',...params,...(text?{text,unmodifiedText:text}:{})});
    await api.send('Input.dispatchKeyEvent',{type:'keyUp',...params});};
  const tab=()=>keyboard('Tab','Tab',9);
  const space=()=>keyboard(' ','Space',32,' ');
  const scroll=id=>call(id=>document.getElementById(id).scrollIntoView({block:'center',inline:'nearest',behavior:'instant'}),id);
  const observe=async(id,settings,focus=true)=>{await scroll(id);await api.settle();return api.poll('actual native Holo checkbox '+id+' '+JSON.stringify(settings),async()=>{
    const s=await read(id);if(!s||s.pending)return null;verifyHoloCheckboxState(s,{...settings,id,focus});return s;
  });};
  const capture=async(id,settings)=>{
    const state=await observe(id,settings),mark=verifyHoloCheckboxState(state,{...settings,id});
    assert.ok(mark);
    const groups=holoCheckboxPoints(state),clip=holoGlyphClip(state,mark);
    const png=async(groups)=>{const {data}=await api.send('Page.captureScreenshot',{format:'png',fromSurface:true,captureBeyondViewport:false});
      assert.ok(data,'actual Holo native PNG');return call(pngPixels,data,state.width,state.height,groups,clip);};
    const before=await png(groups);assert.deepEqual(await read(id),state,'native witness unchanged across original screenshot');
    const physical=verifyHoloCheckboxPixels(state,before.samples);
    const target='#'+id+' svg.lucide-'+mark.kind;
    let quiet;
    try{
      await call(sel=>document.querySelector(sel).style.visibility='hidden',target);await api.settle();
      const hidden=await read(id),{markers,...peer}=hidden,{markers:original,...base}=state;
      assert.deepEqual(peer,base,'hiding generated glyph preserves every native host/role/paint receipt');
      const hiddenMark=markers.find(m=>m.kind===mark.kind);
      assert.ok(hiddenMark&&hiddenMark.visibility==='hidden');
      assert.deepEqual(hiddenMark.box,mark.box);assert.deepEqual(hiddenMark.path,mark.path);assert.deepEqual(hiddenMark.stroke,mark.stroke);
      quiet=await png(null);assert.deepEqual(await read(id),hidden,'same native quiet state');
    }finally{
      await call((sel,old)=>{const m=document.querySelector(sel);if(old===null)m.removeAttribute('style');else m.setAttribute('style',old);},target,mark.ownStyle);
      await api.settle();
    }
    const restored=await png(null);assert.deepEqual(await read(id),state,'original native state restored');
    return {...physical,...await verifyHoloGlyphCapture(state,mark,clip,before.glyph,quiet.glyph,restored.glyph,()=>call(readHoloGlyphDiagnostic,target))};
  };
  const receipts=[],proxyLifecycle=[];
  const cycle=async(width,variant,forced,reduced,initialMixedProxy=false)=>{
    await api.viewport(width);await api.setMedia(forced,reduced);await select(variant);
    await api.click('#holo-checkbox-reset');await api.settle();
    await tab();
    let settings={width,variant,forced,reduced,states:['unchecked','indeterminate'],initialMixedProxy};
    const before=await observe(ids[0],settings);await space();
    settings={...settings,states:['checked','indeterminate']};
    receipts.push({width,variant,forced,mark:'checked',...await capture(ids[0],settings)});
    await tab();receipts.push({width,variant,forced,mark:'mixed',...await capture(ids[1],settings)});
    await space();settings={...settings,states:['checked','checked'],initialMixedProxy:false};await observe(ids[1],settings);
    await space();settings={...settings,states:['checked','unchecked']};const after=await observe(ids[1],settings);
    assert.deepEqual(after.events.slice(before.events.length),[[ids[0],' ',true],[ids[1],' ',true],[ids[1],' ',true]],'actual trusted native Spaces');
    await api.click('#holo-checkbox-reset');await api.settle();
    await scroll(ids[0]);const reset=await observe(ids[0],{...settings,states:['unchecked','indeterminate']},false);
    proxyLifecycle.push({width,variant,forced,beforeMixed:before.rows[1].mixed,resetMixed:reset.rows[1].mixed});
  };
  try{
    await api.viewport(1440);await api.setMedia(false,false);
    await api.visit('/ui/checkbox','Boolean(document.getElementById('+JSON.stringify(formId)+')?.querySelector("#checkbox-holo-frame-mixed"))');
    assert.ok((await read(ids[0],true))?.same,'actual mounted Holo native form controls');
    await cycle(1440,'default',false,false,true);
    await cycle(320,'primary',false,true);
    await cycle(320,'primary',true,true);
    console.log('PASS: native Holo Checkbox physical square edge, distinct check/mixed marks, focus and trusted Space/FormData/reset '+JSON.stringify(receipts));
    console.log('PASS: actual Radix Holo hidden mixed proxy before activation and after native reset '+JSON.stringify(proxyLifecycle));
  }finally{
    try{await api.evaluate('(()=>{window['+JSON.stringify(key)+']?.cleanup();delete window['+JSON.stringify(key)+'];})()');}
    finally{try{await select('default');}finally{try{await api.setMedia(false,false);}finally{await api.viewport(1440);await api.settle();}}}
  }
}
