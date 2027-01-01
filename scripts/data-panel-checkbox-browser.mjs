import assert from 'node:assert/strict';
import { relativePixelContrast } from './outline-pixel-contract.mjs';

const rootSelector='#checkbox-data-panel';
const mixedSelector='[data-data-panel-checkbox-demo] [data-data-panel-set-mixed]';
const resetSelector='[data-data-panel-checkbox-demo] [data-data-panel-reset]';
const variantSelector='.arise-docs-showcase-controls select:has(option[value="neutral"])';
const witness='__ariseDataPanelCheckbox';
const opaque=color=>Array.isArray(color)&&color.length===4&&color.every(n=>Number.isInteger(n)&&n>=0&&n<=255)&&color[3]===255;
const near=(a,b,tolerance=2)=>opaque(a)&&opaque(b)&&a.slice(0,3).every((v,i)=>Math.abs(v-b[i])<=tolerance);
const contrast=(a,b)=>relativePixelContrast(a.slice(0,3),b.slice(0,3));
const sourceOver=(source,back)=>[...back.slice(0,3).map((n,i)=>Math.round((source[i]*source[3]+n*(255-source[3]))/255)),255];
const checkPath='M20 6 9 17l-5-5',minusPath='M5 12h14';

function readCheckbox(install=false) {
  const root=document.querySelector('#checkbox-data-panel'),locked=document.querySelector('#checkbox-data-panel-locked');
  const form=document.querySelector('[data-data-panel-checkbox-demo]'),variant=document.querySelector('.arise-docs-showcase-controls select:has(option[value="neutral"])');
  if(!(root instanceof HTMLButtonElement)||!(locked instanceof HTMLButtonElement)||!(form instanceof HTMLFormElement)||!(variant instanceof HTMLSelectElement))return null;
  const proxy=form.elements.namedItem('data-panel-signal'),lockedProxy=form.elements.namedItem('data-panel-locked');
  if(!(proxy instanceof HTMLInputElement)||!(lockedProxy instanceof HTMLInputElement))return null;
  if(install){
    const events=[],native=e=>events.push([e.type,e.code??null,e.isTrusted]),reset=e=>events.push([e.type,null,e.isTrusted]);
    root.addEventListener('keydown',native);root.addEventListener('click',native);form.addEventListener('reset',reset);
    window.__ariseDataPanelCheckbox={root,locked,form,proxy,lockedProxy,events,cleanup:()=>{
      root.removeEventListener('keydown',native);root.removeEventListener('click',native);form.removeEventListener('reset',reset);
    }};
  }
  const saved=window.__ariseDataPanelCheckbox,style=getComputedStyle(root),indicator=root.querySelector(':scope > span[data-state]');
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
  return {same:saved?.root===root&&saved?.locked===locked&&saved?.form===form&&saved?.proxy===proxy&&saved?.lockedProxy===lockedProxy,
    tag:root.tagName,type:root.type,role:root.getAttribute('role'),ref:root.dataset.dataPanelCheckboxRef,
    linked:root.labels?.length===1&&root.labels[0].control===root&&root.labels[0].htmlFor===root.id,form:root.form===form,
    proxy:[proxy.form===form,proxy.type,proxy.name,proxy.value,proxy.checked,proxy.indeterminate,proxy.disabled,proxy.required],
    data:[...new FormData(form)],locked:[locked.disabled,lockedProxy.disabled,locked.form===form&&lockedProxy.form===form],
    state:root.dataset.state,checked:root.getAttribute('aria-checked'),indicator:indicator?.dataset.state??null,
    named:indicator?.classList.contains('group/choice-indicator')??false,marks,warning:root.getAttribute('aria-required'),
    disabled:root.disabled,nativeFocus:document.activeElement===root&&root.matches(':focus-visible'),hit:hit===root||root.contains(hit),box,dpr:devicePixelRatio,width:innerWidth,height:innerHeight,page:document.documentElement.scrollWidth,
    variant:variant.value,forced:matchMedia('(forced-colors: active)').matches,reduced:matchMedia('(prefers-reduced-motion: reduce)').matches,
    pending:root.getAnimations().some(a=>a.pending||a.playState==='running'),transition:style.transitionProperty,
    border:sides.map(side=>parseFloat(style['border'+side+'Width'])),borderStyle:sides.map(side=>style['border'+side+'Style']),
    radii:['TopLeft','TopRight','BottomRight','BottomLeft'].map(side=>parseFloat(style['border'+side+'Radius'])),
    edge:rgba(style.borderTopColor),edgeRoles:sides.map(side=>rgba(style['border'+side+'Color'])),background:rgba(style.backgroundColor),ink:rgba(style.color),
    outline:[style.outlineStyle,parseFloat(style.outlineWidth),parseFloat(style.outlineOffset)],focusInk:rgba(style.outlineColor),
    roles:{accent:token('--dp-accent'),surface:token('--dp-surface'),ink:token('--df-accent-foreground'),ring:token('--df-ring')},system,events:saved?.events??[],
  };
}

