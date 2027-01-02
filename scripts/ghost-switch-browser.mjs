import assert from 'node:assert/strict';
import { relativePixelContrast } from './outline-pixel-contract.mjs';

const selector='#switch-ghost';
const lease='__ariseGhostSwitch';
const rgba=c=>Array.isArray(c)&&c.length===4&&c.every(n=>Number.isInteger(n)&&n>=0&&n<=255);
const opaque=c=>rgba(c)&&c[3]===255;
const equal=(a,b)=>rgba(a)&&rgba(b)&&a.every((v,i)=>v===b[i]);
const near=(a,b,tolerance=2)=>opaque(a)&&opaque(b)&&a.slice(0,3).every((v,i)=>Math.abs(v-b[i])<=tolerance);
const over=(a,b)=>[...b.slice(0,3).map((v,i)=>Math.round((a[i]*a[3]+v*(255-a[3]))/255)),255];
const contrast=(a,b)=>relativePixelContrast(a.slice(0,3),b.slice(0,3));

function noShadow(value){
  if(value==='none')return true;
  if(typeof value!=='string'||!value)return false;
  return value.split(/, (?=rgba?\()/).every(layer=>{
    const m=/^(rgb|rgba)\((0|[1-9]\d{0,2}), (0|[1-9]\d{0,2}), (0|[1-9]\d{0,2})(?:, (0(?:\.\d+)?|1(?:\.0+)?))?\) 0px 0px 0px 0px$/.exec(layer);
    return !!m&&(m[1]==='rgba')===(m[5]!==undefined)&&m.slice(2,5).every(v=>Number(v)<=255);
  });
}

function readGhostSwitch(install=false){
  const root=document.getElementById('switch-ghost'),thumb=root?.querySelector(':scope > [data-state]');
  const demo=root?.closest('[data-ghost-switch-demo]'),palette=demo?.querySelector('select');
  const effects=document.querySelector('.arise-docs-showcase-controls button[aria-label="Effects"]');
  if(!(root instanceof HTMLButtonElement)||!(thumb instanceof HTMLSpanElement)||!(palette instanceof HTMLSelectElement)||!(effects instanceof HTMLButtonElement))return null;
  const form=root.form,proxy=form?.elements.namedItem('ghost-signal');
  if(install){
    window.__ariseGhostSwitch?.cleanup();
    const events=[],clickOrKey=e=>events.push([e.type,e.code??null,e.isTrusted,e.detail??null]);
    const transition=e=>{if(e.target===thumb&&['translate','transform'].includes(e.propertyName))events.push([e.type,e.propertyName,e.isTrusted,e.elapsedTime]);};
    root.addEventListener('click',clickOrKey);root.addEventListener('keydown',clickOrKey);
    const types=['transitionrun','transitionstart','transitionend','transitioncancel'];
    for(const type of types)thumb.addEventListener(type,transition);
    const active=document.activeElement;
    window.__ariseGhostSwitch={root,thumb,form,proxy,palette,active,events,cleanup:()=>{
      root.removeEventListener('click',clickOrKey);root.removeEventListener('keydown',clickOrKey);
      for(const type of types)thumb.removeEventListener(type,transition);
    }};
  }
  const held=window.__ariseGhostSwitch,cs=getComputedStyle(root),ts=getComputedStyle(thumb);
  const canvas=document.createElement('canvas');canvas.width=canvas.height=1;
  const context=canvas.getContext('2d');
  const decode=value=>{
    if(!CSS.supports('color',value))return null;
    context.clearRect(0,0,1,1);context.fillStyle=value;context.fillRect(0,0,1,1);
    return Array.from(context.getImageData(0,0,1,1).data);
  };
  const box=node=>{const b=node.getBoundingClientRect();return [b.left,b.top,b.right,b.bottom];};
  const bounds=box(root),hit=document.elementFromPoint((bounds[0]+bounds[2])/2,(bounds[1]+bounds[3])/2);
  const probe=document.createElement('i');probe.style.cssText='position:fixed;visibility:hidden;pointer-events:none;forced-color-adjust:none';
  document.body.append(probe);
  const system={};
  try{for(const role of ['Canvas','ButtonFace','ButtonText','Highlight']){probe.style.color=role;system[role]=decode(getComputedStyle(probe).color);}}
  finally{probe.remove();}
  const token=name=>cs.getPropertyValue(name).trim(),label=root.labels?.[0],paletteLabel=palette.labels?.[0];
  return {
    same:held?.root===root&&held?.thumb===thumb&&held?.form===form&&held?.proxy===proxy&&held?.palette===palette,
    native:[root.tagName,root.type,root.getAttribute('role'),root.dataset.ghostSwitchRef,root.tabIndex,root.dataset.ariseSwitchMotion,root.hasAttribute('animated'),thumb.tagName],
    form:[label?.control===root,label?.htmlFor===root.id,proxy instanceof HTMLInputElement&&proxy.type==='checkbox'&&proxy.form===form,proxy?.checked,proxy?.name,proxy?.value,proxy?.getAttribute('aria-hidden')],
    data:form?[...new FormData(form)]:null,checked:root.getAttribute('aria-checked'),state:[root.dataset.state,thumb.dataset.state],
    variant:demo.dataset.ghostSwitchVariant,explicitType:demo.dataset.ghostSwitchNativeType,palette:[palette.value,palette.tagName,palette.getAttribute('aria-label'),paletteLabel?.control===palette,[...palette.options].map(o=>o.value)],
    effects:effects.getAttribute('aria-pressed')==='true',width:innerWidth,height:innerHeight,dpr:devicePixelRatio,page:document.documentElement.scrollWidth,box:bounds,thumbBox:box(thumb),
    hit:hit===root||root.contains(hit),focus:document.activeElement===root&&root.matches(':focus-visible'),direction:cs.direction,
    border:['Top','Right','Bottom','Left'].map(side=>[cs['border'+side+'Width'],cs['border'+side+'Style'],decode(cs['border'+side+'Color'])]),
    radius:['TopLeft','TopRight','BottomRight','BottomLeft'].flatMap(side=>[parseFloat(cs['border'+side+'Radius']),parseFloat(ts['border'+side+'Radius'])]),
    outline:[cs.outlineStyle,cs.outlineWidth,cs.outlineOffset],focusInk:decode(cs.outlineColor),
    track:decode(cs.backgroundColor),ink:decode(ts.backgroundColor),
    roles:{surface:decode(token('--gh-surface')),quiet:decode('color-mix(in oklab, '+token('--gh-surface')+' 50%, transparent)'),reveal:decode(token('--gh-surface-hover')),
      text:decode(token('--gh-text')),revealInk:decode(token('--gh-text-hover')),edge:decode(token('--df-ring'))},system,
    forced:matchMedia('(forced-colors: active)').matches,reduced:matchMedia('(prefers-reduced-motion: reduce)').matches,
    transition:[cs.transitionProperty,ts.transitionProperty],duration:[cs.transitionDuration,ts.transitionDuration],
    pending:[root,thumb].some(node=>node.getAnimations().some(a=>a.pending||a.playState==='running')),
    adjust:ts.forcedColorAdjust,shadow:[cs.boxShadow,ts.boxShadow],events:held?.events??[],
  };
}

export function ghostSwitchPoints(s){
  const [l,t,r,b]=s.box,[pl,pt,pr,pb]=s.thumbBox;
  const x=Math.floor((l+r)/2),y=Math.floor((t+b)/2),tx=Math.floor((pl+pr)/2),ty=Math.floor((pt+pb)/2);
  const trackX=Math.floor(s.checked==='true'?(l+pl)/2:(pr+r)/2);
  // Predetermine the inner cell of each native 2px rim from the nearest
  // snapped box edge. At DPR1 the inner intervals are [L+1,L+2) and
  // [R-2,R-1), equally on the vertical axis. Do not search pixels: the
  // measured fractional .1875 outer cell was antialiased, while these
  // symmetric inner cells match all four original native rim roles.
  const [L,T,R,B]=s.box.map(Math.round);
  const edges=[[x,T+1],[R-2,y],[x,B-2],[L+1,y]];
  const outside=[[x,Math.floor(t)-7],[Math.ceil(r)+7,y],[x,Math.ceil(b)+7],[Math.floor(l)-7,y]];
  // The native outline is 2px wide with a 2px offset. Predetermine the
  // inner outline and inner gap cells from the same nearest snapped box
  // edges as the rim. For .1875, the original right outer focus/gap cells
  // were antialiased; these symmetric inner cells are not a pixel search.
  const focus=[[x,T-3],[R+2,y],[x,B+2],[L-3,y]];
  const gap=[[x,T-1],[R,y],[x,B],[L-1,y]];
  const corners=[[Math.floor(l)+1,Math.floor(t)+1],[Math.ceil(r)-2,Math.floor(t)+1],[Math.ceil(r)-2,Math.ceil(b)-2],[Math.floor(l)+1,Math.ceil(b)-2]];
  const cornerBacking=[[Math.floor(l)-2,Math.floor(t)+1],[Math.ceil(r)+1,Math.floor(t)+1],[Math.ceil(r)+1,Math.ceil(b)-2],[Math.floor(l)-2,Math.ceil(b)-2]];
  const result={thumb:[[tx,ty]],track:[[trackX,y]],trackBacking:[[trackX,Math.floor(t)-7]],edges,outside,focus,gap,corners,cornerBacking};
  assert.ok(Object.values(result).flat().every(([px,py])=>Number.isSafeInteger(px)&&Number.isSafeInteger(py)&&px>=0&&py>=0&&px<s.width&&py<s.height),'actual Ghost original viewport coordinates');
  return result;
}

export function verifyGhostSwitchPaint(s,p,after,{checked,width,variant='default',focused=true,reduced=false,forced=false}){
  const name='Ghost Switch '+variant+'/'+width+'/'+checked;
  assert.deepEqual([s.same,s.native,s.form,s.data,s.checked,s.state,s.variant,s.explicitType,s.palette,s.effects,s.width,s.dpr,s.direction],
    [true,['BUTTON','button','switch','BUTTON',0,'auto',false,'SPAN'],[true,true,true,checked,'ghost-signal','enabled','true'],
      checked?[['ghost-signal','enabled']]:[],String(checked),Array(2).fill(checked?'checked':'unchecked'),variant,variant==='inverse'?'button':'omitted',
      [variant==='inverse'?'inverse':'gallery','SELECT','Ghost switch palette',true,['gallery','inverse']],false,width,1,'ltr'],name+' actual same native ref/form/palette/state');
  assert.deepEqual([s.focus,s.hit,s.reduced,s.forced,s.pending],[focused,true,reduced,forced,false],name+' actual settled state, hit and preferences');
  assert.deepEqual(after,s,name+' identical full native state before/after original PNG');
  const [l,t,r,b]=s.box,[pl,pt,pr,pb]=s.thumbBox;
  assert.ok(l>=5&&r<=width-5&&t>=5&&b<=s.height-5&&s.page<=width,name+' contained and no overflow');
  assert.ok([r-l-44,b-t-24,pr-pl-20,pb-pt-20,pl-l-(checked?22:2),pt-t-2].every(n=>Math.abs(n)<.51),name+' original 44×24/20 native capsule geometry and endpoint');
  assert.ok(s.radius.length===8&&s.radius.every((radius,i)=>radius>=(i%2?10:12)),name+' native rounded capsule and circle, not square');
  assert.ok(s.border.length===4&&s.border.every(([w,style,color])=>w==='2px'&&style==='solid'&&opaque(color)),name+' native continuous two-pixel rim');
  if(focused)assert.deepEqual(s.outline,['solid','2px','2px'],name+' separate native keyboard outline and two-pixel gap');
  if(reduced||forced)assert.deepEqual([s.transition,s.duration],[['none','none'],['0s','0s']],name+' immediate quiet preference');
  else {assert.ok(s.transition[0].includes('background-color')&&s.transition[1].includes('translate'),name+' functional native transition');assert.deepEqual(s.duration,['0.15s','0.15s']);}
  assert.ok(s.shadow.length===2&&s.shadow.every(noShadow),name+' no generated off-state decoration over rim');
  const role=s.roles;
  assert.deepEqual([role.surface,role.text,role.revealInk,role.edge],variant==='inverse'?
    [[248,250,252,255],[15,23,42,255],[250,250,250,255],[110,128,152,255]]:
    [[30,41,59,255],[226,232,240,255],[250,250,250,255],[148,163,184,255]],name+' exact provider selected opaque roles');
  assert.ok(rgba(role.quiet)&&role.quiet[3]===128&&rgba(role.reveal)&&role.reveal[3]===13,name+' original translucent native face roles');
  const expectedTrack=forced?s.system.ButtonFace:checked?role.reveal:role.quiet;
  const expectedInk=forced?s.system.ButtonText:checked&&variant==='inverse'?role.revealInk:role.text;
  const expectedEdge=forced?s.system.ButtonText:role.edge,expectedFocus=forced?s.system.Highlight:role.edge;
  assert.ok(equal(s.track,expectedTrack)&&equal(s.ink,expectedInk)&&s.border.every(border=>equal(border[2],expectedEdge)),name+' exact native resolved face/thumb/rim');
  if(focused)assert.ok(equal(s.focusInk,expectedFocus),name+' exact native independent keyboard role');
  if(forced)assert.equal(s.adjust,'none',name+' native independent system thumb role');
  const groups=ghostSwitchPoints(s);
  assert.deepEqual(Object.keys(p),Object.keys(groups),name+' complete original PNG groups');
  for(const [key,points] of Object.entries(groups))assert.ok(p[key].length===points.length&&p[key].every(opaque),name+' actual opaque physical '+key);
  const track=over(expectedTrack,p.trackBacking[0]);
  assert.ok(near(p.track[0],track)&&near(p.thumb[0],expectedInk)&&contrast(p.thumb[0],p.track[0])>=3,name+' actual translucent-source-over face and physical thumb contrast');
  assert.ok(p.edges.every((pixel,index)=>near(pixel,expectedEdge)&&contrast(pixel,p.outside[index])>=3),name+' four actual physical capsule rim sides against adjacent paint');
  if(forced)assert.ok([...p.outside,...p.gap,p.trackBacking[0]].every(pixel=>equal(pixel,s.system.Canvas)),name+' actual clear system Canvas backing');
  if(focused){
    assert.ok(p.focus.every((pixel,index)=>near(pixel,over(expectedFocus,p.gap[index]))&&contrast(pixel,p.gap[index])>=3&&contrast(pixel,p.outside[index])>=3&&near(p.gap[index],p.outside[index])),name+' actual independent outline role at all four sides and clear exterior gap');
  }else{
    assert.ok(p.corners.every((pixel,index)=>near(pixel,p.cornerBacking[index])),name+' original unfocused capsule corner quiet backing');
    assert.ok(p.focus.every((pixel,index)=>near(pixel,p.outside[index])&&near(p.gap[index],p.outside[index])),name+' no fabricated resting outline');
  }
  return {thumbContrast:+contrast(p.thumb[0],p.track[0]).toFixed(3),edgeContrast:+Math.min(...p.edges.map((pixel,i)=>contrast(pixel,p.outside[i]))).toFixed(3),
    focusContrast:focused?+Math.min(...p.focus.map((pixel,i)=>contrast(pixel,p.gap[i]))).toFixed(3):null,track:s.track,trackBacking:p.trackBacking[0],physicalTrack:p.track[0],ink:s.ink,edge:expectedEdge,focus:focused?s.focusInk:null,actualFocus:focused?p.focus:null};
}

// Failure-only receipt for the exact existing rim assertion. A bounded
// depth read receives the original screenshot bytes captured by the caller;
// neither this helper nor its callback takes another screenshot.
export async function rethrowGhostRimFailure(error,s,p,points,settings,readDepth,log=console.error){
  const expectedMessage='Ghost Switch '+(settings.variant??'default')+'/'+settings.width+'/'+settings.checked+' four actual physical capsule rim sides against adjacent paint';
  if(!(error instanceof assert.AssertionError)||error.code!=='ERR_ASSERTION'||error.operator!=='=='||
    error.actual!==false||error.expected!==true||error.message.split('\n',1)[0]!==expectedMessage)throw error;
  try{
    const expectedEdge=s.forced?s.system.ButtonText:s.roles.edge;
    const specs=[['top',[0,1]],['right',[-1,0]],['bottom',[0,-1]],['left',[1,0]]];
    const original=specs.map(([side],i)=>{
      const edge=p.edges[i],outside=p.outside[i],nearRole=near(edge,expectedEdge),ratio=contrast(edge,outside);
      return {side,edge:{point:points.edges[i],rgba:edge},outside:{point:points.outside[i],rgba:outside},
        nearRole,contrast:ratio,qualified:nearRole&&ratio>=3};
    });
    const offsets=[-3,-2,-1,0,1,2,3,4];
    let depth=null,depthError=null;
    try{
      const groups=Object.fromEntries(specs.map(([side,direction],i)=>[side,offsets.map(offset=>
        points.edges[i].map((coordinate,j)=>coordinate+offset*direction[j]))]));
      assert.ok(Object.values(groups).flat().every(([x,y])=>Number.isSafeInteger(x)&&Number.isSafeInteger(y)&&x>=0&&y>=0&&x<s.width&&y<s.height),
        'Ghost Switch rim depth outside original viewport');
      const pixels=await readDepth(groups);
      assert.ok(specs.every(([side])=>pixels?.[side]?.length===offsets.length&&pixels[side].every(opaque)),
        'incomplete original PNG midpoint depth');
      depth=specs.map(([side],i)=>({side,samples:offsets.map((offset,j)=>({offset,point:groups[side][j],rgba:pixels[side][j],
        nearRole:near(pixels[side][j],expectedEdge),contrast:contrast(pixels[side][j],p.outside[i])}))}));
    }catch(failure){depthError=String(failure?.message??failure);}
    log('Ghost Switch rim failure original PNG '+JSON.stringify({
      settings,width:s.width,height:s.height,dpr:s.dpr,box:s.box,thumbBox:s.thumbBox,radius:s.radius,border:s.border,
      native:s.native,form:s.form,state:s.state,same:s.same,focus:s.focus,outline:s.outline,focusInk:s.focusInk,
      track:s.track,ink:s.ink,roles:s.roles,system:s.system,shadow:s.shadow,expectedEdge,original,depth,depthError
    }));
  }catch{/* Diagnostics, decoder or logger failures must not replace the original assertion. */}
  throw error;
}

// Failure-only receipt for the original independent focus/clear-gap assertion.
// The decoder reads bounded coordinates from the same supplied original PNG;
// no recapture, sample change, acceptance fallback or state mutation.
function isGhostFocusFailure(error,settings){
  const expectedMessage='Ghost Switch '+(settings.variant??'default')+'/'+settings.width+'/'+settings.checked+' actual independent outline role at all four sides and clear exterior gap';
  return (settings.focused??true)===true&&error instanceof assert.AssertionError&&error.code==='ERR_ASSERTION'&&error.operator==='=='&&
    error.actual===false&&error.expected===true&&error.message.split('\n',1)[0]===expectedMessage;
}


function readGhostFocusBacking(groups,expected){
  const root=document.getElementById('switch-ghost'),thumb=root?.querySelector(':scope > [data-state]'),demo=root?.closest('[data-ghost-switch-demo]');
  const form=root?.form,palette=demo?.querySelector('select'),proxy=form?.elements.namedItem('ghost-signal'),held=window.__ariseGhostSwitch;
  const effects=document.querySelector('.arise-docs-showcase-controls button[aria-label="Effects"]');
  if(!root||!thumb||!form||!demo||!palette||!effects||!held)throw Error('original native Ghost backing host missing');
  const target=root,controls=[thumb,palette,proxy].filter(Boolean);
  const box=el=>{const b=el.getBoundingClientRect();return [b.left,b.top,b.right,b.bottom];};
  const identity=()=>{const s=getComputedStyle(root);return {
    same:held.root===root&&held.thumb===thumb&&held.form===form&&held.proxy===proxy&&held.palette===palette&&root.isConnected&&thumb.isConnected,
    viewport:[innerWidth,innerHeight,devicePixelRatio],box:box(root),thumbBox:box(thumb),
    checked:root.getAttribute('aria-checked'),state:[root.dataset.state,thumb.dataset.state],
    focus:document.activeElement===root&&root.matches(':focus-visible'),outline:[s.outlineStyle,s.outlineWidth,s.outlineOffset],
    variant:demo.dataset.ghostSwitchVariant,palette:palette.value,effects:effects.getAttribute('aria-pressed')==='true',
    forced:matchMedia('(forced-colors: active)').matches,reduced:matchMedia('(prefers-reduced-motion: reduce)').matches,
    pending:[root,thumb].some(el=>el.getAnimations().some(a=>a.pending||a.playState==='running')),events:held.events.length,
    scroll:[scrollX,scrollY],outlineColor:s.outlineColor
  };};
  const before=identity();
  for(const [key,value] of Object.entries(expected))if(JSON.stringify(before[key])!==JSON.stringify(value))
    throw Error('original Ghost native backing state drift '+key);

  // Passive CSSOM and hit-stack receipt only. No probe elements, mutations,
  // scroll, pointer moves, screenshot or alternative coordinates.
  const nodes=[],seen=new Map();let recordsTruncated=false;
  const bounds=el=>{const r=el.getBoundingClientRect();return [r.left,r.top,r.right,r.bottom];};
  const shortened=value=>typeof value==='string'?value.slice(0,800):value;
  const paint=s=>({backgroundColor:s.backgroundColor,backgroundImage:shortened(s.backgroundImage),
    backgroundImageTruncated:s.backgroundImage.length>800,backgroundSize:s.backgroundSize,backgroundPosition:s.backgroundPosition,
    backgroundRepeat:s.backgroundRepeat,backgroundAttachment:s.backgroundAttachment,backgroundOrigin:s.backgroundOrigin,backgroundClip:s.backgroundClip,
    opacity:s.opacity,position:s.position,zIndex:s.zIndex,pointerEvents:s.pointerEvents,display:s.display,visibility:s.visibility,
    overflow:[s.overflowX,s.overflowY],clipPath:shortened(s.clipPath),transform:s.transform,filter:s.filter,backdropFilter:s.backdropFilter,
    mixBlendMode:s.mixBlendMode,isolation:s.isolation,forcedColorAdjust:s.forcedColorAdjust,boxShadow:shortened(s.boxShadow),
    outline:[s.outlineStyle,s.outlineWidth,s.outlineOffset,s.outlineColor],border:[s.borderTopWidth,s.borderTopColor]});
  const record=el=>{
    if(!el)return null;
    if(seen.has(el))return seen.get(el);
    if(nodes.length>=64){recordsTruncated=true;return null;}
    const id=nodes.length;seen.set(el,id);
    const pseudo=name=>{const p=getComputedStyle(el,name);return {content:shortened(p.content),width:p.width,height:p.height,
      inset:[p.top,p.right,p.bottom,p.left],...paint(p)};};
    nodes.push({tag:el.tagName,id:el.id,className:shortened(String(el.className?.baseVal??el.className??'')),
      role:el.getAttribute('role'),label:el.getAttribute('aria-label'),family:el.getAttribute('data-showcase-family'),state:el.getAttribute('data-state'),
      parent:el.parentElement?{tag:el.parentElement.tagName,id:el.parentElement.id,className:shortened(String(el.parentElement.className??''))}:null,
      box:bounds(el),paint:paint(getComputedStyle(el)),before:pseudo('::before'),after:pseudo('::after')});
    return id;
  };
  const ancestors=[];let tail=target;
  for(;tail&&ancestors.length<16;tail=tail.parentElement)ancestors.push(record(tail));
  const related=Object.fromEntries(Object.entries({parentChildren:[...root.parentElement?.children??[]],
    formChildren:[...form.children],demoChildren:[...demo.children],controls}).map(([name,rows])=>
      [name,{count:rows.length,nodes:rows.slice(0,16).map(record)}]));
  const hits=Object.fromEntries(Object.entries(groups).map(([name,rows])=>[name,rows.map(([x,y])=>{
    const hitAt=[x+.5,y+.5],stack=document.elementsFromPoint(...hitAt);
    return {point:[x,y],hitAt,top:record(document.elementFromPoint(...hitAt)),stack:stack.slice(0,12).map(record),truncated:stack.length>12};
  })]));
  if(JSON.stringify(identity())!==JSON.stringify(before))throw Error('native focus backing state changed during passive CSSOM receipt');
  return {identity:before,nodes,ancestors,ancestorsTruncated:!!tail,related,hits,recordsTruncated};
}

export async function rethrowGhostFocusFailure(error,s,p,points,settings,readDepth,log=console.error,readLayout){
  if(!isGhostFocusFailure(error,settings))throw error;
  try{
    const expectedFocus=s.forced?s.system.Highlight:s.roles.edge;
    const specs=[['top',[0,1]],['right',[-1,0]],['bottom',[0,-1]],['left',[1,0]]];
    const original=specs.map(([side],i)=>{
      const focus=p.focus[i],gap=p.gap[i],outside=p.outside[i],composed=over(expectedFocus,gap);
      const nearRole=near(focus,composed),gapContrast=contrast(focus,gap),outsideContrast=contrast(focus,outside),clearGap=near(gap,outside);
      return {side,focus:{point:points.focus[i],rgba:focus},gap:{point:points.gap[i],rgba:gap},outside:{point:points.outside[i],rgba:outside},
        composed,nearRole,gapContrast,outsideContrast,clearGap,qualified:nearRole&&gapContrast>=3&&outsideContrast>=3&&clearGap};
    });
    // Symmetric predeclared radial offsets around the ORIGINAL focus sample.
    // Include the adjacent clear gap, measured exterior and native rim cells.
    const offsets=[-5,-4,-3,-2,-1,0,1,2,3,4,5];
    let depth=null,depthError=null;
    try{
      const groups=Object.fromEntries(specs.map(([side,direction],i)=>[side,offsets.map(offset=>
        points.focus[i].map((coordinate,j)=>coordinate+offset*direction[j]))]));
      assert.ok(Object.values(groups).flat().every(([x,y])=>Number.isSafeInteger(x)&&Number.isSafeInteger(y)&&x>=0&&y>=0&&x<s.width&&y<s.height),
        'Ghost Switch focus depth outside original viewport');
      const pixels=await readDepth(groups);
      assert.ok(specs.every(([side])=>pixels?.[side]?.length===offsets.length&&pixels[side].every(opaque)),
        'incomplete original PNG focus midpoint depth');
      depth=specs.map(([side],i)=>({side,samples:offsets.map((offset,j)=>({offset,point:groups[side][j],rgba:pixels[side][j],
        nearRole:near(pixels[side][j],original[i].composed),gapContrast:contrast(pixels[side][j],p.gap[i]),
        outsideContrast:contrast(pixels[side][j],p.outside[i]),nearGap:near(pixels[side][j],p.gap[i]),nearOutside:near(pixels[side][j],p.outside[i])}))}));
    }catch(failure){depthError=String(failure?.message??failure);}
    let layout=null,layoutError=null;
    if(readLayout)try{
      // Copy only the original three coordinate groups. No new samples,
      // coordinate adjustment, screenshot, or truth-value for acceptance.
      const groups=Object.fromEntries(['focus','gap','outside'].map(key=>[key,points[key].map(point=>[...point])]));
      assert.ok(Object.values(groups).every(rows=>rows.length===specs.length&&rows.every(([x,y])=>
        Number.isSafeInteger(x)&&Number.isSafeInteger(y)&&x>=0&&y>=0&&x<s.width&&y<s.height)),
        'Ghost Switch passive layout outside original viewport');
      const result=await readLayout(structuredClone(groups));
      assert.ok(result?.identity&&Array.isArray(result.nodes)&&result.hits,'Ghost Switch passive layout receipt incomplete');
      for(const [key,rows] of Object.entries(groups)){
        assert.deepEqual(result.hits[key]?.map(row=>row.point),rows,'Ghost Switch passive layout original coordinate mismatch');
        assert.deepEqual(result.hits[key]?.map(row=>row.hitAt),rows.map(([x,y])=>[x+.5,y+.5]),'Ghost Switch passive layout original coordinate center mismatch');
      }
      layout=result;
    }catch(failure){layoutError=String(failure?.message??failure);}
    log('Ghost Switch focus failure original PNG '+JSON.stringify({
      settings,width:s.width,height:s.height,dpr:s.dpr,box:s.box,thumbBox:s.thumbBox,radius:s.radius,border:s.border,
      native:s.native,form:s.form,state:s.state,same:s.same,focus:s.focus,outline:s.outline,focusInk:s.focusInk,
      track:s.track,ink:s.ink,roles:s.roles,system:s.system,shadow:s.shadow,expectedFocus,original,depth,depthError,
      ...(readLayout?{layout,layoutError}:{})
    }));
  }catch{/* A decoder, role calculation or logger failure must not replace the original assertion. */}
  throw error;
}

async function pngPixels(png,width,height,groups){
  const image=await createImageBitmap(new Blob([Uint8Array.from(atob(png),c=>c.charCodeAt(0))],{type:'image/png'}));
  try{
    if(image.width!==width||image.height!==height)throw Error('actual Ghost Switch PNG dimensions');
    const all=Object.values(groups).flat(),left=Math.min(...all.map(p=>p[0])),top=Math.min(...all.map(p=>p[1]));
    const w=Math.max(...all.map(p=>p[0]))-left+1,h=Math.max(...all.map(p=>p[1]))-top+1;
    const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
    const c=canvas.getContext('2d');c.drawImage(image,-left,-top);const data=c.getImageData(0,0,w,h).data;
    return Object.fromEntries(Object.entries(groups).map(([key,rows])=>[key,rows.map(([x,y])=>{const i=4*((y-top)*w+x-left);return Array.from(data.slice(i,i+4));})]));
  }finally{image.close();}
}

export function verifyGhostActivation(before,after,immediate){
  const events=after.events.slice(before.events.length),motion=events.filter(e=>e[0].startsWith('transition'));
  assert.deepEqual(events.filter(e=>e[0]==='keydown'||e[0]==='click'),[['keydown','Space',true,0],['click',null,true,0]],'one trusted native Ghost Space and generated keyboard click');
  assert.notEqual(before.checked,after.checked,'actual native Ghost toggled state');
  if(immediate)assert.deepEqual(motion,[],'native reduced/forced Ghost state is immediately static');
  else {
    assert.deepEqual(motion.map(e=>e[0]),['transitionrun','transitionstart','transitionend'],'genuine native Ghost finite thumb motion');
    assert.ok(motion.every(e=>e[2]&&['translate','transform'].includes(e[1]))&&Math.abs(motion.at(-1)[3]-.15)<.015,'actual trusted .15s native functional translate');
  }
}

export async function assertGalleryGhostSwitch({send,evaluate,poll,settle,setMedia,viewport}){
  const read=install=>evaluate('('+readGhostSwitch.toString()+')('+!!install+')');
  const call=(fn,...args)=>evaluate('('+fn.toString()+')('+args.map(a=>JSON.stringify(a)).join(',')+')');
  const key=async(name,code,n,text)=>{
    const data={key:name,code,windowsVirtualKeyCode:n,nativeVirtualKeyCode:n};
    await send('Input.dispatchKeyEvent',{type:'keyDown',...data,...(text?{text,unmodifiedText:text}:{})});
    await send('Input.dispatchKeyEvent',{type:'keyUp',...data});
  };
  const inView=async()=>{await call(sel=>document.querySelector(sel)?.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'}),selector);await settle();};
  const focus=async()=>{
    const needs=await call(sel=>{
      const root=document.querySelector(sel);if(document.activeElement===root&&root.matches(':focus-visible'))return false;
      const tabs=[...document.querySelectorAll('button:not([disabled]),a[href],input:not([disabled]),select:not([disabled]),[tabindex]')].filter(e=>e.tabIndex>=0&&e.getClientRects().length>0&&!e.closest('[hidden],[inert]'));
      const previous=tabs[tabs.indexOf(root)-1];if(!previous)throw Error('actual prior Ghost Switch native tab stop');
      previous.focus({preventScroll:true});return true;
    },selector);
    if(needs)await key('Tab','Tab',9);
    await poll('trusted native Ghost Switch Tab',async()=>{const s=await read(false);return s?.same&&s.focus?s:null;});
  };
  const choose=async value=>{
    await call(value=>{const select=document.querySelector('[data-ghost-switch-demo] select');if(!(select instanceof HTMLSelectElement)||![...select.options].some(o=>o.value===value))throw Error('actual native Ghost palette');
      if(select.value!==value){select.value=value;select.dispatchEvent(new Event('change',{bubbles:true}));}},value);
    await settle();
  };
  const initialViewport=await evaluate('({width:innerWidth,x:scrollX,y:scrollY,forced:matchMedia("(forced-colors: active)").matches,reduced:matchMedia("(prefers-reduced-motion: reduce)").matches})');
  const first=await read(true);assert.ok(first?.same&&first.checked==='false'&&first.palette[0]==='gallery'&&first.effects===false,'initial original native Ghost Switch');
  const receipt=[];
  const capture=async(settings,afterEvent=-1)=>{
    const expected={focused:true,variant:'default',...settings};
    const s=await poll('settled original Ghost Switch '+JSON.stringify(expected),async()=>{
      await settle();const row=await read(false);
      return row?.same&&row.focus===expected.focused&&row.hit&&!row.pending&&row.checked===String(expected.checked)&&row.variant===expected.variant&&row.data?.length===Number(expected.checked)
        &&(afterEvent<0||row.events.slice(afterEvent).some(e=>e[0]==='transitionend'))?row:null;
    });
    const points=ghostSwitchPoints(s),{data}=await send('Page.captureScreenshot',{format:'png',fromSurface:true,captureBeyondViewport:false});
    assert.ok(data,'actual original Ghost native PNG');
    const pixels=await call(pngPixels,data,s.width,s.height,points);
    const after=await read(false);
    try{receipt.push({...expected,...verifyGhostSwitchPaint(s,pixels,after,expected)});}
    catch(error){
      const readDepth=groups=>call(pngPixels,data,s.width,s.height,groups);
      if(isGhostFocusFailure(error,expected))await rethrowGhostFocusFailure(error,s,pixels,points,expected,readDepth,console.error,
        groups=>call(readGhostFocusBacking,groups,{
          same:s.same,viewport:[s.width,s.height,s.dpr],box:s.box,thumbBox:s.thumbBox,checked:s.checked,state:s.state,
          focus:s.focus,outline:s.outline,variant:s.variant,palette:s.palette[0],effects:s.effects,forced:s.forced,reduced:s.reduced,
          pending:s.pending,events:s.events.length
        }));
      await rethrowGhostRimFailure(error,s,pixels,points,expected,readDepth);
    }
    return s;
  };
  const toggle=async(before,settings)=>{
    await key(' ','Space',32,' ');
    const immediate=!!(settings.reduced||settings.forced);
    const after=await capture(settings,immediate?-1:before.events.length);
    verifyGhostActivation(before,after,immediate);return after;
  };
  let primary;
  try{
    await viewport(1440);await setMedia(false,false);await inView();
    await capture({checked:false,width:1440,focused:false});
    await focus();
    const initially=await capture({checked:false,width:1440});
    await toggle(initially,{checked:true,width:1440});
    await choose('inverse');await inView();await focus();
    await capture({checked:true,width:1440,variant:'inverse'});
    await viewport(320);await setMedia(false,true);await inView();await focus();
    const reduced=await capture({checked:true,width:320,variant:'inverse',reduced:true});
    await toggle(reduced,{checked:false,width:320,variant:'inverse',reduced:true});
    await setMedia(true,true);await inView();await focus();
    const forced=await capture({checked:false,width:320,variant:'inverse',reduced:true,forced:true});
    await toggle(forced,{checked:true,width:320,variant:'inverse',reduced:true,forced:true});
    console.log('PASS: actual Ghost Switch original capsule, native explicit button, translucent face/thumb/rim/focus, trusted Space/FormData and reduced/forced '+JSON.stringify(receipt));
  }catch(error){primary=error;throw error;}
  finally{
    try{
      try {
        const current=await read(false);
        if(current?.same&&current.checked==='true'){await focus();await key(' ','Space',32,' ');await poll('restore original Ghost native unchecked form',async()=>{await settle();const row=await read(false);return row?.same&&row.checked==='false'&&!row.pending&&row.data?.length===0;});}
        await choose(first.palette[0]);
      }finally{
        try{await setMedia(initialViewport.forced,initialViewport.reduced);await viewport(initialViewport.width);await evaluate('window.scrollTo({left:'+initialViewport.x+',top:'+initialViewport.y+',behavior:"instant"})');await settle();}
        finally{await call(key=>{const held=window[key];held?.cleanup();if(held?.active?.isConnected&&held.active instanceof HTMLElement)held.active.focus({preventScroll:true});delete window[key];},lease);}
      }
    }catch(cleanup){if(!primary)throw cleanup;console.error('Ghost native Switch cleanup failure '+String(cleanup));}
  }
}
