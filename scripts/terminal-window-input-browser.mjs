import assert from 'node:assert/strict';
import { relativePixelContrast } from './outline-pixel-contract.mjs';

const selector='#terminal-window-native-command';
const formSelector='[data-terminal-input-form]';
const opaque=p=>Array.isArray(p)&&p.length===4&&p[3]===255&&p.every(n=>Number.isInteger(n)&&n>=0&&n<=255);
const rgba=p=>Array.isArray(p)&&p.length===4&&p.every(n=>Number.isInteger(n)&&n>=0&&n<=255);
const exact=(a,b)=>rgba(a)&&rgba(b)&&a.every((x,i)=>x===b[i]);
const near=(a,b,tolerance=2)=>opaque(a)&&opaque(b)&&a.slice(0,3).every((x,i)=>Math.abs(x-b[i])<=tolerance);
const contrast=(a,b)=>relativePixelContrast(a.slice(0,3),b.slice(0,3));
const over=(s,b)=>[...b.slice(0,3).map((n,i)=>Math.round((s[i]*s[3]+n*(255-s[3]))/255)),255];
const alphaRole=(actual,ink,alpha)=>rgba(actual)&&opaque(ink)&&Math.abs(actual[3]-alpha)<=1&&actual.slice(0,3).every((x,i)=>Math.abs(x*actual[3]/255-ink[i]*alpha/255)<=2);
function nonzeroShadows(value) {
  if(value==='none')return [];
  if(typeof value!=='string'||!value)return null;
  const layers=value.split(/, (?=rgba?\()/).map(layer=>{
    const m=/^rgba?\([^)]*\) (-?[\d.]+)px (-?[\d.]+)px (-?[\d.]+)px (-?[\d.]+)px$/.exec(layer);
    return m?m.slice(1).map(Number):null;
  });
  return layers.every(x=>x?.every(Number.isFinite))?layers.filter(x=>x.some(n=>n!==0)):null;
}
function readTerminal(selector,formSelector,install=false) {
  const node=document.querySelector(selector),form=document.querySelector(formSelector);
  if(!(node instanceof HTMLInputElement)||!(form instanceof HTMLFormElement))return null;
  if(install){
    const events=[],on=e=>events.push([e.type,e.key??null,e.data??null,e.isTrusted,e.target.id]);
    for(const t of ['keydown','input'])node.addEventListener(t,on);
    window.__ariseTerminalInput={node,events,cleanup:()=>{for(const t of ['keydown','input'])node.removeEventListener(t,on);}};
  }
  const held=window.__ariseTerminalInput,cs=getComputedStyle(node),placeholder=getComputedStyle(node,'::placeholder'),after=getComputedStyle(node,'::after');
  const c=document.createElement('canvas');c.width=c.height=1;const ctx=c.getContext('2d');
  const color=value=>{
    if(!CSS.supports('color',value))return null;
    ctx.clearRect(0,0,1,1);ctx.fillStyle=value;ctx.fillRect(0,0,1,1);return [...ctx.getImageData(0,0,1,1).data];
  };
  const swatch=document.createElement('i');swatch.style.cssText='position:fixed;visibility:hidden;forced-color-adjust:none';document.body.append(swatch);
  let system;
  try{system=['Field','FieldText','Highlight','Canvas'].map(value=>{swatch.style.color=value;return color(getComputedStyle(swatch).color);});}
  finally{swatch.remove();}
  const {left,top,right,bottom}=node.getBoundingClientRect();
  let opaqueAncestors=true;
  for(let el=node;el;el=el.parentElement){const style=getComputedStyle(el);opaqueAncestors&&=Number(style.opacity)===1&&style.filter==='none';}
  const button=document.querySelector('.arise-docs-showcase-controls button[aria-label=Effects]');
  const label=node.labels?.[0];
  return {same:held?.node===node,tag:node.tagName,type:node.type,visual:node.dataset.type,name:node.name,ref:node.dataset.terminalInputRef,
    linked:node.labels?.length===1&&label?.htmlFor===node.id&&label.control===node,label:label?.textContent,ariaLabel:node.getAttribute('aria-label'),form:node.form===form,data:[...new FormData(form)],
    disabled:node.disabled,readOnly:node.readOnly,typed:node.value,placeholder:node.placeholder,showing:node.matches(':placeholder-shown'),
    width:innerWidth,height:innerHeight,page:document.documentElement.scrollWidth,dpr:devicePixelRatio,scroll:[scrollX,scrollY],box:[left,top,right,bottom],
    focused:document.activeElement===node&&node.matches(':focus-visible'),actualFocus:document.activeElement===node,hit:document.elementFromPoint((left+right)/2,(top+bottom)/2)===node,
    forced:matchMedia('(forced-colors: active)').matches,reduced:matchMedia('(prefers-reduced-motion: reduce)').matches,effects:button?.getAttribute('aria-pressed')==='true',
    opaqueAncestors,background:color(cs.backgroundColor),ink:color(cs.color),placeholderInk:color(placeholder.color),placeholderOpacity:Number(placeholder.opacity),
    palette:['--tm-phosphor','--tm-phosphor-muted-foreground'].map(token=>color(cs.getPropertyValue(token).trim())),system,
    border:[cs.borderTopWidth,cs.borderRightWidth,cs.borderBottomWidth,cs.borderLeftWidth],underline:color(cs.borderBottomColor),
    radius:[cs.borderTopLeftRadius,cs.borderTopRightRadius,cs.borderBottomRightRadius,cs.borderBottomLeftRadius],
    outline:[cs.outlineStyle,cs.outlineWidth,cs.outlineOffset],focusInk:color(cs.outlineColor),
    padding:[parseFloat(cs.paddingLeft),parseFloat(cs.paddingRight)],fontSize:parseFloat(cs.fontSize),letterSpacing:parseFloat(cs.letterSpacing),
    image:cs.backgroundImage,after:after.content,shadow:cs.boxShadow,adjust:cs.forcedColorAdjust,pending:node.getAnimations().some(a=>a.pending||a.playState==='running'),
    events:held?.events??[]};
}

