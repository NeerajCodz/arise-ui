import assert from 'node:assert/strict';
import { relativePixelContrast } from './outline-pixel-contract.mjs';

const rootSelector='#checkbox-ghost';
const effectsSelector='button[aria-label="Effects"]';
const mixedSelector='[data-ghost-checkbox-demo] [data-ghost-set-mixed]';
const resetSelector='[data-ghost-checkbox-demo] [data-ghost-reset]';
const typeSelector='[data-ghost-checkbox-demo] [data-ghost-native-type]';
const variantSelector='.arise-docs-showcase-controls select:has(option[value="neutral"])';
const opaque=color=>Array.isArray(color)&&color.length===4&&color.every(n=>Number.isInteger(n)&&n>=0&&n<=255)&&color[3]===255;
const near=(a,b,tolerance=2)=>opaque(a)&&opaque(b)&&a.slice(0,3).every((v,i)=>Math.abs(v-b[i])<=tolerance);
const contrast=(a,b)=>relativePixelContrast(a.slice(0,3),b.slice(0,3));
const sourceOver=(source,back)=>[...back.slice(0,3).map((n,i)=>Math.round((source[i]*source[3]+n*(255-source[3]))/255)),255];
const checkPath='M20 6 9 17l-5-5',minusPath='M5 12h14';

