import assert from 'node:assert/strict';
import { relativePixelContrast } from './outline-pixel-contract.mjs';

const rgba=p=>Array.isArray(p)&&p.length===4&&p.every(v=>Number.isInteger(v)&&v>=0&&v<=255);
const opaque=p=>rgba(p)&&p[3]===255;
const same=(a,b)=>rgba(a)&&rgba(b)&&a.every((v,i)=>v===b[i]);
const near=(a,b,tolerance=3)=>a.slice(0,3).every((v,i)=>Math.abs(v-b[i])<=tolerance);
const over=(role,peer)=>role.slice(0,3).map((v,i)=>Math.round((v*role[3]+peer[i]*(255-role[3]))/255));
const contrast=(a,b)=>relativePixelContrast(a.slice(0,3),b.slice(0,3));
function nativeStrip(role,peers,pixels,count,label,forcedCanvas,legal){
  assert.ok(rgba(role)&&role[3]>0&&peers.every(opaque)&&pixels.every(opaque),label+' opaque native backing');
  const ink=over(role,peers[0]),indices=pixels.flatMap((p,i)=>near(p,ink)?[i]:[]);
  assert.equal(indices.length,count,label+' actual physical native cells '+JSON.stringify({role,peers,pixels,indices}));
  assert.equal(indices.at(-1)-indices[0]+1,count,label+' continuous physical contour '+JSON.stringify({role,peers,pixels,indices}));
  assert.ok(legal.some(expected=>expected.length===indices.length&&expected.every((v,i)=>v===indices[i])),
    'legal native raster '+label.split(' ').at(-1)+' '+JSON.stringify({legal,indices,role,peers,pixels}));
  const ratios=[];
  for(const i of indices)for(const peer of peers){
    const ratio=contrast(pixels[i],peer);assert.ok(ratio>=3,label+' actual native contrast');ratios.push(ratio);
  }
  for(const [i,pixel] of pixels.entries())if(!indices.includes(i)){
    if(forcedCanvas)assert.deepEqual(pixel,forcedCanvas,label+' quiet forced backing');
    else for(const j of indices)assert.ok(contrast(pixel,pixels[j])>=3,label+' actual separated quiet backing');
  }
  return Math.min(...ratios);
}
// CSS edges can raster-round down or up at a fractional coordinate. An
// integral edge has only its single exact start. The original fixed PNG probe
// strip is never moved or searched outside these geometry-derived cells.
function legalRaster(first,stripStart,count){
  assert.ok(Number.isFinite(first)&&Number.isInteger(stripStart),'actual native raster geometry');
  return [...new Set([Math.floor(first),Math.ceil(first)])].map(start=>Array.from({length:count},(_,i)=>start-stripStart+i));
}
function glyph(role,rows,label){
  assert.ok(rgba(role)&&role[3]>0&&Array.isArray(rows)&&rows.length>=4,label+' actual native glyph inputs');
  const ratios=[];
  for(const row of rows){
    assert.ok(row.peers.length===2&&row.peers.every(opaque)&&near(row.peers[0],row.peers[1]),label+' local native glyph backing');
    assert.ok(row.pixels.length>=8&&row.pixels.every(opaque),label+' actual native glyph crop');
    const peer=row.peers[0],ink=over(role,peer),vec=ink.map((x,i)=>x-peer[i]),den=vec.reduce((n,x)=>n+x*x,0);
    assert.ok(den>0&&contrast(ink,peer)>=4.5,label+' qualified native text role');
    for(const pixel of row.pixels){
      const d=pixel.slice(0,3).map((x,i)=>x-peer[i]),coverage=d.reduce((n,x,i)=>n+x*vec[i],0)/den;
      const value=contrast(pixel,peer);
      if(coverage>0&&coverage<=1.05&&Math.max(...d.map((x,i)=>Math.abs(x-coverage*vec[i])))<=3&&value>=4.5)ratios.push(value);
    }
  }
  assert.ok(ratios.length>=5,label+' physical native glyph contrast cells '+JSON.stringify({role,count:ratios.length}));
  return {count:ratios.length,minimum:Math.min(...ratios)};
}

