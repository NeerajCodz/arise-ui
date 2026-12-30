import assert from 'node:assert/strict';
import { relativePixelContrast } from './outline-pixel-contract.mjs';

const opaque=value=>Array.isArray(value)&&value.length===4&&value[3]===255;
const rgb=value=>value.slice(0,3);

function markerSnapshot(selector) {
  const host=document.querySelector(selector);
  if(!(host instanceof HTMLButtonElement))return null;
  const style=getComputedStyle(host),bounds=host.getBoundingClientRect();
  const canvas=document.createElement('canvas');canvas.width=canvas.height=1;
  const ctx=canvas.getContext('2d');
  const rgba=color=>{
    if(!color||!CSS.supports('color',color))return null;
    ctx.clearRect(0,0,1,1);ctx.fillStyle=color;ctx.fillRect(0,0,1,1);
    return [...ctx.getImageData(0,0,1,1).data];
  };
  const token=name=>rgba(style.getPropertyValue(name).trim());
  const indicator=host.querySelector('span[data-state]');
  const markers=[...host.querySelectorAll('svg')].map(svg=>{
    const s=getComputedStyle(svg),path=svg.querySelector('path,polyline,line'),ps=path&&getComputedStyle(path);
    const r=svg.getBoundingClientRect();
    return {kind:svg.classList.contains('lucide-check')?'check':svg.classList.contains('lucide-minus')?'minus':'unexpected',
      hidden:svg.getAttribute('aria-hidden'),selfState:svg.getAttribute('data-state'),display:s.display,visibility:s.visibility,
      visible:r.width>0&&r.height>0&&s.display!=='none'&&s.visibility==='visible',
      stroke:rgba(ps?.stroke??s.stroke),strokeOpacity:ps?.strokeOpacity??s.strokeOpacity,opacity:s.opacity,
      box:[r.left,r.top,r.right,r.bottom],styleAttribute:svg.getAttribute('style')};
  });
  return {tag:host.tagName,type:host.type,role:host.getAttribute('role'),checked:host.getAttribute('aria-checked'),state:host.dataset.state,
    disabled:host.disabled,required:host.getAttribute('aria-required'),ref:host.dataset.defaultMarkRef??null,
    focus:document.activeElement===host,focusVisible:host.matches(':focus-visible'),labelled:host.labels?.length===1&&host.labels[0].htmlFor===host.id,
    indicator:indicator?.getAttribute('data-state')??null,named:indicator?.classList.contains('group/choice-indicator')??false,
    markers,background:rgba(style.backgroundColor),ink:rgba(style.color),selectedFill:token('--df-accent'),selectedInk:token('--df-accent-foreground'),
    opacity:style.opacity,forced:matchMedia('(forced-colors: active)').matches,reduced:matchMedia('(prefers-reduced-motion: reduce)').matches,
    transition:host.getAnimations().some(a=>(a.pending||a.playState==='running')&&Number.isFinite(a.effect?.getComputedTiming().endTime)),
    box:[bounds.left,bounds.top,bounds.right,bounds.bottom],viewport:[innerWidth,innerHeight],dpr:devicePixelRatio};
}

function assertMarker(state,expected,{paired=false,callerInk,disabled=false,ref=false,forced=false,reduced=false}={}) {
  const detail=expected+': '+JSON.stringify(state);
  assert.ok(state,detail);
  assert.deepEqual([state.tag,state.type,state.role,state.state,state.checked,state.disabled,state.forced,state.reduced],
    ['BUTTON','button','checkbox',expected,expected==='indeterminate'?'mixed':String(expected==='checked'),disabled,forced,reduced],detail);
  if(ref)assert.deepEqual([state.ref,state.labelled],['BUTTON',true],detail);
  if(expected==='unchecked'){
    assert.equal(state.indicator,null,detail);
    assert.equal(state.markers.length,0,detail);
    return null;
  }
  assert.equal(state.indicator,expected,detail);assert.equal(state.named,true,detail);
  assert.deepEqual(state.markers.map(m=>m.kind),['check','minus'],detail);
  assert.ok(state.markers.every(m=>m.hidden==='true'&&m.selfState===null),detail+' generated marks are decoration, ancestor owns state');
  const visible=state.markers.filter(m=>m.visible);
  assert.equal(visible.length,1,detail+' exactly one visible marker');
  const mark=visible[0];
  assert.equal(mark.kind,expected==='checked'?'check':'minus',detail);
  assert.equal(state.markers.find(m=>m!==mark).display,'none',detail+' other marker must not paint');
  assert.deepEqual([mark.strokeOpacity,mark.opacity],['1','1'],detail);
  const [l,t,r,b]=mark.box,[hl,ht,hr,hb]=state.box;
  assert.ok(r>l&&b>t&&l>=hl-1&&t>=ht-1&&r<=hr+1&&b<=hb+1,detail+' visible SVG inside native host');
  if(callerInk){
    assert.deepEqual(state.ink,callerInk,detail+' caller selected color');assert.deepEqual(mark.stroke,callerInk,detail+' actual caller stroke');
  }else if(paired){
    assert.ok(opaque(state.selectedFill)&&opaque(state.selectedInk),detail+' actual opaque role pair');
    assert.deepEqual([state.background,state.ink,mark.stroke],[state.selectedFill,state.selectedInk,state.selectedInk],detail);
  }
  if(!forced&&!disabled&&!callerInk){
    assert.ok(opaque(state.background)&&opaque(mark.stroke),detail+' actual opaque ordinary marker and backing');
    assert.ok(relativePixelContrast(rgb(mark.stroke),rgb(state.background))>=3,detail+' graphical stroke contrast');
  }
  return mark;
}