function readCheckbox(install=false) {
  const root=document.querySelector('#checkbox-ghost'),locked=document.querySelector('#checkbox-ghost-locked');
  const form=document.querySelector('[data-ghost-checkbox-demo]'),typeControl=document.querySelector('[data-ghost-native-type]'),variant=document.querySelector('.arise-docs-showcase-controls select:has(option[value="neutral"])');
  if(!(root instanceof HTMLButtonElement)||!(locked instanceof HTMLButtonElement)||!(form instanceof HTMLFormElement)||!(typeControl instanceof HTMLButtonElement)||typeControl.form!==form||!(variant instanceof HTMLSelectElement))return null;
  const proxy=form.elements.namedItem('ghost-selection'),lockedProxy=form.elements.namedItem('ghost-locked');
  if(!(proxy instanceof HTMLInputElement)||!(lockedProxy instanceof HTMLInputElement))return null;
  if(install){
    const events=[],native=e=>events.push([e.type,e.code??null,e.isTrusted]),reset=e=>events.push([e.type,null,e.isTrusted]);
    root.addEventListener('keydown',native);root.addEventListener('click',native);form.addEventListener('reset',reset);
    window.__ariseGhostCheckbox={root,locked,form,typeControl,proxy,lockedProxy,events,cleanup:()=>{
      root.removeEventListener('keydown',native);root.removeEventListener('click',native);form.removeEventListener('reset',reset);
    }};
  }
  const saved=window.__ariseGhostCheckbox,style=getComputedStyle(root),indicator=root.querySelector(':scope > span[data-state]');
  const canvas=document.createElement('canvas');canvas.width=canvas.height=1;
  const ctx=canvas.getContext('2d'),rgba=value=>{
    if(!CSS.supports('color',value))return null;
    ctx.clearRect(0,0,1,1);ctx.fillStyle=value;ctx.fillRect(0,0,1,1);return [...ctx.getImageData(0,0,1,1).data];
  };
  const swatch=document.createElement('i');swatch.style.cssText='position:fixed;visibility:hidden;pointer-events:none;forced-color-adjust:none';
  root.parentElement.append(swatch);
  const system={};try{
    for(const role of ['ButtonFace','ButtonText','Highlight','Canvas']){swatch.style.color=role;system[role]=rgba(getComputedStyle(swatch).color);}
  }finally{swatch.remove();}
  const rect=node=>{const {left,top,right,bottom}=node.getBoundingClientRect();return [left,top,right,bottom];};
  const marks=[...root.querySelectorAll('svg')].map(svg=>{
    const path=svg.querySelector('path,line,polyline'),computed=getComputedStyle(svg),stroke=path&&getComputedStyle(path);
    const box=rect(svg),matrix=path?.getScreenCTM();
    return{kind:svg.classList.contains('lucide-check')?'check':svg.classList.contains('lucide-minus')?'minus':'unexpected',
      visible:box[2]>box[0]&&box[3]>box[1]&&computed.display!=='none'&&computed.visibility==='visible',
      display:computed.display,hidden:svg.getAttribute('aria-hidden'),path:path?.getAttribute('d')??null,
      stroke:rgba(stroke?.stroke??computed.stroke),strokeWidth:parseFloat(stroke?.strokeWidth??'0'),strokeOpacity:stroke?.strokeOpacity,
      opacity:computed.opacity,cap:stroke?.strokeLinecap,join:stroke?.strokeLinejoin,
      matrix:matrix&&[matrix.a,matrix.b,matrix.c,matrix.d,matrix.e,matrix.f],box};
  });
  const box=rect(root),mid=[(box[0]+box[2])/2,(box[1]+box[3])/2],hit=document.elementFromPoint(...mid);
  const token=name=>rgba(style.getPropertyValue(name).trim()),sides=['Top','Right','Bottom','Left'];
  return {same:saved?.root===root&&saved?.locked===locked&&saved?.form===form&&saved?.typeControl===typeControl&&saved?.proxy===proxy&&saved?.lockedProxy===lockedProxy,
    tag:root.tagName,type:root.type,nativeTypeAttribute:root.getAttribute('type'),typed:typeControl.getAttribute('aria-pressed')==='true',
    aliases:[root.getAttribute('uiType'),root.getAttribute('visualType')],privateMarker:root.hasAttribute('__ariseGhostCheckboxNativeTypeDefault'),
    role:root.getAttribute('role'),ref:root.dataset.ghostCheckboxRef,
    linked:root.labels?.length===1&&root.labels[0].control===root&&root.labels[0].htmlFor===root.id,form:root.form===form,
    proxy:[proxy.form===form,proxy.type,proxy.name,proxy.value,proxy.checked,proxy.indeterminate,proxy.disabled,proxy.required],
    data:[...new FormData(form)],locked:[locked.disabled,lockedProxy.disabled,locked.form===form&&lockedProxy.form===form],
    state:root.dataset.state,checked:root.getAttribute('aria-checked'),indicator:indicator?.dataset.state??null,
    named:indicator?.classList.contains('group/ghost-checkbox-mark')??false,marks,warning:root.getAttribute('aria-required'),
    disabled:root.disabled,nativeFocus:document.activeElement===root&&root.matches(':focus-visible'),hit:hit===root||root.contains(hit),box,dpr:devicePixelRatio,width:innerWidth,height:innerHeight,page:document.documentElement.scrollWidth,
    variant:variant.value,powered:document.querySelector('button[aria-label="Effects"]')?.getAttribute('aria-pressed')==='true',hovered:root.matches(':hover'),forced:matchMedia('(forced-colors: active)').matches,reduced:matchMedia('(prefers-reduced-motion: reduce)').matches,
    pending:root.getAnimations().some(a=>a.pending||a.playState==='running'),transition:style.transitionProperty,duration:style.transitionDuration,
    border:sides.map(side=>parseFloat(style['border'+side+'Width'])),borderStyle:sides.map(side=>style['border'+side+'Style']),
    radii:['TopLeft','TopRight','BottomRight','BottomLeft'].map(side=>parseFloat(style['border'+side+'Radius'])),
    edge:rgba(style.borderTopColor),edgeRoles:sides.map(side=>rgba(style['border'+side+'Color'])),background:rgba(style.backgroundColor),ink:rgba(style.color),
    outline:[style.outlineStyle,parseFloat(style.outlineWidth),parseFloat(style.outlineOffset)],focusInk:rgba(style.outlineColor),
    roles:{edge:token('--gh-border'),reveal:token('--gh-surface-hover'),ink:token('--gh-text-hover'),ring:token('--df-ring')},system,events:saved?.events??[],
  };
}