export function probePoints(s){
  const [l,t,r,b]=s.box,[pl,pr]=s.padding,x=(l+r)/2,y=(t+b)/2,p=(x,y)=>[Math.floor(x),Math.floor(y)];
  // The native 1-DPR border box paints at its nearest device-pixel
  // bottom edge (the same two full rows at integral and fractional layout).
  const bottom=Math.round(b);
  // The original native top outline uses that same nearest 1-DPR edge;
  // leave the already-exact left midpoint and all other probes alone.
  const top=Math.round(t);
  const columns=[l+18,x,r-18].map(x=>[
    p(x,bottom-2),p(x,bottom-1),p(x,bottom-3),p(x,bottom+1)
  ]);
  const focus=[
    {ink:[p(l-4,y),p(l-3,y)],gap:[p(l-2,y),p(l-1,y)],quiet:[p(l-5,y),p(l-6,y),p(l-7,y)]},
    {ink:[p(x,top-4),p(x,top-3)],gap:[p(x,top-2),p(x,top-1)],quiet:[p(x,top-5),p(x,top-6),p(x,top-7)]}
  ];
  const start=Math.ceil(l+pl),end=Math.min(Math.floor(r-pr),start+Math.ceil((s.typed.length||s.placeholder.length)*s.fontSize+4));
  const rows=[];
  for(let yy=Math.ceil(t+7);yy<=Math.floor(b-8);yy++){
    const samples=[];for(let xx=start;xx<=end;xx++)samples.push([xx,yy]);
    rows.push({samples,backgrounds:[p(l+4,yy),p(l+7,yy),p(r-7,yy)]});
  }
  return {columns,focus,rows};
}
async function readOriginalPNG(png,width,height,points) {
  const image=await createImageBitmap(new Blob([Uint8Array.from(atob(png),x=>x.charCodeAt(0))],{type:'image/png'}));
  try{
    if(image.width!==width||image.height!==height)throw Error('actual Terminal viewport PNG size');
    const all=[...points.columns.flat(),...points.focus.flatMap(q=>[...q.ink,...q.gap,...q.quiet]),...points.rows.flatMap(q=>[...q.samples,...q.backgrounds])];
    const l=Math.min(...all.map(p=>p[0])),t=Math.min(...all.map(p=>p[1])),w=Math.max(...all.map(p=>p[0]))-l+1,h=Math.max(...all.map(p=>p[1]))-t+1;
    const c=document.createElement('canvas');c.width=w;c.height=h;const ctx=c.getContext('2d');ctx.drawImage(image,-l,-t);
    const data=ctx.getImageData(0,0,w,h).data;
    const at=([x,y])=>{const i=4*((y-t)*w+x-l);return [...data.slice(i,i+4)];};
    return {columns:points.columns.map(row=>row.map(at)),focus:points.focus.map(row=>Object.fromEntries(Object.entries(row).map(([key,values])=>[key,values.map(at)]))),
      rows:points.rows.map(row=>({samples:row.samples.map((pos)=>({pos,pixel:at(pos)})),backgrounds:row.backgrounds.map(at)}))};
  }finally{image.close();}
}

