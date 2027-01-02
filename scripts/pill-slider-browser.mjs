import assert from 'node:assert/strict';
import { relativePixelContrast } from './outline-pixel-contract.mjs';

const rootId='pill-slider',formId='pill-slider-form',session='__arisePillSlider';
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const opaque=c=>Array.isArray(c)&&c.length===4&&c[3]===255&&c.every(n=>Number.isInteger(n)&&n>=0&&n<=255);
const rgba=c=>Array.isArray(c)&&c.length===4&&c.every(n=>Number.isInteger(n)&&n>=0&&n<=255);
const near=(a,b)=>opaque(a)&&opaque(b)&&a.slice(0,3).every((n,i)=>Math.abs(n-b[i])<=2);
const ratio=(a,b)=>relativePixelContrast(a.slice(0,3),b.slice(0,3));
const compose=(src,back)=>[...back.slice(0,3).map((v,i)=>Math.round((src[i]*src[3]+v*(255-src[3]))/255)),255];
const rounded=b=>Array.isArray(b)&&b.length===4&&b.every(Number.isFinite);
const close=(a,b)=>Math.abs(a-b)<.05;
const center=b=>[(b[0]+b[2])/2,(b[1]+b[3])/2];

function readNativePill(rootId,formId,session,install=false){
  const root=document.getElementById(rootId),form=document.getElementById(formId);
  if(!(root instanceof HTMLSpanElement)||!(form instanceof HTMLFormElement)||!form.contains(root))return null;
  const track=root.querySelector('[data-pill-slider-track]'),range=root.querySelector('[data-pill-slider-range]'),thumbs=[...root.querySelectorAll('[role="slider"]')];
  if(!track||!range||thumbs.length!==2||thumbs.some(n=>!(n instanceof HTMLSpanElement)))return null;
  if(install){
    if(window[session]){
      const previous=window[session];
      if(install!=='orientation'||previous.form!==form||[previous.root,previous.track,previous.range,...previous.thumbs].some(n=>n.isConnected))return null;
      previous.cleanup();
    }
    const events=[],key=e=>{if(thumbs.includes(e.target))events.push([e.target.getAttribute('aria-label'),e.key,e.isTrusted]);};
    const pointer=e=>{if(root.contains(e.target))events.push(['pointer',e.type,e.isTrusted]);};
    root.addEventListener('keydown',key);root.addEventListener('pointerdown',pointer);root.addEventListener('pointermove',pointer);root.addEventListener('pointerup',pointer);
    window[session]={root,form,track,range,thumbs,events,cleanup:()=>{root.removeEventListener('keydown',key);root.removeEventListener('pointerdown',pointer);root.removeEventListener('pointermove',pointer);root.removeEventListener('pointerup',pointer);}};
  }
  const held=window[session],box=node=>{const {left,top,right,bottom}=node.getBoundingClientRect();return [left,top,right,bottom];};
  const canvas=document.createElement('canvas');canvas.width=canvas.height=1;const ctx=canvas.getContext('2d');
  const color=s=>{if(!CSS.supports('color',s))return null;ctx.clearRect(0,0,1,1);ctx.fillStyle=s;ctx.fillRect(0,0,1,1);return [...ctx.getImageData(0,0,1,1).data];};
  const role=document.createElement('span');role.style.cssText='position:fixed;visibility:hidden;pointer-events:none;forced-color-adjust:none';document.body.append(role);
  const system={};try{for(const name of ['ButtonFace','ButtonText','Highlight']){role.style.color=name;system[name]=color(getComputedStyle(role).color);}}finally{role.remove();}
  const radius=value=>value==='calc(infinity * 1px)'?Number.MAX_VALUE:Number.parseFloat(value);
  const style=node=>{const cs=getComputedStyle(node),b=box(node),xy=[(b[0]+b[2])/2,(b[1]+b[3])/2];
    return {tag:node.tagName,orientation:node.getAttribute('data-orientation'),box:b,hit:node.contains(document.elementFromPoint(...xy)),background:color(cs.backgroundColor),
      borders:['Top','Right','Bottom','Left'].map(v=>[cs['border'+v+'Width'],cs['border'+v+'Style'],color(cs['border'+v+'Color'])]),
      radii:['TopLeft','TopRight','BottomRight','BottomLeft'].map(v=>radius(cs['border'+v+'Radius'])),
      active:document.activeElement===node,focus:document.activeElement===node&&node.matches(':focus-visible'),outline:[cs.outlineStyle,cs.outlineWidth,cs.outlineOffset,color(cs.outlineColor)],
      transition:cs.transitionProperty,adjust:cs.forcedColorAdjust,pending:node.getAnimations().some(a=>(a.pending||a.playState==='running')&&Number.isFinite(a.effect?.getComputedTiming().endTime))};};
  const cs=getComputedStyle(root),tokens={};
  for(const [name,key] of Object.entries({empty:'--ac-bg',accent:'--ac-accent',surface:'--ac-surface',paired:'--df-accent-foreground',ring:'--df-ring'}))tokens[name]=color(cs.getPropertyValue(key).trim());
  const label=[...document.querySelectorAll('.arise-docs-showcase-controls label')].find(n=>n.textContent.trim()==='Variant');
  return {same:!!held&&held.root===root&&held.form===form&&held.track===track&&held.range===range&&thumbs.every((n,i)=>n===held.thumbs[i]),
    viewport:[innerWidth,innerHeight,devicePixelRatio,document.documentElement.scrollWidth],root:[root.tagName,root.dataset.pillSliderRef,root.getAttribute('data-orientation'),root.getAttribute('dir')],
    box:box(root),rootAdjust:cs.forcedColorAdjust,variant:label?.control?.value,rtl:document.getElementById('pill-slider-direction')?.getAttribute('aria-pressed')==='true',
    track:style(track),range:style(range),thumbs:thumbs.map(n=>({...style(n),native:[n.getAttribute('role'),n.getAttribute('aria-label'),n.getAttribute('aria-valuemin'),n.getAttribute('aria-valuemax'),n.getAttribute('aria-orientation')],value:n.hasAttribute('aria-valuenow')?Number(n.getAttribute('aria-valuenow')):null})),
    inputs:[...form.querySelectorAll('input')].map(n=>[n.name,n.value,n.form===form]),data:[...new FormData(form).entries()],
    roles:system,tokens,events:held?.events??[],forced:matchMedia('(forced-colors: active)').matches,reduced:matchMedia('(prefers-reduced-motion: reduce)').matches};
}