const rgba=color=>Array.isArray(color)&&color.length===4&&color.every(n=>Number.isInteger(n)&&n>=0&&n<=255);
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const qualified=new Set(['default','secondary','accent','neutral','destructive']);
export function verifyGhostCheckboxState(s,{state,width,variant,forced=false,reduced=false,powered=false,typed=false}){
  const checked=state==='checked',mixed=state==='indeterminate',selected=checked||mixed;
  const name='Ghost Checkbox '+variant+'/'+width+'/'+state;
  assert.ok(s,name+' mounted native checkbox');
  assert.deepEqual([s.same,s.tag,s.type,s.role,s.ref,s.linked,s.form,s.dpr,s.width,s.variant,s.forced,s.reduced,s.powered],
    [true,'BUTTON','button','checkbox','BUTTON',true,true,1,width,variant,forced,reduced,powered],name+' native identity');
  assert.deepEqual([s.nativeTypeAttribute,s.typed,s.aliases,s.privateMarker],
    ['button',typed,typed?['button','button']:['default','default'],false],name+' actual native type and distinct public resolver aliases, no private marker leak');
  assert.deepEqual(s.proxy,[true,'checkbox','ghost-selection','ready',checked,mixed,false,true],name+' actual native form state');
  assert.deepEqual([s.data,s.locked,s.warning,s.disabled],[checked?[['ghost-selection','ready']]:[],[true,true,true],'true',false],name+' successful FormData and disabled control');
  assert.deepEqual([s.state,s.checked,s.nativeFocus,s.hit,s.pending,s.hovered],[state,mixed?'mixed':String(checked),true,true,false,false],name+' trusted native keyboard focus, settled state and no pointer reveal');
  assert.deepEqual([s.border,s.borderStyle,s.radii,s.outline],[Array(4).fill(1),Array(4).fill('solid'),Array(4).fill(4),['solid',2,2]],name+' original rounded 1px perimeter, separate 2px outline and gap');
  const [l,t,r,b]=s.box;
  assert.ok(s.page<=width&&l>=8&&t>=8&&r<=width-8&&b<=s.height-8&&Math.abs(r-l-16)<.1&&Math.abs(b-t-16)<.1,name+' native 16px box contained');
  assert.ok(opaque(s.edge)&&s.edgeRoles.length===4&&s.edgeRoles.every(e=>same(e,s.edge))&&rgba(s.background),name+' real continuous border role');
  if(forced||reduced)assert.equal(s.transition,'none',name+' quiet preferences');
  else if(!powered)assert.equal(s.duration,'0s',name+' quiet effects-off');
  else assert.deepEqual([s.transition,s.duration],['all','0.15s'],name+' authored 150ms powered transition');
  if(forced){
    const {ButtonFace,ButtonText,Highlight}=s.system;
    assert.deepEqual([s.background,s.ink,s.edge,s.focusInk],[ButtonFace,ButtonText,ButtonText,Highlight],name+' actual independent native roles');
    assert.ok(rgba(Highlight)&&Highlight[3]>0);
  }else{
    const {edge,reveal,ink,ring}=s.roles;
    assert.ok([edge,ink,ring].every(opaque)&&same(reveal,[255,255,255,13]),name+' actual authored palette and unchanged 5% reveal');
    assert.deepEqual([s.edge,s.focusInk,s.background],[qualified.has(variant)?ring:edge,ring,checked?reveal:[0,0,0,0]],name+' actual native stock paint roles');
    if(selected)assert.deepEqual(s.ink,ink,name+' actual light stock glyph over dark backing');
  }
  if(!selected){assert.equal(s.indicator,null);assert.equal(s.marks.length,0);return null;}
  assert.deepEqual([s.indicator,s.named,s.marks.map(m=>m.kind),s.marks.map(m=>m.path)],[state,true,['check','minus'],[checkPath,minusPath]]);
  assert.ok(s.marks.every(m=>m.hidden==='true'),name+' marks decorative');
  const visible=s.marks.filter(m=>m.visible);assert.equal(visible.length,1,name+' one visible mark');
  const mark=visible[0];assert.equal(mark.kind,checked?'check':'minus');
  assert.equal(s.marks.find(m=>m!==mark).display,'none');
  assert.deepEqual([mark.stroke,mark.strokeWidth,mark.strokeOpacity,mark.opacity,mark.cap,mark.join],[s.ink,2,'1','1','round','round']);
  const [ml,mt,mr,mb]=mark.box;
  assert.ok(mr>ml&&mb>mt&&ml>=l-1&&mr<=r+1&&mt>=t-1&&mb<=b+1,name+' original 16px icon stays in native box');
  assert.ok(mark.matrix?.length===6&&mark.matrix.every(Number.isFinite)&&opaque(mark.stroke),name+' actual marker geometry and role');
  return mark;
}