export function verifyDataPanelCheckboxState(s,{state,width,variant,forced=false,reduced=false}){
  const checked=state==='checked',mixed=state==='indeterminate',selected=checked||mixed;
  const name='Data Panel Checkbox '+variant+'/'+width+'/'+state;
  assert.ok(s,name+' actual live native checkbox');
  assert.deepEqual([s.same,s.tag,s.type,s.role,s.ref,s.linked,s.form,s.dpr,s.width,s.variant,s.forced,s.reduced],
    [true,'BUTTON','button','checkbox','BUTTON',true,true,1,width,variant,forced,reduced],name+' native identity and controls');
  assert.deepEqual(s.proxy,[true,'checkbox','data-panel-signal','ready',checked,mixed,false,true],name+' actual form checkbox checked / indeterminate');
  assert.deepEqual([s.data,s.locked],[checked?[['data-panel-signal','ready']]:[],[true,true,true]],name+' native successful FormData and disabled control');
  assert.deepEqual([s.warning,s.disabled],['true',false],name+' required enabled native root');
  assert.deepEqual([s.state,s.checked,s.nativeFocus,s.hit,s.pending],[state,mixed?'mixed':String(checked),true,true,false],name+' real settled native keyboard focus and state');
  assert.deepEqual([s.border,s.borderStyle,s.radii,s.outline],[Array(4).fill(1),Array(4).fill('solid'),Array(4).fill(0),['solid',2,2]],name+' square native 1px edge and 2px focus with clear gap');
  const [l,t,r,b]=s.box;
  assert.ok(s.page<=width&&l>=8&&t>=8&&r<=width-8&&b<=s.height-8&&Math.abs(r-l-20)<.1&&Math.abs(b-t-20)<.1,name+' 20px native contained host');
  assert.ok(opaque(s.edge)&&s.edgeRoles.length===4&&s.edgeRoles.every(e=>JSON.stringify(e)===JSON.stringify(s.edge))&&opaque(s.background),name+' opaque continuous perimeter and backing');
  if(forced||reduced)assert.equal(s.transition,'none',name+' quiet media');
  else assert.ok(s.transition.includes('background-color')&&s.transition.includes('border-color')&&!s.transition.includes('all'),name+' color-only state transition');
  if(forced){
    const {ButtonFace,ButtonText,Highlight}=s.system;
    assert.deepEqual([s.background,s.ink,s.edge,s.focusInk],[ButtonFace,ButtonText,ButtonText,Highlight],name+' independent native system paint roles');
    assert.ok(Array.isArray(Highlight)&&Highlight.length===4&&Highlight.every(v=>Number.isInteger(v)&&v>=0&&v<=255)&&Highlight[3]>0);
  }else{
    const {accent,surface,ink,ring}=s.roles;
    assert.ok([accent,surface,ink,ring].every(opaque),name+' known opaque provider palette');
    assert.deepEqual([s.edge,s.focusInk,s.background],[ring,ring,selected?accent:surface],name+' actual qualified edge/focus and selected fill');
    if(selected){assert.deepEqual(s.ink,ink,name+' actual paired stock ink');assert.ok(contrast(ink,accent)>=4.5,name+' resolved paired mark contrast');}
  }
  if(!selected){assert.equal(s.indicator,null);assert.equal(s.marks.length,0);return null;}
  assert.equal(s.indicator,state);assert.equal(s.named,true);
  assert.deepEqual(s.marks.map(m=>m.kind),['check','minus']);
  assert.deepEqual(s.marks.map(m=>m.path),[checkPath,minusPath]);
  assert.ok(s.marks.every(m=>m.hidden==='true'),name+' generated decoration');
  const visible=s.marks.filter(m=>m.visible),expected=checked?'check':'minus';
  assert.equal(visible.length,1,name+' exactly one visible marker');
  const mark=visible[0];
  assert.equal(mark.kind,expected);assert.equal(mark.path,checked?checkPath:minusPath);
  assert.equal(s.marks.find(m=>m!==mark).display,'none',name+' incompatible marker stays hidden');
  assert.deepEqual([mark.stroke,mark.strokeWidth,mark.strokeOpacity,mark.opacity,mark.cap,mark.join],[s.ink,3,'1','1','round','round']);
  const [ml,mt,mr,mb]=mark.box;
  assert.ok(Math.abs(mr-ml-16)<.1&&Math.abs(mb-mt-16)<.1&&ml>=l&&mr<=r&&mt>=t&&mb<=b,name+' unchanged 16px native marker inside square host');
  assert.ok(mark.matrix?.length===6&&mark.matrix.every(Number.isFinite),name+' actual transformed marker geometry');
  assert.ok(opaque(mark.stroke),name+' actual opaque mark role');
  return mark;
}