export function assertBorderAccordionPaint({before,after,seams,focus,glyphs}){
  assert.deepEqual(after,before,'same native original Border state and geometry across PNG');
  assert.ok(before.same&&before.focused&&before.active&&before.dpr===1&&[1440,320].includes(before.width),'native focused original Border host');
  assert.deepEqual([before.seamBorder,before.focusOutline],[['solid','1px'],['solid','2px','-4px']],'original native seam/focus geometry');
  assert.ok(before.box[3]>before.button[1]+8,'spatially separate native seam and focus');
  const [canvasText,highlight,canvas]=before.system;
  assert.ok(same(before.seamRole,before.forced?canvasText:before.ring)&&same(before.focusRole,before.forced?highlight:before.ring),
    'actual authored/system seam and native focus roles');
  assert.ok(Array.isArray(seams)&&seams.length===3,'three native seam straight-segment probes');
  const forcedCanvas=before.forced?canvas:null;
  const bottom=before.box[3],top=before.button[1];
  const legalSeam=legalRaster(bottom-1,Math.floor(bottom)-2,1);
  const legalFocus=legalRaster(top+2,Math.floor(top+1),2);
  const seam=Math.min(...seams.map(s=>{
    assert.equal(s.pixels.length,4,'original four physical seam probes');
    return nativeStrip(before.seamRole,[s.inside,s.outside],s.pixels,1,'physical seam',forcedCanvas,legalSeam);
  }));
  assert.equal(focus.pixels.length,5,'original five physical focus probes');
  const focusRatio=nativeStrip(before.focusRole,[focus.peer],focus.pixels,2,'physical focus',forcedCanvas,legalFocus);
  const trigger=glyph(before.textRole,glyphs.trigger,'actual trigger');
  if(before.open)assert.ok(Array.isArray(glyphs.content)&&before.contentBox,'visible linked content has actual native glyph crop');
  else assert.equal(glyphs.content,null,'closed native region has no fabricated crop');
  return {seam,focus:focusRatio,trigger,content:before.open?glyph(before.contentRole,glyphs.content,'actual linked content'):null};
}