export function ghostCheckboxProbes(s){
  const [l,t,r,b]=s.box,x=Math.floor((l+r)/2),y=Math.floor((t+b)/2);
  const cells=n=>[...new Set([Math.floor(n),Math.ceil(n)])];
  const interior=[];
  // A three-pixel inset stays strictly inside the authored 4px corner
  // radius even with fractional geometry. Do not sample clipped corners.
  for(let py=Math.ceil(t+3);py<Math.floor(b-3);py++)for(let px=Math.ceil(l+3);px<Math.floor(r-3);px++)interior.push([px,py]);
  const edges=[
    [...cells(t).map(py=>[x,py]),[x,Math.floor(t-1)]],
    [...cells(r).map(px=>[px-1,y]),[Math.ceil(r),y]],
    [...cells(b).map(py=>[x,py-1]),[x,Math.ceil(b)]],
    [...cells(l).map(px=>[px,y]),[Math.floor(l-1),y]],
  ];
  const probes={interior,edges,focus:[[Math.floor(l-4),y],[Math.floor(l-3),y]],gap:[[Math.floor(l-2),y],[Math.floor(l-1),y]],quiet:[[Math.floor(l-7),y],[Math.floor(l-6),y],[Math.floor(l-5),y]]};
  assert.ok(interior.length>=64&&[...interior,...edges.flat(),...probes.focus,...probes.gap,...probes.quiet].every(([px,py])=>Number.isInteger(px)&&Number.isInteger(py)&&px>=0&&py>=0&&px<s.width&&py<s.height),'actual rounded 16px original screenshot points in viewport');
  return probes;
}

function segmentDistance(x,y,a,b){
  const dx=b[0]-a[0],dy=b[1]-a[1],d=dx*dx+dy*dy;
  assert.ok(d>0,'nondegenerate native marker segment');
  const t=Math.max(0,Math.min(1,((x-a[0])*dx+(y-a[1])*dy)/d));
  return Math.hypot(x-a[0]-t*dx,y-a[1]-t*dy);
}
export function ghostMarkerSegments(mark){
  const [a,b,c,d,e,f]=mark.matrix;
  const raw=mark.kind==='check'?[[20,6],[9,17],[4,12]]:[[5,12],[19,12]];
  const points=raw.map(([x,y])=>[a*x+c*y+e,b*x+d*y+f]);
  const scaleX=Math.hypot(a,b),scaleY=Math.hypot(c,d);
  assert.ok(scaleX>0&&scaleY>0&&Math.abs(scaleX-scaleY)<.02,'actual native uniform SVG geometry');
  assert.ok(Math.abs(a*c+b*d)<.02,'orthogonal native SVG geometry');
  return {segments:points.slice(1).map((p,i)=>[points[i],p]),radius:mark.strokeWidth*Math.max(scaleX,scaleY)/2};
}