// The native text raster contains anti-aliased coverage, not a flat target
// fill. Require high-coverage source-over glyph pixels in multiple columns and
// rows, matched against independently measured quiet pixels from those same
// original PNG rows. A missing glyph, caret-only pixel, fake CSS role or
// contrast below WCAG AA cannot satisfy this oracle.
function glyphCoverage(pixel,ink,back){
  if(!opaque(pixel)||!opaque(ink)||!opaque(back))return 0;
  const d=ink.slice(0,3).map((n,i)=>n-back[i]),den=d.reduce((sum,n)=>sum+n*n,0);
  if(!den)return 0;
  const alpha=d.reduce((sum,n,i)=>sum+n*(pixel[i]-back[i]),0)/den;
  if(alpha<.8||alpha>1.02)return 0;
  const predicted=[...back.slice(0,3).map((n,i)=>Math.round(n+d[i]*Math.max(0,Math.min(1,alpha)))),255];
  return near(pixel,predicted,3)?alpha:0;
}
export function assertTerminalHostEffects(s){
  const enabled=s.effects&&!s.forced&&!s.reduced;
  assert.deepEqual(nonzeroShadows(s.shadow),enabled?[[0,0,10,0]]:[],'Terminal native glow only in ordinary enabled media');
  assert.ok(!s.pending&&['none','normal'].includes(s.after),'Terminal original void input remains quiet and has no generated content overlay');
}
export function assertTerminalFieldPaint(s,p,{width,focused=false,typed='',forced=false,reduced=false,visual='outline'},after){
  const name='Terminal native '+width+' '+(focused?'focus':'rest')+' '+(typed||'placeholder');
  assert.deepEqual([s.same,s.tag,s.type,s.visual,s.name,s.ref,s.linked,s.label,s.ariaLabel,s.form,s.disabled,s.readOnly,s.typed,s.placeholder,s.showing],
    [true,'INPUT','text',visual,'command','INPUT',true,'Terminal command','terminal-window text input',true,false,false,typed,'Enter text...',typed===''],name+' exact native input/ref/label');
  assert.deepEqual(s.data,[['command',typed]],name+' actual native FormData');
  assert.deepEqual([s.width,s.dpr,s.focused,s.actualFocus,s.hit,s.forced,s.reduced,s.effects,s.opaqueAncestors],
    [width,1,focused,focused,true,forced,reduced,false,true],name+' native focus/media/original unobscured gallery');
  assert.deepEqual(after,s,name+' same full native observation after original PNG');
  const [l,t,r,b]=s.box;
  assert.ok(l>=8&&r<=width-8&&t>=8&&b<=s.height-8&&s.page<=width&&Math.abs(b-t-40)<.51&&r-l>=100,name+' contained native 40px field');
  assert.deepEqual([s.border,s.radius,s.padding,s.fontSize,s.image,s.placeholderOpacity],
    [['0px','0px','2px','0px'],Array(4).fill('0px'),[12,12],14,'none',1],name+' authored square underline and unobscured native placeholder');
  assert.ok(Math.abs(s.letterSpacing-1.4)<.03,name+' unchanged mono tracking');
  assertTerminalHostEffects(s);
  const [phosphor,muted]=s.palette,[field,text,highlight,canvas]=s.system;
  assert.ok(near(phosphor,[51,255,102,255],1)&&near(muted,[81,246,138,255],1),name+' existing exact authored phosphor roles');
  assert.ok(exact(s.ink,forced?text:phosphor)&&exact(s.placeholderInk,forced?text:muted),name+' native computed typed and muted placeholder roles');
  if(forced){
    assert.ok(exact(s.background,field)&&exact(s.underline,text)&&opaque(field)&&opaque(text)&&s.adjust==='none',name+' true native Field/FieldText roles');
  }else{
    assert.ok(focused?alphaRole(s.background,phosphor,13):exact(s.background,[0,0,0,0]),name+' original transparent face or focus 5% tint');
    assert.ok(focused?exact(s.underline,phosphor):alphaRole(s.underline,phosphor,128),name+' original half phosphor underside or focused full phosphor');
  }
  assert.equal(p.columns.length,3,name+' actual physical underside columns');
  let borderMin=Infinity;
  for(const row of p.columns){
    assert.equal(row.length,4);assert.ok(row.every(opaque),name+' original opaque underside pixels');
    const [a,b,inside,outside]=row;
    if(forced)assert.ok(near(inside,field)&&near(outside,canvas),name+' independent actual Field and Canvas near underside');
    for(const sample of [a,b]){
      assert.ok([inside,outside].some(back=>near(sample,over(s.underline,back),3)),name+' actual 2px original source-over underline');
      borderMin=Math.min(borderMin,contrast(sample,inside),contrast(sample,outside));
    }
  }
  assert.ok(borderMin>=3,name+' actual native underline/backing contrast');
  let focusMin=null;
  if(focused){
    assert.deepEqual(s.outline,['solid','2px','2px'],name+' independent native outline and 2px gap');
    const role=forced?highlight:phosphor;
    assert.ok(exact(s.focusInk,role),name+' correct focus role');
    assert.equal(p.focus.length,2);
    let min=Infinity;
    for(const row of p.focus){
      assert.deepEqual([row.ink.length,row.gap.length,row.quiet.length],[2,2,3]);
      assert.ok([...row.ink,...row.gap,...row.quiet].every(opaque),name+' measured original focus/gap/quiet pixels');
      if(forced)assert.ok(opaque(canvas)&&[...row.gap,...row.quiet].every(back=>exact(back,canvas)),name+' independent system Canvas and actual clear gap');
      assert.ok(row.ink.every(pixel=>near(pixel,over(role,row.quiet[0]))),name+' actual two source-over role pixels on two outline sides');
      min=Math.min(min,...row.ink.flatMap(pixel=>[...row.gap,...row.quiet].map(bg=>contrast(pixel,bg))));
    }
    assert.ok(min>=3,name+' genuine native two-pixel focus and quiet gap contrast');focusMin=min;
  }
  const ink=typed?s.ink:s.placeholderInk;
  let minGlyph=Infinity,count=0,peak=0;const columns=new Set(),rows=new Set();
  assert.ok(p.rows.length>=8,name+' actual native glyph raster');
  for(const row of p.rows){
    assert.ok(row.backgrounds.length===3&&row.backgrounds.every(opaque),name+' measured quiet native content backgrounds');
    if(forced)assert.ok(row.backgrounds.every(bg=>near(bg,field)),name+' actual native Field behind text');
    for(const {pos,pixel} of row.samples){
      const alpha=Math.max(...row.backgrounds.map(bg=>glyphCoverage(pixel,ink,bg))),ratio=opaque(pixel)?Math.min(...row.backgrounds.map(bg=>contrast(pixel,bg))):0;
      if(alpha>=.8&&ratio>=4.5){count++;columns.add(pos[0]);rows.add(pos[1]);peak=Math.max(peak,alpha);minGlyph=Math.min(minGlyph,ratio);}
    }
  }
  assert.ok(count>=8&&columns.size>=3&&rows.size>=2&&peak>=.95,name+' real high-coverage native glyph, not caret or background: '+JSON.stringify({count,columns:columns.size,rows:rows.size,peak}));
  return {underline:+borderMin.toFixed(3),glyph:+minGlyph.toFixed(3),glyphSamples:count,focus:focusMin===null?null:+focusMin.toFixed(3),focusSource:focused?s.focusInk:null,actualFocus:focused?p.focus.map(row=>row.ink):null};
}

