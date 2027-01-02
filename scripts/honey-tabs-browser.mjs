import assert from 'node:assert/strict';
import { outlineWitnesses, outlinePoints, assertOutlinePixels, relativePixelContrast } from './outline-pixel-contract.mjs';

const formSelector='[data-honey-tabs-form]';
const variantSelector='.arise-docs-showcase-controls select:has(option[value="neutral"])';
const effectsSelector='.arise-docs-showcase-controls button[aria-label="Effects"]';
const tabSelector=id=>formSelector+' [data-honey-tab="'+id+'"]';
const ids=['a','disabled','b'];
const near=(a,b)=>a.length===3&&b.length===3&&a.every((n,i)=>Math.abs(n-b[i])<=2);
const over=(paint,back)=>paint.slice(0,3).map((n,i)=>Math.round(n*paint[3]/255+back[i]*(1-paint[3]/255)));

function readHoneyTabs(install=false){
 const form=document.querySelector('[data-honey-tabs-form]'),list=form?.querySelector('[data-honey-tabs-list]');
 const tabs=['a','disabled','b'].map(id=>form?.querySelector('[data-honey-tab="'+id+'"]'));
 if(!form||!list||tabs.some(t=>!t))return null;
 if(install){
  if(window.__ariseHoneyTabsWitness)throw Error('native Honey Tabs lease may not be replaced inside this route');
  const events=[],tabOrigins=[],lease={form,list,tabs,events,tabOrigins,predecessor:null};
  const key=e=>{
   if(['Tab','ArrowRight','ArrowLeft',' ','Home','End'].includes(e.key))events.push([e.key,e.isTrusted,e.target?.dataset?.honeyTab??null]);
   if(e.key==='Tab'){
    const t=e.target,element=t instanceof HTMLElement;
    tabOrigins.push({same:t===lease.predecessor,trusted:e.isTrusted,connected:element&&t.isConnected,
     outside:element&&!form.contains(t),notTablist:element&&!t.closest('[role="tablist"]'),
     tag:element?t.tagName:null,role:element?t.getAttribute('role'):null,tabIndex:element?t.tabIndex:null});
   }
  };
  document.addEventListener('keydown',key,true);
  window.__ariseHoneyTabsWitness=Object.assign(lease,{cleanup:()=>document.removeEventListener('keydown',key,true)});
 }
 const held=window.__ariseHoneyTabsWitness;
 const rect=el=>{const r=el.getBoundingClientRect();return {left:r.left,top:r.top,width:r.width,height:r.height};};
 const c=document.createElement('canvas');c.width=c.height=1;const ctx=c.getContext('2d');
 const rgba=paint=>{if(!CSS.supports('color',paint))throw Error('invalid Honey paint '+paint);ctx.clearRect(0,0,1,1);ctx.fillStyle=paint;ctx.fillRect(0,0,1,1);return [...ctx.getImageData(0,0,1,1).data];};
 const system={};const probe=document.createElement('span');probe.style.cssText='position:absolute;visibility:hidden;pointer-events:none;forced-color-adjust:none';
 document.body.append(probe);
 try{for(const name of ['Highlight','CanvasText']){probe.style.color=name;system[name]=rgba(getComputedStyle(probe).color);}}finally{probe.remove();}
 const group=getComputedStyle(list);
 const items=tabs.map((tab,index)=>{
  const s=getComputedStyle(tab),p=getComputedStyle(tab,'::before'),box=rect(tab);
  const range=document.createRange();range.selectNodeContents(tab);const tr=range.getBoundingClientRect();
  const panel=document.getElementById(tab.getAttribute('aria-controls')??'');
  const active=tab===document.activeElement,visible=tab.matches(':focus-visible'),selected=tab.getAttribute('aria-selected')==='true';
  const fill=rgba(s.backgroundColor),base=rgba(group.backgroundColor);
  const role=name=>rgba(s.getPropertyValue('--hc-tabs-'+name).trim());
  return {id:tab.dataset.honeyTab,tag:tab.tagName,type:tab.type,role:tab.getAttribute('role'),ref:tab.dataset.honeyNativeRef,
   registered:tab.hasAttribute('data-radix-collection-item'),same:held?.tabs[index]===tab&&tab.isConnected,
   nearest:tab.closest('[role="tablist"]')===list,form:tab.form===form,alias:[tab.getAttribute('uiType'),tab.getAttribute('visualType')],
   markerLeaked:tab.hasAttribute('__ariseHoneyTabStockTrigger'),disabled:tab.disabled,selected,active,visible,hover:tab.matches(':hover'),tabIndex:tab.tabIndex,
   panel:panel?{role:panel.getAttribute('role'),linked:panel.getAttribute('aria-labelledby')===tab.id,visible:!panel.hidden&&panel.getClientRects().length>0,ref:panel.dataset.honeyNativeRef??null,text:panel.textContent.trim()}:null,
   box,text:{left:tr.left,top:tr.top,right:tr.right,bottom:tr.bottom},fill,base,ink:rgba(s.color),frame:rgba(p.backgroundColor),
   roles:{inactive:role('inactive-ink'),hover:role('hover-ink'),selected:role('selected-ink'),
    inactiveFocus:role('inactive-focus'),activeFocus:role('active-focus'),marker:role('selected-frame')},
   stroke:parseFloat(s.getPropertyValue('--_cyber-render-width')),rest:parseFloat(s.getPropertyValue('--cyber-border-width')),
   focusWidth:parseFloat(s.getPropertyValue('--cyber-focus-width')),cuts:['tl','tr','br','bl'].map(x=>parseFloat(s.getPropertyValue('--cyber-cut-'+x))),
   clip:s.clipPath,ring:p.clipPath,pointer:p.pointerEvents,content:p.content,outline:s.outlineStyle,
   pending:tab.getAnimations({subtree:true}).some(a=>a.pending||a.playState==='running'),
   hit:tab.contains(document.elementFromPoint(box.left+box.width/2,box.top+box.height/2))};
 });
 return {width:innerWidth,height:innerHeight,dpr:devicePixelRatio,forced:matchMedia('(forced-colors: active)').matches,
  reduced:matchMedia('(prefers-reduced-motion: reduce)').matches,variant:document.querySelector('.arise-docs-showcase-controls select:has(option[value="neutral"])')?.value,
  effects:document.querySelector('.arise-docs-showcase-controls button[aria-label="Effects"]')?.getAttribute('aria-pressed'),
  same:held?.form===form&&held?.list===list&&form.isConnected&&list.isConnected,
  list:{role:list.getAttribute('role'),tag:list.tagName,ref:list.dataset.honeyNativeRef,orientation:list.getAttribute('aria-orientation'),
   cuts:['tl','tr','br','bl'].map(x=>parseFloat(group.getPropertyValue('--cyber-cut-'+x))),width:parseFloat(group.getPropertyValue('--cyber-border-width')),box:rect(list)},
  submitted:form.dataset.honeySubmitted??null,reset:form.dataset.honeyReset??null,formData:[...new FormData(form).entries()],
  events:held?.events.slice()??[],tabOrigins:held?.tabOrigins.slice()??[],system,tabs:items};
}