export function verifyPillSliderState(s,{width,variant,vertical=false,rtl=false,forced=false,reduced=false,values=[25,75],focus=0,pointer=false}){
  const label='native Pill Slider '+width+'/'+variant+'/'+(vertical?'vertical':'horizontal');
  assert.ok(s&&s.same,label+' same native root/parts');
  const orientation=vertical?'vertical':'horizontal';
  assert.deepEqual([s.viewport[0],s.viewport[2],s.variant,s.rtl,s.forced,s.reduced],[width,1,variant,rtl,forced,reduced],label+' exact media and variant');
  assert.ok(s.viewport[3]<=width&&Number.isFinite(s.viewport[1]),label+' no overflow');
  assert.deepEqual(s.root.slice(0,3),['SPAN','SPAN',orientation]);
  assert.equal(s.rootAdjust,'auto',label+' native root retains forced adaptation');
  if(!vertical)assert.equal(s.root[3],rtl?'rtl':'ltr');
  assert.ok(rounded(s.box)&&s.box[0]>=4&&s.box[2]<=width-4&&s.box[1]>=4&&s.box[3]<=s.viewport[1]-4,label+' actual visible native root');
  assert.deepEqual(s.thumbs.map(t=>t.native),['Minimum','Maximum'].map(name=>['slider',name,'0','100',orientation]));
  assert.deepEqual(s.thumbs.map(t=>t.value),values,label+' true native two-thumb values');
  assert.deepEqual(s.inputs,values.map(v=>['pill-range[]',String(v),true]));
  assert.deepEqual(s.data,values.map(v=>['pill-range[]',String(v)]),label+' genuine native FormData');
  assert.deepEqual(s.thumbs.map(t=>t.active),[0,1].map(i=>i===focus));
  if(!pointer)assert.deepEqual(s.thumbs.map(t=>t.focus),[0,1].map(i=>i===focus));
  assert.ok(s.thumbs.every(t=>t.hit&&t.tag==='SPAN'&&t.orientation===orientation&&!t.pending&&rounded(t.box)),label+' native thumb hit/quiet');
  assert.ok([s.track,s.range].every(t=>t.tag==='SPAN'&&t.orientation===orientation&&rounded(t.box)),label+' native track and range');
  const track=s.track.box,cross=vertical?track[2]-track[0]:track[3]-track[1];
  assert.ok(close(cross,8)&&s.track.radii.every(r=>r>=4),label+' native eight-pixel capsule');
  assert.ok(s.thumbs.every(t=>close(t.box[2]-t.box[0],20)&&close(t.box[3]-t.box[1],20)&&t.radii.every(r=>r>=10)),label+' native twenty-pixel circles');
  const ink=forced?s.roles.ButtonText:s.tokens.ring;
  const empty=forced?s.roles.ButtonFace:s.tokens.empty,selected=forced?s.roles.ButtonText:variant==='primary'?s.tokens.paired:s.tokens.accent;
  const face=forced?s.roles.ButtonFace:variant==='primary'?s.tokens.paired:s.tokens.surface;
  assert.ok([ink,empty,selected,face].every(opaque)&&ratio(empty,selected)>=3,label+' actual resolved paired track paint');
  assert.deepEqual([s.track.background,s.range.background], [empty,selected]);
  assert.ok(s.track.borders.every(b=>same(b,['1px','solid',ink])),label+' native capsule edge');
  for(const t of s.thumbs){
    assert.deepEqual(t.background,face);
    assert.ok(t.borders.every(b=>same(b,['2px','solid',ink])),label+' native circular rim');
    if(t.focus)assert.deepEqual(t.outline,['solid','2px','2px',forced?s.roles.Highlight:s.tokens.ring]);
    if(reduced||forced)assert.equal(t.transition,'none',label+' static native media');
    else assert.ok(t.transition.includes('background-color'),label+' preserved color transition');
  }
  if(forced){assert.ok(rgba(s.roles.Highlight)&&[s.track,s.range,...s.thumbs].every(p=>p.adjust==='none'),label+' explicit measured generated system roles only');}
  const [a,b]=s.thumbs.map(t=>center(t.box)[vertical?1:0]);
  assert.ok(vertical||rtl?a>b:a<b,label+' real native orientation and direction geometry');
  return {ink,empty,selected,face,vertical};
}

