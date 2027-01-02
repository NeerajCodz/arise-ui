import assert from 'node:assert/strict';
import { relativePixelContrast } from './outline-pixel-contract.mjs';

const selector='[data-showcase-family="compact"] div[data-type="solid"][data-size]';
const far=(a,b)=>Math.max(...a.map((v,i)=>Math.abs(v-b[i])));
const rgba=value=>Array.isArray(value)&&value.length===4&&value.every(n=>Number.isInteger(n)&&n>=0&&n<=255);
const opaque=value=>rgba(value)&&value[3]===255;
const equal=(a,b)=>rgba(a)&&rgba(b)&&a.every((v,i)=>v===b[i]);
const contrast=(a,b)=>relativePixelContrast(a.slice(0,3),b.slice(0,3));
const palette={default:[100,116,139,255],primary:[6,182,212,255],destructive:[239,68,68,255]};
const endpoints=(pixel,back,ink)=>pixel.slice(0,3).every((v,i)=>v>=Math.min(back[i],ink[i])-2&&v<=Math.max(back[i],ink[i])+2);

// All samples come from the unmodified native PNG. Every row has its own
// measured opaque fill on both sides of the same real text range.
export function assertCompactBadgePaint(s,rows,expected,after){
  const name='Compact Badge '+expected.variant+' '+expected.width;
  assert.deepEqual([s.same,s.tag,s.ref,s.role,s.tabIndex,s.kind,s.size,s.label,s.plain,s.hit],
    [true,'DIV','DIV',null,null,'solid','md','New',true,true],name+' original passive native label');
  assert.deepEqual([s.dpr,s.viewport[0],s.forced,s.reduced,s.pending,s.variant],
    [1,expected.width,expected.forced,expected.reduced,false,expected.variant==='destructive'?'destructive':'default'],name+' native responsive state');
  assert.ok(s.page<=expected.width&&s.box[0]>=0&&s.box[1]>=0&&s.box[2]<=expected.width&&s.box[3]<=s.viewport[1],name+' contained native box');
  assert.ok(Math.abs(s.box[3]-s.box[1]-24)<.51,name+' unchanged stock 24px height');
  assert.ok(s.display==='inline-flex'||s.display==='flex',name+' original native flex badge (including flex-item blockification)');
  assert.deepEqual([s.bgImage,s.clip,s.radius,s.font,s.transform],
    ['none','none','0px','700','none'],name+' original filled badge geometry and ink source');
  assert.deepEqual([s.shadow,s.stroke,s.adjust],['none','0px','auto'],name+' actual unadorned native text');
  assert.ok(s.pseudos.length===2&&s.pseudos.every(value=>value==='none'||value==='normal')&&s.ancestors.length>0&&s.ancestors.every(row=>row.join('|')==='1|none|normal|visible|none'),name+' isolated actual glyph paint');
  assert.deepEqual(after,s,name+' same native state before and after original PNG');
  assert.deepEqual([s.accent,s.paired,s.danger],[palette[expected.variant],expected.variant==='default'?[255,255,255,255]:[0,0,0,255],palette.destructive],name+' actual selected provider palette');
  const pairs=expected.forced?s.system:[s.accent,s.paired];
  assert.ok(opaque(s.fill)&&opaque(s.ink)&&pairs.every(opaque)&&equal(s.fill,pairs[0])&&equal(s.ink,pairs[1]),name+' exact authored/system measured pair');
  const border=expected.forced?s.system[1]:s.accent;
  assert.ok(s.border.length===4&&s.border.every(([width,style,color])=>width==='1px'&&style==='solid'&&equal(color,border)),name+' original native 1px square border role');
  if(!expected.forced)assert.ok(equal(s.textFill,s.ink),name+' ordinary used label ink');
  const pairRatio=contrast(s.ink,s.fill);
  assert.ok(pairRatio>=4.5,name+' native opaque label contrast');
  assert.ok(Array.isArray(rows)&&rows.length>=4,name+' actual native screenshot rows');
  let legible=0,max=0;
  for(const row of rows){
    assert.ok(opaque(row.left)&&opaque(row.right)&&far(row.left,s.fill)<=2&&far(row.right,s.fill)<=2,name+' actual row backing matches opaque fill');
    assert.ok(Array.isArray(row.pixels)&&row.pixels.length>=8,name+' native glyph crop');
    for(const pixel of row.pixels){
      assert.ok(opaque(pixel),name+' opaque physical pixel');
      if(far(pixel,row.left)<=2)continue;
      assert.ok(endpoints(pixel,row.left,s.ink),name+' unrelated physical glyph crop paint');
      const value=contrast(pixel,row.left);
      if(value>=4.5)legible++;
      max=Math.max(max,value);
    }
  }
  assert.ok(legible>=5,name+' actual physically legible glyph pixels: '+JSON.stringify({legible,max}));
  return {pair:+pairRatio.toFixed(3),legible,max:+max.toFixed(3),fill:s.fill,ink:s.ink};
}