function assertComplete(p,probes){
  assert.ok(p&&p.interior?.length===probes.interior.length&&p.interior.every(opaque),'complete original native checkbox interior');
  for(const name of ['focus','gap','quiet'])assert.ok(p[name]?.length===probes[name].length&&p[name].every(opaque),'complete original native '+name);
  assert.ok(p.edges?.length===4&&p.edges.every((g,i)=>g.length===probes.edges[i].length&&g.every(opaque)),'complete original native four rim samples');
}
export function verifyGhostCheckboxPaint(s,p,baseline=null){
  const probes=ghostCheckboxProbes(s);assertComplete(p,probes);
  const edgeContrast=Math.min(...p.edges.map(group=>{
    const backing=group.at(-1),edge=group.slice(0,-1).filter(pixel=>near(pixel,s.edge)&&contrast(pixel,backing)>=3);
    assert.ok(edge.length,'actual native 1px rim contrast on all four midpoints');
    return Math.min(...edge.map(pixel=>contrast(pixel,backing)));
  }));
  const backing=p.quiet[1],expectedFocus=sourceOver(s.focusInk,backing);
  assert.ok(p.focus.every(pixel=>near(pixel,expectedFocus)&&contrast(pixel,backing)>=3),'original native 2px focus source-over and contrast');
  const focusContrast=Math.min(...p.focus.map(pixel=>contrast(pixel,backing)));
  assert.ok([...p.quiet,...p.gap].every(pixel=>!near(pixel,expectedFocus)&&contrast(pixel,expectedFocus)>=3),'native physical 2px gap and quiet exterior');
  if(s.forced)assert.ok([...p.quiet,...p.gap].every(pixel=>near(pixel,s.system.Canvas,0)),'forced independent Canvas quiet and gap');
  if(s.state==='unchecked'){
    assert.ok(!baseline,'unchecked original backing must be the first capture');
    if(s.forced)assert.ok(p.interior.every(pixel=>near(pixel,s.background,1)),'forced unchecked empty ButtonFace');
    else assert.deepEqual(s.background,[0,0,0,0],'original empty transparent Ghost face');
    return{edgeContrast,focusContrast,markPixels:0,markContrast:null,insideContrast:Math.min(...p.interior.map(pixel=>contrast(s.edge,pixel)))};
  }
  assert.ok(baseline&&baseline.state.state==='unchecked'&&baseline.state.same&&s.same,'original same native checkbox unchecked backing');
  const bs=baseline.state;
  assert.deepEqual([s.box,s.dpr,s.width,s.height,s.variant,s.forced,s.reduced,s.powered,s.typed,s.aliases],[bs.box,bs.dpr,bs.width,bs.height,bs.variant,bs.forced,bs.reduced,bs.powered,bs.typed,bs.aliases],'same-coordinate native unchecked and current original PNG geometry/preferences');
  assertComplete(baseline.pixels,probes);
  assert.deepEqual([p.focus,p.gap,p.quiet],[baseline.pixels.focus,baseline.pixels.gap,baseline.pixels.quiet],'original focus and quiet outside unchanged by selected glyph');
  for(const [i,group] of p.edges.entries()){
    const before=baseline.pixels.edges[i];
    assert.deepEqual(group.at(-1),before.at(-1),'same original outside rim backing');
    assert.ok(group.slice(0,-1).some((pixel,j)=>near(pixel,s.edge)&&near(before[j],s.edge)&&near(pixel,before[j])),'same coordinate actual opaque rim survives translucent reveal');
  }
  const mark=s.marks.find(m=>m.visible),{segments,radius}=ghostMarkerSegments(mark);
  let count=0,minimum=Infinity,guard=0,insideContrast=Infinity;const seen=segments.map(()=>0);
  probes.interior.forEach(([x,y],i)=>{
    const pixel=p.interior[i],quiet=s.forced?s.background:sourceOver(s.background,baseline.pixels.interior[i]);
    const distances=segments.map(([a,b])=>segmentDistance(x+.5,y+.5,a,b)),dist=Math.min(...distances);
    // Only a cell whose own square can intersect the actual native SVG
    // stroke may differ from its independently measured unchecked backing.
    if(dist>radius+Math.SQRT1_2+.15){
      assert.ok(near(pixel,quiet),'actual same-coordinate quiet guard outside glyph');guard++;
      insideContrast=Math.min(insideContrast,contrast(s.edge,pixel));return;
    }
    if(near(pixel,quiet))return;
    const vector=mark.stroke.slice(0,3).map((n,j)=>n-quiet[j]),len=vector.reduce((sum,n)=>sum+n*n,0);
    assert.ok(len>0,'native real glyph role differs from measured composed face');
    const delta=pixel.slice(0,3).map((n,j)=>n-quiet[j]),coverage=delta.reduce((sum,n,j)=>sum+n*vector[j],0)/len;
    assert.ok(coverage>0&&coverage<=1.02&&delta.every((v,j)=>Math.abs(v-coverage*vector[j])<=3),'original native glyph legal role/backing coverage');
    const score=contrast(pixel,quiet);
    if(score>=3){count++;minimum=Math.min(minimum,score);distances.forEach((distance,j)=>{if(distance<=radius+Math.SQRT1_2+.15)seen[j]++;});}
  });
  assert.ok(guard>=20&&count>=3&&seen.every(n=>n>0),'actual correct Check/dash contrasting physical stroke along all native segments');
  assert.ok(insideContrast>=3,'actual stock rim also contrasts with measured selected quiet face');
  return {edgeContrast,focusContrast,insideContrast,markPixels:count,markContrast:minimum};
}