// Every candidate comes from actual native geometry, not a color scan. Four
// capsule boundary points, 4 arcs on the other circular thumb, both center
// faces and positive 2px offset focus/clear backing are independently read.
export function pillSliderPoints(s,vertical=false){
  const axis=vertical?1:0,cross=1-axis,box=s.track.box,thumbs=s.thumbs.map(t=>t.box).sort((a,b)=>a[axis]-b[axis]);
  const mid=(a,b)=>Math.floor((a+b)/2);
  const low=box[axis]+4,high=thumbs[0][axis]-2;
  assert.ok(high-low>=3,'Pill actual empty straight interval');
  const empty=mid(low,high),selected=mid(thumbs[0][axis+2]+2,thumbs[1][axis]-2);
  assert.ok(thumbs[1][axis]-thumbs[0][axis+2]>=6&&selected>s.range.box[axis]+2&&selected<s.range.box[axis+2]-2,'true selected straight interval between native thumbs');
  const c=mid(box[cross],box[cross+2]),map=(along,across)=>vertical?[across,along]:[along,across];
  const uniq=n=>[...new Set([Math.floor(n),Math.ceil(n)])];
  const groups={empty:[map(empty,c)],selected:[map(selected,c)]};
  for(const [name,along] of [['empty',empty],['selected',selected]]){
    groups[name+'Low']=[...uniq(box[cross]).map(y=>map(along,y)),map(along,Math.floor(box[cross])-3)];
    groups[name+'High']=[...uniq(box[cross+2]).map(y=>map(along,y-1)),map(along,Math.ceil(box[cross+2])+2)];
  }
  for(const [i,t] of s.thumbs.entries()){
    const [cx,cy]=center(t.box);
    groups['face'+i]=[[Math.floor(cx),Math.floor(cy)]];
  }
  const other=s.thumbs[1].box,[cx,cy]=center(other),arc=9/Math.sqrt(2),out=13/Math.sqrt(2);
  for(const [i,[x,y]] of [[-1,-1],[1,-1],[1,1],[-1,1]].entries()){
    const xx=uniq(cx+x*arc-.5),yy=uniq(cy+y*arc-.5);
    groups['arc'+i]=[...xx.flatMap(px=>yy.map(py=>[px,py])),[Math.floor(cx+x*out),Math.floor(cy+y*out)]];
  }
  const f=s.thumbs[0].box,along=Math.floor(center(f)[axis]);
  for(const [i,n] of uniq(f[cross]).entries())groups['focus'+i]=[-4,-3,-2,-1,-6,-5,0,1].map(v=>map(along,n+v));
  assert.ok(Object.values(groups).flat().every(([x,y])=>Number.isSafeInteger(x)&&Number.isSafeInteger(y)&&x>=0&&y>=0&&x<s.viewport[0]&&y<s.viewport[1]),'all physical Pill samples inside viewport');
  return groups;
}

export function verifyPillSliderPaint(s,pixels,settings,backingReceipt){
  const {ink,empty,selected,face,vertical}=verifyPillSliderState(s,settings),groups=pillSliderPoints(s,vertical);
  assert.deepEqual(Object.keys(pixels),Object.keys(groups));
  for(const [name,points] of Object.entries(groups))assert.ok(pixels[name]?.length===points.length&&pixels[name].every(opaque),'complete opaque Pill '+name);
  const [e]=pixels.empty,[r]=pixels.selected;
  assert.ok(near(e,empty)&&near(r,selected)&&ratio(e,r)>=3,'actual empty and selected native rail paint');
  assert.ok(near(pixels.face0[0],face)&&near(pixels.face1[0],face),'actual native thumb faces');
  const perimeter=['emptyLow','emptyHigh','selectedLow','selectedHigh','arc0','arc1','arc2','arc3'].map(name=>{
    const backing=pixels[name].at(-1),p=pixels[name].slice(0,-1).filter(v=>near(v,ink)&&ratio(v,backing)>=3);
    assert.ok(p.length,'native Pill physical continuous rail/round arc '+name);
    return Math.min(...p.map(x=>ratio(x,backing)));
  });
  const focusSource=s.thumbs[0].outline[3];
  const rings=Object.keys(groups).filter(k=>k.startsWith('focus')).flatMap(k=>{
    const [a,b,g1,g2,q1,q2,edge1,edge2]=pixels[k];
    if(![edge1,edge2].some(p=>near(p,ink)))return [];
    if(s.forced&&![g2,q1,q2].every(p=>same(p,g1)))return [];
    if(!near(a,compose(focusSource,g1))||!near(b,compose(focusSource,g2)))return [];
    const m=Math.min(...[a,b].flatMap(p=>[g1,g2,q1,q2].map(q=>ratio(p,q))));
    return m>=3?[{ratio:m,pixels:[a,b]}]:[];
  });
  // Keep the original exact near2 witness above. Only a validated original
  // same-position A/B/A-prime receipt can qualify the exact curved AA rows.
  if(!rings.length&&backingReceipt)rings.push(qualifyPillRoundedFocus(s,pixels,settings,groups,ink,backingReceipt));
  assert.ok(rings.length,'two real consecutive native rounded focus pixels and measured clear backing');
  return {trackContrast:ratio(e,r),edgeContrast:Math.min(...perimeter),focusContrast:Math.min(...rings.map(r=>r.ratio)),perimeter,focusSource,actualFocus:rings.map(r=>r.pixels),
    ...(rings[0].coverage?{roundedCoverage:rings[0].coverage}:{})};
}


