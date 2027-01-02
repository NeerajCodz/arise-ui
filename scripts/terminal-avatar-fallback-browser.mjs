import assert from 'node:assert/strict';
import {relativePixelContrast} from './outline-pixel-contract.mjs';

const selector='[data-terminal-avatar-fallback-demo]';
const token='__ariseTerminalAvatarFallback';
const rgba=v=>Array.isArray(v)&&v.length===4&&v.every(x=>Number.isInteger(x)&&x>=0&&x<=255);
const opaque=v=>rgba(v)&&v[3]===255;
const far=(a,b)=>Math.max(...a.map((x,i)=>Math.abs(x-b[i])));
const near=(a,b)=>opaque(a)&&opaque(b)&&far(a,b)<=2;
const equal=(a,b)=>rgba(a)&&rgba(b)&&far(a,b)===0;
const contrast=(a,b)=>relativePixelContrast(a.slice(0,3),b.slice(0,3));
const sourceOver10=(ink,back)=>[...back.slice(0,3).map((v,i)=>Math.round(v*.9+ink[i]*.1)),255];
const within=(pixel,base,ink)=>pixel.slice(0,3).every((v,i)=>v>=Math.min(base[i],ink[i])-2&&v<=Math.max(base[i],ink[i])+2);
const radius=['0px','0px','0px','0px'];

export function assertTerminalAvatarFallbackPaint(state,pixels,expected,after){
  const name='Terminal Avatar '+expected.width+' '+(expected.forced?'forced':expected.reduced?'reduced':'ordinary');
  assert.deepEqual(after,state,name+' same held native state around original PNG');
  assert.deepEqual([state.same,state.rootTag,state.fallbackTag,state.rootRef,state.fallbackRef,state.plain,state.text,state.visible,state.hit,state.portrait],
    [true,'SPAN','SPAN','SPAN','SPAN',true,'CN',true,true,true],name+' actual local native passive Radix fallback and untouched portrait');
  assert.deepEqual([state.rootRole,state.fallbackRole,state.rootTab,state.fallbackTab,state.imageCount],[null,null,null,null,0]);
  assert.deepEqual([state.viewport[0],state.dpr,state.effects,state.variant,state.forced,state.reduced,state.pending],
    [expected.width,1,'false','default',expected.forced,expected.reduced,false],name+' actual stock gallery preferences');
  assert.ok(state.page<=expected.width);
  const [l,t,r,b]=state.rootBox,[fl,ft,fr,fb]=state.fallbackBox,[bl,bt,br,bb]=state.backBox;
  assert.ok([l,t,r,b,fl,ft,fr,fb,bl,bt,br,bb].every(Number.isFinite));
  assert.ok(r-l===40&&b-t===40&&fr-fl===38&&fb-ft===38,name+' original 40px square and native 38px interior');
  assert.deepEqual([fl-l,ft-t,r-fr,b-fb],[1,1,1,1],name+' native one-pixel frame preserved');
  assert.ok(l-bl===8&&t-bt===8&&br-r===8&&bb-b===8&&bl>=0&&bt>=0&&br<=state.viewport[0]&&bb<=state.viewport[1],name+' independent solid native backing fully visible');
  assert.deepEqual([state.rootRadius,state.fallbackRadius,state.rootClip,state.fallbackClip,state.rootBgImage,state.fallbackBgImage],
    [radius,radius,'none','none','none','none'],name+' no circular or clipped fallback face');
  assert.ok(state.rootPs.concat(state.fallbackPs).every(v=>v==='none'||v==='normal')&&state.ancestors.length>0&&state.ancestors.every(a=>a.join('|')==='1|none|normal|visible|none'),name+' no unrelated layer or animation in physical paint');
  assert.ok(/mono/i.test(state.font)&&state.fontSize==='12px'&&state.shadow==='none'&&state.stroke==='0px',name+' native unchanged text font and unadorned ink');
  const system=state.system;
  const backingRole=expected.forced?system[0]:state.backRole,inkRole=expected.forced?system[1]:state.phosphor;
  assert.ok([backingRole,inkRole,state.back,state.ink,state.expectedFill,state.actualFill].every(opaque),name+' independently read real opaque roles');
  assert.ok(equal(state.back,backingRole)&&equal(state.ink,inkRole),name+' actual authored CRT or native system backing/ink');
  if(!expected.forced)assert.ok(equal(state.textFill,state.ink)&&far(state.expectedFill,state.back)>2&&near(state.expectedFill,sourceOver10(inkRole,backingRole)),name+' real scoped 10% translucent source-over face distinct from exterior');
  else assert.ok(equal(state.expectedFill,backingRole),name+' forced original Canvas role');
  assert.ok(near(state.actualFill,state.expectedFill),name+' true native computed fill matches independent authored 10% source-over or forced Canvas');
  assert.ok(state.border.length===4&&state.border.every(([width,style,color])=>width==='1px'&&style==='solid'&&equal(color,inkRole)),name+' native existing border role');
  assert.ok(contrast(state.ink,state.actualFill)>=4.5,name+' actual CSS label contrast');
  assert.equal(pixels.back.length,4);assert.equal(pixels.corners.length,4);
  assert.ok(pixels.back.every(p=>near(p,state.back)),name+' measured backing samples surrounding native root');
  assert.ok(pixels.corners.every(p=>near(p,state.expectedFill)),name+' every fully interior corner of original square contains qualified fill');
  if(!expected.forced)assert.ok(pixels.corners.every((p,i)=>far(p,pixels.back[i])>2),name+' no rounded/unfilled corner');
  assert.ok(Array.isArray(pixels.rows)&&pixels.rows.length>=4,name+' original PNG from real native text range');
  let legible=0,max=0;
  for(const row of pixels.rows){
    assert.ok(near(row.left,state.expectedFill)&&near(row.right,state.expectedFill),name+' independently measured native row fill');
    assert.ok(Array.isArray(row.pixels)&&row.pixels.length>=6,name+' actual full-cell native glyph crop');
    for(const pixel of row.pixels){
      assert.ok(opaque(pixel),name+' opaque original PNG pixel');
      if(far(pixel,row.left)<=2)continue;
      assert.ok(within(pixel,row.left,state.ink),name+' original native glyph is within measured source/backing envelope');
      const value=contrast(pixel,row.left);if(value>=4.5)legible++;max=Math.max(max,value);
    }
  }
  assert.ok(legible>=5,name+' real physical glyph coverage '+JSON.stringify({legible,max}));
  return {ratio:+contrast(state.ink,state.actualFill).toFixed(3),legible,max:+max.toFixed(3),corners:pixels.corners};
}