const read=(api,selector)=>api.evaluate('('+markerSnapshot.toString()+')('+JSON.stringify(selector)+')');
async function expect(api,selector,expected,options={}){
  return api.poll('settled visible Default Checkbox '+selector+' '+expected,async()=>{
    await api.settle();const s=await read(api,selector);
    if(!s||s.transition)return null;
    assertMarker(s,expected,options);return s;
  },api.health??(()=>{}));
}

async function cropPng(png,viewport,clip){
  const bitmap=await createImageBitmap(new Blob([Uint8Array.from(atob(png),c=>c.charCodeAt(0))],{type:'image/png'}));
  try{
    if(bitmap.width!==viewport[0]||bitmap.height!==viewport[1])throw Error('Default checkbox screenshot viewport mismatch');
    const canvas=document.createElement('canvas');canvas.width=bitmap.width;canvas.height=bitmap.height;
    const ctx=canvas.getContext('2d');ctx.drawImage(bitmap,0,0);
    const [x,y,width,height]=clip;
    return [...ctx.getImageData(x,y,width,height).data];
  }finally{bitmap.close();}
}

// Temporary diagnostic: find which physical pixels changed without treating a later capture as acceptance.
function summarizePixelDrift(a,b,width){
  let count=0,max=0,left=width,top=Infinity,right=-1,bottom=-1;
  const examples=[];
  for(let i=0;i<a.length;i+=4){
    let delta=0;
    for(let k=0;k<4;k++)delta=Math.max(delta,Math.abs(a[i+k]-b[i+k]));
    if(!delta)continue;
    const x=(i/4)%width,y=Math.floor(i/4/width);
    count++;max=Math.max(max,delta);
    left=Math.min(left,x);top=Math.min(top,y);right=Math.max(right,x);bottom=Math.max(bottom,y);
    if(examples.length<8)examples.push([x,y,a.slice(i,i+4),b.slice(i,i+4)]);
  }
  return {count,max,area:count?[left,top,right,bottom]:null,examples};
}

function forcedMixedContext(hostSelector,markSelector){
  const host=document.querySelector(hostSelector),mark=document.querySelector(markSelector);
  const paint=node=>{const s=getComputedStyle(node),r=node.getBoundingClientRect();
    return {rect:[r.left,r.top,r.right,r.bottom],color:s.color,stroke:s.stroke,background:s.backgroundColor,
      opacity:s.opacity,visibility:s.visibility,forcedAdjust:s.forcedColorAdjust,scheme:s.colorScheme,
      style:node.getAttribute('style'),transition:node.getAnimations().map(a=>[a.playState,a.pending,a.currentTime])};};
  return {time:performance.now(),scroll:[scrollX,scrollY],visual:[visualViewport?.pageLeft,visualViewport?.pageTop,visualViewport?.width,visualViewport?.height],
    media:[matchMedia('(forced-colors: active)').matches,matchMedia('(prefers-reduced-motion: reduce)').matches],
    focus:[document.hasFocus(),document.activeElement?.id],inputHover:host.matches(':hover'),
    host:paint(host),mark:paint(mark),path:paint(mark.querySelector('path,line,polyline'))};
}

