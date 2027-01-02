import assert from 'node:assert/strict';
import { relativePixelContrast } from './outline-pixel-contract.mjs';

const family='main [data-showcase-family="tactical-hud"] [data-showcase-preview]';
const predecessor='main [data-showcase-family="raised"] [data-showcase-preview] [role="tabpanel"]:not([hidden])';
const effects='button[aria-label="Effects"]';
const native=(family,predecessor)=>{
  const root=document.querySelector(family),prior=document.querySelector(predecessor),list=root?.querySelector('[role="tablist"]');
  const tabs=[...list?.querySelectorAll('[role="tab"]')??[]],panels=tabs.map(tab=>document.getElementById(tab.getAttribute('aria-controls')||''));
  return root&&prior&&list&&tabs.length===3&&panels.every(Boolean)?{root,prior,list,tabs,panels}:null;
};
// Passive context for an already captured native panel only. FontFaceSet.check
// is a readiness observation, not an identification of the face Chromium used.
export function inspectTacticalPanelText(element,view=globalThis){
  try{
    if(!element)return null;
    const computed=view.getComputedStyle(element);
    const font={family:computed.fontFamily,size:computed.fontSize,weight:computed.fontWeight,style:computed.fontStyle,
      stretch:computed.fontStretch,variant:computed.fontVariant,lineHeight:computed.lineHeight,letterSpacing:computed.letterSpacing,
      fontSynthesis:computed.fontSynthesis,textRendering:computed.textRendering,fontKerning:computed.fontKerning};
    const faces=view.document?.fonts,query=[font.style,font.weight,font.size,font.family].join(' ');
    let check=null;
    // A check never loads a font; the outcome may include a fallback.
    try{if(typeof faces?.check==='function')check=faces.check(query,(element.textContent??'').slice(0,64));}catch{}
    let ancestor=element;const paint=[];
    for(let depth=0;ancestor&&depth<12;depth++,ancestor=ancestor.parentElement){
      const c=depth===0?computed:view.getComputedStyle(ancestor);
      paint.push({depth,tag:ancestor.tagName,opacity:c.opacity,filter:c.filter,backdropFilter:c.backdropFilter,
        transform:c.transform,mixBlendMode:c.mixBlendMode});
    }
    return {font,fontSet:{status:faces?.status??null,query,check},paint,truncated:!!ancestor};
  }catch{return null;}
}
function read(dom,effects,inspectPanelText){
  if(!dom)return null;
  const ctx=document.createElement('canvas').getContext('2d');
  const rgba=color=>{ctx.clearRect(0,0,1,1);ctx.fillStyle=color;ctx.fillRect(0,0,1,1);return [...ctx.getImageData(0,0,1,1).data];};
  const box=element=>{const r=element.getBoundingClientRect();return [r.left,r.top,r.right,r.bottom];};
  const textBox=element=>{const range=document.createRange();range.selectNodeContents(element);const r=range.getBoundingClientRect();return [r.left,r.top,r.right,r.bottom];};
  const count=value=>(value.match(/linear-gradient\(/g)??[]).length;
  const graphics=el=>{
    const css=getComputedStyle(el);
    return {inline:count(el.style.backgroundImage),computed:count(css.backgroundImage),
      sizes:el.style.backgroundSize.split(',').map(x=>x.trim()),positions:el.style.backgroundPosition.split(',').map(x=>x.trim()),
      repeat:el.style.backgroundRepeat,shape:[css.clipPath,css.borderRadius],vars:['--corner','--width','--pip'].map(name=>el.style.getPropertyValue(name))};
  };
  const system=document.createElement('span');system.style.cssText='position:fixed;width:0;height:0;forced-color-adjust:none;color:Highlight;background-color:CanvasText';
  document.body.append(system);const systemStyle=getComputedStyle(system),systemRoles=[systemStyle.color,systemStyle.backgroundColor];system.remove();
  const trace=window.__tacticalTabsObservation,css=getComputedStyle(dom.list);
  const tokens=['--th-primary','--th-surface','--df-accent-foreground','--th-text','--th-bracket','--th-pip'].map(name=>rgba(css.getPropertyValue(name).trim()));
  const rows=dom.tabs.map(tab=>{
    const c=getComputedStyle(tab),rail=getComputedStyle(tab,'::after');
    return {tag:tab.tagName,type:tab.type,role:tab.getAttribute('role'),id:tab.id,controls:tab.getAttribute('aria-controls'),
      selected:tab.getAttribute('aria-selected')==='true',state:tab.dataset.state,disabled:tab.disabled,tabIndex:tab.tabIndex,
      marker:tab.hasAttribute('data-tactical-tabs-trigger'),ref:tab.dataset.tacticalTabsRef,
      box:box(tab),textBox:textBox(tab),text:tab.textContent.trim(),ink:rgba(c.color),background:rgba(c.backgroundColor),
      focus:document.activeElement===tab&&tab.matches(':focus-visible'),
      outline:[c.outlineStyle,c.outlineWidth,c.outlineOffset,c.outlineColor],focusInk:rgba(c.outlineColor),
      rail:[rail.content,rail.position,rail.pointerEvents,rail.width,rail.height,rail.bottom,rail.opacity,rail.scale,rail.forcedColorAdjust,rail.transitionProperty,rail.transitionDuration],
      railInk:rgba(rail.backgroundColor),graphics:graphics(tab),
      hostTransition:c.transitionDuration,animations:tab.getAnimations({subtree:true}).filter(a=>a.pending||a.playState==='running').length};
  });
  const panels=dom.panels.map(panel=>{
    const c=getComputedStyle(panel);
    return {tag:panel.tagName,role:panel.getAttribute('role'),id:panel.id,owner:panel.getAttribute('aria-labelledby'),
      ref:panel.dataset.tacticalTabsRef,hidden:panel.hidden,shown:panel.getClientRects().length>0,focus:document.activeElement===panel&&panel.matches(':focus-visible'),
      box:box(panel),textBox:textBox(panel),ink:rgba(c.color),background:rgba(c.backgroundColor)};
  });
  let ancestorRunning=false;
  for(let el=dom.list.parentElement;el;el=el.parentElement)ancestorRunning||=el.getAnimations().some(a=>a.pending||a.playState==='running');
  return {rows,panels,list:{tag:dom.list.tagName,role:dom.list.getAttribute('role'),ref:dom.list.dataset.tacticalTabsRef,orientation:dom.list.getAttribute('aria-orientation'),
    box:box(dom.list),graphics:graphics(dom.list),background:rgba(css.backgroundColor),ink:rgba(css.color)},
    same:!!trace&&trace.list===dom.list&&dom.tabs.every((x,i)=>x===trace.tabs[i])&&dom.panels.every((x,i)=>x===trace.panels[i]),
    events:trace?.events??[],focused:document.hasFocus(),ancestorRunning,systemRoles,systemInk:systemRoles.map(rgba),tokens,
    // Diagnostic-only sibling; the original native evidence/settlement oracle
    // neither reads nor compares this optional computed text context.
    panelTextContext:typeof inspectPanelText==='function'?inspectPanelText(dom.panels[rows.findIndex(row=>row.selected)]):null,
    effects:document.querySelector(effects).getAttribute('aria-pressed')==='true',forced:matchMedia('(forced-colors: active)').matches,reduced:matchMedia('(prefers-reduced-motion: reduce)').matches,
    viewport:[innerWidth,innerHeight,devicePixelRatio],page:[document.documentElement.scrollWidth,document.documentElement.clientWidth]};
}
function start(dom){
  window.__tacticalTabsObservation?.stop();
  const events=[],types=['keydown','transitionrun','transitionend','transitioncancel'];
  const nodes=[dom.prior,dom.list,...dom.tabs,...dom.panels];
  const handler=e=>{const i=nodes.indexOf(e.target);if(i>=0)events.push([e.type,i,e.key??e.propertyName??null,e.pseudoElement??null,e.isTrusted]);};
  for(const type of types)document.addEventListener(type,handler,true);
  window.__tacticalTabsObservation={list:dom.list,tabs:dom.tabs,panels:dom.panels,events,stop(){for(const type of types)document.removeEventListener(type,handler,true);}};
  dom.prior.focus();return document.activeElement===dom.prior&&document.hasFocus();
}
const valid=p=>Array.isArray(p)&&p.length===4&&p.every(x=>Number.isInteger(x)&&x>=0&&x<=255);
const blend=(role,peer)=>role.slice(0,3).map((x,i)=>Math.round((x*role[3]+peer[i]*(255-role[3]))/255));
const near=(pixel,rgb)=>pixel.slice(0,3).every((x,i)=>Math.abs(x-rgb[i])<=3);
function strip(role,peer,pixels,expected,label,quiet){
  assert.ok(valid(role)&&role[3]>0&&valid(peer)&&peer[3]===255&&pixels.length===5&&pixels.every(p=>valid(p)&&p[3]===255),label+' actual opaque pixels and resolved role');
  const ink=blend(role,peer),observed=pixels.map((p,i)=>near(p,ink)?i:-1).filter(i=>i>=0);
  assert.deepEqual(observed,expected,label+' original physical cells '+JSON.stringify({role,peer,pixels,expected,observed}));
  if(quiet)for(let i=0;i<pixels.length;i++)if(!expected.includes(i))assert.deepEqual(pixels[i],peer,label+' quiet backing');
  const ratios=observed.map(i=>relativePixelContrast(pixels[i].slice(0,3),peer.slice(0,3)));
  for(const ratio of ratios)assert.ok(ratio>=3,label+' physical contour contrast');
  return Math.min(...ratios);
}
export function assertTacticalTabsPaint({before,after,focusPeer,focusStrip,selectedPeer,selectedStrip,inactivePeer,inactiveStrip}){
  assert.deepEqual(after,before,'same native selected/focused tabs and actual geometry across original capture');
  assert.ok(before.same&&before.focused&&before.selected!==before.focusedTab&&before.dpr===1,'manual native selection is not focus');
  assert.deepEqual(before.focusOutline.slice(0,3),['solid','2px','-3px'],'actual separate 2px native inset focus');
  assert.ok(before.rows[before.selected]?.selected&&!before.rows[before.selected]?.focus&&before.rows[before.focusedTab]?.focus&&!before.rows[before.focusedTab]?.selected,'actual native aria-selected differs from keyboard focus');
  assert.deepEqual(before.selectedRail,['20px','2px','5px','1'],'selected native HUD rail geometry');
  assert.equal(before.inactiveOpacity,'0','focused but unselected native tab has no selected rail');
  if(before.forced){
    assert.equal(before.focusOutline[3],before.systemRoles[0]);assert.deepEqual(before.focusInk,before.systemInk[0]);
    assert.deepEqual(before.railInk,before.systemInk[1]);assert.equal(before.railAdjust,'none');
  }else{
    assert.deepEqual(before.railInk,before.rows[before.selected].ink,'actual current rail uses the selected label role');
    assert.deepEqual(before.focusInk,before.rows[before.focusedTab].ink,'actual focus independently uses focused label role');
  }
  const focus=strip(before.focusInk,focusPeer,focusStrip,[2,3],'native focus',true);
  const selected=strip(before.railInk,selectedPeer,selectedStrip,[2,3],'native selected rail',true);
  assert.ok(valid(inactivePeer)&&inactivePeer[3]===255&&inactiveStrip.length===5&&inactiveStrip.every(p=>valid(p)&&p[3]===255));
  for(const pixel of inactiveStrip)assert.deepEqual(pixel,inactivePeer,'focused unselected quiet rail locus');
  return {focus,selected};
}
function physicalGlyph(role,peer,pixels,label){
  assert.ok(valid(role)&&role[3]>0&&valid(peer)&&peer[3]===255);
  assert.ok(relativePixelContrast(blend(role,peer),peer.slice(0,3))>=4.5,label+' qualified native role');
  const ink=blend(role,peer),vec=ink.map((x,i)=>x-peer[i]),den=vec.reduce((n,x)=>n+x*x,0);
  assert.ok(den>0);
  const core=pixels.filter(p=>{
    if(!valid(p)||p[3]!==255)return false;
    const d=p.slice(0,3).map((x,i)=>x-peer[i]),a=d.reduce((n,x,i)=>n+x*vec[i],0)/den;
    return a>=.85&&a<=1.05&&Math.max(...d.map((x,i)=>Math.abs(x-a*vec[i])))<=3&&relativePixelContrast(p.slice(0,3),peer.slice(0,3))>=4.5;
  });
  assert.ok(core.length>=5,label+' at least five actual contrast-bearing native label pixels '+JSON.stringify({role,peer,count:core.length}));
  return core.length;
}

function nativeGlyphDiagnostic({role,peer,pixels,label,points,context}){
  const ink=blend(role,peer),vec=ink.map((x,i)=>x-peer[i]),den=vec.reduce((n,x)=>n+x*x,0);
  const distribution={total:pixels.length,opaque:0,alphaCounts:{},different:0,projectionBelow0:0,projection0ToHalf:0,
    projectionHalfTo85:0,projection85To105:0,projectionAbove105:0,residualQualified:0,contrastQualified:0,core:0};
  const rows=new Map(),candidates=[];
  for(const [i,rgba] of pixels.entries()){
    const point=points[i],y=point?.[1]??null;
    const row=rows.get(y)??{y,points:0,different:0,contrastQualified:0,core:0,maxProjection:null,maxContrast:null};
    row.points++;rows.set(y,row);
    if(valid(rgba))distribution.alphaCounts[rgba[3]]=(distribution.alphaCounts[rgba[3]]??0)+1;
    if(!valid(rgba)||rgba[3]!==255||!(den>0))continue;
    distribution.opaque++;
    const d=rgba.slice(0,3).map((x,j)=>x-peer[j]),projection=d.reduce((n,x,j)=>n+x*vec[j],0)/den;
    const residual=Math.max(...d.map((x,j)=>Math.abs(x-projection*vec[j]))),contrast=relativePixelContrast(rgba.slice(0,3),peer.slice(0,3));
    const qualifiedProjection=projection>=.85&&projection<=1.05,qualifiedResidual=residual<=3,qualifiedContrast=contrast>=4.5;
    if(projection<0)distribution.projectionBelow0++;
    else if(projection<.5)distribution.projection0ToHalf++;
    else if(projection<.85)distribution.projectionHalfTo85++;
    else if(projection<=1.05)distribution.projection85To105++;
    else distribution.projectionAbove105++;
    if(qualifiedResidual)distribution.residualQualified++;
    if(qualifiedContrast){distribution.contrastQualified++;row.contrastQualified++;}
    if(qualifiedProjection&&qualifiedResidual&&qualifiedContrast){distribution.core++;row.core++;}
    row.maxProjection=row.maxProjection==null?projection:Math.max(row.maxProjection,projection);
    row.maxContrast=row.maxContrast==null?contrast:Math.max(row.maxContrast,contrast);
    if(d.some(x=>x!==0)){distribution.different++;row.different++;candidates.push({point,rgba,projection,residual,contrast,qualifiedProjection,qualifiedResidual,qualifiedContrast,
      core:qualifiedProjection&&qualifiedResidual&&qualifiedContrast});}
  }
  // Only the already captured original crop; bounded top candidates and per-row
  // coverage distributions are diagnostic, never an alternative acceptance path.
  const rounded=x=>+x.toFixed(4),emit=values=>values.slice(0,16).map(x=>({...x,
    projection:rounded(x.projection),residual:rounded(x.residual),contrast:rounded(x.contrast)}));
  return {label,role,peer,context,crop:{first:points[0]??null,last:points.at(-1)??null,points:points.length},
    distribution,rows:[...rows.values()].slice(0,64).map(row=>({...row,
      maxProjection:row.maxProjection==null?null:rounded(row.maxProjection),maxContrast:row.maxContrast==null?null:rounded(row.maxContrast)})),
    nearRoleTop:emit(candidates.filter(x=>x.residual<=3).sort((a,b)=>b.projection-a.projection)),
    contrastTop:emit([...candidates].sort((a,b)=>b.contrast-a.contrast))};
}
export function rethrowTacticalGlyphDiagnostic(error,input,log=console.error){
  try{log('Tactical native glyph diagnostic '+JSON.stringify(nativeGlyphDiagnostic(input)));}catch{}
  throw error;
}
export function assertTacticalGlyphWithDiagnostic(input,log=console.error){
  const {role,peer,pixels,label}=input;
  try{return physicalGlyph(role,peer,pixels,label);}
  catch(error){return rethrowTacticalGlyphDiagnostic(error,input,log);}
}
async function pixels(data,width,height,positions){
  const bmp=await createImageBitmap(new Blob([Uint8Array.from(atob(data),c=>c.charCodeAt(0))],{type:'image/png'}));
  try{
    if(bmp.width!==width||bmp.height!==height)throw Error('Wrong Tactical native Tabs original viewport');
    const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
    const ctx=canvas.getContext('2d');ctx.drawImage(bmp,0,0);return positions.map(([x,y])=>[...ctx.getImageData(x,y,1,1).data]);
  }finally{bmp.close();}
}
function evidence(s,selected,focusedTab){
  const a=s.rows[selected],f=s.rows[focusedTab],p=s.panels[selected];
  return {same:s.same,focused:s.focused,forced:s.forced,reduced:s.reduced,effects:s.effects,dpr:s.viewport[2],
    viewport:s.viewport,selected,focusedTab,focusOutline:f.outline,focusInk:f.focusInk,
    selectedRail:a.rail.slice(3,7),railInk:a.railInk,railAdjust:a.rail[8],inactiveOpacity:f.rail[6],systemRoles:s.systemRoles,systemInk:s.systemInk,
    boxes:[s.list.box,a.box,f.box,p.box],rows:s.rows,panels:s.panels,list:s.list,tokens:s.tokens};
}
const sameRgb=(x,y)=>near(x,y.slice(0,3));
export async function assertTacticalNativeTabs({send,evaluate,poll,settle,viewport,setMedia,click,tab}){
  const call=(fn,...args)=>evaluate('('+fn.toString()+')('+args.map(x=>JSON.stringify(x)).join(',')+')');
  const live=(fn,...args)=>evaluate('('+fn.toString()+')(('+native.toString()+')('+[family,predecessor].map(x=>JSON.stringify(x)).join(',')+'),'+args.map(x=>JSON.stringify(x)).join(',')+')');
  const state=()=>live(read,effects);
  const captureState=()=>evaluate('('+read.toString()+')(('+native.toString()+')('+[family,predecessor].map(x=>JSON.stringify(x)).join(',')+'),'+JSON.stringify(effects)+',('+inspectTacticalPanelText.toString()+'))');
  const wait=(label,predicate)=>poll('Tactical native Tabs '+label,async()=>{const s=await state();return s&&predicate(s)?s:null;});
  const settled=s=>!s.ancestorRunning&&s.rows.every(row=>row.animations===0);
  const key=async name=>{
    const [text,code,number]=({ArrowRight:['ArrowRight','ArrowRight',39],ArrowLeft:['ArrowLeft','ArrowLeft',37],Space:[' ','Space',32],Enter:['Enter','Enter',13]})[name];
    const input={key:text,code,windowsVirtualKeyCode:number,nativeVirtualKeyCode:number};
    await send('Input.dispatchKeyEvent',{type:'keyDown',...input,...(name==='Space'?{text:' ',unmodifiedText:' '}: {})});
    await send('Input.dispatchKeyEvent',{type:'keyUp',...input});
  };
  function layout(s,width,selected,focused){
    assert.equal(s.viewport[0],width);assert.equal(s.viewport[2],1);assert.ok(s.same&&s.focused&&settled(s));
    assert.ok(s.page[0]<=s.page[1]+1,'actual Tactical native Tablist fits viewport');
    assert.deepEqual([s.list.tag,s.list.role,s.list.ref,s.list.orientation],['DIV','tablist','DIV','horizontal']);
    const ids=[];
    function bracket(g,isTrigger){
      assert.equal(g.inline,12,'exact existing twelve native gradient layers restored');
      if(!s.forced)assert.equal(g.computed,12,'actual computed HUD bracket/pip paint');
      assert.equal(g.sizes.length,12);assert.equal(g.positions.length,12);
      for(const [i,size] of g.sizes.entries())assert.ok(new RegExp('^'+(i<8?15:4)+'px( '+(i<8?15:4)+'px)?$').test(size),size);
      assert.equal(g.repeat,'no-repeat');assert.deepEqual(g.shape,['none','0px']);
      if(isTrigger)assert.deepEqual(g.vars,['2px','1px','0px']);
    }
    bracket(s.list.graphics,false);
    const mirror=sameRgb(s.tokens[0],s.tokens[1]),surfaceInk=mirror?s.tokens[2]:s.tokens[3];
    if(!s.forced){assert.ok(sameRgb(s.list.ink,surfaceInk));assert.ok(sameRgb(s.list.background,s.tokens[1]));}
    for(const [i,r] of s.rows.entries()){
      const p=s.panels[i];ids.push(r.id,r.controls);
      assert.deepEqual([r.tag,r.type,r.role,r.ref,r.marker,r.disabled,r.state,r.selected],['BUTTON','button','tab','BUTTON',true,i===1,i===selected?'active':'inactive',i===selected]);
      assert.ok(r.id&&r.controls);assert.deepEqual([p.tag,p.role,p.ref,p.id,p.owner,p.hidden,p.shown],['DIV','tabpanel','DIV',r.controls,r.id,i!==selected,i===selected]);
      assert.ok([r.tabIndex].every(n=>n===0||n===-1));assert.equal(r.tabIndex,focused===i?0:-1);
      assert.equal(r.focus,focused===i);
      assert.ok(r.box[0]>=0&&r.box[2]<=s.page[1]+1&&r.box[2]-r.box[0]>=32);
      assert.deepEqual(r.rail.slice(1,7),['absolute','none','20px','2px','5px',String(i===selected?1:0)]);
      assert.equal(parseFloat(r.rail[7]),i===selected?1:.5);
      assert.equal(r.hostTransition,'0s','no host all-property transition');
      bracket(r.graphics,true);
      if(s.effects&&!s.forced&&!s.reduced)assert.deepEqual(r.rail.slice(9),['scale','0.15s']);
      else if(s.forced||s.reduced)assert.equal(r.rail[9],'none');
      else assert.equal(r.rail[10],'0s');
      if(!s.forced)assert.ok(sameRgb(r.ink,i===selected?s.tokens[2]:surfaceInk),'actual distinct selected / surface foreground');
      if(s.forced&&i===selected)assert.deepEqual(r.railInk,s.systemInk[1]);
    }
    assert.equal(new Set(ids).size,6,'three distinct native linked panels');
    if(!s.forced)assert.ok(sameRgb(s.panels[selected].ink,surfaceInk)&&sameRgb(s.panels[selected].background,s.tokens[1]),'actual native visible panel owns surface ink');
  }
  async function paint(s,variant,mode){
    const selected=0,focusedTab=2,a=s.rows[selected],f=s.rows[focusedTab],p=s.panels[selected],before=evidence(s,selected,focusedTab);
    const fx=Math.floor(f.box[0]+(f.box[2]-f.box[0])*.29),fy=Math.round(f.box[1])+1;
    const center=box=>Math.floor((box[0]+box[2])/2),railY=box=>Math.round(box[3])-7,sy=railY(a.box),iy=railY(f.box),sx=center(a.box),ix=center(f.box);
    const focusPeer=[fx,fy+4],focusPoints=Array.from({length:5},(_,i)=>[fx,fy-2+i]);
    const selectedPeer=[sx+13,sy],selectedPoints=Array.from({length:5},(_,i)=>[sx,sy-2+i]);
    const inactivePeer=[ix+13,iy],inactivePoints=Array.from({length:5},(_,i)=>[ix,iy-2+i]);
    assert.ok(fx+.5-f.box[0]>15&&Math.abs(fx+.5-ix)>2&&sx+13+.5<a.box[2]-15&&ix+13+.5<f.box[2]-15,'native probe cells clear original HUD corner arms and midpoint pips');
    const range=box=>{const out=[];for(let yy=Math.ceil(box[1]);yy<Math.floor(box[3]);yy++)for(let xx=Math.ceil(box[0]);xx<Math.floor(box[2]);xx++)out.push([xx,yy]);return out;};
    const glyphs=[{name:'selected tab',role:a.ink,peer:selectedPeer,points:range(a.textBox)},
      {name:'focused inactive tab',role:f.ink,peer:focusPeer,points:range(f.textBox)},
      {name:'selected linked panel',role:p.ink,peer:[Math.ceil(p.box[0])+8,Math.ceil(p.box[1])+8],points:range(p.textBox)}];
    const [l,t,r,b]=s.list.box,xl=Math.ceil(l),xr=Math.floor(r)-1,yt=Math.ceil(t),yb=Math.floor(b)-1,cx=center(s.list.box),cy=Math.floor((t+b)/2);
    const corners=[[xl,yt+6],[xl+6,yt],[xr,yt+6],[xr-6,yt],[xl,yb-6],[xl+6,yb],[xr,yb-6],[xr-6,yb]];
    const pips=[[cx,yt],[cx,yb],[xl,cy],[xr,cy]],markPeer=[xl+20,yt];
    const paintGeometry=variant==='default'&&mode==='off';
    const positions=[focusPeer,...focusPoints,selectedPeer,...selectedPoints,inactivePeer,...inactivePoints,...glyphs.flatMap(g=>[g.peer,...g.points]),...(paintGeometry?[markPeer,...corners,...pips]:[])];
    const [width,height]=s.viewport;
    assert.ok(positions.every(([x,y])=>x>=0&&x<width&&y>=0&&y<height),'all native physical screenshot probes fit original viewport');
    const capturedBefore=await captureState();
    assert.deepEqual(evidence(capturedBefore,selected,focusedTab),before,'settled native roles before original capture');
    const {data}=await send('Page.captureScreenshot',{format:'png',fromSurface:true,captureBeyondViewport:false});
    const capturedAfter=await captureState(),after=evidence(capturedAfter,selected,focusedTab),sample=await call(pixels,data,width,height,positions);
    const [fp,...rest]=sample,proof=assertTacticalTabsPaint({before,after,focusPeer:fp,focusStrip:rest.slice(0,5),selectedPeer:rest[5],selectedStrip:rest.slice(6,11),inactivePeer:rest[11],inactiveStrip:rest.slice(12,17)});
    let pos=18;
    const glyphCounts=glyphs.map((g,i)=>{
      const peer=sample[pos++],data=sample.slice(pos,pos+=g.points.length),source=[a,f,p][i];
      return assertTacticalGlyphWithDiagnostic({role:g.role,peer,pixels:data,label:g.name,points:g.points,
        context:{width,height,variant,mode,hostBox:source.box,textBox:source.textBox,peerPoint:g.peer,
          font:i===2?capturedBefore.panelTextContext?.font??null:source.font??null,
          ...(i===2?{panelTextBefore:capturedBefore.panelTextContext,panelTextAfter:capturedAfter.panelTextContext}:{})}});
    });
    if(paintGeometry){
      const peer=sample[pos++],c=sample.slice(pos,pos+=corners.length),p=sample.slice(pos);
      assert.ok(c.length===8&&p.length===4);
      for(const [set,role] of [[c,s.tokens[4]],[p,s.tokens[5]]])for(const pixel of set){
        assert.ok(near(pixel,blend(role,peer)),'actual original HUD corner/pip mark '+JSON.stringify({pixel,role,peer}));
        assert.ok(relativePixelContrast(pixel.slice(0,3),peer.slice(0,3))>=3,'actual default original HUD contour contrast');
      }
    }
    console.log('Tactical HUD Tabs '+width+'px '+variant+' '+mode+' native physical selected/focus '+proof.selected.toFixed(2)+'/'+proof.focus.toFixed(2)+':1, glyph core '+glyphCounts.join('/')+(paintGeometry?', 8 corner-arm and four pip samples':''));
  }
  async function exercise(width,variant,mode){
    assert.equal(await live(start),true,'actual native prior tabpanel focused');
    await tab();const first=await wait('trusted first native Tab',s=>s.rows[0].focus&&s.rows[0].selected&&settled(s));
    layout(first,width,0,0);
    await key('ArrowRight');await wait('manual roving skips disabled, selection stays separate',s=>s.rows[2].focus&&s.rows[0].selected&&settled(s));
    await call(selector=>document.querySelector(selector).scrollIntoView({block:'center',behavior:'instant'}),family);await settle();
    const separated=await state();layout(separated,width,0,2);await paint(separated,variant,mode);
    await key('Space');
    const animated=mode==='on';
    const second=await wait('trusted Space selects focused native tab',s=>s.rows[2].focus&&s.rows[2].selected&&settled(s)&&
      (!animated||s.events.some(e=>e[0]==='transitionend'&&e[1]===4&&e[2]==='scale'&&e[3]==='::after'&&e[4])));
    layout(second,width,2,2);
    const transitions=second.events.filter(e=>e[0].startsWith('transition'));
    if(animated){
      assert.ok(transitions.some(e=>e[0]==='transitionend'&&e[1]===4&&e[2]==='scale'&&e[3]==='::after'&&e[4]),'actual new native selected rail finite scale transition completed');
      assert.ok(transitions.every(e=>e[2]==='scale'&&e[3]==='::after'&&e[4]),'only the owned decorative rail transitions');
    }else assert.deepEqual(transitions,[],'actual Effects Off/reduced/forced native selection is static');
    await key('ArrowLeft');const prev=await wait('manual ArrowLeft skips disabled without selection',s=>s.rows[0].focus&&s.rows[2].selected&&settled(s));
    layout(prev,width,2,0);
    await key('Enter');const reset=await wait('trusted Enter reselects first native tab',s=>s.rows[0].focus&&s.rows[0].selected&&settled(s));
    layout(reset,width,0,0);
    assert.deepEqual(reset.events.filter(e=>e[0]==='keydown').map(e=>[e[1],e[2],e[4]]),
      [[0,'Tab',true],[2,'ArrowRight',true],[4,' ',true],[4,'ArrowLeft',true],[2,'Enter',true]],'actual trusted manual keyboard path');
    await tab();const panel=await wait('trusted native tabpanel focus',s=>s.panels[0].focus&&s.rows[0].selected&&s.same);
    assert.equal(panel.panels[0].role,'tabpanel');
  }
  const enabled=()=>evaluate('document.querySelector('+JSON.stringify(effects)+').getAttribute("aria-pressed")==="true"');
  const initial=await enabled();
  const setVariant=async value=>call(v=>{
    const label=[...document.querySelectorAll('label')].find(x=>x.textContent.trim()==='Variant'),select=document.getElementById(label?.htmlFor??'');
    if(!(select instanceof HTMLSelectElement))return false;
    Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype,'value').set.call(select,v);
    select.dispatchEvent(new Event('change',{bubbles:true}));return select.value===v;
  },value);
  try{
    for(const [width,variant,mode] of [[1440,'default','off'],[1440,'primary','on'],[320,'primary','reduced'],[320,'primary','forced']]){
      await viewport(width);await setMedia(mode==='forced',mode==='reduced');
      assert.equal(await setVariant(variant),true,'native gallery variant selected');
      if(await enabled()!==(mode!=='off'))await click(effects);
      await wait('actual stock variant/effects settled',s=>s.rows[0].marker&&s.rows[0].selected&&s.effects===(mode!=='off')&&s.forced===(mode==='forced')&&s.reduced===(mode==='reduced')&&settled(s)&&
        sameRgb(s.tokens[0],variant==='primary'?[6,182,212,255]:[100,116,139,255]));
      await exercise(width,variant,mode);
    }
  }finally{
    await evaluate('window.__tacticalTabsObservation?.stop(); delete window.__tacticalTabsObservation;');
    await setMedia(false,false);await viewport(1440);await setVariant('default');
    if(await enabled()!==initial)await click(effects);
  }
}