export function dataPanelCheckboxProbes(s){
  const [l,t,r,b]=s.box,x=Math.floor((l+r)/2),y=Math.floor((t+b)/2);
  const cells=n=>[...new Set([Math.floor(n),Math.ceil(n)])];
  const interior=[];
  for(let py=Math.ceil(t+1);py<Math.floor(b-1);py++)for(let px=Math.ceil(l+1);px<Math.floor(r-1);px++)interior.push([px,py]);
  const edges=[
    [...cells(t).map(py=>[x,py]),[x,Math.floor(t-1)]],
    [...cells(r).map(px=>[px-1,y]),[Math.floor(r+1),y]],
    [...cells(b).map(py=>[x,py-1]),[x,Math.floor(b+1)]],
    [...cells(l).map(px=>[px,y]),[Math.floor(l-1),y]],
  ];
  // Use fixed midpoint witnesses on the outer native outline and separate
  // measured quiet backing/gap, not a transformed or hidden paint surrogate.
  const result={interior,edges,focus:[[Math.floor(l-4),y],[Math.floor(l-3),y]],gap:[[Math.floor(l-2),y],[Math.floor(l-1),y]],
    quiet:[[Math.floor(l-7),y],[Math.floor(l-6),y],[Math.floor(l-5),y]]};
  const points=[...interior,...edges.flat(),...result.focus,...result.gap,...result.quiet];
  assert.ok(interior.length>=250&&points.every(([px,py])=>Number.isInteger(px)&&Number.isInteger(py)&&px>=0&&py>=0&&px<s.width&&py<s.height),'actual square checkbox physical points in viewport');
  return result;
}

function segmentDistance(x,y,a,b){
  const dx=b[0]-a[0],dy=b[1]-a[1],d=dx*dx+dy*dy;
  assert.ok(d>0,'nondegenerate native marker segment');
  const t=Math.max(0,Math.min(1,((x-a[0])*dx+(y-a[1])*dy)/d));
  return Math.hypot(x-a[0]-t*dx,y-a[1]-t*dy);
}
function markerSegments(mark){
  const [a,b,c,d,e,f]=mark.matrix;
  const raw=mark.kind==='check'?[[20,6],[9,17],[4,12]]:[[5,12],[19,12]];
  const points=raw.map(([x,y])=>[a*x+c*y+e,b*x+d*y+f]);
  const scaleX=Math.hypot(a,c),scaleY=Math.hypot(b,d);
  assert.ok(scaleX>0&&scaleY>0&&Math.abs(scaleX-scaleY)<.02,'native marker uniform CSS geometry');
  return {segments:points.slice(1).map((p,i)=>[points[i],p]),radius:mark.strokeWidth*Math.max(scaleX,scaleY)/2};
}