// The exact first narrow forced underside failure needs the original PNG
// depth profile to distinguish missing paint from a shifted raster sample.
// This path can never accept a different pixel or replace the original error.
export async function rethrowTerminalUnderlineFailure(error,s,p,settings,points,readDepth,report){
  const target='Terminal native 320 focus placeholder actual 2px original source-over underline';
  if(error instanceof Error&&error.message===target&&settings.width===320&&settings.focused===true&&settings.forced===true&&settings.reduced===true&&(settings.typed??'')===''){
    try{
      assert.ok(points.columns.length===3&&points.columns.every(column=>column.length===4),'original Terminal underside coordinate shape');
      const bottom=Math.round(s.box[3]);
      const profile=points.columns.map(column=>Array.from({length:11},(_,i)=>[column[0][0],bottom-5+i]));
      assert.ok(profile.flat().every(([x,y])=>Number.isSafeInteger(x)&&Number.isSafeInteger(y)&&x>=0&&x<s.width&&y>=0&&y<s.height),'Terminal diagnostic depth points inside original PNG');
      const depth=await readDepth(profile);
      assert.ok(depth.columns.length===3&&depth.columns.every(column=>column.length===11&&column.every(rgba)),'complete original Terminal PNG depth profile');
      report({settings,box:s.box,dpr:s.dpr,scroll:s.scroll,border:s.border,underline:s.underline,background:s.background,
        outline:s.outline,focusInk:s.focusInk,palette:s.palette,system:s.system,
        originalColumns:points.columns.map((coordinates,i)=>({coordinates,pixels:p.columns[i]})),
        depthColumns:profile.map((coordinates,i)=>({coordinates,pixels:depth.columns[i]}))});
    }catch(traceError){
      try{report({unavailable:String(traceError)});}catch{/* the diagnostic must not mask the original assertion */}
    }
  }
  throw error;
}

