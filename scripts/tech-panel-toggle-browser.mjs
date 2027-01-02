import assert from 'node:assert/strict';
import { relativePixelContrast } from './outline-pixel-contract.mjs';

const family='[data-showcase-family="tech-panel"]';
const standalone=family+' button[aria-label="Bold"]';
const group=family+' [role="group"][aria-label="Text formatting"]';
const first=group+' button[aria-label="Bold"]';
const last=group+' button[aria-label="Underline"]';
const lease='__ariseTechToggleNative';
const valid=color=>Array.isArray(color)&&color.length===4&&color.every(n=>Number.isInteger(n)&&n>=0&&n<=255);
const same=(a,b)=>valid(a)&&valid(b)&&a.every((x,i)=>x===b[i]);
const near=(a,b,limit=3)=>valid(a)&&valid(b)&&a[3]===255&&b[3]===255&&a.slice(0,3).every((v,i)=>Math.abs(v-b[i])<=limit);
const contrast=(a,b)=>relativePixelContrast(a.slice(0,3),b.slice(0,3));
const composite=(a,b)=>[...b.slice(0,3).map((n,i)=>Math.round((a[i]*a[3]+n*(255-a[3]))/255)),255];
function readNative(selector,groupSelector,install) {
  const host=document.querySelector(selector),owner=groupSelector&&document.querySelector(groupSelector);
  const icon=host?.querySelector('svg');
  if(!(host instanceof HTMLButtonElement)||!icon)return null;
  if(install){
    window.__ariseTechToggleNative?.stop();
    const events=[],target=owner||host;
    const record=event=>{if(event.target instanceof HTMLButtonElement)events.push([event.type,event.key??null,event.isTrusted,event.target.getAttribute('aria-label')]);};
    target.addEventListener('keydown',record);target.addEventListener('click',record);
    window.__ariseTechToggleNative={host,icon,owner,events,stop:()=>{target.removeEventListener('keydown',record);target.removeEventListener('click',record);}};
  }
  const prior=window.__ariseTechToggleNative;
  const box=node=>{const b=node.getBoundingClientRect();return [b.left,b.top,b.right,b.bottom];};
  const bounds=box(host),style=getComputedStyle(host),iconStyle=getComputedStyle(icon);
  const c=document.createElement('canvas');c.width=c.height=1;
  const ctx=c.getContext('2d');
  const decode=color=>{
    if(!CSS.supports('color',color))return null;
    ctx.clearRect(0,0,1,1);ctx.fillStyle=color;ctx.fillRect(0,0,1,1);
    return [...ctx.getImageData(0,0,1,1).data];
  };
  const token=name=>decode(style.getPropertyValue(name).trim());
  const probe=document.createElement('i');
  probe.style.cssText='position:fixed;visibility:hidden;pointer-events:none;forced-color-adjust:none';
  document.body.append(probe);
  const system={};try{
    for(const role of ['Canvas','ButtonFace','ButtonText','Highlight','HighlightText']){
      probe.style.color=role;system[role]=decode(getComputedStyle(probe).color);
    }
  }finally{probe.remove();}
  const x=(bounds[0]+bounds[2])/2,y=(bounds[1]+bounds[3])/2;
  return {
    same:prior?.host===host&&prior?.icon===icon&&prior?.owner===owner,events:prior?.events.slice(),
    native:[host.tagName,host.type,host.dataset.techToggleRef,host.disabled,host.getAttribute('aria-pressed'),host.dataset.state],
    accessible:[host.getAttribute('aria-label'),icon.localName,icon.getAttribute('aria-hidden')],
    group:owner&&[owner.getAttribute('role'),...owner.querySelectorAll('button')].map((node,i)=>i?node.getAttribute('aria-pressed'):node),
    focus:document.activeElement===host&&host.matches(':focus-visible'),hit:host.contains(document.elementFromPoint(x,y)),
    media:[matchMedia('(forced-colors: active)').matches,matchMedia('(prefers-reduced-motion: reduce)').matches],
    viewport:[innerWidth,innerHeight],page:document.documentElement.scrollWidth,dpr:devicePixelRatio,
    bounds,icon:box(icon),edge:['Top','Right','Bottom','Left'].map(side=>[style['border'+side+'Width'],style['border'+side+'Style'],decode(style['border'+side+'Color'])]),
    radius:[style.borderTopLeftRadius,style.borderTopRightRadius,style.borderBottomLeftRadius,style.borderBottomRightRadius],
    outline:[style.outlineStyle,style.outlineWidth,style.outlineOffset,decode(style.outlineColor)],fill:decode(style.backgroundColor),
    ink:decode(style.color),iconInk:decode(iconStyle.stroke),adjust:style.forcedColorAdjust,opacity:style.opacity,transition:style.transitionProperty,
    pending:host.getAnimations().some(a=>a.pending||a.playState==='running'),
    palette:[token('--tp-accent'),token('--df-accent-foreground'),token('--df-ring')],system,
  };
}
function nativeProbes(s) {
  const [l,t,r,b]=s.bounds,[il,it,ir,ib]=s.icon;
  const x=Math.floor((l+r)/2),y=Math.floor((t+b)/2),f=Math.floor,c=Math.ceil;
  const edge=[
    {samples:[-1,0,1].map(n=>[x,f(t)+n]),quiet:[x,f(t)-7]},
    {samples:[-2,-1,0].map(n=>[c(r)+n,y]),quiet:[c(r)+6,y]},
    {samples:[-2,-1,0].map(n=>[x,c(b)+n]),quiet:[x,c(b)+6]},
    {samples:[-1,0,1].map(n=>[f(l)+n,y]),quiet:[f(l)-7,y]},
  ];
  const focus=Array.from({length:5},(_,i)=>[x,f(t)-5+i]);
  const quiet=[x,f(t)-7],fill=[f(l)+5,y];
  const glyph=[];
  for(let yy=Math.ceil(it);yy<Math.floor(ib);yy++)for(let xx=Math.ceil(il);xx<Math.floor(ir);xx++)glyph.push([xx,yy]);
  return {edge,focus,quiet,fill,glyph};
}
async function readPixels(data,viewport,probes) {
  const image=await createImageBitmap(new Blob([Uint8Array.from(atob(data),ch=>ch.charCodeAt(0))],{type:'image/png'}));
  try {
    if(image.width!==viewport[0]||image.height!==viewport[1])throw Error('Tech Toggle screenshot viewport mismatch');
    const canvas=document.createElement('canvas');canvas.width=image.width;canvas.height=image.height;
    const ctx=canvas.getContext('2d');ctx.drawImage(image,0,0);
    const pixel=([x,y])=>[...ctx.getImageData(x,y,1,1).data];
    return {edge:probes.edge.map(({samples,quiet})=>({samples:samples.map(pixel),quiet:pixel(quiet)})),
      focus:probes.focus.map(pixel),quiet:pixel(probes.quiet),fill:pixel(probes.fill),glyph:probes.glyph.map(pixel)};
  } finally{ image.close(); }
}
export function verifyTechTogglePaint(s,p,after,{width,forced=false,reduced=false,label,grouped=false}) {
  assert.deepEqual(after,s,label+' same native host and paint before/after original PNG');
  assert.deepEqual([s.same,s.focus,s.hit,s.dpr,s.viewport[0],s.native,s.accessible,s.media],
    [true,true,true,1,width,['BUTTON','button','BUTTON',false,'true','on'],[label,'svg','true'],[forced,reduced]]);
  assert.ok(s.events.some(e=>JSON.stringify(e)===JSON.stringify(['keydown',' ',true,label]))&&s.events.some(e=>JSON.stringify(e)===JSON.stringify(['click',null,true,label])),label+' trusted native key and click receipts');
  assert.equal(s.pending,false,label+' settled native transition');
  assert.equal(s.opacity,'1');
  if(grouped)assert.deepEqual(s.group,['group','true','false','true'],label+' native multiple group toggles independent values');
  else assert.equal(s.group,null);
  const [l,t,r,b]=s.bounds,[il,it,ir,ib]=s.icon;
  assert.ok(l>=7&&t>=7&&r<=width-7&&b<=s.viewport[1]-7&&s.page<=width&&Math.abs(b-t-40)<.1&&r-l>=38,label+' visible native 40px square track');
  assert.ok(il>l+7&&it>t+5&&ir<r-7&&ib<b-5,label+' glyph contained in actual original button');
  assert.deepEqual(s.radius,Array(4).fill('0px'));
  assert.ok(s.edge.length===4&&s.edge.every(([w,style,color])=>w==='1px'&&style==='solid'&&valid(color)&&color[3]===255&&same(color,s.edge[0][2])),label+' actual square four-edge geometry');
  assert.deepEqual(s.outline.slice(0,3),['solid','2px','2px']);
  if(reduced||forced)assert.equal(s.transition,'none');
  assert.ok(valid(s.fill)&&valid(s.ink)&&same(s.iconInk,s.ink),label+' actual icon currentColor follows native paint');
  assert.ok(p.edge.length===4&&p.edge.every(e=>e.samples.length===3)&&p.focus.length===5&&p.glyph.length>=50&&valid(p.quiet)&&valid(p.fill),label+' original unmodified physical probes');
  assert.ok([p.quiet,p.fill,...p.focus,...p.glyph,...p.edge.flatMap(e=>[e.quiet,...e.samples])].every(color=>valid(color)&&color[3]===255),label+' opaque final raster pixels');
  if(forced) {
    assert.equal(s.adjust,'none',label+' native system-role paint');
    assert.ok(same(s.edge[0][2],s.system.ButtonText)&&same(s.outline[3],s.system.Highlight)&&same(s.fill,s.system.Highlight)&&same(s.ink,s.system.HighlightText),label+' independently resolved native forced roles');
    assert.ok(same(p.quiet,s.system.Canvas),label+' actual Canvas backing is independently resolved');
    assert.ok(near(p.fill,composite(s.system.Highlight,p.quiet)),label+' actual forced Highlight source-over measured Canvas');
  } else {
    assert.ok(same(s.edge[0][2],s.palette[2])&&same(s.outline[3],s.palette[2])&&same(s.fill,s.palette[0])&&same(s.ink,s.palette[1])&&s.ink[3]===255&&s.fill[3]===255,label+' authored actual stock roles');
    assert.ok(near(p.fill,s.fill),label+' actual opaque stock pressed fill');
  }
  const edges=p.edge.map(edge=>{
    const painted=edge.samples.filter(color=>near(color,s.edge[0][2]));
    assert.equal(painted.length,1,label+' exact one-pixel physical edge '+JSON.stringify(edge));
    const ratio=contrast(painted[0],edge.quiet);assert.ok(ratio>=3,label+' actual perimeter contrast '+ratio);
    return ratio;
  });
  const expectedFocus=forced?composite(s.outline[3],p.quiet):s.outline[3];
  const paintedFocus=p.focus.map((color,index)=>near(color,expectedFocus)?index:-1).filter(i=>i>=0);
  assert.equal(paintedFocus.length,2,label+' exactly two physical native outline pixels '+JSON.stringify(p.focus));
  assert.equal(paintedFocus[1]-paintedFocus[0],1,label+' contiguous two-pixel outline');
  for(let i=0;i<p.focus.length;i++)if(!paintedFocus.includes(i))assert.ok(near(p.focus[i],p.quiet,2),label+' physical outline gap is clear');
  const focusContrast=Math.min(...paintedFocus.map(i=>contrast(p.focus[i],p.quiet)));
  assert.ok(focusContrast>=3,label+' measured native focus contrast '+focusContrast);
  const solidGlyph=p.glyph.filter(color=>near(color,s.ink));
  assert.ok(solidGlyph.length>=5,label+' actual native SVG glyph contains at least five solid ink pixels');
  const glyphContrast=Math.min(...solidGlyph.map(color=>contrast(color,p.fill)));
  assert.ok(glyphContrast>=4.5,label+' actual native pressed glyph contrast '+glyphContrast);
  return {edge:+Math.min(...edges).toFixed(3),focus:+focusContrast.toFixed(3),glyph:+glyphContrast.toFixed(3),legible:solidGlyph.length};
}