async function readPixels(png,width,height,probes){
  const image=await createImageBitmap(new Blob([Uint8Array.from(atob(png),c=>c.charCodeAt(0))],{type:'image/png'}));
  try{
    if(image.width!==width||image.height!==height)throw Error('Ghost Checkbox original PNG dimensions');
    const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
    const ctx=canvas.getContext('2d');ctx.drawImage(image,0,0);
    const sample=([x,y])=>Array.from(ctx.getImageData(x,y,1,1).data);
    return {interior:probes.interior.map(sample),edges:probes.edges.map(group=>group.map(sample)),focus:probes.focus.map(sample),gap:probes.gap.map(sample),quiet:probes.quiet.map(sample)};
  }finally{image.close();}
}

export async function assertGalleryGhostCheckbox({send,evaluate,poll,settle,click,viewport,setMedia}){
  const read=(install=false)=>evaluate('('+readCheckbox.toString()+')('+install+')');
  const key=async(name,code,n,modifiers=0,text)=>{
    const data={key:name,code,windowsVirtualKeyCode:n,nativeVirtualKeyCode:n,modifiers};
    await send('Input.dispatchKeyEvent',{type:'keyDown',...data,...(text?{text,unmodifiedText:text}:{})});
    await send('Input.dispatchKeyEvent',{type:'keyUp',...data});
  };
  const tab=shift=>key('Tab','Tab',9,shift?8:0),space=()=>key(' ','Space',32,0,' ');
  const scroll=async()=>{
    await evaluate('void document.querySelector('+JSON.stringify(rootSelector)+').scrollIntoView({block:"center",inline:"nearest",behavior:"instant"})');
    await send('Input.dispatchMouseEvent',{type:'mouseMoved',x:2,y:2});
    await settle();
  };
  const select=async value=>{
    await evaluate('(()=>{const f=document.querySelector('+JSON.stringify(variantSelector)+');if(!(f instanceof HTMLSelectElement)||![...f.options].some(o=>o.value==='+JSON.stringify(value)+'))throw Error("missing Ghost Checkbox variant");if(f.value!=='+JSON.stringify(value)+'){f.value='+JSON.stringify(value)+';f.dispatchEvent(new Event("change",{bubbles:true}));}})()');
    await settle();
  };
  const power=async enable=>{
    const actual=await evaluate('document.querySelector('+JSON.stringify(effectsSelector)+')?.getAttribute("aria-pressed")');
    assert.ok(actual==='true'||actual==='false','real gallery effects control');
    if((actual==='true')!==enable){await click(effectsSelector);await settle();}
  };
  const nativeType=async explicit=>{
    const actual=await evaluate('document.querySelector('+JSON.stringify(typeSelector)+')?.getAttribute("aria-pressed")');
    assert.ok(actual==='true'||actual==='false','real gallery Ghost native type control');
    if((actual==='true')!==explicit){await click(typeSelector);await settle();}
  };
  const waitState=async settings=>{
    await scroll();
    return poll('actual native Ghost Checkbox '+JSON.stringify(settings),async()=>{
      await settle();const s=await read();if(!s||s.pending||s.hovered)return null;verifyGhostCheckboxState(s,settings);return s;
    });
  };
  const results=[];
  const capture=async(settings,baseline=null)=>{
    const s=await waitState(settings),probes=ghostCheckboxProbes(s);
    const {data}=await send('Page.captureScreenshot',{format:'png',fromSurface:true,captureBeyondViewport:false});
    assert.ok(data,'original native Ghost Checkbox PNG');
    const pixels=await evaluate('('+readPixels.toString()+')('+[data,s.width,s.height,probes].map(v=>JSON.stringify(v)).join(',')+')');
    assert.deepEqual(await read(),s,'same full native Ghost checkbox observation after original PNG');
    const paint=verifyGhostCheckboxPaint(s,pixels,baseline);assert.ok(paint.insideContrast>=3,'actual measured inner face and rim qualified');
    results.push({...settings,typed:s.typed,aliases:s.aliases,...paint,edge:s.edge,focus:s.focusInk,background:s.background,ink:s.ink});
    return {state:s,pixels};
  };
  const activate=async(before,settings,baseline)=>{
    await space();const next=await capture(settings,baseline);
    assert.deepEqual(next.state.events.slice(before.state.events.length).filter(e=>e[0]==='keydown'||e[0]==='click'),[['keydown','Space',true],['click',null,true]],'one actual trusted native Ghost Checkbox Space activation');
    return next;
  };
  const testMode=async settings=>{
    await click(resetSelector);await tab(true);
    const base=await capture({...settings,state:'unchecked'});
    await click(mixedSelector);await tab(false);
    const mixed=await capture({...settings,state:'indeterminate'},base);
    const checked=await activate(mixed,{...settings,state:'checked'},base);
    await tab(false);
    assert.equal(await evaluate('document.activeElement===document.querySelector('+JSON.stringify(resetSelector)+')'),true,'native Tab skips disabled Ghost Checkbox');
    await click(resetSelector);await tab(true);
    const reset=await waitState({...settings,state:'unchecked'});
    assert.deepEqual(reset.events.slice(checked.state.events.length).filter(e=>e[0]==='reset'),[['reset',null,true]],'one real native form reset restores unchecked');
  };
  try{
    await viewport(1440);await setMedia(false,false);await select('default');await power(false);await nativeType(false);
    await scroll();assert.ok((await read(true))?.same,'mounted same Ghost native host/proxies');
    await testMode({width:1440,variant:'default'});
    await power(true);await click(resetSelector);await tab(true);
    await waitState({width:1440,variant:'default',state:'unchecked',powered:true});
    await setMedia(false,true);
    await waitState({width:1440,variant:'default',state:'unchecked',powered:true,reduced:true});
    await setMedia(true,true);
    await waitState({width:1440,variant:'default',state:'unchecked',powered:true,forced:true,reduced:true});
    await power(false);await viewport(320);await setMedia(false,true);await select('neutral');
    await testMode({width:320,variant:'neutral',reduced:true});
    await setMedia(true,true);await select('primary');
    await testMode({width:320,variant:'primary',forced:true,reduced:true});
    // Keep all nine original omitted-type captures and their strict oracles.
    // On that same mounted host, opt into a real explicit native button
    // type and repeat the forced original-PNG/form/keyboard contract.
    await nativeType(true);
    await testMode({width:320,variant:'primary',forced:true,reduced:true,typed:true});
    await nativeType(false);await click(resetSelector);await tab(true);
    await waitState({width:320,variant:'primary',forced:true,reduced:true,state:'unchecked'});
    console.log('PASS: native Ghost Checkbox original translucent reveal, distinct checked/mixed glyphs, 16px rim/outline, trusted Space, disabled skip, FormData/reset and powered preferences; original omitted plus typed button native receipt '+JSON.stringify(results));
  }finally{
    try{await evaluate('(()=>{window.__ariseGhostCheckbox?.cleanup();delete window.__ariseGhostCheckbox;})()');}
    finally{try{await nativeType(false);}finally{try{await power(false);}finally{try{await select('default');}finally{try{await setMedia(false,false);}finally{await viewport(1440);}}}}}
  }
}