// The underside now passes; the next exact failed forced native assertion
// is the clear focus gap. Read the two full perpendicular depth profiles
// from the SAME original PNG. This path never changes the probe geometry,
// accepts an alternate pixel, captures a second image, or replaces the error.
function isTerminalFocusGapFailure(error,settings){
  return error instanceof Error&&error.message==='Terminal native 320 focus placeholder independent system Canvas and actual clear gap'&&
    settings.width===320&&settings.focused===true&&settings.forced===true&&settings.reduced===true&&(settings.typed??'')==='';
}
export async function rethrowTerminalFocusGapFailure(error,s,p,settings,after,points,readDepth,report){
  if(isTerminalFocusGapFailure(error,settings)){
    try{
      assert.deepEqual(after,s,'same complete native observation across original Terminal PNG');
      assert.ok(s.dpr===1&&points.focus.length===2&&p.focus.length===2,'native original 1-DPR focus observation');
      const [l,t]=s.box,profiles=points.focus.map((row,i)=>{
        assert.deepEqual([row.ink.length,row.gap.length,row.quiet.length],[2,2,3],'original focus coordinates');
        const orth=row.ink[0][i===0?1:0],boundary=Math.floor(i===0?l:t);
        return Array.from({length:13},(_,k)=>i===0?[boundary-8+k,orth]:[orth,boundary-8+k]);
      });
      assert.ok(profiles.flat().every(([x,y])=>Number.isSafeInteger(x)&&Number.isSafeInteger(y)&&x>=0&&x<s.width&&y>=0&&y<s.height),'original Terminal focus depth in viewport');
      const depth=await readDepth(profiles);
      assert.ok(depth.columns.length===2&&depth.columns.every(column=>column.length===13&&column.every(opaque)),'complete opaque original Terminal focus depth');
      for(const [i,row] of points.focus.entries()){
        for(const key of ['ink','gap','quiet']){
          assert.ok(p.focus[i][key].length===row[key].length);
          row[key].forEach((coordinate,j)=>{
            const at=profiles[i].findIndex(point=>point[0]===coordinate[0]&&point[1]===coordinate[1]);
            assert.ok(at>=0,'original focus point inside depth profile');
            assert.deepEqual(depth.columns[i][at],p.focus[i][key][j],'same original PNG focus coordinate and RGBA');
          });
        }
      }
      report({error:error.message,settings,before:s,after,
        originalFocus:points.focus.map((coordinates,i)=>({side:i===0?'left':'top',coordinates,pixels:p.focus[i]})),
        depthProfiles:profiles.map((coordinates,i)=>({side:i===0?'left':'top',coordinates,pixels:depth.columns[i]}))});
    }catch(traceError){try{report({unavailable:String(traceError)});}catch{/* preserve the original strict failure */}}
  }
  throw error;
}