// Radix 1.1.11 initially exposes the group root as the Tab entry and
// prefers an active item before the remembered current item. Never focus
// the group itself via script or treat a child's current tabindex as entry.
export function nativeEntryPredecessor(tabs,host,owner=null) {
  assertEntry(host,owner);
  const entry=owner||host,index=tabs.indexOf(entry);
  if(index<=0)throw Error('Tech Toggle native entry predecessor absent');
  return tabs[index-1];
  function assertEntry(target,groupRoot) {
    if(!target||groupRoot===target)throw Error('Tech Toggle native target absent');
  }
}

function setVariant(value,type) {
  const select=(label,next)=>{
    const field=[...document.querySelectorAll('.arise-docs-showcase-controls label')].find(node=>node.textContent.trim()===label)?.control;
    if(!(field instanceof HTMLSelectElement)||![...field.options].some(o=>o.value===next))throw Error('Tech Toggle actual '+label+' missing');
    if(field.value!==next){field.value=next;field.dispatchEvent(new Event('change',{bubbles:true}));}
  };
  select('Variant',value);select('Type',type);
}
export async function assertGalleryTechPanelToggle(api) {
  const call=(fn,...args)=>api.evaluate('('+fn.toString()+')('+args.map(x=>JSON.stringify(x)).join(',')+')');
  const key=async(name,code,n,text)=>{
    const data={key:name,code,windowsVirtualKeyCode:n,nativeVirtualKeyCode:n};
    await api.send('Input.dispatchKeyEvent',{type:'keyDown',...data,...(text?{text,unmodifiedText:text}:{})});
    await api.send('Input.dispatchKeyEvent',{type:'keyUp',...data});
  };
  const move=()=>api.send('Input.dispatchMouseEvent',{type:'mouseMoved',button:'none',buttons:0,x:0,y:0});
  const read=(selector,groupSelector=null,install=false)=>call(readNative,selector,groupSelector,install);
  const scroll=selector=>api.evaluate('document.querySelector('+JSON.stringify(selector)+').scrollIntoView({block:"center",inline:"center",behavior:"instant"})');
  const focus=async(selector,groupSelector=null)=>{
    await scroll(selector);
    await api.evaluate('('+((selector,groupSelector,predecessor)=>{
      const target=document.querySelector(selector),owner=groupSelector&&document.querySelector(groupSelector);
      if(groupSelector&&!owner)throw Error('Tech Toggle native group absent');
      const tabs=[...document.querySelectorAll('button:not([disabled]),a[href],input:not([disabled]),select:not([disabled]),[tabindex]')].filter(e=>e.tabIndex>=0&&e.getClientRects().length&&!e.closest('[hidden],[inert]'));
      predecessor(tabs,target,owner).focus({preventScroll:true});
    }).toString()+')('+JSON.stringify(selector)+','+JSON.stringify(groupSelector)+','+nativeEntryPredecessor.toString()+')');
    await key('Tab','Tab',9);
    await api.poll('trusted Tech Toggle first native focus',()=>api.evaluate('document.activeElement===document.querySelector('+JSON.stringify(selector)+')&&document.activeElement.matches(":focus-visible")'));
  };
  const choose=async(variant,type)=>{await call(setVariant,variant,type);await api.settle();};
  const ready=(selector,groupSelector,settings)=>api.poll('settled actual Tech Toggle '+JSON.stringify(settings),async()=>{
    await api.settle();const state=await read(selector,groupSelector);
    return state?.same&&state.focus&&state.hit&&!state.pending&&state.native[4]==='true'&&state.viewport[0]===settings.width&&state.media[0]===!!settings.forced&&state.media[1]===!!settings.reduced?state:null;
  });
  const result=[];
  const capture=async(selector,groupSelector,settings)=>{
    await move();await scroll(selector);
    const s=await ready(selector,groupSelector,settings);
    const probes=nativeProbes(s);
    assert.ok([...probes.focus,probes.quiet,probes.fill,...probes.glyph,...probes.edge.flatMap(e=>[e.quiet,...e.samples])].every(([x,y])=>x>=0&&y>=0&&x<s.viewport[0]&&y<s.viewport[1]),'Tech Toggle physical probes are visible');
    const {data}=await api.send('Page.captureScreenshot',{format:'png',fromSurface:true,captureBeyondViewport:false});
    result.push({...settings,...verifyTechTogglePaint(s,await call(readPixels,data,s.viewport,probes),await read(selector,groupSelector),settings)});
  };
  try {
    await api.viewport(1440);await api.setMedia(false,false);
    await api.visit('/ui/toggle','!!document.querySelector('+JSON.stringify(standalone)+')');
    await choose('default','default');await move();await focus(standalone);
    assert.equal((await read(standalone,null,true)).native[4],'false');
    await key(' ','Space',32,' ');
    await capture(standalone,null,{width:1440,label:'Bold'});
    await api.viewport(320);await api.setMedia(false,true);await choose('primary','outline');await focus(standalone);
    await capture(standalone,null,{width:320,label:'Bold',reduced:true});
    await api.setMedia(true,true);await capture(standalone,null,{width:320,label:'Bold',reduced:true,forced:true});
    await key('Enter','Enter',13,'\r');
    await api.poll('Tech Toggle native trusted Enter toggles off',async()=>{const s=await read(standalone);return s?.same&&s.focus&&s.native[4]==='false'&&s.native[5]==='off'&&s.events.some(e=>JSON.stringify(e)===JSON.stringify(['keydown','Enter',true,'Bold']));});
    await api.viewport(1440);await api.setMedia(false,false);
    await api.visit('/ui/toggle-group','!!document.querySelector('+JSON.stringify(first)+')');
    await choose('primary','outline');await focus(first,group);
    assert.deepEqual((await read(first,group,true)).group,['group','true','false','false']);
    await key('ArrowRight','ArrowRight',39);
    await api.poll('Tech Toggle native roving focus second item',()=>api.evaluate('document.activeElement===document.querySelector('+JSON.stringify(group+' button[aria-label="Italic"]')+')'));
    await key('ArrowRight','ArrowRight',39);
    await api.poll('Tech Toggle native roving focus last item',()=>api.evaluate('document.activeElement===document.querySelector('+JSON.stringify(last)+')'));
    const roved=await read(last,group);
    assert.deepEqual(roved.group,['group','true','false','false']);
    assert.ok(roved.events.some(e=>JSON.stringify(e)===JSON.stringify(['keydown','ArrowRight',true,'Bold']))&&roved.events.some(e=>JSON.stringify(e)===JSON.stringify(['keydown','ArrowRight',true,'Italic'])),'actual trusted native group roving key receipts');
    assert.deepEqual((await read(last,group,true)).group,['group','true','false','false']);
    await key(' ','Space',32,' ');
    await capture(last,group,{width:1440,label:'Underline',grouped:true});
    await api.viewport(320);await api.setMedia(false,true);await choose('default','default');
    // The native group entry prioritizes the first active item (Bold)
    // over the remembered last tab stop. Reenter by trusted Tab, then use
    // trusted native arrows again without changing either selected value.
    await focus(first,group);
    await key('ArrowRight','ArrowRight',39);
    await api.poll('Tech Toggle narrow trusted roving second item',()=>api.evaluate('document.activeElement===document.querySelector('+JSON.stringify(group+' button[aria-label="Italic"]')+')'));
    await key('ArrowRight','ArrowRight',39);
    await api.poll('Tech Toggle narrow trusted roving last item',()=>api.evaluate('document.activeElement===document.querySelector('+JSON.stringify(last)+')'));
    await capture(last,group,{width:320,label:'Underline',grouped:true,reduced:true});
    await api.setMedia(true,true);
    await capture(last,group,{width:320,label:'Underline',grouped:true,reduced:true,forced:true});
    await key('Enter','Enter',13,'\r');
    await api.poll('Tech Toggle Group native trusted Enter toggles only last value',async()=>{const s=await read(last,group);return s?.same&&s.focus&&s.native[4]==='false'&&s.events.some(e=>JSON.stringify(e)===JSON.stringify(['keydown','Enter',true,'Underline']))&&JSON.stringify(s.group)===JSON.stringify(['group','true','false','false']);});
    console.log('PASS: actual Tech Panel Toggle and grouped toggle native keyboard, pressed glyph, physical perimeter/focus, reduced/forced 1440/320 '+JSON.stringify(result));
  } finally {
    await api.evaluate('window.'+lease+'?.stop();delete window.'+lease);
    await api.setMedia(false,false);await api.viewport(1440);await move();
  }
}
