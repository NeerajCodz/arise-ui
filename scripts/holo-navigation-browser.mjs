import assert from 'node:assert/strict';
import { relativePixelContrast } from './outline-pixel-contract.mjs';

const selector='[data-showcase-family="holo-frame"] button[data-holo-navigation-ref]';
const typeToggleSelector='[data-showcase-family="holo-frame"] [data-holo-navigation-type-toggle]';
const effectsSelector='.arise-docs-showcase-controls button[aria-label="Effects"]';
const variantSelector='.arise-docs-showcase-controls select:has(option[value="primary"])';
const lease='__ariseHoloNavigationNative';
const rgba=c=>Array.isArray(c)&&c.length===4&&c.every(n=>Number.isInteger(n)&&n>=0&&n<=255);
const opaque=c=>rgba(c)&&c[3]===255;
const same=(a,b)=>rgba(a)&&rgba(b)&&a.every((n,i)=>n===b[i]);
const near=(a,b,tolerance=3)=>opaque(a)&&opaque(b)&&a.slice(0,3).every((n,i)=>Math.abs(n-b[i])<=tolerance);
const over=(a,b)=>[...b.slice(0,3).map((n,i)=>Math.round((a[i]*a[3]+n*(255-a[3]))/255)),255];
const contrast=(a,b)=>relativePixelContrast(a.slice(0,3),b.slice(0,3));