export async function assertGalleryTerminalInput({send,evaluate,poll,settle,click,visit,viewport,setMedia}){
  const call=(fn,...args)=>evaluate('('+fn.toString()+')('+args.map(x=>JSON.stringify(x)).join(',')+')');
  const read=(install=false)=>call(readTerminal,selector,formSelector,install);
  const visual=async()=>evaluate('(()=>{const e=[...document.querySelectorAll(".arise-docs-showcase-controls label")].find(e=>e.textContent.trim()==="Type")?.control;if(!(e instanceof HTMLSelectElement))throw Error("missing Terminal Type control");return e.value;})()');
  const choose=async(value)=>{await call(value=>{const e=[...document.querySelectorAll('.arise-docs-showcase-controls label')].find(e=>e.textContent.trim()==='Type')?.control;if(!(e instanceof HTMLSelectElement)||![...e.options].some(o=>o.value===value))throw Error('missing actual Terminal Type');if(e.value!==value){e.value=value;e.dispatchEvent(new Event('change',{bubbles:true}));}},value);await settle();};
  const setting=()=>evaluate('document.querySelector(".arise-docs-showcase-controls button[aria-label=Effects]")?.getAttribute("aria-pressed")==="true"');
  const setEffects=async wanted=>{if(await setting()!==wanted){await click('.arise-docs-showcase-controls button[aria-label=Effects]');await poll('actual Terminal effects '+wanted,async()=>await setting()===wanted);}};
  const view=async()=>{await call(selector=>document.querySelector(selector).scrollIntoView({block:'center',inline:'nearest',behavior:'instant'}),selector);await settle();};
  const key=async(name,code,n,text)=>{const payload={key:name,code,windowsVirtualKeyCode:n,nativeVirtualKeyCode:n};await send('Input.dispatchKeyEvent',{type:'keyDown',...payload,...(text?{text,unmodifiedText:text}:{})});await send('Input.dispatchKeyEvent',{type:'keyUp',...payload});};
  const enter=async()=>{await call(selector=>{
    const node=document.querySelector(selector),tabs=[...document.querySelectorAll('button:not([disabled]),a[href],input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]')].filter(e=>e.tabIndex>=0&&e.getClientRects().length>0);
    const before=tabs[tabs.indexOf(node)-1];if(!before)throw Error('Terminal native input lacks prior Tab stop');before.focus({preventScroll:true});
  },selector);await key('Tab','Tab',9);};
  const wait=async({width,focused=false,typed='',reduced=false,forced=false,visual='outline'})=>poll('actual Terminal native '+JSON.stringify({width,focused,typed,reduced,forced}),async()=>{
    await settle();const s=await read();return s?.same&&s.width===width&&s.visual===visual&&s.typed===typed&&s.focused===focused&&s.actualFocus===focused&&!s.effects&&s.opaqueAncestors&&s.reduced===reduced&&s.forced===forced&&!s.pending?s:null;
  });
  const results=[];
  const capture=async settings=>{
    const s=await wait(settings),points=probePoints(s);
    const all=[...points.columns.flat(),...points.focus.flatMap(q=>[...q.ink,...q.gap,...q.quiet]),...points.rows.flatMap(q=>[...q.samples,...q.backgrounds])];
    assert.ok(all.every(([x,y])=>x>=0&&x<s.width&&y>=0&&y<s.height),'actual Terminal original PNG sample coordinates');
    const {data}=await send('Page.captureScreenshot',{format:'png',fromSurface:true,captureBeyondViewport:false});
    const pixels=await call(readOriginalPNG,data,s.width,s.height,points);
    const after=await read();
    try{
      results.push({...settings,...assertTerminalFieldPaint(s,pixels,settings,after)});return s;
    }catch(error){
      if(isTerminalFocusGapFailure(error,settings)){
        await rethrowTerminalFocusGapFailure(error,s,pixels,settings,after,points,
          profile=>call(readOriginalPNG,data,s.width,s.height,{columns:profile,focus:[],rows:[]}),
          receipt=>console.log('Terminal forced focus gap original PNG diagnostic '+JSON.stringify(receipt)));
      }
      await rethrowTerminalUnderlineFailure(error,s,pixels,settings,points,
        profile=>call(readOriginalPNG,data,s.width,s.height,{columns:profile,focus:[],rows:[]}),
        receipt=>console.log('Terminal forced underside original PNG diagnostic '+JSON.stringify(receipt)));
    }
  };
  let priorVisual,priorEffects;
  try{
    await viewport(1440);await setMedia(false,false);
    await visit('/ui/input','Boolean(document.querySelector('+JSON.stringify(selector)+'))');
    priorVisual=await visual();priorEffects=await setting();await choose('outline');await setEffects(false);await view();
    await read(true);
    await capture({width:1440});
    await enter();
    const focus=await capture({width:1440,focused:true});
    await key('A','KeyA',65,'A');
    const typed=await capture({width:1440,focused:true,typed:'A'});
    assert.ok(typed.events.slice(focus.events.length).some(row=>row[0]==='input'&&row[2]==='A'&&row[3]===true&&row[4]===selector.slice(1)),'trusted native Terminal text insertion');
    await key('Backspace','Backspace',8);
    await wait({width:1440,focused:true});
    // Probe the actual native host with Effects on. The gallery wrapper's
    // separate decorative filter is not part of this host-only motion check.
    await setEffects(true);
    const powered=await poll('actual native Terminal enabled ordinary glow',async()=>{const s=await read();return s?.same&&s.effects&&s.shadow!=='none'&&!s.pending?s:null;});assertTerminalHostEffects(powered);
    await viewport(320);await setMedia(false,true);
    const reduced=await poll('actual native Terminal reduced host effects',async()=>{const s=await read();return s?.same&&s.effects&&s.reduced&&!s.pending?s:null;});assertTerminalHostEffects(reduced);
    await setMedia(true,true);
    const forced=await poll('actual native Terminal forced host effects',async()=>{const s=await read();return s?.same&&s.effects&&s.reduced&&s.forced&&!s.pending?s:null;});assertTerminalHostEffects(forced);
    await setEffects(false);await view();await enter();
    await capture({width:320,focused:true,reduced:true,forced:true});
    await setMedia(false,true);await view();
    await capture({width:320,focused:true,reduced:true});
    await setMedia(false,false);await view();
    await capture({width:320,focused:true});
    console.log('PASS: original native Terminal Window input placeholder/typed glyph, transparent underline, trusted focus, form and quiet native glow at 1440/320 '+JSON.stringify(results));
  }finally{
    try{await evaluate('(()=>{window.__ariseTerminalInput?.cleanup();delete window.__ariseTerminalInput;})()');}
    finally{try{if(priorVisual!==undefined)await choose(priorVisual);if(priorEffects!==undefined)await setEffects(priorEffects);}finally{try{await setMedia(false,false);}finally{await viewport(1440);}}}
  }
}