export function prepareHoneyTabPredecessor(selector){
 const form=document.querySelector(selector),held=window.__ariseHoneyTabsWitness;
 if(!form||held?.form!==form||!form.isConnected)throw Error('original native Honey form missing before sequential entry');
 const stops=[...document.querySelectorAll('button:not([disabled]),a[href],input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]')]
  .filter(e=>e instanceof HTMLElement&&e.tabIndex===0&&e.isConnected&&e.getClientRects().length>0&&!e.closest('[hidden],[inert]'));
 const preceding=stops.filter(e=>!form.contains(e)&&!e.contains(form)&&
  !!(e.compareDocumentPosition(form)&Node.DOCUMENT_POSITION_FOLLOWING));
 const previous=preceding.at(-1);
 // A Radix roving list is not a valid setup origin: focusing it can itself
 // focus the selected tab before the trusted Tab. The actual immediate
 // preceding ordinary native stop must be outside every tablist.
 if(!previous||previous.closest('[role="tablist"]'))throw Error('actual outside Honey native predecessor missing');
 previous.focus({preventScroll:true});
 if(document.activeElement!==previous||!previous.isConnected)throw Error('actual outside predecessor did not retain preparatory focus');
 held.predecessor=previous;
 return {sameForm:held.form===form,connected:previous.isConnected,outside:!form.contains(previous)&&!previous.contains(form),
  notTablist:!previous.closest('[role="tablist"]'),active:document.activeElement===previous,
  precedes:!!(previous.compareDocumentPosition(form)&Node.DOCUMENT_POSITION_FOLLOWING),tag:previous.tagName,
  role:previous.getAttribute('role'),tabIndex:previous.tabIndex,precedingCount:preceding.length};
}