function readNative(selector,effectsSelector,variantSelector,lease,install=false){
  const host=document.querySelector(selector),icon=host?.querySelector('[data-holo-navigation-chevron]'),root=host?.closest('nav');
  if(!(host instanceof HTMLButtonElement)||!(icon instanceof SVGElement)||!(root instanceof HTMLElement))return null;
  if(install){
    window[lease]?.stop();
    const events=[],motion=[];
    const identity=target=>target===host?'trigger':target instanceof HTMLAnchorElement?target.getAttribute('href'):target?.tagName;
    const record=e=>events.push([e.type,e.key??null,e.isTrusted,identity(e.target)]);
    const transition=e=>{if(e.target===icon)motion.push([e.type,e.propertyName,e.isTrusted,e.elapsedTime]);};
    for(const type of ['keydown','click'])root.addEventListener(type,record);
    for(const type of ['transitionrun','transitionend','transitioncancel'])icon.addEventListener(type,transition);
    window[lease]={host,icon,root,events,motion,stop:()=>{for(const type of ['keydown','click'])root.removeEventListener(type,record);for(const type of ['transitionrun','transitionend','transitioncancel'])icon.removeEventListener(type,transition);}};
  }
  const prior=window[lease],cs=getComputedStyle(host),glyph=getComputedStyle(icon),path=icon.querySelector('path');
  const canvas=document.createElement('canvas');canvas.width=canvas.height=1;const ctx=canvas.getContext('2d');
  const decode=value=>{if(!CSS.supports('color',value))return null;ctx.clearRect(0,0,1,1);ctx.fillStyle=value;ctx.fillRect(0,0,1,1);return [...ctx.getImageData(0,0,1,1).data];};
  const probe=document.createElement('i');probe.style.cssText='position:fixed;visibility:hidden;pointer-events:none;forced-color-adjust:none';document.body.append(probe);
  const system={};try{for(const role of ['Canvas','ButtonFace','ButtonText','Highlight','HighlightText']){probe.style.color=role;system[role]=decode(getComputedStyle(probe).color);}}finally{probe.remove();}
  const box=node=>{const b=node.getBoundingClientRect();return [b.left,b.top,b.right,b.bottom];};
  const bounds=box(host),textNode=[...host.childNodes].find(n=>n.nodeType===Node.TEXT_NODE&&n.textContent.trim()==='Products');
  if(!textNode||!path)return null;
  const range=document.createRange();range.selectNodeContents(textNode);
  const content=document.getElementById(host.getAttribute('aria-controls')),active=document.activeElement;
  const effects=document.querySelector(effectsSelector)?.getAttribute('aria-pressed')==='true';
  let unobscured=true;for(let el=host;el;el=el.parentElement){const c=getComputedStyle(el);unobscured&&=Number(c.opacity)===1&&c.filter==='none';}
  const [l,t,r,b]=bounds;
  return {same:prior?.host===host&&prior?.icon===icon&&prior?.root===root,events:prior?.events.slice(),motion:prior?.motion.slice(),
    native:[host.tagName,host.getAttribute('type'),host.type,host.dataset.holoNavigationRef,host.disabled,host.tabIndex,host.getAttribute('aria-expanded'),host.dataset.state,host.textContent.trim()],
    root:[root.tagName,root.dataset.orientation],linked:host.getAttribute('aria-controls'),content:content&&[content.id,content.getAttribute('aria-labelledby')===host.id,root.contains(content),[...content.querySelectorAll('a')].map(a=>a.getAttribute('href'))],
    active:active===host?'trigger':active instanceof HTMLAnchorElement?active.getAttribute('href'):active?.tagName,
    focus:active===host&&host.matches(':focus-visible'),hit:host.contains(document.elementFromPoint((l+r)/2,(t+b)/2)),
    variant:document.querySelector(variantSelector)?.value,effects,unobscured,width:innerWidth,height:innerHeight,page:document.documentElement.scrollWidth,dpr:devicePixelRatio,
    forced:matchMedia('(forced-colors: active)').matches,reduced:matchMedia('(prefers-reduced-motion: reduce)').matches,
    bounds,text:box(range),icon:box(icon),palette:decode(cs.getPropertyValue('--hf-border-main').trim()),system,
    fill:decode(cs.backgroundColor),ink:decode(cs.color),glyph:decode(getComputedStyle(path).fill),
    radius:[cs.borderTopLeftRadius,cs.borderTopRightRadius,cs.borderBottomLeftRadius,cs.borderBottomRightRadius],
    outline:[cs.outlineStyle,cs.outlineWidth,cs.outlineOffset,decode(cs.outlineColor)],adjust:cs.forcedColorAdjust,
    chevron:[icon.localName,icon.getAttribute('aria-hidden'),icon.getAttribute('focusable'),glyph.rotate,glyph.transitionProperty,glyph.transitionDuration],
    pending:host.getAnimations().some(a=>a.pending||a.playState==='running')||icon.getAnimations().some(a=>a.pending||a.playState==='running')
  };
}
function holoNavPoints(s){
  const [l,t,r,b]=s.bounds,[tl,tt,tr,tb]=s.text,x=Math.floor((l+r)/2),y=Math.floor((t+b)/2);
  const scan=(coord,make)=>Array.from({length:Math.ceil(coord)-Math.floor(coord)+6},(_,i)=>make(Math.floor(coord)-6+i));
  const focus=[
    {samples:scan(t,n=>[x,n]),quiet:[[x,Math.floor(t)-8],[x,Math.floor(t)-7]]},
    {samples:scan(l,n=>[n,y]),quiet:[[Math.floor(l)-8,y],[Math.floor(l)-7,y]]}
  ];
  const fill=[[Math.floor(l+5),y],[Math.floor(r-5),y]],glyph=[];
  for(let yy=Math.ceil(tt);yy<Math.floor(tb);yy++)for(let xx=Math.ceil(tl);xx<Math.floor(tr);xx++)glyph.push([xx,yy]);
  return {focus,fill,glyph};
}
async function readOriginalPNG(data,width,height,points){
  const image=await createImageBitmap(new Blob([Uint8Array.from(atob(data),c=>c.charCodeAt(0))],{type:'image/png'}));
  try{
    if(image.width!==width||image.height!==height)throw Error('Holo Navigation original PNG dimensions');
    const all=[...points.fill,...points.glyph,...points.focus.flatMap(row=>[...row.samples,...row.quiet])];
    const left=Math.min(...all.map(p=>p[0])),top=Math.min(...all.map(p=>p[1])),w=Math.max(...all.map(p=>p[0]))-left+1,h=Math.max(...all.map(p=>p[1]))-top+1;
    const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;const ctx=canvas.getContext('2d');ctx.drawImage(image,-left,-top);
    const pixels=ctx.getImageData(0,0,w,h).data;
    const at=([x,y])=>[...pixels.slice(((y-top)*w+x-left)*4,((y-top)*w+x-left)*4+4)];
    return {focus:points.focus.map(row=>({samples:row.samples.map(at),quiet:row.quiet.map(at)})),fill:points.fill.map(at),glyph:points.glyph.map(at)};
  }finally{image.close();}
}
export function verifyHoloNavigationPaint(s,p,after,{width,open,forced=false,reduced=false,nativeType}){
  assert.deepEqual(after,s,'same actual Holo native host/state before/after original PNG');
  assert.deepEqual([s.same,s.native,s.root,s.active,s.focus,s.hit,s.variant,s.effects,s.unobscured,s.width,s.dpr,s.forced,s.reduced,s.pending],
    [true,['BUTTON',nativeType??null,nativeType??'submit','BUTTON',false,0,String(open),open?'open':'closed','Products'],['NAV','horizontal'],'trigger',true,true,'primary',false,true,width,1,forced,reduced,false]);
  assert.ok(s.linked,'native aria-controls exists');
  if(open)assert.deepEqual(s.content,[s.linked,true,true,['/products','/featured']],'actual native expanded content id, heading and links');
  else assert.equal(s.content,null,'initial native content closed');
  const [l,t,r,b]=s.bounds,[tl,tt,tr,tb]=s.text,[il,it,ir,ib]=s.icon;
  assert.ok(l>=9&&t>=9&&r<=width-9&&b<=s.height-9&&s.page<=width&&Math.abs(b-t-36)<.2&&r-l>=90,'native 36px square trigger fits actual gallery');
  assert.ok(tl>=l+10&&tt>t+2&&tr<il&&tb<b-2&&ir<r-5&&it>t+2&&ib<b-2,'actual native label and chevron within stock button');
  assert.deepEqual(s.radius,Array(4).fill('0px'));
  assert.deepEqual(s.outline.slice(0,3),['solid','2px','2px'],'independent native 2px keyboard outline and 2px offset');
  assert.deepEqual(s.chevron.slice(0,3),['svg','true','false']);assert.ok(open?s.chevron[3]==='180deg':['none','0deg'].includes(s.chevron[3]));
  assert.equal(s.chevron[5],'0s','effects-off native owned chevron is static');
  assert.ok(near(s.palette,[0,221,255,255],1)&&same(s.glyph,s.ink),'actual fixed Holo role and native icon currentColor');
  assert.ok(p.fill.length===2&&p.focus.length===2&&p.glyph.length>=80,'predetermined original paint evidence');
  assert.ok([ ...p.fill,...p.glyph,...p.focus.flatMap(row=>[...row.samples,...row.quiet])].every(opaque),'original PNG pixels opaque');
  const source=forced?s.system.Highlight:s.palette,ink=forced?s.system.HighlightText:[10,14,20,255];
  assert.ok(same(s.fill,source)&&same(s.outline[3],source)&&same(s.ink,ink)&&opaque(ink),'actual authored fixed pair or independent system native roles');
  if(forced)assert.equal(s.adjust,'none');
  const backing=p.focus[0].quiet[0];
  if(forced)assert.ok(opaque(s.system.Canvas)&&p.focus.every(row=>row.quiet.every(x=>same(x,s.system.Canvas))),'actual forced quiet backing equals independently resolved Canvas');
  const fill=forced?over(source,backing):source;
  assert.ok(p.fill.every(x=>near(x,fill)), 'actual original native trigger cyan or forced source-over fill');
  const edges=p.focus.map(row=>{
    assert.ok([6,7].includes(row.samples.length)&&row.quiet.length===2);
    const expected=forced?over(source,row.quiet[0]):source;
    const match=row.samples.map((pixel,i)=>near(pixel,expected)?i:-1).filter(i=>i>=0);
    assert.equal(match.length,2,'exactly two physical focus pixels on the original native outline');
    assert.equal(match[1]-match[0],1,'native focus pixels contiguous');
    assert.ok(match[0]>=1&&match[1]+2<row.samples.length,'at least two clear physical inward gap pixels');
    const gap=row.samples.slice(match[1]+1,match[1]+3);
    if(forced)assert.ok(gap.every(x=>same(x,s.system.Canvas)),'independent forced Canvas gap');
    const ratio=Math.min(...match.flatMap(i=>[...gap,...row.quiet].map(bg=>contrast(row.samples[i],bg))));
    assert.ok(ratio>=3,'actual independent native outline/backing and gap contrast');
    return ratio;
  });
  const pixels=p.glyph.filter(x=>near(x,ink));
  assert.ok(pixels.length>=8,'actual high-coverage native Products glyph, not only computed ink');
  const glyph=Math.min(...pixels.flatMap(x=>p.fill.map(bg=>contrast(x,bg))));
  assert.ok(glyph>=4.5,'actual native focused/open glyph contrast');
  return {glyph:+glyph.toFixed(3),legible:pixels.length,focus:+Math.min(...edges).toFixed(3),fill:p.fill[0],source};
}
// Failure-only evidence from the existing original PNG and its existing
// before/after native state. The strict physical oracle remains authoritative.
export function rethrowHoloNavigationFocusContrastFailure(error,s,p,after,settings,points,log=console.error){
  if(error instanceof assert.AssertionError&&error.message==='actual independent native outline/backing and gap contrast'&&
     settings.width===1440&&settings.open===false&&!settings.forced&&!settings.reduced&&settings.nativeType===undefined){
    try{
      assert.deepEqual(after,s);
      assert.deepEqual(points.focus,holoNavPoints(s).focus);
      // Reject manufactured diagnostics that do not reproduce the exact
      // original failure from these same already-decoded native pixels.
      assert.throws(()=>verifyHoloNavigationPaint(s,p,after,settings),candidate=>
        candidate instanceof assert.AssertionError&&candidate.message===error.message);
      const rows=p.focus.map((row,index)=>{
        const coords=points.focus[index];
        assert.equal(row.samples.length,coords.samples.length);
        assert.equal(row.quiet.length,coords.quiet.length);
        assert.ok([...row.samples,...row.quiet].every(opaque));
        const samples=coords.samples.map((point,i)=>({point,pixel:row.samples[i]}));
        const quiet=coords.quiet.map((point,i)=>({point,pixel:row.quiet[i]}));
        const matches=row.samples.map((pixel,i)=>near(pixel,s.palette)?i:-1).filter(i=>i>=0);
        const validGap=matches.length===2&&matches[1]-matches[0]===1&&matches[0]>=1&&matches[1]+2<row.samples.length;
        const gapIndices=validGap?[matches[1]+1,matches[1]+2]:[];
        const pairs=validGap?matches.flatMap(i=>[...gapIndices.map(j=>samples[j]),...quiet].map(backing=>
          ({ink:samples[i],backing,contrast:contrast(samples[i].pixel,backing.pixel)}))):[];
        return {scan:index===0?'top':'left',samples,quiet,matches,gapIndices,pairs,
          minimumContrast:pairs.length?Math.min(...pairs.map(pair=>pair.contrast)):null};
      });
      assert.ok(rows.some(row=>row.minimumContrast!==null&&row.minimumContrast<3));
      const native={identity:s.native,root:s.root,linked:s.linked,content:s.content,active:s.active,focus:s.focus,hit:s.hit,
        variant:s.variant,effects:s.effects,width:s.width,height:s.height,dpr:s.dpr,unobscured:s.unobscured,
        bounds:s.bounds,text:s.text,icon:s.icon,palette:s.palette,system:s.system,fill:s.fill,ink:s.ink,glyph:s.glyph,
        radius:s.radius,outline:s.outline,adjust:s.adjust,chevron:s.chevron,pending:s.pending};
      log('Holo Navigation original focus contrast failure: '+JSON.stringify({settings,native,sameNativeState:true,rows}));
    }catch{/* Diagnostic failure cannot replace the original strict paint error. */}
  }
  throw error;
}