export function verifyDataPanelCheckboxPaint(s,p){
  const probes=dataPanelCheckboxProbes(s);
  assert.ok(p&&p.interior?.length===probes.interior.length&&p.interior.every(opaque),'complete opaque native interior pixels');
  for(const name of ['focus','gap','quiet'])assert.ok(p[name]?.length===probes[name].length&&p[name].every(opaque),'complete actual '+name+' pixels');
  assert.ok(p.edges?.length===4&&p.edges.every((group,i)=>group.length===probes.edges[i].length&&group.every(opaque)),'all four physical square edges');
  const edgeContrast=Math.min(...p.edges.map(group=>{
    const backing=group.at(-1),edge=group.slice(0,-1).filter(pixel=>near(pixel,s.edge)&&contrast(pixel,backing)>=3);
    assert.ok(edge.length,'actual qualified continuous square edge on all sides');
    return Math.min(...edge.map(pixel=>contrast(pixel,backing)));
  }));
  const backing=p.quiet[1];
  if(s.forced){
    assert.ok([...p.quiet,...p.gap].every(pixel=>near(pixel,s.system.Canvas,0)),'forced opaque independent Canvas quiet and gap');
  }else{
    // The 2px outline offset must not paint the two gap samples. The
    // gallery backing may include its own texture, so use measured quiet
    // peers rather than assuming arbitrary theme background equality.
    assert.ok([...p.quiet,...p.gap].every(pixel=>!near(pixel,s.focusInk)),'clear physical native focus gap and quiet');
  }
  const expectedFocus=sourceOver(s.focusInk,backing);
  assert.ok(p.focus.every(pixel=>near(pixel,expectedFocus)&&contrast(pixel,backing)>=3),'two actual native focus pixels match source-over and contrast');
  const focusContrast=Math.min(...p.focus.map(pixel=>contrast(pixel,backing)));
  const quiet=p.interior[0],quietPeer=p.interior.at(-1);
  assert.ok(near(quiet,s.background,1)&&near(quietPeer,quiet,1),'measured native fill backing at both opposite quiet corners');
  if(s.state==='unchecked'){
    assert.ok(p.interior.every(pixel=>near(pixel,quiet)),'unchecked original native face is empty');
    return{edgeContrast,focusContrast,markPixels:0,markContrast:null};
  }
  const mark=s.marks.find(m=>m.visible),{segments,radius}=markerSegments(mark);
  const vector=mark.stroke.slice(0,3).map((n,i)=>n-quiet[i]),length2=vector.reduce((sum,v)=>sum+v*v,0);
  assert.ok(length2>0,'actual selected mark and measured backing distinct');
  let count=0,minimum=Infinity,guard=0;const seen=segments.map(()=>0);
  probes.interior.forEach(([x,y],i)=>{
    const pixel=p.interior[i],distances=segments.map(([a,b])=>segmentDistance(x+.5,y+.5,a,b)),dist=Math.min(...distances);
    if(dist>radius+1.2){
      assert.ok(near(pixel,quiet),'quiet guard outside actual check/dash stroke');guard++;return;
    }
    if(near(pixel,quiet))return;
    const delta=pixel.slice(0,3).map((n,j)=>n-quiet[j]),coverage=delta.reduce((sum,n,j)=>sum+n*vector[j],0)/length2;
    assert.ok(coverage>0&&coverage<=1.02&&delta.every((v,j)=>Math.abs(v-coverage*vector[j])<=3),'actual original glyph pixel lies on ink/backing coverage path');
    const score=contrast(pixel,quiet);
    if(score>=3){
      count++;minimum=Math.min(minimum,score);
      distances.forEach((distance,j)=>{if(distance<=radius+.9)seen[j]++;});
    }
  });
  assert.ok(guard>=24&&count>=5&&seen.every(n=>n>0),'actual correct visible check/dash has contrasting physical stroke along each segment');
  return {edgeContrast,focusContrast,markPixels:count,markContrast:minimum};
}

async function readPixels(png,width,height,probes){
  const image=await createImageBitmap(new Blob([Uint8Array.from(atob(png),c=>c.charCodeAt(0))],{type:'image/png'}));
  try{
    if(image.width!==width||image.height!==height)throw Error('Data Panel Checkbox original PNG dimensions');
    const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
    const ctx=canvas.getContext('2d');ctx.drawImage(image,0,0);
    const sample=([x,y])=>Array.from(ctx.getImageData(x,y,1,1).data);
    return {interior:probes.interior.map(sample),edges:probes.edges.map(group=>group.map(sample)),focus:probes.focus.map(sample),gap:probes.gap.map(sample),quiet:probes.quiet.map(sample)};
  }finally{image.close();}
}