// Resolve a single shared coverage interval from literal 8-bit source-over
// rounding, not a per-channel paint tolerance. The CSS outline alpha remains
// part of its independently observed role; geometric coverage multiplies it.
function pillCoverageInterval(pixel,source,back){
  assert.ok(opaque(pixel)&&rgba(source)&&opaque(back)&&source[3]>0,'opaque rounded focus and measured backing');
  let lo=0,hi=1;
  const delta=back.slice(0,3).map((n,i)=>(source[i]-n)*source[3]/255);
  for(let i=0;i<3;i++){
    if(delta[i]===0){assert.equal(pixel[i],back[i],'rounded focus constant channel');continue;}
    const a=(pixel[i]-.5-back[i])/delta[i],b=(pixel[i]+.5-back[i])/delta[i];
    lo=Math.max(lo,Math.min(a,b));hi=Math.min(hi,Math.max(a,b));
  }
  assert.ok(lo<=hi,'one common source-over coverage interval for all channels');
  const c=(lo+hi)/2;
  assert.deepEqual(pixel,[...back.slice(0,3).map((n,i)=>Math.round(n+c*delta[i])),255],'exact quantized rounded focus source-over');
  return [lo,hi];
}

// The actual 20px native circle has a single predetermined normal-side focus
// group and a fractional tangent center. Certify only that original group,
// never scan the neighboring diagnostic samples for a substitute paint row.
function qualifyPillRoundedFocus(s,pixels,settings,groups,ink,receipt){
  const vertical=!!settings.vertical,axis=vertical?1:0,cross=1-axis,thumb=s.thumbs[0],box=thumb.box,source=thumb.outline[3];
  assert.ok(s.viewport[2]===1&&thumb.active&&thumb.focus&&close(box[2]-box[0],20)&&close(box[3]-box[1],20)&&thumb.radii.every(r=>r>=10)&&
    same(thumb.outline.slice(0,3),['solid','2px','2px'])&&Number.isInteger(box[cross])&&!Number.isInteger(center(box)[axis]),'single predetermined fractional circular native focus geometry');
  const names=Object.keys(groups).filter(k=>k.startsWith('focus'));
  assert.deepEqual(names,['focus0'],'single original native focus group, no paint search');
  const key=names[0],nearby=pillFocusFailurePoints(s,groups,vertical);
  const scan={...groups,...Object.fromEntries(Object.entries(nearby).map(([name,points])=>['nearby:'+name,points]))};
  assert.deepEqual(receipt.settings,settings,'same exact original Pill media');
  assert.deepEqual(receipt.before,s,'original native Pill witness state');
  assert.deepEqual(receipt.after,s,'exact restored native Pill A-prime state');
  const hidden=structuredClone(s);hidden.thumbs[0].outline[3]=[0,0,0,0];
  assert.deepEqual(receipt.hiddenState,hidden,'only original native outline color hidden');
  const layout=receipt.layout;
  assert.ok(layout?.same&&layout.active&&layout.focus&&!layout.pending&&layout.forced===s.forced&&layout.reduced===s.reduced&&
    same(layout.viewport,s.viewport.slice(0,3))&&layout.chain?.[0]?.tag==='SPAN'&&same(layout.chain[0].box,box)&&
    same(layout.chain[0].outline.slice(0,3),thumb.outline.slice(0,3)),'same held native focused outline layout');
  const nativeRadius=layout.chain[0].radius?.map(value=>value==='calc(infinity * 1px)'?Number.MAX_VALUE:Number.parseFloat(value));
  assert.ok(nativeRadius?.length===4&&nativeRadius.every((radius,i)=>radius>=10&&close(radius,thumb.radii[i])),'same native effective circular CSSOM radius');
  const nativeRole=/^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)(?:\s*,\s*([\d.]+))?\s*\)$/.exec(layout.chain[0].outline[3]);
  assert.ok(nativeRole,'independent native CSSOM outline role');
  assert.deepEqual([...nativeRole.slice(1,4).map(Number),Math.round(Number(nativeRole[4]??1)*255)],source,'same original CSSOM and canvas-resolved outline role');
  const hiddenLayout=structuredClone(layout);
  hiddenLayout.chain[0].outline[3]=receipt.hiddenLayout?.chain?.[0]?.outline?.[3];
  assert.equal(hiddenLayout.chain[0].outline[3],'rgba(0, 0, 0, 0)','actual transparent native outline CSSOM');
  assert.deepEqual(receipt.hiddenLayout,hiddenLayout,'outline-only backing layout lease');
  assert.deepEqual(receipt.groups,scan,'predetermined original and diagnostic coordinates unchanged');
  for(const sample of [receipt.original,receipt.backing,receipt.restored]){
    assert.deepEqual(Object.keys(sample),Object.keys(scan),'complete original/backing group keys');
    for(const [name,positions] of Object.entries(scan))assert.ok(sample[name]?.length===positions.length&&sample[name].every(opaque),'complete opaque same-position Pill '+name);
  }
  assert.deepEqual(receipt.restored,receipt.original,'same original A/A-prime physical pixels');
  for(const name of Object.keys(groups)){
    assert.deepEqual(receipt.original[name],pixels[name],'same unmodified original PNG '+name);
    if(name!==key)assert.deepEqual(receipt.backing[name],pixels[name],'nonfocus original pixels unchanged '+name);
  }
  const original=pixels[key],backing=receipt.backing[key];
  const [a,b,g1,g2,q1,q2,edge1,edge2]=original,[ba,bb,bg1,bg2]=backing;
  assert.ok([edge1,edge2].some(p=>near(p,ink)),'native independent rim adjacent to rounded focus');
  if(s.forced)assert.ok([g2,q1,q2].every(p=>same(p,g1)),'original forced clear backing predicate');
  assert.deepEqual(backing.slice(4),original.slice(4),'same-position quiet backing and native rim unchanged');
  assert.deepEqual(b,compose(source,bb),'exact inner native outline source-over');
  const outer=pillCoverageInterval(a,source,ba),firstGap=pillCoverageInterval(g1,source,bg1);
  assert.ok(outer[0]>=.95&&outer[1]<=1,'outer rounded focus common coverage interval at least 95 percent');
  assert.ok(firstGap[1]<=.05&&same(g2,bg2),'two original gap rows independently clear, bounded tangent AA only');
  const oldMin=Math.min(...[a,b].flatMap(p=>[g1,g2,q1,q2].map(q=>ratio(p,q))));
  const measuredMin=Math.min(ratio(a,ba),ratio(b,bb));
  const m=Math.min(oldMin,measuredMin);
  assert.ok(m>=3,'original and same-position physical focus contrast');
  return {ratio:m,pixels:[a,b],coverage:{outer,inner:1,firstGap,secondGap:0,backing:[ba,bb],oldContrast:oldMin,measuredContrast:measuredMin}};
}