export function assertHoneyHeldAcrossMode(s){
 assert.ok(s?.same&&s.tabs?.length===3,'same held actual Honey form and list must survive mode/viewport changes');
 assert.deepEqual(s.tabs.map(t=>[t.id,t.same]),[['a',true],['disabled',true],['b',true]],'same held native Honey tabs across mode/viewport changes');
}

export function assertHoneyTabEntry(preparation,before,after){
 assert.deepEqual(['sameForm','connected','outside','notTablist','active','precedes'].map(k=>preparation[k]),Array(6).fill(true),
  'actual connected outside native predecessor must retain setup focus');
 assert.equal(preparation.tabIndex,0,'ordinary sequential native predecessor');
 assert(Number.isInteger(preparation.precedingCount)&&preparation.precedingCount>0,'actual preceding native tab order');
 assert.deepEqual(after.events.slice(before.events.length),[['Tab',true,null]],'exactly one actual trusted native Tab from outside Honey');
 assert.deepEqual(after.tabOrigins.slice(before.tabOrigins.length),[{same:true,trusted:true,connected:true,outside:true,notTablist:true,
  tag:preparation.tag,role:preparation.role,tabIndex:preparation.tabIndex}],'trusted Tab event target must be the held native predecessor');
}

export function assertHoneyTabsState(s,expected){
 const label=JSON.stringify(expected);
 assert.ok(s?.same&&s.tabs?.length===3,label+' actual original native form/list/trigger identity');
 assert.deepEqual([s.width,s.height,s.dpr,s.variant,s.effects,s.forced,s.reduced],[expected.width,900,1,expected.variant,expected.effects?'true':'false',!!expected.forced,!!expected.reduced],label);
 assert.deepEqual([s.list.tag,s.list.role,s.list.ref,s.list.orientation,s.list.cuts,s.list.width],['DIV','tablist','DIV','horizontal',[10,0,10,0],1],label+' original list geometry');
 assert.deepEqual([s.submitted,s.reset,s.formData],[null,null,[]],label+' native tab buttons must not submit/reset the real form');
 const weak=['primary','secondary','accent','neutral','inverse','destructive'].includes(expected.variant);
 for(const [i,t] of s.tabs.entries()){
  const id=ids[i],active=id===expected.selected,focused=id===expected.focus,stroke=focused?3:active&&(weak||expected.forced)?1:0;
  assert.deepEqual([t.id,t.tag,t.type,t.role,t.ref,t.same,t.nearest,t.form,t.registered,t.disabled,t.selected,t.visible,t.markerLeaked],
   [id,'BUTTON','button','tab','BUTTON',true,true,true,true,i===1,active,focused,false],label+' native host '+id);
  assert.deepEqual(t.alias,i===2?['button','button']:['default','default'],label+' native type/visual aliases '+id);
  assert.equal(t.active,focused||(!expected.focus&&active),label+' actual native pointer/keyboard active element '+id);
  assert.deepEqual(t.cuts,[5,0,5,0]);assert.equal(t.focusWidth,3);assert.equal(t.stroke,stroke,label+' independent state contour '+id);
  assert.equal(t.rest,active&&(weak||expected.forced)?1:0,label+' selected frame width '+id);
  assert.match(t.clip,/^polygon\(/);assert.match(t.ring,/^polygon\(evenodd,/);assert.equal(t.pointer,'none');assert.equal(t.content,'""');
  assert(!t.pending,label+' native settled paint '+id);
  assert(t.box.width>=46&&t.box.height>=26&&t.box.left>=0&&t.box.top>=0&&t.box.left+t.box.width<=s.width&&t.box.top+t.box.height<=s.height,label+' visible native geometry '+id);
  if(i!==1){
   assert(t.hit,label+' actual hit target '+id);
   if(!expected.forced){
    const palette={default:[[30,41,59,255],[100,116,139,255],[255,255,255,255]],
      neutral:[[30,41,59,255],[30,41,59,255],[255,255,255,255]],
      primary:[[6,182,212,255],[6,182,212,255],[0,0,0,255]]}[expected.variant];
    assert(palette,label+' expected mounted stock palette');
    assert.deepEqual(t.base,palette[0],label+' original Honey list fill');
    if(active)assert.deepEqual(t.fill,palette[1],label+' original Honey selected fill');
    assert.deepEqual(t.roles.selected,palette[2],label+' actual paired selected role');
    assert.deepEqual(t.ink,active?t.roles.selected:t.hover?t.roles.hover:t.roles.inactive,label+' native actual role '+id);
    if(stroke)assert.deepEqual(t.frame,focused?(active?t.roles.activeFocus:t.roles.inactiveFocus):t.roles.marker,label+' native focus/selected role '+id);
   }else if(stroke)assert.deepEqual(t.frame,focused?s.system.Highlight:s.system.CanvasText,label+' actual system focus/selected role '+id);
  }
  assert(t.panel&&t.panel.role==='tabpanel'&&t.panel.linked,label+' linked native tabpanel '+id);
  if(active){assert.deepEqual(t.panel,{role:'tabpanel',linked:true,visible:true,ref:'DIV',text:id==='a'?'Content 1':'Content 3'},label+' selected native panel');}
  else assert.equal(t.panel.visible,false,label+' inactive panel must remain hidden');
 }
 assert.equal(s.tabs.filter(t=>t.tabIndex===0&&!t.disabled).length,1,label+' real roving native tab stop');
 assert.equal(s.tabs.find(t=>t.id===expected.selected)?.panel?.linked,true);
 if(expected.hover)assert(s.tabs.find(t=>t.id===expected.hover)?.hover,label+' trusted actual hover');
}

export function honeyTabsPoints(s){
 const groups={};
 for(const t of s.tabs.filter(t=>!t.disabled)){
  const b=t.box,l=b.left,r=l+b.width,y=b.top+b.height/2,top=b.top;
  // Choose fixed interior and list backing cells outside the text and
  // contour. The full text rectangle provides the actual glyph samples.
  groups[t.id+'fill']=[[Math.floor(l+8),Math.floor(y)]];
  groups[t.id+'peer']=[[Math.floor((l+r)/2),Math.floor(top-2)]];
  groups[t.id+'glyph']=[];
  for(let yy=Math.ceil(t.text.top);yy<Math.floor(t.text.bottom);yy++)
   for(let xx=Math.ceil(t.text.left);xx<Math.floor(t.text.right);xx++)groups[t.id+'glyph'].push([xx,yy]);
  if(!t.stroke)groups[t.id+'quiet']=[
   [Math.floor((l+r)/2),Math.floor(top+2)],[Math.floor(r-2),Math.floor(y)],
   [Math.floor((l+r)/2),Math.floor(top+b.height-2)],[Math.floor(l+2),Math.floor(y)],
  ];
  if(t.stroke){
   const probes=outlineWitnesses(b,[5,0,5,0],t.stroke);
   for(const [i,p] of probes.entries())groups[t.id+'edge'+i]=outlinePoints(p);
  }
 }
 assert(Object.values(groups).every(points=>points.length&&points.every(([x,y])=>x>=0&&y>=0&&x<s.width&&y<s.height)),'actual original Honey tab PNG points must be on screen');
 return groups;
}

export function verifyHoneyTabsPaint(s,pixels,after,expected){
 assertHoneyTabsState(s,expected);assertHoneyTabsState(after,expected);
 assert.deepEqual(after,s,'same native host, box, state, roles and settled original Honey PNG');
 const result={};
 for(const t of s.tabs.filter(t=>!t.disabled)){
  const fill=pixels[t.id+'fill'][0],peer=pixels[t.id+'peer'][0],expectedFill=over(t.fill,peer);
  assert(near(fill,expectedFill),'actual native tab face '+t.id);
  assert(near(peer,t.base.slice(0,3))&&t.base[3]===255,'actual adjacent list surface '+t.id);
  const ink=over(t.ink,fill),glyphs=pixels[t.id+'glyph'].filter(p=>near(p,ink));
  assert(glyphs.length>=3&&glyphs.every(p=>relativePixelContrast(p,fill)>=4.5),'actual qualified native label pixels '+t.id);
  const glyph=Math.min(...glyphs.map(p=>relativePixelContrast(p,fill)));
  if(!t.stroke){
   assert(pixels[t.id+'quiet'].every(p=>near(p,fill)),'unfocused zero-frame native tab has leaked paint '+t.id);
   if(t.selected)assert(relativePixelContrast(fill,peer)>=3,'actual independent selected face '+t.id);
   result[t.id]={glyph:+glyph.toFixed(3),frame:0};continue;
  }
  // All mounted frame cases use matched opaque tab/list backing. This
  // verifies native AA coverage against the measured same-color backing,
  // including both cut diagonals and joins, rather than searching for a
  // convenient colored cell or comparing to an assumed gallery color.
  assert(near(fill,peer),'actual matched stock frame backing '+t.id);
  const role=over(t.frame,fill),span=role.map((n,i)=>n-fill[i]),denom=span.reduce((a,n)=>a+n*n,0);
  assert(denom>0,'actual independent frame must have paint '+t.id);
  const coverage=p=>{
   const f=Math.max(0,Math.min(1,span.reduce((a,n,i)=>a+n*(p[i]-fill[i]),0)/denom));
   const model=span.map((n,i)=>Math.round(fill[i]+n*f));
   assert(near(p,model),'original PNG has unrelated frame paint '+t.id+' '+JSON.stringify({p,model}));
   return Math.round(255*f);
  };
  const probes=outlineWitnesses(t.box,[5,0,5,0],t.stroke);
  const entries=probes.map((probe,i)=>({probe,colors:pixels[t.id+'edge'+i]}));
  const deltas=entries.map(({probe,colors})=>probe.thickness?colors.reduce((sum,p)=>sum+coverage(p),0):Math.max(...colors.map(coverage)));
  assertOutlinePixels(probes,deltas,'actual Honey continuous '+t.id+' '+t.stroke+'px');
  const edgeNames=['straight edge 0','straight edge 1','diagonal edge 2','straight edge 3','straight edge 4','diagonal edge 5'];
  const edges=edgeNames.map(name=>{
   const colors=entries.filter(x=>x.probe.label===name&&!x.probe.thickness).flatMap(x=>x.colors);
   assert(colors.length>=3,'actual independent contour edge '+name);
   return Math.max(...colors.map(p=>relativePixelContrast(p,fill)));
  });
  assert(edges.every(n=>n>=3),'actual Honey perimeter edge contrast '+t.id+' '+JSON.stringify(edges));
  result[t.id]={glyph:+glyph.toFixed(3),frame:t.stroke,edge:+Math.min(...edges).toFixed(3)};
 }
 return result;
}

async function pixelGroups(png,width,height,groups){
 const image=await createImageBitmap(new Blob([Uint8Array.from(atob(png),c=>c.charCodeAt(0))],{type:'image/png'}));
 try{if(image.width!==width||image.height!==height)throw Error('actual Honey Tabs original PNG dimensions');
  const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;const ctx=canvas.getContext('2d');ctx.drawImage(image,0,0);const data=ctx.getImageData(0,0,width,height).data;
  return Object.fromEntries(Object.entries(groups).map(([name,points])=>[name,points.map(([x,y])=>[...data.slice(4*(width*y+x),4*(width*y+x)+3)])]));
 }finally{image.close();}
}

export async function assertGalleryHoneyTabs({send,evaluate,poll,settle,visit,viewport,setMedia,click}){
 const call=(fn,...args)=>evaluate('('+fn.toString()+')('+args.map(a=>JSON.stringify(a)).join(',')+')'),read=install=>call(readHoneyTabs,!!install);
 const key=async(name,code,vk,modifiers=0)=>{const data={key:name,code,windowsVirtualKeyCode:vk,nativeVirtualKeyCode:vk,modifiers};
  await send('Input.dispatchKeyEvent',{type:'keyDown',...data});await send('Input.dispatchKeyEvent',{type:'keyUp',...data});};
 const choose=async v=>{await call((sel,v)=>{const field=document.querySelector(sel);if(!(field instanceof HTMLSelectElement)||![...field.options].some(o=>o.value===v))throw Error('missing Honey palette '+v);if(field.value!==v){field.value=v;field.dispatchEvent(new Event('change',{bubbles:true}));}},variantSelector,v);await settle();};
 const effects=async on=>{if(await call(sel=>document.querySelector(sel)?.getAttribute('aria-pressed'),effectsSelector)!==(on?'true':'false'))await click(effectsSelector);await settle();};
 const show=async()=>{await call(sel=>document.querySelector(sel)?.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'}),formSelector);await settle();};
 const move=async(sel,hover)=>{const p=await call((sel,hover)=>{const el=document.querySelector(sel),r=el?.getBoundingClientRect();if(!r)throw Error('native Honey move target');return hover?[Math.floor(r.left+r.width/2),Math.floor(r.top+r.height/2)]:[Math.max(0,Math.floor(r.left-8)),Math.max(0,Math.floor(r.top-8))];},sel,hover);await send('Input.dispatchMouseEvent',{type:'mouseMoved',x:p[0],y:p[1]});await settle();};
 const native=expected=>poll('actual settled Honey Tabs '+JSON.stringify(expected),async()=>{
  await settle();const s=await read(false);if(!s?.same||s.tabs.some(t=>t.pending)||(expected.focus&&!s.tabs.some(t=>t.id===expected.focus&&t.visible)))return null;
  assertHoneyTabsState(s,expected);return s;
 });
 const receipts=[];
 const capture=async expected=>{
  const s=await native(expected),groups=honeyTabsPoints(s),{data}=await send('Page.captureScreenshot',{format:'png',fromSurface:true,captureBeyondViewport:false});
  assert(data,'actual Honey Tabs original PNG');const p=await call(pixelGroups,data,s.width,s.height,groups);
  receipts.push({...expected,...verifyHoneyTabsPaint(s,p,await read(false),expected)});return s;
 };
 const enter=async (expected,before)=>{
  const preparation=await call(prepareHoneyTabPredecessor,formSelector);
  await key('Tab','Tab',9);const focused=await native({...expected,focus:expected.selected});
  assertHoneyTabEntry(preparation,before,focused);
  return focused;
 };
 let failed=false;
 try{
  await viewport(1440);await setMedia(false,false);
  await visit('/ui/tabs','document.querySelectorAll("main [data-showcase-family]").length===21 && document.querySelectorAll("main [data-showcase-family] [role=tab]").length===63 && !!document.querySelector('+JSON.stringify(formSelector)+')');
  await poll('settled actual native Honey Tabs',async()=>{const s=await read(false);return s?.tabs.every(t=>!t.pending)?s:null;});
  assertHoneyHeldAcrossMode(await read(true));
  // Preserve the single native lease even when the same gallery resizes.
  // All palette, Effects and preference changes stay in the same document.
  for(const width of [1440,320]){
   await viewport(width);await settle();assertHoneyHeldAcrossMode(await read(false));
   const modes=width===1440?[{variant:'default',effects:false,hover:'b'},{variant:'neutral',effects:true}]:
     [{variant:'primary',effects:true,reduced:true},{variant:'default',effects:false,forced:true,reduced:true}];
   for(const mode of modes){
    assertHoneyHeldAcrossMode(await read(false));
    await setMedia(!!mode.forced,!!mode.reduced);await effects(mode.effects);await choose(mode.variant);await show();
    assertHoneyHeldAcrossMode(await read(false));
    // Establish pointer modality from a genuinely outside native stop,
    // never by scripting focus onto the tab under test.
    await call(prepareHoneyTabPredecessor,formSelector);
    await click(tabSelector('a'));await move(mode.hover?tabSelector(mode.hover):formSelector,!!mode.hover);
    assertHoneyHeldAcrossMode(await read(false));
    const base={width,...mode,selected:'a'};
    const rest=await capture(base);
    if(mode.hover){await move(formSelector,false);continue;}
    const focused=await enter(base,rest);
    if(width===320&&!mode.forced)await capture({...base,focus:'a'});
    await key('ArrowRight','ArrowRight',39);
    const moved=mode.forced||width===1440?await capture({...base,focus:'b'}):await native({...base,focus:'b'});
    assert.deepEqual(moved.events.slice(focused.events.length),[['ArrowRight',true,'a']],'actual trusted native ArrowRight skips disabled without selecting');
    await key(' ','Space',32);const chosen=await native({...base,selected:'b',focus:'b'});
    assert.deepEqual(chosen.events.slice(moved.events.length),[[' ',true,'b']],'actual trusted native Space selects second tab');
    await key('ArrowLeft','ArrowLeft',37);const back=await native({...base,selected:'b',focus:'a'});
    assert.deepEqual(back.events.slice(chosen.events.length),[['ArrowLeft',true,'b']],'actual trusted native ArrowLeft skips disabled without selecting');
    await key(' ','Space',32);const restored=await native({...base,selected:'a',focus:'a'});
    assert.deepEqual(restored.events.slice(back.events.length),[[' ',true,'a']],'actual native Space restores first panel');
   }
  }
  console.log('PASS: actual Honey Tabs original cut frame, qualified label/hover, independent selected and focused native pixels and manual disabled-skip/form at 1440/320 '+JSON.stringify(receipts));
 }catch(error){failed=true;throw error;}finally{
  let failure;for(const cleanup of [()=>call(()=>{window.__ariseHoneyTabsWitness?.cleanup();delete window.__ariseHoneyTabsWitness;}),()=>setMedia(false,false),()=>viewport(1440)])try{await cleanup();}catch(e){failure??=e;}
  if(failure){if(!failed)throw failure;try{console.error('Honey Tabs cleanup after primary error: '+String(failure));}catch{}}
 }
}