function readTerminalAvatar(selector,key,install=false){
  const roots=document.querySelectorAll(selector),root=roots[0],back=root?.parentElement,fallback=root?.firstElementChild;
  if(roots.length!==1||!(root instanceof HTMLSpanElement)||!(fallback instanceof HTMLSpanElement)||!back?.hasAttribute('data-terminal-avatar-backing'))return null;
  const text=fallback.firstChild,portrait=back.previousElementSibling;
  if(install){if(window[key])throw Error('occupied Terminal Avatar fallback observation');window[key]={root,back,fallback,text,portrait};}
  const held=window[key],rs=getComputedStyle(root),fs=getComputedStyle(fallback),bs=getComputedStyle(back);
  const rect=node=>{const r=node.getBoundingClientRect();return [r.left,r.top,r.right,r.bottom];};
  const range=document.createRange();range.selectNodeContents(fallback);
  const canvas=document.createElement('canvas');canvas.width=canvas.height=1;const ctx=canvas.getContext('2d');
  const paint=(foreground,background=null,alpha=1)=>{
    if(!CSS.supports('color',foreground)||background!==null&&!CSS.supports('color',background))return null;
    ctx.globalAlpha=1;ctx.clearRect(0,0,1,1);
    if(background!==null){ctx.fillStyle=background;ctx.fillRect(0,0,1,1);}
    ctx.globalAlpha=alpha;ctx.fillStyle=foreground;ctx.fillRect(0,0,1,1);ctx.globalAlpha=1;
    return [...ctx.getImageData(0,0,1,1).data];
  };
  const swatch=document.createElement('i');swatch.style.cssText='position:fixed;inset:auto auto 0 -9999px;visibility:hidden;forced-color-adjust:none;color:CanvasText;background-color:Canvas';
  document.body.append(swatch);let system,systemCSS;
  try{const ss=getComputedStyle(swatch);systemCSS=ss.backgroundColor;system=[paint(ss.backgroundColor),paint(ss.color)];}finally{swatch.remove();}
  const forced=matchMedia('(forced-colors: active)').matches;
  const phosphorCSS=fs.getPropertyValue('--tm-phosphor').trim(),backCSS=bs.getPropertyValue('--tm-bg').trim();
  const actualFill=paint(fs.backgroundColor,bs.backgroundColor),expectedFill=forced?paint(systemCSS):paint(phosphorCSS,backCSS,.1);
  const radius=s=>[s.borderTopLeftRadius,s.borderTopRightRadius,s.borderBottomRightRadius,s.borderBottomLeftRadius];
  const pseudos=node=>['::before','::after'].map(p=>getComputedStyle(node,p).content);
  const ancestors=[],animations=new Set(root.getAnimations({subtree:true}));
  for(let n=root;n;n=n.parentElement){
    const css=getComputedStyle(n);ancestors.push([css.opacity,css.filter,css.mixBlendMode,css.visibility,css.transform]);
    for(const a of n.getAnimations())animations.add(a);
  }
  const box=rect(root),fb=rect(fallback),hit=document.elementFromPoint((box[0]+box[2])/2,(box[1]+box[3])/2);
  return {
    same:root===held?.root&&back===held?.back&&fallback===held?.fallback&&text===held?.text&&portrait===held?.portrait&&root.isConnected,
    rootTag:root.tagName,fallbackTag:fallback.tagName,rootRef:root.dataset.terminalAvatarRef??null,fallbackRef:fallback.dataset.terminalAvatarFallbackRef??null,
    rootRole:root.getAttribute('role'),fallbackRole:fallback.getAttribute('role'),rootTab:root.getAttribute('tabindex'),fallbackTab:fallback.getAttribute('tabindex'),
    imageCount:root.querySelectorAll('img').length,plain:root.childNodes.length===1&&fallback.childNodes.length===1&&text?.nodeType===Node.TEXT_NODE,
    text:fallback.textContent,visible:fallback.getClientRects().length>0&&fs.visibility==='visible',hit:hit===root||root.contains(hit),portrait:!!portrait&&portrait.tagName==='SPAN'&&portrait!==root,
    rootBox:box,fallbackBox:fb,backBox:rect(back),textBox:rect(range),rootRadius:radius(rs),fallbackRadius:radius(fs),rootClip:rs.clipPath,fallbackClip:fs.clipPath,
    rootBgImage:rs.backgroundImage,fallbackBgImage:fs.backgroundImage,rootPs:pseudos(root),fallbackPs:pseudos(fallback),ancestors,
    font:fs.fontFamily,fontSize:fs.fontSize,shadow:fs.textShadow,stroke:fs.getPropertyValue('-webkit-text-stroke-width'),
    phosphor:paint(phosphorCSS),backRole:paint(backCSS),back:paint(bs.backgroundColor),ink:paint(fs.color),textFill:paint(fs.getPropertyValue('-webkit-text-fill-color')),
    expectedFill,actualFill,system,
    border:['Top','Right','Bottom','Left'].map(side=>[rs['border'+side+'Width'],rs['border'+side+'Style'],paint(rs['border'+side+'Color'])]),
    viewport:[innerWidth,innerHeight],dpr:devicePixelRatio,page:document.documentElement.scrollWidth,scroll:[scrollX,scrollY],forced,
    reduced:matchMedia('(prefers-reduced-motion: reduce)').matches,effects:document.querySelector('button[aria-label="Effects"]')?.getAttribute('aria-pressed'),
    variant:document.querySelector('.arise-docs-showcase-controls select:has(option[value="neutral"])')?.value,
    pending:[...animations].some(a=>(a.pending||a.playState==='running')&&Number.isFinite(a.effect?.getComputedTiming().endTime)),
  };
}