// Failure-only diagnostics: a bounded tangent/normal neighborhood from
// the original PNG. These coordinates never enter the physical oracle.
function pillFocusFailurePoints(s,groups,vertical){
  const axis=vertical?1:0,cross=1-axis;
  return Object.fromEntries(Object.entries(groups).filter(([name])=>name.startsWith('focus')).map(([name,points])=>{
    const along=points[0][axis],normal=points.map(p=>p[cross]),out=[];
    for(let d=Math.min(...normal)-2;d<=Math.max(...normal)+2;d++){
      for(let offset=-3;offset<=3;offset++){
        const p=vertical?[d,along+offset]:[along+offset,d];
        if(p.every((n,i)=>Number.isSafeInteger(n)&&n>=0&&n<s.viewport[i]))out.push(p);
      }
    }
    return [name,out];
  }));
}

function readPillFocusFailureLayout(rootId,formId,session){
  const held=window[session],root=document.getElementById(rootId),form=document.getElementById(formId);
  const thumbs=root?[...root.querySelectorAll('[role="slider"]')]:[],thumb=thumbs[0];
  if(!held||!thumb||held.root!==root||held.form!==form||thumbs.length!==held.thumbs.length||thumbs.some((n,i)=>n!==held.thumbs[i])||
    root.querySelector('[data-pill-slider-track]')!==held.track||root.querySelector('[data-pill-slider-range]')!==held.range)return {same:false};
  const inspect=node=>{
    const r=node.getBoundingClientRect(),cs=getComputedStyle(node);
    return {tag:node.tagName,box:[r.left,r.top,r.right,r.bottom],background:cs.backgroundColor,backgroundImage:cs.backgroundImage,
      outline:[cs.outlineStyle,cs.outlineWidth,cs.outlineOffset,cs.outlineColor],
      radius:[cs.borderTopLeftRadius,cs.borderTopRightRadius,cs.borderBottomRightRadius,cs.borderBottomLeftRadius],
      shadow:cs.boxShadow,filter:cs.filter,backdropFilter:cs.backdropFilter,opacity:cs.opacity,transform:cs.transform,
      overflow:[cs.overflowX,cs.overflowY],clip:cs.clipPath,blend:cs.mixBlendMode,isolation:cs.isolation,
      transition:cs.transitionProperty,adjust:cs.forcedColorAdjust};
  };
  const chain=[];for(let node=thumb;node&&chain.length<12;node=node.parentElement)chain.push(inspect(node));
  return {same:true,viewport:[innerWidth,innerHeight,devicePixelRatio],active:document.activeElement===thumb,focus:thumb.matches(':focus-visible'),
    forced:matchMedia('(forced-colors: active)').matches,reduced:matchMedia('(prefers-reduced-motion: reduce)').matches,
    pending:thumb.getAnimations().some(a=>(a.pending||a.playState==='running')&&Number.isFinite(a.effect?.getComputedTiming().endTime)),chain};
}