const family='main [data-showcase-family="border"] [data-showcase-preview]';
const preceding='main [data-showcase-family="angular-corner"] [data-showcase-preview] button[aria-expanded]';
const effectButton='.arise-docs-showcase-controls button[aria-label="Effects"]';
function nativeDom(family,preceding){
  const root=document.querySelector(family),previous=[...document.querySelectorAll(preceding)].at(-1);
  const items=[...root?.querySelectorAll('[data-border-accordion-seam]')??[]];
  const rows=items.map(item=>{
    const trigger=item.querySelector('[data-border-accordion-trigger]'),content=item.querySelector('[data-border-accordion-content]');
    return {item,header:trigger?.parentElement,trigger,content,icon:trigger?.querySelector(':scope > [data-border-accordion-indicator]')};
  });
  return root&&previous&&rows.length===2&&rows.every(r=>Object.values(r).every(Boolean))?{root,previous,rows}:null;
}
function readState(dom,effects){
  if(!dom)return null;
  const ctx=document.createElement('canvas').getContext('2d'),color=value=>{
    if(!CSS.supports('color',value))return null;
    ctx.clearRect(0,0,1,1);ctx.fillStyle='transparent';ctx.fillStyle=value;ctx.fillRect(0,0,1,1);return [...ctx.getImageData(0,0,1,1).data];
  };
  const rect=node=>{const b=node.getBoundingClientRect();return [b.left,b.top,b.right,b.bottom];};
  const textBox=node=>{
    if(!node||node.nodeType!==Node.TEXT_NODE||!node.textContent.trim())return null;
    const range=document.createRange();range.selectNodeContents(node);return rect(range);
  };
  const pending=el=>el.getAnimations().filter(a=>(a.pending||a.playState==='running')&&Number.isFinite(a.effect?.getComputedTiming().endTime)).length;
  const swatch=document.createElement('span');
  swatch.style.cssText='position:fixed;inset:auto auto 0 -9999px;visibility:hidden;forced-color-adjust:none;color:CanvasText;outline-color:Highlight;background-color:Canvas';
  document.body.append(swatch);const sw=getComputedStyle(swatch),system=[color(sw.color),color(sw.outlineColor),color(sw.backgroundColor)];swatch.remove();
  const hold=window.__ariseBorderAccordion,rows=dom.rows.map((r,i)=>{
    const item=getComputedStyle(r.item),trigger=getComputedStyle(r.trigger),content=getComputedStyle(r.content),icon=getComputedStyle(r.icon);
    const inner=r.content.firstElementChild,innerStyle=inner&&getComputedStyle(inner),open=r.trigger.getAttribute('aria-expanded')==='true';
    return {tags:[r.item.tagName,r.header.tagName,r.trigger.tagName,r.trigger.type,r.content.tagName,r.content.getAttribute('role')],
      refs:[r.item.dataset.borderAccordionRef,r.trigger.dataset.borderAccordionRef,r.content.dataset.borderAccordionRef],
      ids:[r.trigger.id,r.trigger.getAttribute('aria-controls'),r.content.id,r.content.getAttribute('aria-labelledby')],
      same:!!hold&&Object.keys(r).every(k=>r[k]===hold.rows[i][k]&&r[k].isConnected),
      state:[r.item.dataset.state,r.trigger.dataset.state,r.content.dataset.state,open,r.content.hidden,r.content.getClientRects().length>0],
      active:document.activeElement===r.trigger&&r.trigger.matches(':focus-visible'),disabled:r.trigger.disabled,
      box:rect(r.item),button:rect(r.trigger),region:rect(r.content),textBox:textBox(r.trigger.firstChild),contentBox:textBox(inner?.firstChild),iconBox:rect(r.icon),
      textRole:color(trigger.color),contentRole:innerStyle?color(innerStyle.color):null,
      shape:[item.clipPath,item.borderRadius,item.borderTopWidth,item.borderRightWidth,item.borderBottomWidth,item.borderLeftWidth,item.borderBottomStyle,color(item.backgroundColor)],
      seamBorder:[item.borderBottomStyle,item.borderBottomWidth],seamRole:color(item.borderBottomColor),
      focusOutline:[trigger.outlineStyle,trigger.outlineWidth,trigger.outlineOffset],focusRole:color(trigger.outlineColor),
      marker:[r.icon.localName,r.trigger.querySelectorAll(':scope > [data-border-accordion-indicator]').length,r.icon.getAttribute('aria-hidden'),r.icon.getAttribute('focusable')],
      motion:[icon.rotate,icon.transitionProperty,icon.transitionDuration,pending(r.icon),pending(r.item),pending(r.trigger),pending(r.content)],
      still:[trigger.transitionDuration,trigger.transform,content.transitionDuration,content.animationName]};
  });
  const css=getComputedStyle(dom.rows[0].item),ring=color(css.getPropertyValue('--df-ring').trim()),primary=color(css.getPropertyValue('--text-primary').trim());
  let ancestorRunning=false;for(let el=dom.root;el;el=el.parentElement)ancestorRunning||=pending(el)>0;
  return {rows,ring,primary,system,focused:document.hasFocus(),same:rows.every(r=>r.same),ancestorRunning,
    width:innerWidth,height:innerHeight,dpr:devicePixelRatio,page:document.documentElement.scrollWidth,
    forced:matchMedia('(forced-colors: active)').matches,reduced:matchMedia('(prefers-reduced-motion: reduce)').matches,
    effects:document.querySelector(effects)?.getAttribute('aria-pressed')==='true',events:hold?.events??[]};
}
function startTrace(dom){
  window.__ariseBorderAccordion?.stop();
  const events=[],types=['keydown','click','transitionrun','transitionend','transitioncancel'];
  const listener=e=>{
    let target=e.target===dom.previous?'previous':null;
    for(const [i,row] of dom.rows.entries())for(const [name,node] of Object.entries(row))if(e.target===node)target=name+'-'+i;
    if(target)events.push([e.type,target,e.key??e.propertyName??null,e.isTrusted,e.type==='click'?e.detail:null]);
  };
  for(const type of types)document.addEventListener(type,listener,true);
  window.__ariseBorderAccordion={rows:dom.rows,events,stop(){for(const type of types)document.removeEventListener(type,listener,true);}};
  dom.previous.focus();return document.activeElement===dom.previous&&document.hasFocus();
}
function selectControl(label,value){
  const rows=[...document.querySelectorAll('.arise-docs-showcase-controls label')].filter(el=>el.textContent.trim()===label),control=rows[0]?.control;
  if(rows.length!==1||!(control instanceof HTMLSelectElement))throw Error('Missing native Border Accordion '+label+' control');
  if(value!==undefined&&control.value!==value){
    if(control.disabled||![...control.options].some(o=>o.value===value))throw Error('Missing native Border Accordion '+label+' option '+value);
    control.value=value;control.dispatchEvent(new Event('change',{bubbles:true}));
  }
  return control.value;
}
async function pixelsFromPNG(data,width,height,positions){
  const image=await createImageBitmap(new Blob([Uint8Array.from(atob(data),x=>x.charCodeAt(0))],{type:'image/png'}));
  try{
    if(image.width!==width||image.height!==height)throw Error('Original Border Accordion screenshot dimensions');
    const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
    const context=canvas.getContext('2d');context.drawImage(image,0,0);
    return positions.map(([x,y])=>[...context.getImageData(x,y,1,1).data]);
  }finally{image.close();}
}
function paintEvidence(s){
  const [a,b]=s.rows;
  return {same:s.same,focused:s.focused,active:a.active,width:s.width,dpr:s.dpr,forced:s.forced,reduced:s.reduced,effects:s.effects,
    open:a.state[3],seamBorder:b.seamBorder,seamRole:b.seamRole,focusOutline:a.focusOutline,focusRole:a.focusRole,ring:s.ring,system:s.system,
    textRole:a.textRole,contentRole:a.contentRole,box:b.box,button:a.button,textBox:a.textBox,contentBox:a.contentBox,
    allRows:s.rows.map(r=>({tags:r.tags,refs:r.refs,ids:r.ids,same:r.same,state:r.state,box:r.box,button:r.button,region:r.region,
      marker:r.marker,motion:r.motion,shape:r.shape,active:r.active}))};
}