/** Failure-only, read-only DOM evidence at the original PNG's outer top cells. */
export function readHoloNavigationAdjacentToggle(selector,toggleSelector,lease,coords){
  const host=document.querySelector(selector),toggle=document.querySelector(toggleSelector);
  const icon=host?.querySelector('[data-holo-navigation-chevron]'),root=host?.closest('nav'),prior=window[lease];
  if(!(host instanceof HTMLButtonElement)||!(toggle instanceof HTMLButtonElement)||!(icon instanceof SVGElement)||!(root instanceof HTMLElement)||
     prior?.host!==host||prior?.icon!==icon||prior?.root!==root||root.previousElementSibling!==toggle||root.parentElement!==toggle.parentElement)return null;
  const parent=root.parentElement;
  const box=node=>{const b=node.getBoundingClientRect();return [b.left,b.top,b.right,b.bottom];};
  const active=document.activeElement;
  const identity=[host.tagName,host.getAttribute('type'),host.type,host.dataset.holoNavigationRef,host.disabled,host.tabIndex,
    host.getAttribute('aria-expanded'),host.dataset.state,host.textContent.trim()];
  const tc=getComputedStyle(toggle),pc=getComputedStyle(parent);
  const classify=el=>el===toggle?'toggle':toggle.contains(el)?'toggle-child':el===host?'trigger':host.contains(el)?'trigger-child':
    el===root?'nav':el===parent?'parent':'other';
  const stack=point=>document.elementsFromPoint(...point).map(el=>classify(el)+':'+el.tagName);
  return {native:{same:true,identity,root:[root.tagName,root.dataset.orientation],linked:host.getAttribute('aria-controls'),bounds:box(host),icon:box(icon),
      focus:active===host&&host.matches(':focus-visible'),events:prior.events.slice(),motion:prior.motion.slice(),
      pending:host.getAnimations().some(a=>a.pending||a.playState==='running')||icon.getAnimations().some(a=>a.pending||a.playState==='running'),
      viewport:[innerWidth,innerHeight,devicePixelRatio],media:[matchMedia('(forced-colors: active)').matches,matchMedia('(prefers-reduced-motion: reduce)').matches]},
    toggle:{identity:[toggle.tagName,toggle.getAttribute('type'),toggle.type,toggle.disabled,toggle.getAttribute('aria-pressed')],
      preceding:true,bounds:box(toggle),border:[tc.borderBottomStyle,tc.borderBottomWidth,tc.borderBottomColor],fill:tc.backgroundColor,color:tc.color,
      outline:[tc.outlineStyle,tc.outlineWidth,tc.outlineOffset,tc.outlineColor],
      paint:[tc.opacity,tc.filter,tc.boxShadow,tc.transform,tc.visibility,tc.display,tc.backgroundImage,tc.pointerEvents]},
    layout:[pc.display,pc.flexDirection,pc.rowGap,pc.columnGap],
    points:coords.map(point=>{const center=point.map(n=>n+.5);return {point,at:point,center,atStack:stack(point),centerStack:stack(center)};})};
}