export async function assertGalleryDataPanelCheckbox({send,evaluate,poll,settle,click,visit,viewport,setMedia}){
  const read=(install=false)=>evaluate('('+readCheckbox.toString()+')('+install+')');
  const key=async(name,code,n,modifiers=0,text)=>{
    const data={key:name,code,windowsVirtualKeyCode:n,nativeVirtualKeyCode:n,modifiers};
    await send('Input.dispatchKeyEvent',{type:'keyDown',...data,...(text?{text,unmodifiedText:text}:{})});
    await send('Input.dispatchKeyEvent',{type:'keyUp',...data});
  };
  const tab=shift=>key('Tab','Tab',9,shift?8:0);
  const space=()=>key(' ','Space',32,0,' ');
  const scroll=async()=>{
    await evaluate('void document.querySelector('+JSON.stringify(rootSelector)+').scrollIntoView({block:"center",inline:"nearest",behavior:"instant"})');
    await settle();
  };
  const select=async value=>{
    await evaluate('(()=>{const f=document.querySelector('+JSON.stringify(variantSelector)+');if(!(f instanceof HTMLSelectElement)||![...f.options].some(o=>o.value==='+JSON.stringify(value)+'))throw Error("missing Data Panel Checkbox variant");if(f.value!=='+JSON.stringify(value)+'){f.value='+JSON.stringify(value)+';f.dispatchEvent(new Event("change",{bubbles:true}));}})()');
    await settle();
  };
  const results=[];
  const capture=async(settings)=>{
    await scroll();
    const s=await poll('actual native Data Panel Checkbox '+JSON.stringify(settings),async()=>{
      await settle();const row=await read();if(!row||row.pending)return null;verifyDataPanelCheckboxState(row,settings);return row;
    });
    const probes=dataPanelCheckboxProbes(s),{data}=await send('Page.captureScreenshot',{format:'png',fromSurface:true,captureBeyondViewport:false});
    assert.ok(data,'actual original Data Panel Checkbox viewport screenshot');
    const pixels=await evaluate('('+readPixels.toString()+')('+[data,s.width,s.height,probes].map(v=>JSON.stringify(v)).join(',')+')');
    assert.deepEqual(await read(),s,'same full native Data Panel Checkbox observation after PNG');
    results.push({...settings,...verifyDataPanelCheckboxPaint(s,pixels),role:s.focusInk,ink:s.ink,background:s.background});
    return s;
  };
  const toggle=async(before,settings)=>{
    await space();const after=await capture(settings);
    assert.deepEqual(after.events.slice(before.events.length).filter(e=>e[0]==='keydown'||e[0]==='click'),[['keydown','Space',true],['click',null,true]],'one actual trusted native Data Panel Checkbox Space activation');
    return after;
  };
  const mixed=async settings=>{await click(mixedSelector);await tab(false);return capture({...settings,state:'indeterminate'});};
  const mode=(width,variant,forced=false,reduced=false)=>({width,variant,forced,reduced});
  try{
    await viewport(1440);await setMedia(false,false);
    await visit('/ui/checkbox','Boolean(document.querySelector('+JSON.stringify(rootSelector)+'))');
    await scroll();assert.ok((await read(true))?.same,'mounted native Data Panel Checkbox and form proxy identity');
    const desktop=mode(1440,'default'),dMixed=await mixed(desktop);
    const checked=await toggle(dMixed,{...desktop,state:'checked'});
    await select('primary');
    const primary=mode(1440,'primary'),pChecked=await capture({...primary,state:'checked'});
    await toggle(pChecked,{...primary,state:'unchecked'});
    await viewport(320);await setMedia(false,true);
    const narrow=mode(320,'primary',false,true),m=await mixed(narrow),c=await toggle(m,{...narrow,state:'checked'});
    const u=await toggle(c,{...narrow,state:'unchecked'});
    await tab(false);
    assert.equal(await evaluate('document.activeElement===document.querySelector('+JSON.stringify(resetSelector)+')'),true,'native Tab skips disabled Data Panel Checkbox');
    await click(mixedSelector);await settle();
    const beforeReset=await poll('native mixed Data Panel Checkbox before reset',async()=>{
      const s=await read();return s?.same&&s.state==='indeterminate'&&s.proxy[5]&&!s.proxy[4]&&!s.data.length?s:null;
    });
    await click(resetSelector);await tab(true);
    const restored=await capture({...narrow,state:'unchecked'});
    assert.deepEqual(restored.events.slice(beforeReset.events.length).filter(e=>e[0]==='reset'),[['reset',null,true]],'one actual trusted native form reset restores initial unchecked without app reset handler');
    await setMedia(true,true);
    const forced=mode(320,'primary',true,true),fMixed=await mixed(forced),fChecked=await toggle(fMixed,{...forced,state:'checked'});
    await toggle(fChecked,{...forced,state:'unchecked'});
    console.log('PASS: native Data Panel Checkbox distinct check/dash, physical square edge/focus, trusted Space, disabled skip and FormData/reset 1440/320 '+JSON.stringify(results));
  }finally{
    try{await evaluate('(()=>{window.__ariseDataPanelCheckbox?.cleanup();delete window.__ariseDataPanelCheckbox;})()');}
    finally{try{await select('default');}finally{try{await setMedia(false,false);}finally{await viewport(1440);}}}
  }
}