async function originalPixels(png,viewport,box,fb,text,back){
  const bitmap=await createImageBitmap(new Blob([Uint8Array.from(atob(png),c=>c.charCodeAt(0))],{type:'image/png'}));
  try{
    if(bitmap.width!==viewport[0]||bitmap.height!==viewport[1])throw Error('original Terminal Avatar PNG viewport');
    const canvas=document.createElement('canvas');canvas.width=bitmap.width;canvas.height=bitmap.height;const ctx=canvas.getContext('2d');ctx.drawImage(bitmap,0,0);
    const cell=(x,y)=>{if(!Number.isInteger(x)||!Number.isInteger(y)||x<0||y<0||x>=bitmap.width||y>=bitmap.height)throw Error('invalid original pixel');return [...ctx.getImageData(x,y,1,1).data];};
    const [l,t,r,b]=box,[fl,ft,fr,fbottom]=fb,[tl,tt,tr,tb]=text,[bl,bt,br,bb]=back;
    const left=Math.ceil(fl)+2,right=Math.floor(fr)-3,top=Math.ceil(ft)+2,bottom=Math.floor(fbottom)-3;
    const extL=Math.floor(l)-3,extR=Math.ceil(r)+2;
    if(!(extL>bl&&extR+1<br&&top>ft&&bottom+1<fbottom&&left>fl&&right+1<fr&&top>bt&&bottom<bb))throw Error('fully interior/corresponding exterior original cells');
    const x0=Math.ceil(tl),x1=Math.floor(tr),y0=Math.ceil(tt),y1=Math.floor(tb);
    if(!(left+1<x0&&x1<right&&top<y0&&y1<bottom&&x1-x0>=6&&y1-y0>=4))throw Error('actual native glyph range inside stock square');
    return {back:[cell(extL,top),cell(extR,top),cell(extL,bottom),cell(extR,bottom)],
      corners:[cell(left,top),cell(right,top),cell(left,bottom),cell(right,bottom)],
      rows:Array.from({length:y1-y0},(_,i)=>{const y=y0+i;return {left:cell(left,y),right:cell(right,y),pixels:Array.from({length:x1-x0},(_,j)=>cell(x0+j,y))};})};
  }finally{bitmap.close();}
}