// Retain both original strict PNG gates and the existing original-PNG report.
// Only the observed isolated first outer top quiet-cell miss warrants a DOM read.
export async function rethrowHoloNavigationAdjacentFocusFailure(error,s,p,after,settings,points,read,log=console.error){
  if(error instanceof assert.AssertionError&&error.message==='actual independent native outline/backing and gap contrast'&&
     settings.width===1440&&settings.open===false&&!settings.forced&&!settings.reduced&&settings.nativeType===undefined){
    try{
      assert.deepEqual(after,s);
      assert.deepEqual(points.focus,holoNavPoints(s).focus);
      assert.throws(()=>verifyHoloNavigationPaint(s,p,after,settings),candidate=>
        candidate instanceof assert.AssertionError&&candidate.message===error.message);
      const failures=[];
      p.focus.forEach((row,index)=>{
        assert.deepEqual([row.samples.length,row.quiet.length],[points.focus[index].samples.length,2]);
        assert.ok([...row.samples,...row.quiet].every(opaque));
        const matches=row.samples.map((pixel,i)=>near(pixel,s.palette)?i:-1).filter(i=>i>=0);
        assert.ok(matches.length===2&&matches[1]-matches[0]===1&&matches[0]>=1&&matches[1]+2<row.samples.length);
        const backing=[...row.samples.slice(matches[1]+1,matches[1]+3).map((pixel,i)=>({kind:'gap',i,pixel})),
          ...row.quiet.map((pixel,i)=>({kind:'quiet',i,pixel}))];
        for(const ink of matches)for(const bg of backing){
          const ratio=contrast(row.samples[ink],bg.pixel);
          if(ratio<3)failures.push({scan:index,kind:bg.kind,i:bg.i,ratio});
        }
      });
      assert.deepEqual(failures.map(({scan,kind,i})=>[scan,kind,i]),[[0,'quiet',0],[0,'quiet',0]]);
      const coords=points.focus[0].quiet;
      const measured=await read(coords);
      assert.deepEqual(measured.native,{same:true,identity:s.native,root:s.root,linked:s.linked,bounds:s.bounds,icon:s.icon,
        focus:s.focus,events:s.events,motion:s.motion,pending:s.pending,viewport:[s.width,s.height,s.dpr],media:[s.forced,s.reduced]});
      const toggle=measured.toggle;
      assert.ok(toggle.preceding===true&&toggle.identity[0]==='BUTTON'&&toggle.identity[1]==='button'&&toggle.identity[2]==='button');
      assert.ok(toggle.bounds.length===4&&toggle.bounds.every(Number.isFinite)&&toggle.bounds[2]>toggle.bounds[0]&&toggle.bounds[3]>toggle.bounds[1]);
      const strings=(value,length)=>Array.isArray(value)&&value.length===length&&value.every(v=>typeof v==='string');
      assert.ok(strings(toggle.border,3)&&typeof toggle.fill==='string'&&typeof toggle.color==='string'&&strings(toggle.outline,4)&&strings(toggle.paint,8));
      assert.ok(strings(measured.layout,4)&&measured.points.length===2);
      for(const [i,row] of measured.points.entries()){
        assert.deepEqual([row.point,row.at,row.center],[coords[i],coords[i],coords[i].map(n=>n+.5)]);
        assert.ok([row.atStack,row.centerStack].every(stack=>Array.isArray(stack)&&stack.length>0&&stack.every(v=>typeof v==='string')));
      }
      log('Holo Navigation adjacent toggle focus failure: '+JSON.stringify({
        quiet:coords.map((point,i)=>({point,pixel:p.focus[0].quiet[i]})),
        minimumContrast:Math.min(...failures.map(failure=>failure.ratio)),measured
      }));
    }catch{/* Additional diagnostic evidence never changes the original error. */}
  }
  rethrowHoloNavigationFocusContrastFailure(error,s,p,after,settings,points,log);
}