// Compare the real unmodified decoration with the same host and the exact
// same mark hidden via visibility, preserving its geometry, then restore.
async function physicalMarker(api,selector,expected,options={}){
  await api.evaluate('document.querySelector('+JSON.stringify(selector)+').scrollIntoView({block:"center",inline:"center",behavior:"instant"})');
  const state=await expect(api,selector,expected,options),mark=assertMarker(state,expected,options);
  assert.ok(mark);assert.equal(state.dpr,1);
  const [l,t,r,b]=mark.box,x=Math.floor(l),y=Math.floor(t),right=Math.ceil(r),bottom=Math.ceil(b);
  assert.ok(x>=0&&y>=0&&right<=state.viewport[0]&&bottom<=state.viewport[1],selector+' visible marker must fit viewport');
  const clip=[x,y,right-x,bottom-y],target=selector+' svg.lucide-'+mark.kind;
  const capture=async()=>{
    const {data}=await api.send('Page.captureScreenshot',{format:'png',fromSurface:true,captureBeyondViewport:false});
    assert.ok(data,selector+' actual screenshot');
    return api.evaluate('('+cropPng.toString()+')('+JSON.stringify(data)+','+JSON.stringify(state.viewport)+','+JSON.stringify(clip)+')');
  };
  const before=await capture(),old=mark.styleAttribute;
  const diagnostic=options.forced&&options.reduced&&expected==='indeterminate';
  const context=()=>api.evaluate('('+forcedMixedContext.toString()+')('+JSON.stringify(selector)+','+JSON.stringify(target)+')');
  const details=diagnostic?{before:await context()}:null;
  let unchangedA,hidden;
  if(details){
    await api.settle();
    unchangedA=await capture();
    details.unchangedA=await context();
  }
  try{
    await api.evaluate('document.querySelector('+JSON.stringify(target)+').style.visibility="hidden"');
    await api.settle();
    const peer=await read(api,selector),peerMark=peer?.markers.find(m=>m.kind===mark.kind);
    assert.ok(peerMark&&!peerMark.visible&&peerMark.visibility==='hidden',selector+' precise hidden peer');
    assert.deepEqual([peer.tag,peer.role,peer.state,peer.checked,peer.box,peerMark.box,peer.background,peer.ink],
      [state.tag,state.role,state.state,state.checked,state.box,mark.box,state.background,state.ink],selector+' hidden mark must not change native state, host geometry or ink');
    hidden=await capture();
    if(details)details.hidden=await context();
  }finally{
    await api.evaluate('(()=>{const mark=document.querySelector('+JSON.stringify(target)+'),old='+JSON.stringify(old)+';if(old===null)mark.removeAttribute("style");else mark.setAttribute("style",old);})()');
    await api.settle();
  }
  const restored=await expect(api,selector,expected,options);
  assert.deepEqual(restored.markers,state.markers,selector+' original marker restored');
  const after=await capture();
  if(details){
    details.restored=await context();
    await api.settle();
    const unchangedRestored=await capture();
    details.unchangedRestored=await context();
    const compare=(a,b)=>summarizePixelDrift(a,b,clip[2]);
    console.log('DIAGNOSTIC: forced/reduced mixed actual capture timing and paint '+JSON.stringify({selector,clip,details,
      firstAA:compare(before,unchangedA),originalToHidden:compare(before,hidden),
      originalToRestored:compare(before,after),hiddenToRestored:compare(hidden,after),
      restoreAA:compare(after,unchangedRestored),steadyAtoSteadyRestored:compare(unchangedA,unchangedRestored)}));
  }
  return assertDefaultMarkerPixels(before,hidden,after,clip[2],clip[3],selector);
}

export function assertDefaultMarkerPixels(before,hidden,after,width,height,label){
  const length=width*height*4;
  assert.ok(Number.isInteger(width)&&width>0&&Number.isInteger(height)&&height>0,label+' actual marker crop');
  assert.deepEqual([before.length,hidden.length,after.length],[length,length,length],label+' exact crop size');
  assert.deepEqual(after,before,label+' exact restored physical mark pixels');
  let count=0,min=Infinity;
  for(let i=0;i<before.length;i+=4){
    const a=before.slice(i,i+4),quiet=hidden.slice(i,i+4);
    if(!opaque(a)||!opaque(quiet))continue;
    const ratio=relativePixelContrast(rgb(a),rgb(quiet));
    if(ratio>=3){count++;min=Math.min(min,ratio);}
  }
  assert.ok(count>=3,label+' no genuine contrasting SVG pixels over unchanged host '+JSON.stringify({count,min}));
  return {count,min};
}