export async function assertGalleryTerminalAvatarFallback({send,evaluate,poll,settle,visit,viewport,setMedia}){
  const read=(install=false)=>evaluate('('+readTerminalAvatar.toString()+')('+[selector,token,install].map(JSON.stringify).join(',')+')');
  let observed=false,failed=false;
  try{
    await viewport(1440);await setMedia(false,false);
    await visit('/ui/avatar','!!document.querySelector('+JSON.stringify(selector)+')');
    await poll('native local Terminal Avatar fallback ref',()=>evaluate('document.querySelector('+JSON.stringify(selector)+')?.dataset.terminalAvatarRef==="SPAN" && document.querySelector('+JSON.stringify(selector)+'+" [data-terminal-avatar-fallback-ref]")?.dataset.terminalAvatarFallbackRef==="SPAN"'));
    await read(true);observed=true;
    for(const [width,forced,reduced] of [[1440,false,false],[320,false,false],[320,false,true],[320,true,false]]){
      await viewport(width);await setMedia(forced,reduced);
      await evaluate('document.querySelector('+JSON.stringify(selector)+').scrollIntoView({block:"center",inline:"nearest",behavior:"instant"})');await settle();
      const before=await poll('settled native local Terminal Avatar '+width,async()=>{const s=await read();return s?.same&&!s.pending&&s.visible?s:null;});
      const {data}=await send('Page.captureScreenshot',{format:'png',fromSurface:true,captureBeyondViewport:false});
      const after=await read();
      const pixels=await evaluate('('+originalPixels.toString()+')('+[data,before.viewport,before.rootBox,before.fallbackBox,before.textBox,before.backBox].map(JSON.stringify).join(',')+')');
      const proof=assertTerminalAvatarFallbackPaint(before,pixels,{width,forced,reduced},after);
      console.log('Terminal Avatar '+width+'px '+(forced?'forced':reduced?'reduced':'ordinary')+' original square fallback ink '+proof.ratio+':1, '+proof.legible+' glyph pixels, corners '+JSON.stringify(proof.corners));
    }
  }catch(error){failed=true;throw error;}
  finally{
    let cleanup;for(const action of [()=>observed?evaluate('delete window['+JSON.stringify(token)+']'):undefined,()=>setMedia(false,false),()=>viewport(1440)]){
      try{await action();}catch(error){cleanup??=error;}
    }
    if(cleanup&&!failed)throw cleanup;
    if(cleanup&&failed){try{console.error('Terminal Avatar cleanup failure (original preserved)',String(cleanup));}catch{}}
  }
}