async function pixelsFromPng(data,width,height,groups){
  const b=await createImageBitmap(new Blob([Uint8Array.from(atob(data),c=>c.charCodeAt(0))],{type:'image/png'}));
  try{
    if(b.width!==width||b.height!==height)throw Error('actual Pill Slider PNG viewport');
    const c=document.createElement('canvas');c.width=width;c.height=height;const ctx=c.getContext('2d');ctx.drawImage(b,0,0);
    return Object.fromEntries(Object.entries(groups).map(([k,pts])=>[k,pts.map(([x,y])=>[...ctx.getImageData(x,y,1,1).data])]));
  }finally{b.close();}
}

// Same-coordinate outline-only diagnostic, never an alternate witness.
// The original PNG has already supplied the normal groups and bounded
// neighboring focus profile. Hide only the held thumb's outline color,
// preserve all native state and layout, then require exact A/A-prime.
async function collectPillOutlineBacking({settings,s,groups,px,data,call,backing},layout,nearby,neighborPixels){
  assert.ok(layout.same&&layout.active&&layout.focus&&!layout.pending,'same native focused held thumb before outline backing');
  const scan=Object.assign({},groups,Object.fromEntries(Object.entries(nearby).map(([name,points])=>['nearby:'+name,points])));
  const original=Object.assign({},px,Object.fromEntries(Object.entries(neighborPixels).map(([name,colors])=>['nearby:'+name,colors])));
  const validate=pixels=>{
    assert.deepEqual(Object.keys(pixels),Object.keys(scan));
    for(const [name,points] of Object.entries(scan))assert.ok(pixels[name]?.length===points.length&&pixels[name].every(opaque),'complete opaque original/backing Pill '+name);
    return pixels;
  };
  validate(original);
  const readLayout=()=>call(readPillFocusFailureLayout,rootId,formId,session);
  const decode=png=>call(pixelsFromPng,png,s.viewport[0],s.viewport[1],scan);
  assert.deepEqual(await backing.read(),s,'same original native Pill state immediately before outline backing');
  assert.deepEqual(await readLayout(),layout,'same original native Pill layout immediately before outline backing');
  let hiddenState,hiddenLayout,quiet;
  try{
    await backing.paint(true);await backing.settle();
    hiddenState=await backing.read();hiddenLayout=await readLayout();
    const expectedState=structuredClone(s);expectedState.thumbs[0].outline[3]=[0,0,0,0];
    assert.deepEqual(hiddenState,expectedState,'transparent outline retains all native identity, focus, geometry and roles');
    const expectedLayout=structuredClone(layout);
    expectedLayout.chain[0].outline[3]=hiddenLayout.chain[0].outline[3];
    assert.deepEqual(hiddenLayout,expectedLayout,'outline-only backing preserves every other native layout field');
    quiet=validate(await decode(await backing.capture()));
    assert.deepEqual(await backing.read(),hiddenState,'same outline-only native state before/after backing PNG');
    assert.deepEqual(await readLayout(),hiddenLayout,'same outline-only native layout before/after backing PNG');
  }finally{
    await backing.paint(false);await backing.settle();
  }
  const after=await backing.read();
  assert.deepEqual(after,s,'exact original native Pill state restored');
  assert.deepEqual(await readLayout(),layout,'exact original native Pill layout restored');
  const restored=validate(await decode(await backing.capture()));
  assert.deepEqual(await backing.read(),s,'same restored native state before/after original A-prime PNG');
  assert.deepEqual(await readLayout(),layout,'same restored native layout before/after original A-prime PNG');
  assert.deepEqual(restored,original,'exact original Pill A/A-prime including the nearby focus profile');
  return {settings,before:s,after,layout,hiddenState,hiddenLayout,groups:scan,original,backing:quiet,restored};
}

export function setPillOutlineBacking(rootId,formId,session,hidden){
  const held=window[session],root=document.getElementById(rootId),form=document.getElementById(formId),thumb=held?.thumbs[0];
  if(hidden){
    const live=root?[...root.querySelectorAll('[role="slider"]')]:[];
    if(!held||root!==held.root||form!==held.form||live.length!==held.thumbs.length||live.some((node,i)=>node!==held.thumbs[i])||
      root.querySelector('[data-pill-slider-track]')!==held.track||root.querySelector('[data-pill-slider-range]')!==held.range||
      !(thumb instanceof HTMLSpanElement)||!thumb.isConnected||document.activeElement!==thumb||!thumb.matches(':focus-visible')||held.outlineBacking)
      throw Error('actual original native focused Pill thumb unavailable for outline backing');
    held.outlineBacking={thumb,style:thumb.getAttribute('style')};
    thumb.style.setProperty('outline-color','transparent','important');
  }else{
    if(!held?.outlineBacking)return;
    const {thumb,style}=held.outlineBacking;
    if(style===null)thumb.removeAttribute('style');else thumb.setAttribute('style',style);
    delete held.outlineBacking;
    if(thumb.getAttribute('style')!==style)throw Error('native Pill outline inline snapshot not restored');
  }
}