export async function assertGalleryBorderAccordion({send,evaluate,poll,settle,viewport,setMedia,click}){
  const call=(fn,...args)=>evaluate('('+fn.toString()+')('+args.map(v=>JSON.stringify(v)).join(',')+')');
  const live=(fn,...args)=>evaluate('('+fn.toString()+')(('+nativeDom.toString()+')('+[family,preceding].map(v=>JSON.stringify(v)).join(',')+'),'+args.map(v=>JSON.stringify(v)).join(',')+')');
  const state=()=>live(readState,effectButton);
  const select=(label,value)=>evaluate('('+selectControl.toString()+')('+JSON.stringify(label)+(value===undefined?'':','+JSON.stringify(value))+')');
  const enabled=()=>evaluate('document.querySelector('+JSON.stringify(effectButton)+')?.getAttribute("aria-pressed")==="true"');
  const previous={type:await select('Type'),variant:await select('Variant'),effects:await enabled(),view:await evaluate('({width:innerWidth,x:scrollX,y:scrollY,forced:matchMedia("(forced-colors: active)").matches,reduced:matchMedia("(prefers-reduced-motion: reduce)").matches})')};
  const key=async name=>{
    const [number,code] = ({Tab:[9,'Tab'],ArrowDown:[40,'ArrowDown'],Home:[36,'Home'],' ':[32,'Space'],Enter:[13,'Enter']})[name];
    const input={key:name,code,windowsVirtualKeyCode:number,nativeVirtualKeyCode:number};
    await send('Input.dispatchKeyEvent',{type:'keyDown',...input,...(name===' '?{text:' ',unmodifiedText:' '}: {})});
    await send('Input.dispatchKeyEvent',{type:'keyUp',...input});
  };
  const idle=s=>!s.ancestorRunning&&s.rows.every(r=>r.motion.slice(3).every(x=>x===0));
  const wait=(label,predicate)=>poll('Border native Accordion '+label,async()=>{const s=await state();return s&&predicate(s)?s:null;});
  function layout(s,width,open,focused,mode){
    assert.equal(s.width,width);assert.equal(s.dpr,1);assert.ok(s.same&&s.focused&&idle(s)&&s.page<=s.width+1,'same settled native responsive accordion');
    assert.deepEqual([s.forced,s.reduced,s.effects],[mode==='forced',mode==='reduced',mode!=='off']);
    const ids=[];
    for(const [i,r] of s.rows.entries()){
      const expanded=i===0&&open;
      assert.deepEqual(r.tags,['DIV','H3','BUTTON','button','DIV','region']);assert.deepEqual(r.refs,['DIV','BUTTON','DIV']);
      assert.ok(r.ids[0]&&r.ids[1]&&r.ids[1]===r.ids[2]&&r.ids[0]===r.ids[3],'native linked trigger and content');ids.push(...r.ids.slice(0,2));
      assert.deepEqual(r.state,[expanded?'open':'closed',expanded?'open':'closed',expanded?'open':'closed',expanded,!expanded,expanded]);
      assert.equal(r.active,i===focused);assert.equal(r.disabled,false);assert.deepEqual(r.shape.slice(0,7),['none','0px','0px','0px','1px','0px','solid']);
      assert.ok(same(r.shape[7],[0,0,0,0])||(s.forced&&same(r.shape[7],s.system[2])),'original transparent stock backing (native forced Canvas allowed)');
      assert.deepEqual(r.marker,['svg',1,'true','false']);assert.deepEqual(r.still,['0s','none','0s','none'],'native host and disclosure layout do not animate');
      assert.equal(r.motion[0],expanded?'180deg':'none');
      if(mode==='on')assert.deepEqual(r.motion.slice(1,3),['rotate','0.2s']);
      else if(mode==='off')assert.equal(r.motion[2],'0s');
      else assert.equal(r.motion[1],'none');
      assert.ok(r.box[0]>=0&&r.box[2]<=width&&r.box[2]-r.box[0]>=32,'native Border rack fits viewport');
      if(!s.forced){assert.ok(same(r.seamRole,s.ring)&&same(r.textRole,s.primary),'actual native opaque separator and authored ink');}
      if(s.forced)assert.ok(same(r.seamRole,s.system[0]),'actual forced native CanvasText seam');
    }
    assert.equal(new Set(ids).size,4,'two independent native trigger and region links');
  }
  async function capture(s,mode){
    const [a,b]=s.rows,before=paintEvidence(s),positions=[],groups=[];
    const take=points=>{const at=positions.length;positions.push(...points);return [at,points.length];};
    const [l,,r,bot]=b.box,y=Math.floor(bot);
    const seamIndices=[.2,.5,.8].map(fraction=>{
      const x=Math.floor(l+(r-l)*fraction);
      return take([[x,y-6],[x,y+3],...[0,1,2,3].map(i=>[x,y-2+i])]);
    });
    const [tl,tt,tr]=a.button,x=Math.floor((tl+tr)/2),fy=Math.floor(tt+1);
    const focusIndices=take([[x,Math.floor(tt+9)],...[0,1,2,3,4].map(i=>[x,fy+i])]);
    function glyphIndices(box,host,iconLeft){
      assert.ok(box,'original actual native label text range');
      const [l,t,r,b]=box,x0=Math.ceil(l),x1=Math.floor(r),y0=Math.ceil(t),y1=Math.floor(b),peer1=Math.ceil(r)+2,peer2=Math.ceil(r)+5;
      assert.ok(x1-x0>=8&&y1-y0>=4&&peer2<host[2]-1&&(iconLeft==null||peer2<iconLeft-1)&&x0>=host[0]&&y0>=host[1]&&y1<=host[3],'native original text range and quiet backing are in same host');
      return Array.from({length:y1-y0},(_,i)=>take([[peer1,y0+i],[peer2,y0+i],...Array.from({length:x1-x0},(_,j)=>[x0+j,y0+i])]));
    }
    const triggerGroups=glyphIndices(a.textBox,a.button,a.iconBox[0]),contentGroups=before.open?glyphIndices(a.contentBox,a.region,null):null;
    assert.ok(positions.every(([x,y])=>x>=0&&y>=0&&x<s.width&&y<s.height),'original Border physical probes fit native viewport');
    assert.deepEqual(paintEvidence(await state()),before,'original native roles settled before PNG');
    const {data}=await send('Page.captureScreenshot',{format:'png',fromSurface:true,captureBeyondViewport:false});assert.ok(data,'actual original Border screenshot');
    const after=paintEvidence(await state()),sample=await call(pixelsFromPNG,data,s.width,s.height,positions);
    const get=([start,count])=>sample.slice(start,start+count),seams=seamIndices.map(g=>{const [inside,outside,...pixels]=get(g);return {inside,outside,pixels};});
    const [peer,...focusPixels]=get(focusIndices),glyphRows=gs=>gs.map(g=>{const [a,b,...pixels]=get(g);return {peers:[a,b],pixels};});
    const proof=assertBorderAccordionPaint({before,after,seams,focus:{peer,pixels:focusPixels},glyphs:{trigger:glyphRows(triggerGroups),content:contentGroups?glyphRows(contentGroups):null}});
    console.log('PASS: actual Border native Accordion '+s.width+' '+mode+' one-pixel seam, independent focus, native glyph '+JSON.stringify(proof));
  }
  async function exercise(width,mode){
    assert.equal(await live(startTrace),true,'actual preceding native Angular button is focused');
    await key('Tab');const first=await wait('trusted original first Tab',s=>s.rows[0].active&&idle(s));
    layout(first,width,false,0,mode);
    await key('ArrowDown');const second=await wait('trusted native second trigger',s=>s.rows[1].active&&idle(s));layout(second,width,false,1,mode);
    await key('Home');const back=await wait('trusted native Home',s=>s.rows[0].active&&idle(s));layout(back,width,false,0,mode);
    await key(' ');await settle();
    const moving=mode==='on';
    const ownedEnds=s=>s.events.filter(e=>e[0]==='transitionend'&&e[1]==='icon-0'&&e[2]==='rotate'&&e[3]).length;
    const opened=moving?await wait('one owned native opening rotation',s=>s.rows[0].state[3]&&s.rows[0].motion[0]==='180deg'&&idle(s)&&ownedEnds(s)===1):await state();
    layout(opened,width,true,0,mode);
    await call(selector=>document.querySelector(selector).scrollIntoView({block:'center',inline:'nearest',behavior:'instant'}),family);await settle();
    const physical=await state();layout(physical,width,true,0,mode);await capture(physical,mode);
    await key('Enter');await settle();
    const closed=moving?await wait('second owned native closed rotation',s=>!s.rows[0].state[3]&&s.rows[0].motion[0]==='none'&&idle(s)&&ownedEnds(s)===2):await state();
    layout(closed,width,false,0,mode);
    assert.deepEqual(closed.events.filter(e=>e[0]==='keydown'||e[0]==='click'),[
      ['keydown','previous','Tab',true,null],['keydown','trigger-0','ArrowDown',true,null],['keydown','trigger-1','Home',true,null],
      ['keydown','trigger-0',' ',true,null],['click','trigger-0',null,true,0],['keydown','trigger-0','Enter',true,null],['click','trigger-0',null,true,0],
    ],'actual trusted native linked disclosure and roving');
    assert.deepEqual(closed.events.filter(e=>e[0].startsWith('transition')),moving?['transitionrun','transitionend','transitionrun','transitionend'].map(name=>[name,'icon-0','rotate',true,null]):[],
      'only the owned Chevron has ordinary finite transition, preferences static');
  }
  try{
    for(const [width,variant,mode] of [[1440,'default','off'],[1440,'primary','on'],[320,'primary','reduced'],[320,'primary','forced']]){
      await viewport(width);await setMedia(mode==='forced',mode==='reduced');await select('Type','outline');await select('Variant',variant);
      if(await enabled()!==(mode!=='off'))await click(effectButton);
      await wait('actual selected native stock controls',s=>s.width===width&&s.effects===(mode!=='off')&&s.forced===(mode==='forced')&&s.reduced===(mode==='reduced')&&
        !s.rows[0].state[3]&&!s.rows[1].state[3]&&idle(s));
      await exercise(width,mode);
    }
  }finally{
    try{await evaluate('window.__ariseBorderAccordion?.stop(); delete window.__ariseBorderAccordion;');}
    finally{
      try{await select('Variant',previous.variant);await select('Type',previous.type);if(await enabled()!==previous.effects)await click(effectButton);}
      finally{try{await setMedia(previous.view.forced,previous.view.reduced);}finally{
        await viewport(previous.view.width);await evaluate('window.scrollTo({left:'+previous.view.x+',top:'+previous.view.y+',behavior:"instant"})');await settle();
      }}
    }
  }
}