export function assertHoloNavActivation(events,key){
  const keyIndex=events.findIndex(e=>JSON.stringify(e)===JSON.stringify(['keydown',key,true,'trigger']));
  assert.ok(keyIndex>=0&&events.slice(keyIndex+1).some(e=>JSON.stringify(e)===JSON.stringify(['click',null,true,'trigger'])),'trusted native Holo key and subsequent activation');
}
export function assertHoloNavEscapeReceipt(events){
  const down=events.findIndex(e=>JSON.stringify(e)===JSON.stringify(['keydown','ArrowDown',true,'trigger']));
  assert.ok(down>=0&&events.slice(down+1).some(e=>JSON.stringify(e)===JSON.stringify(['keydown','Escape',true,'/products'])),'trusted native Holo content entry and subsequent Escape');
}

export function verifyHoloChevronMotion(s,{forced=false,reduced=false,open=true}={}){
  assert.deepEqual([s.same,s.effects,s.forced,s.reduced,s.pending,s.native[6],s.chevron[3]],[true,true,forced,reduced,false,String(open),open?'180deg':'none']);
  if(forced||reduced)assert.equal(s.chevron[4],'none','actual static native generated chevron in preference media');
  else {
    assert.equal(s.chevron[4],'transform, translate, scale, rotate');
    assert.equal(s.chevron[5],'0.2s');
    assert.ok(s.motion.some(e=>e[0]==='transitionend'&&e[1]==='rotate'&&e[2]===true&&Math.abs(e[3]-.2)<.03),'actual trusted finite rotate transition');
  }
}