function readBadge(selector,install=false){
  const root=document.querySelector(selector);
  if(!(root instanceof HTMLDivElement))return null;
  const text=root.firstChild;
  if(install){
    if(window.__ariseCompactBadgeInk)throw Error('occupied native Compact Badge witness');
    window.__ariseCompactBadgeInk={root,text};
  }
  const held=window.__ariseCompactBadgeInk,s=getComputedStyle(root),rect=elem=>{
    const b=elem.getBoundingClientRect();return [b.left,b.top,b.right,b.bottom];
  };
  const range=document.createRange();range.selectNodeContents(root);
  const canvas=document.createElement('canvas');canvas.width=canvas.height=1;
  const ctx=canvas.getContext('2d'),color=value=>{
    if(!CSS.supports('color',value))return null;
    ctx.clearRect(0,0,1,1);ctx.fillStyle='transparent';ctx.fillStyle=value;ctx.fillRect(0,0,1,1);
    return [...ctx.getImageData(0,0,1,1).data];
  };
  const swatch=document.createElement('i');swatch.style.cssText='position:fixed;inset:auto auto 0 -9999px;visibility:hidden;forced-color-adjust:none;color:CanvasText;background-color:Canvas';
  document.body.append(swatch);
  const systemStyle=getComputedStyle(swatch),system=[color(systemStyle.backgroundColor),color(systemStyle.color)];swatch.remove();
  const box=rect(root),hit=document.elementFromPoint((box[0]+box[2])/2,(box[1]+box[3])/2);
  const token=k=>color(s.getPropertyValue(k).trim());
  const ancestors=[],animations=new Set(root.getAnimations({subtree:true}));
  for(let node=root;node&&ancestors.length<24;node=node.parentElement){
    const css=getComputedStyle(node);ancestors.push([css.opacity,css.filter,css.mixBlendMode,css.visibility,css.transform]);
    for(const animation of node.getAnimations())animations.add(animation);
  }
  return {same:root===held?.root&&text===held?.text&&root.isConnected,tag:root.tagName,ref:root.dataset.compactBadgeRef??null,
    role:root.getAttribute('role'),tabIndex:root.getAttribute('tabindex'),kind:root.dataset.type,size:root.dataset.size,variant:root.dataset.variant,
    label:root.textContent,plain:root.childNodes.length===1&&text?.nodeType===Node.TEXT_NODE,hit:hit===root||root.contains(hit),
    display:s.display,bgImage:s.backgroundImage,clip:s.clipPath,radius:s.borderTopLeftRadius,font:s.fontWeight,transform:s.textTransform,
    shadow:s.textShadow,stroke:s.getPropertyValue('-webkit-text-stroke-width'),adjust:s.forcedColorAdjust,
    pseudos:['::before','::after'].map(pseudo=>getComputedStyle(root,pseudo).content),ancestors,
    border:['Top','Right','Bottom','Left'].map(side=>[s['border'+side+'Width'],s['border'+side+'Style'],color(s['border'+side+'Color'])]),
    fill:color(s.backgroundColor),ink:color(s.color),textFill:color(s.getPropertyValue('-webkit-text-fill-color')),
    accent:token('--cp-accent'),paired:token('--df-accent-foreground'),danger:token('--df-destructive'),system,
    box,text:rect(range),viewport:[innerWidth,innerHeight],page:document.documentElement.scrollWidth,dpr:devicePixelRatio,scroll:[scrollX,scrollY],
    forced:matchMedia('(forced-colors: active)').matches,reduced:matchMedia('(prefers-reduced-motion: reduce)').matches,
    pending:[...animations].some(a=>(a.pending||a.playState==='running')&&Number.isFinite(a.effect?.getComputedTiming().endTime))};
}
async function screenshotRows(png,viewport,text,box){
  const bitmap=await createImageBitmap(new Blob([Uint8Array.from(atob(png),c=>c.charCodeAt(0))],{type:'image/png'}));
  try{
    if(bitmap.width!==viewport[0]||bitmap.height!==viewport[1])throw Error('native Compact Badge DPR1 viewport screenshot dimensions');
    const [l,t,r,b]=text,x0=Math.ceil(l),x1=Math.floor(r),y0=Math.ceil(t),y1=Math.floor(b),left=x0-4,right=x1+3;
    if(left<=box[0]+1||right>=box[2]-1||y0<=box[1]||y1>=box[3]||left<0||y0<0||right>=bitmap.width||y1>=bitmap.height||x1-x0<8||y1-y0<4)
      throw Error('native Compact Badge glyph crop outside its opaque host '+JSON.stringify({text,box,viewport}));
    const canvas=document.createElement('canvas');canvas.width=right-left+1;canvas.height=y1-y0;
    const ctx=canvas.getContext('2d');ctx.drawImage(bitmap,-left,-y0);
    const data=ctx.getImageData(0,0,canvas.width,canvas.height).data;
    const pixel=(x,y)=>[...data.slice((y*canvas.width+x-left)*4,(y*canvas.width+x-left)*4+4)];
    return Array.from({length:canvas.height},(_,i)=>({left:pixel(left,i),right:pixel(right,i),pixels:Array.from({length:x1-x0},(_,j)=>pixel(x0+j,i))}));
  }finally{bitmap.close();}
}
function selectField(label,value){
  const rows=[...document.querySelectorAll('.arise-docs-showcase-controls label')].filter(e=>e.textContent.trim()===label);
  const control=rows[0]?.control;
  if(rows.length!==1||!(control instanceof HTMLSelectElement))throw Error('missing actual Badge '+label+' control');
  if(value!==undefined&&control.value!==value){
    if(control.disabled||![...control.options].some(o=>o.value===value))throw Error('missing actual Badge '+label+' option '+value);
    control.value=value;control.dispatchEvent(new Event('change',{bubbles:true}));
  }
  return control.value;
}
export async function assertGalleryCompactBadgeInk({send,evaluate,setMedia,poll,settle,viewport}){
  const select=(label,value)=>evaluate('('+selectField.toString()+')('+JSON.stringify(label)+(value===undefined?'':','+JSON.stringify(value))+')');
  const read=install=>evaluate('('+readBadge.toString()+')('+JSON.stringify(selector)+','+!!install+')');
  const previous={type:await select('Type'),variant:await select('Variant'),
    view:await evaluate('({width:innerWidth,x:scrollX,y:scrollY,forced:matchMedia("(forced-colors: active)").matches,reduced:matchMedia("(prefers-reduced-motion: reduce)").matches})')};
  const receipts=[];
  const inView=async()=>{await evaluate('document.querySelector('+JSON.stringify(selector)+').scrollIntoView({block:"center",inline:"nearest",behavior:"instant"})');await settle();};
  const capture=async expected=>{
    await inView();
    const native=await poll('actual settled Compact Badge '+JSON.stringify(expected),async()=>{
      await settle();const row=await read(false);
      return row?.same&&row.hit&&!row.pending&&row.viewport[0]===expected.width&&row.reduced===expected.reduced&&row.forced===expected.forced&&equal(row.accent,palette[expected.variant])&&row.variant===(expected.variant==='destructive'?'destructive':'default')?row:null;
    });
    const {data}=await send('Page.captureScreenshot',{format:'png',fromSurface:true,captureBeyondViewport:false});assert.ok(data,'actual original native Badge screenshot');
    const after=await read(false);
    const rows=await evaluate('('+screenshotRows.toString()+')('+[data,native.viewport,native.text,native.box].map(x=>JSON.stringify(x)).join(',')+')');
    receipts.push({...expected,...assertCompactBadgePaint(native,rows,expected,after)});
  };
  try{
    assert.equal(await evaluate('document.querySelector(\'.arise-docs-showcase-controls button[aria-label="Effects"]\')?.getAttribute("aria-pressed")'),'false','unpowered native Badge gallery witness');
    await viewport(1440);await setMedia(false,false);await select('Type','solid');await select('Variant','default');await inView();
    assert.ok((await read(true)).same,'mounted Compact native Badge and original text identity');
    await capture({width:1440,variant:'default',reduced:false,forced:false});
    await select('Variant','primary');await capture({width:1440,variant:'primary',reduced:false,forced:false});
    await viewport(320);await setMedia(false,true);await capture({width:320,variant:'primary',reduced:true,forced:false});
    await select('Variant','destructive');await capture({width:320,variant:'destructive',reduced:true,forced:false});
    await select('Variant','default');await setMedia(true,true);
    await capture({width:320,variant:'default',reduced:true,forced:true});
    console.log('PASS: actual Compact solid native Badge stock and danger glyph contrast, untouched physical pixels, native DIV/ref, 1440/320 reduced and forced '+JSON.stringify(receipts));
  }finally{
    try{await evaluate('delete window.__ariseCompactBadgeInk');}
    finally{
      try{await select('Variant',previous.variant);await select('Type',previous.type);}
      finally{
        try{await setMedia(previous.view.forced,previous.view.reduced);}
        finally{await viewport(previous.view.width);await evaluate('window.scrollTo({left:'+previous.view.x+',top:'+previous.view.y+',behavior:"instant"})');await settle();}
      }
    }
  }
}