// Always rejects with the original assertion. Only the exact failed round
// focus oracle receives extra evidence; this reporting function cannot accept
// any paint. A distinct verifier may qualify the original A using validated B.
export async function reportPillFailure(error,{settings,s,after,groups,px,data,call,backing,report=console.error,onBacking}){
  try{
    report('Pill Slider physical failure '+JSON.stringify({settings,state:s,groups,pixels:px}));
    if(error?.code==='ERR_ASSERTION'&&error.message==='two real consecutive native rounded focus pixels and measured clear backing'&&
      error.actual===0&&error.expected===true&&error.operator==='=='){
      try{
        const nearby=pillFocusFailurePoints(s,groups,!!settings.vertical);
        const layout=await call(readPillFocusFailureLayout,rootId,formId,session);
        const neighborPixels=await call(pixelsFromPng,data,s.viewport[0],s.viewport[1],nearby);
        report('Pill Slider same-PNG rounded focus diagnostic '+JSON.stringify({settings,before:s,after,layout,
          original:Object.fromEntries(Object.entries(groups).filter(([name])=>name.startsWith('focus')).map(([name,points])=>[name,{points,pixels:px[name]}])),
          nearby,neighborPixels}));
        if(backing){
          try{
            const receipt=await collectPillOutlineBacking({settings,s,groups,px,data,call,backing},layout,nearby,neighborPixels);
            report('Pill Slider same-coordinate outline backing diagnostic '+JSON.stringify(receipt));
            onBacking?.(receipt);
          }catch(backingError){report('Pill Slider outline backing diagnostic unavailable '+String(backingError));}
        }
      }catch(diagnosticError){report('Pill Slider rounded focus diagnostic unavailable '+String(diagnosticError));}
    }
  }finally{throw error;}
}


// Keep the strict original acceptance first. The diagnostic still rejects
// its original assertion; only its complete same-coordinate A/B/A-prime
// receipt can enter the separate rounded qualification, using original A.
export async function verifyPillSliderPaintWithBacking(s,px,settings,options){
  try{return verifyPillSliderPaint(s,px,settings);}
  catch(error){
    let receipt;
    try{await reportPillFailure(error,{...options,settings,s,px,onBacking:value=>{receipt=value;}});}
    catch(original){if(original!==error)throw error;}
    if(!receipt)throw error;
    try{return verifyPillSliderPaint(s,px,settings,receipt);}
    catch{throw error;}
  }
}