export async function assertGalleryHoloNavigation({send,evaluate,poll,settle,visit,viewport,setMedia,click}){
  const call=(fn,...args)=>evaluate('('+fn.toString()+')('+args.map(a=>JSON.stringify(a)).join(',')+')');
  const read=(install=false)=>call(readNative,selector,effectsSelector,variantSelector,lease,install);
  const variant=()=>evaluate('document.querySelector('+JSON.stringify(variantSelector)+')?.value');
  const effects=()=>evaluate('document.querySelector('+JSON.stringify(effectsSelector)+')?.getAttribute("aria-pressed")==="true"');
  const setVariant=async(value)=>{await call((selector,value)=>{const field=document.querySelector(selector);if(!(field instanceof HTMLSelectElement)||![...field.options].some(o=>o.value===value))throw Error('actual Holo navigation variant');if(field.value!==value){field.value=value;field.dispatchEvent(new Event('change',{bubbles:true}));}},variantSelector,value);await settle();};
  const setEffects=async(value)=>{if(await effects()!==value){await click(effectsSelector);await poll('actual Holo nav Effects '+value,async()=>await effects()===value);}};
  const setNativeType=async(explicit)=>{
    const nativeType=explicit?'button':null;
    const current=await read();
    if(current?.native[1]!==nativeType)await click(typeToggleSelector);
    await poll('same native Holo trigger explicit type '+String(explicit),async()=>{
      const s=await read();
      return s?.same&&s.native[1]===nativeType&&s.native[2]===(explicit?'button':'submit')&&s.native[6]==='false';
    });
  };
  const move=()=>send('Input.dispatchMouseEvent',{type:'mouseMoved',button:'none',buttons:0,x:0,y:0});
  const view=()=>call(selector=>document.querySelector(selector).scrollIntoView({block:'center',inline:'nearest',behavior:'instant'}),selector);
  const key=async(name,code,n,text)=>{const data={key:name,code,windowsVirtualKeyCode:n,nativeVirtualKeyCode:n};await send('Input.dispatchKeyEvent',{type:'keyDown',...data,...(text?{text,unmodifiedText:text}:{})});await send('Input.dispatchKeyEvent',{type:'keyUp',...data});};
  const enter=async()=>{await move();await view();await call(selector=>{
    const target=document.querySelector(selector),tabs=[...document.querySelectorAll('button:not([disabled]),a[href],input:not([disabled]),select:not([disabled]),[tabindex]')].filter(e=>e.tabIndex>=0&&e.getClientRects().length>0&&!e.closest('[hidden],[inert]'));
    const prior=tabs[tabs.indexOf(target)-1];if(!prior)throw Error('actual Holo navigation native Tab predecessor absent');prior.focus({preventScroll:true});
  },selector);await key('Tab','Tab',9);await poll('trusted Holo native Tab focus',async()=>{const s=await read();return s?.same&&s.focus;});};
  const wait=(open,focused=true)=>poll('actual Holo native open/focus '+open+'/'+focused,async()=>{await settle();const s=await read();return s?.same&&s.native[6]===String(open)&&s.focus===focused&&!s.pending&&(!open||s.content)?s:null;});
  const receipt=[];
  const capture=async settings=>{
    await move();await view();const s=await wait(settings.open);const points=holoNavPoints(s);
    assert.ok([...points.glyph,...points.fill,...points.focus.flatMap(r=>[...r.samples,...r.quiet])].every(([x,y])=>x>=0&&x<s.width&&y>=0&&y<s.height),'Holo original native paint coordinates visible');
    const {data}=await send('Page.captureScreenshot',{format:'png',fromSurface:true,captureBeyondViewport:false});
    const p=await call(readOriginalPNG,data,s.width,s.height,points);
    const after=await read();
    try{receipt.push({...settings,...verifyHoloNavigationPaint(s,p,after,settings)});}
    catch(error){await rethrowHoloNavigationAdjacentFocusFailure(error,s,p,after,settings,points,
      coords=>call(readHoloNavigationAdjacentToggle,selector,typeToggleSelector,lease,coords));}
    return s;
  };
  const escape=async()=>{
    const before=(await read()).events.length;
    await key('ArrowDown','ArrowDown',40);
    await poll('actual native Radix content entry',async()=>{const s=await read();return s?.active==='/products'&&s.content?.[3][0]==='/products'&&s.events.slice(before).some(e=>JSON.stringify(e)===JSON.stringify(['keydown','ArrowDown',true,'trigger']));});
    await key('Escape','Escape',27);
    const closed=await wait(false);
    assertHoloNavEscapeReceipt(closed.events.slice(before));
  };
  let priorVariant,priorEffects;
  try{
    await viewport(1440);await setMedia(false,false);
    await visit('/ui/navigation-menu','!!document.querySelector('+JSON.stringify(selector)+')');
    priorVariant=await variant();priorEffects=await effects();await setVariant('primary');await setEffects(false);
    const initial=await read(true);assert.ok(initial?.same&&initial.native[6]==='false');
    await enter();await capture({width:1440,open:false});
    const beforeEnter=(await read()).events.length;
    await key('Enter','Enter',13,'\r');
    const wide=await capture({width:1440,open:true});
    assertHoloNavActivation(wide.events.slice(beforeEnter),'Enter');
    await escape();
    await setEffects(true);await enter();await key('Enter','Enter',13,'\r');
    const animated=await poll('actual Holo finite chevron rotate',async()=>{const s=await read();return s?.same&&s.effects&&s.native[6]==='true'&&!s.pending&&s.motion.some(e=>e[0]==='transitionend'&&e[1]==='rotate')?s:null;});
    verifyHoloChevronMotion(animated);
    await setMedia(false,true);verifyHoloChevronMotion(await wait(true),{reduced:true});
    await setMedia(true,true);verifyHoloChevronMotion(await wait(true),{forced:true,reduced:true});
    await setEffects(false);await move();
    await poll('actual Holo nav closed after outside Effects',async()=>{const s=await read();return s?.same&&s.native[6]==='false';});
    await setNativeType(true);await viewport(320);await setMedia(false,true);await enter();
    const beforeSpace=(await read()).events.length;
    await key(' ','Space',32,' ');
    const narrow=await capture({width:320,open:true,reduced:true,nativeType:'button'});
    assertHoloNavActivation(narrow.events.slice(beforeSpace),' ');
    await setMedia(true,true);await capture({width:320,open:true,reduced:true,forced:true,nativeType:'button'});
    await escape();
    console.log('PASS: actual Holo NavigationMenu native open glyph, independent keyboard outline, trusted Tab/Enter/Space/ArrowDown/Escape, finite chevron and static preferences '+JSON.stringify(receipt));
  }finally{
    try{
      const s=await read();if(s?.native[6]==='true'){await click(selector);await move();}
      const current=await read();if(current?.same&&current.native[1]==='button')await setNativeType(false);
    }
    finally{
      await call(lease=>{window[lease]?.stop();delete window[lease];},lease);
      await setMedia(false,false);await viewport(1440);
      if(priorVariant!==undefined)await setVariant(priorVariant);
      if(priorEffects!==undefined)await setEffects(priorEffects);
    }
  }
}