export async function assertPackedDefaultCheckboxMark(api){
  const id=name=>'#default-checkbox-mark-'+name;
  const text=id=>api.evaluate('document.getElementById('+JSON.stringify(id)+')?.textContent');
  const data=()=>api.evaluate('Object.fromEntries(new FormData(document.getElementById("default-checkbox-mark-form")).entries())');
  const previous=await api.evaluate('({width:innerWidth,x:scrollX,y:scrollY})');
  const mode=async(forced,reduced)=>{
    await api.send('Emulation.setEmulatedMedia',{features:[{name:'forced-colors',value:forced?'active':'none'},
      {name:'prefers-reduced-motion',value:reduced?'reduce':'no-preference'}]});await api.settle();
  };
  const report=[];
  try{
    await api.viewport(1440);
    await expect(api,id('unchecked'),'unchecked',{ref:true});
    await expect(api,id('disabled'),'checked',{ref:true,disabled:true});
    for(const [name,ink] of [['caller',[240,225,210,255]],['important',[171,205,239,255]],['inline',[51,68,85,255]]]){
      await expect(api,id(name),'checked',{ref:true,callerInk:ink});
    }
    for(const width of [1440,320]){
      await api.viewport(width);
      for(const [name,state,paired] of [['checked','checked',true],['mixed','indeterminate',false]]){
        report.push({width,name,...await physicalMarker(api,id(name),state,{ref:true,paired})});
      }
    }
    await mode(true,true);
    for(const [name,state] of [['checked','checked'],['mixed','indeterminate']]){
      report.push({width:320,name,forced:true,...await physicalMarker(api,id(name),state,{ref:true,forced:true,reduced:true})});
    }
    await mode(false,false);await api.viewport(1440);
    assert.deepEqual(await data(),{accept:'yes'},'native mixed choice is not a successfully checked form value');
    await api.click(id('before'));await api.key('Tab','Tab',9);
    const checked=await expect(api,id('checked'),'checked',{ref:true,paired:true});
    assert.equal(checked.focus,true);assert.equal(checked.focusVisible,true);
    await api.key('Tab','Tab',9);
    const mixed=await expect(api,id('mixed'),'indeterminate',{ref:true});assert.equal(mixed.focus,true);
    await api.key(' ','Space',32);
    await expect(api,id('mixed'),'checked',{ref:true,paired:true});
    assert.deepEqual(await data(),{accept:'yes',mixed:'yes'});
    await api.key(' ','Space',32);
    await expect(api,id('mixed'),'unchecked',{ref:true});
    assert.deepEqual(await data(),{accept:'yes'});
    assert.deepEqual(JSON.parse(await text('default-checkbox-mark-changes')),[{name:'mixed',checked:true},{name:'mixed',checked:false}]);
    const keys=JSON.parse(await text('default-checkbox-mark-keys')).filter(event=>event.key===' ');
    assert.deepEqual(keys,[{key:' ',id:'default-checkbox-mark-mixed',trusted:true},{key:' ',id:'default-checkbox-mark-mixed',trusted:true}]);
    console.log('PASS: physical packed Default check and minus marks '+JSON.stringify(report));
  }finally{
    await mode(false,false);await api.viewport(previous.width);
    await api.evaluate('window.scrollTo({left:'+previous.x+',top:'+previous.y+',behavior:"instant"})');
  }
}

export async function assertGalleryDefaultCheckboxMark(api){
  const selector='[data-showcase-family="default"] #checkbox-default',report=[];
  const space={key:' ',code:'Space',windowsVirtualKeyCode:32,nativeVirtualKeyCode:32};
  try{
    for(const width of [1440,320]){
      await api.viewport(width);
      await api.visit('/ui/checkbox','Boolean(document.querySelector('+JSON.stringify(selector)+'))');
      await expect(api,selector,'unchecked');
      await api.click(selector);
      report.push({width,...await physicalMarker(api,selector,'checked',{paired:true})});
      assert.equal((await read(api,selector)).focus,true,'real pointer-selected checkbox retains native focus');
      await api.send('Input.dispatchKeyEvent',{type:'keyDown',...space});
      await api.send('Input.dispatchKeyEvent',{type:'keyUp',...space});
      await expect(api,selector,'unchecked');
      if(width===320){
        await api.click(selector);
        await api.setMedia(true,true);
        report.push({width,forced:true,...await physicalMarker(api,selector,'checked',{forced:true,reduced:true})});
      }
    }
    console.log('PASS: physical Default gallery marker '+JSON.stringify(report));
  }finally{await api.setMedia(false,false);await api.viewport(1440);}
}