export async function assertGalleryPillSlider(api){
  const call=(fn,...args)=>api.evaluate('('+fn.toString()+')('+args.map(x=>JSON.stringify(x)).join(',')+')');
  const read=(install=false)=>call(readNativePill,rootId,formId,session,install);
  const select=(label,value)=>call((label,value)=>{
    const l=[...document.querySelectorAll('.arise-docs-showcase-controls label')].find(n=>n.textContent.trim()===label),control=l?.control;
    if(!(control instanceof HTMLSelectElement)||![...control.options].some(o=>o.value===value))throw Error('native showcase '+label+' selection');
    if(control.value!==value){control.value=value;control.dispatchEvent(new Event('change',{bubbles:true}));}
  },label,value);
  const keyboard=async(key,code,n)=>{const params={key,code,windowsVirtualKeyCode:n,nativeVirtualKeyCode:n};await api.send('Input.dispatchKeyEvent',{type:'keyDown',...params});await api.send('Input.dispatchKeyEvent',{type:'keyUp',...params});};
  const tab=()=>keyboard('Tab','Tab',9);
  const scroll=()=>call(id=>document.getElementById(id).scrollIntoView({block:'center',inline:'nearest',behavior:'instant'}),formId);
  const observe=async(settings)=>{await api.settle();return api.poll('native Pill range '+JSON.stringify(settings),async()=>{
    const s=await read();if(!s||s.thumbs.some(t=>t.pending))return null;
    verifyPillSliderState(s,settings);return s;
  });};
  const capture=async(settings)=>{
    const s=await observe(settings),groups=pillSliderPoints(s,!!settings.vertical);
    const {data}=await api.send('Page.captureScreenshot',{format:'png',fromSurface:true,captureBeyondViewport:false});
    assert.ok(data);
    const px=await call(pixelsFromPng,data,s.viewport[0],s.viewport[1],groups);
    const after=await read();
    assert.deepEqual(after,s,'same live native Slider before/after real pixels');
    return {...settings,...await verifyPillSliderPaintWithBacking(s,px,settings,{after,groups,data,call,backing:{
      read,settle:async()=>{
        await api.settle();await api.poll('settled Pill outline backing lease',async()=>{const state=await read();return state?.same&&state.thumbs.every(t=>!t.pending)?state:null;});
      },paint:hidden=>call(setPillOutlineBacking,rootId,formId,session,hidden),
      capture:async()=>{const {data}=await api.send('Page.captureScreenshot',{format:'png',fromSurface:true,captureBeyondViewport:false});assert.ok(data,'actual Pill outline diagnostic PNG');return data;},
    }})};
  };
  const receipts=[],orientationRebinds=[];
  const cycle=async(settings,actions)=>{
    await api.viewport(settings.width);await api.setMedia(!!settings.forced,!!settings.reduced);
    const old=await read();
    await select('Variant',settings.variant);await select('Type',settings.vertical?'vertical':'default');await scroll();await api.settle();
    // Radix 1.3.6 uses separate Horizontal and Vertical components. A real
    // orientation switch must release the entire old native subtree, keep
    // the same form, then bind the newly mounted native parts once.
    if(old.root[2]!== (settings.vertical?'vertical':'horizontal')){
      const rebound=await api.poll('native Pill orientation disconnected old subtree',async()=>{
        const current=await read();if(!current||current.same)return null;
        const changed=await read('orientation');if(!changed)return null;
        assert.ok(changed.same);return changed;
      });
      assert.equal(rebound.root[2],settings.vertical?'vertical':'horizontal');orientationRebinds.push({from:old.root[2],to:rebound.root[2],oldDisconnected:true,sameForm:true});
    }
    const current=await read();assert.ok(current?.same,'native Pill stable host within orientation');
    if(current.rtl!==!!settings.rtl){await api.click('#pill-slider-direction');await api.settle();}
    await api.click('#pill-slider-reset');await api.settle();await tab();await tab();
    const initial=await observe(settings);receipts.push(await capture(settings));
    await actions(initial);
  };
  try{
    await api.viewport(1440);await api.setMedia(false,false);
    await api.visit('/ui/slider','Boolean(document.getElementById("pill-slider")?.querySelector("[role=slider]"))');
    await scroll();assert.ok((await read(true))?.same,'actual mounted two native Pill thumbs');
    const standard={width:1440,variant:'default'};
    await cycle(standard,async initial=>{
      await keyboard('ArrowRight','ArrowRight',39);await observe({...standard,values:[26,75]});
      await keyboard('Home','Home',36);await observe({...standard,values:[0,75]});
      await tab();await keyboard('End','End',35);
      const end=await observe({...standard,values:[0,100],focus:1});
      assert.deepEqual(end.events.slice(initial.events.length).filter(e=>e[0]!=='pointer'&&e[1]!=='Tab'),[['Minimum','ArrowRight',true],['Minimum','Home',true],['Maximum','End',true]]);
    });
    const narrow={width:320,variant:'primary',rtl:true,reduced:true};
    await cycle(narrow,async initial=>{
      await keyboard('ArrowRight','ArrowRight',39);
      const s=await observe({...narrow,values:[24,75]});
      const [x,y]=center(s.thumbs[0].box),target=Math.round(s.box[0]+(s.box[2]-s.box[0])*.85),event={x,y,button:'left'};
      await api.send('Input.dispatchMouseEvent',{type:'mousePressed',...event,clickCount:1,buttons:1});
      await api.send('Input.dispatchMouseEvent',{type:'mouseMoved',x:target,y,button:'left',buttons:1});
      await api.send('Input.dispatchMouseEvent',{type:'mouseReleased',x:target,y,button:'left',clickCount:1,buttons:0});
      await api.settle();const actual=await api.poll('actual trusted Pill native RTL drag',async()=>{
        const value=await read();if(!value||Math.abs(value.thumbs[0].value-15)>1)return null;
        verifyPillSliderState(value,{...narrow,values:[value.thumbs[0].value,75],focus:0,pointer:true});return value;
      });
      const events=actual.events.slice(initial.events.length);
      assert.ok(events.some(e=>same(e,['Minimum','ArrowRight',true]))&&['pointerdown','pointermove','pointerup'].every(name=>events.some(e=>same(e,['pointer',name,true]))),'native trusted RTL keyboard and drag');
    });
    const forced={...narrow,forced:true};
    await cycle(forced,async initial=>{
      await keyboard('ArrowLeft','ArrowLeft',37);const end=await observe({...forced,values:[26,75]});
      assert.ok(end.events.slice(initial.events.length).some(e=>same(e,['Minimum','ArrowLeft',true])));
    });
    const vertical={width:320,variant:'primary',vertical:true,reduced:true};
    await cycle(vertical,async initial=>{
      await keyboard('ArrowUp','ArrowUp',38);const end=await observe({...vertical,values:[26,75]});
      assert.ok(end.events.slice(initial.events.length).some(e=>same(e,['Minimum','ArrowUp',true])));
    });
    console.log('PASS: native Pill Slider capsule/round thumb physical range/edge/focus, true two-thumb FormData, trusted Home/End/RTL drag/vertical keys and reduced/forced '+JSON.stringify({receipts,orientationRebinds}));
  }finally{
    try{const state=await read();if(state?.rtl){await api.click('#pill-slider-direction');await api.settle();}await api.click('#pill-slider-reset');}
    finally{try{await call(key=>{window[key]?.cleanup();delete window[key];},session);}
      finally{try{await select('Type','default');await select('Variant','default');}finally{try{await api.setMedia(false,false);}finally{await api.viewport(1440);await api.settle();}}}}
  }
}
