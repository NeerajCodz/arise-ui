import assert from 'node:assert/strict';
import { relativePixelContrast } from './outline-pixel-contract.mjs';

const family='main [data-showcase-family="border"] [data-showcase-preview]';
const preceding='main [data-showcase-family="angular-corner"] [data-showcase-preview] [role="menubar"] > button[role="menuitem"]';
const choiceIds=['unchecked','checked','mixed','locked','radio-a','radio-b'];
const initial=[false,true,'mixed',true,true,false];

function native(family,preceding,ids){
  const root=document.querySelector(family+' [role="menubar"]'),prior=[...document.querySelectorAll(preceding)].at(-1);
  const trigger=[...root?.querySelectorAll(':scope > [role="menuitem"]')??[]].find(el=>el.textContent.trim()==='File');
  if(!root||!prior||!trigger)return null;
  const menu=trigger.getAttribute('aria-controls')&&document.getElementById(trigger.getAttribute('aria-controls'));
  const rows=ids.map(id=>menu?.querySelector('[data-border-choice="'+id+'"]')??null);
  return {root,prior,trigger,menu,rows};
}
function read(dom){
  if(!dom)return null;
  const box=el=>{const r=el.getBoundingClientRect();return [r.left,r.top,r.right,r.bottom];};
  const canvas=document.createElement('canvas').getContext('2d');
  const rgba=color=>{canvas.clearRect(0,0,1,1);canvas.fillStyle=color;canvas.fillRect(0,0,1,1);return [...canvas.getImageData(0,0,1,1).data];};
  const observation=window.__borderChoiceObservation;
  const system=document.createElement('span');system.style.cssText='position:fixed;width:0;height:0;forced-color-adjust:none;color:Highlight';
  document.body.append(system);const highlight=getComputedStyle(system).color;system.remove();
  const actual=document.activeElement;
  const active=actual?.dataset.borderChoice??(actual===dom.trigger?'trigger':actual===dom.prior?'prior':actual?.textContent?.trim()??null);
  const rows=dom.rows.every(Boolean)?dom.rows.map(row=>{
    const slot=row.querySelector(':scope > [data-border-menu-indicator-slot]'),indicator=slot?.querySelector(':scope > [data-border-menu-indicator]');
    const glyphs=[...indicator?.querySelectorAll(':scope > svg')??[]].map(svg=>{
      const css=getComputedStyle(svg),kind=svg.hasAttribute('data-border-menu-check')?'check':svg.hasAttribute('data-border-menu-mixed')?'mixed':svg.hasAttribute('data-border-menu-radio')?'radio':'unexpected';
      return {kind,shown:css.display!=='none'&&svg.getClientRects().length>0,box:box(svg),ink:rgba(kind==='radio'?css.fill:css.stroke),
        hidden:svg.getAttribute('aria-hidden'),focusable:svg.getAttribute('focusable'),pointer:css.pointerEvents};
    });
    const css=getComputedStyle(row),sb=slot?box(slot):null,sx=sb&&(sb[0]+sb[2])/2,sy=sb&&(sb[1]+sb[3])/2;
    return {id:row.dataset.borderChoice,tag:row.tagName,role:row.getAttribute('role'),checked:row.getAttribute('aria-checked'),state:row.dataset.state,
      disabled:row.getAttribute('aria-disabled')==='true',registered:row.hasAttribute('data-radix-collection-item'),ref:row.dataset.borderChoiceRef,
      active:actual===row,box:box(row),slot:sb,slotHidden:slot?.getAttribute('aria-hidden')??null,slotPointer:slot?getComputedStyle(slot).pointerEvents:null,
      indicator:indicator?{tag:indicator.tagName,state:indicator.dataset.state,role:indicator.getAttribute('role'),registered:indicator.hasAttribute('data-radix-collection-item'),tabindex:indicator.getAttribute('tabindex')}:null,
      glyphs,nested:row.querySelectorAll('[role="menuitem"],[role="menuitemcheckbox"],[role="menuitemradio"],[data-radix-collection-item]').length,
      hit:!!sb&&row.contains(document.elementFromPoint(sx,sy)),ink:rgba(css.color),background:rgba(css.backgroundColor),
      outline:[css.outlineStyle,css.outlineWidth,css.outlineOffset,css.outlineColor],focusInk:rgba(css.outlineColor),
      animations:row.getAnimations({subtree:true}).filter(a=>a.pending||a.playState==='running').length};
  }):[];
  const menu=dom.menu,root=dom.root,menuItems=menu?[...menu.querySelectorAll('[role="menuitem"],[role="menuitemcheckbox"],[role="menuitemradio"]')]:[];
  return {active,hasFocus:document.hasFocus(),trigger:[dom.trigger.tagName,dom.trigger.getAttribute('role'),dom.trigger.id,dom.trigger.getAttribute('aria-controls'),dom.trigger.getAttribute('aria-expanded')],
    root:[root.tagName,root.getAttribute('role')],menu:menu?{tag:menu.tagName,role:menu.getAttribute('role'),id:menu.id,label:menu.getAttribute('aria-labelledby'),box:box(menu),shape:[getComputedStyle(menu).clipPath,getComputedStyle(menu).borderRadius],
      items:menuItems.map(el=>el.dataset.borderChoice??el.textContent.trim()),collection:menu.querySelectorAll('[data-radix-collection-item]').length}:null,
    rows,same:!!observation&&observation.root===root&&observation.trigger===dom.trigger&&observation.menu===menu&&dom.rows.every((r,i)=>r===observation.rows?.[i]),
    pinnedConnected:observation?.menu?.isConnected??false,
    events:observation?.events??[],width:innerWidth,height:innerHeight,dpr:devicePixelRatio,forced:matchMedia('(forced-colors: active)').matches,reduced:matchMedia('(prefers-reduced-motion: reduce)').matches,
    highlight,highlightInk:rgba(highlight),ordinaryFocus:rgba(getComputedStyle(root).getPropertyValue('--color-accent-foreground').trim())};
}
function start(dom){
  if(!dom)return false;
  window.__borderChoiceObservation?.stop();
  const events=[],types=['keydown','pointerdown','click'];
  const record=e=>{
    const row=e.target.closest?.('[data-border-choice]'),action=e.target.closest?.('[role="menuitem"]');
    const controlled=dom.trigger.getAttribute('aria-controls');
    const menuEntry=e.type==='keydown'&&e.key==='ArrowDown'&&!!controlled&&
      e.target===document.getElementById(controlled)&&e.target.getAttribute('role')==='menu';
    const target=row?.dataset.borderChoice??(e.target===dom.prior?'prior':e.target===dom.trigger?'trigger':menuEntry?'menu-entry':action?.textContent.trim());
    if(target)events.push([e.type,target,e.key??null,e.isTrusted,row?e.target===row:null]);
  };
  for(const type of types)document.addEventListener(type,record,true);
  window.__borderChoiceObservation={root:dom.root,trigger:dom.trigger,menu:null,rows:[],events,stop(){for(const type of types)document.removeEventListener(type,record,true);}};
  dom.prior.focus();return document.activeElement===dom.prior&&document.hasFocus();
}
function pin(dom){
  const o=window.__borderChoiceObservation;
  if(!o||!dom?.menu||!dom.rows.every(Boolean)||o.root!==dom.root||o.trigger!==dom.trigger)return false;
  o.menu=dom.menu;o.rows=dom.rows;return true;
}
const valid=p=>Array.isArray(p)&&p.length===4&&p.every(x=>Number.isInteger(x)&&x>=0&&x<=255);
const source=(role,peer)=>role.slice(0,3).map((x,i)=>Math.round((x*role[3]+peer[i]*(255-role[3]))/255));
const near=(p,rgb)=>p.slice(0,3).every((x,i)=>Math.abs(x-rgb[i])<=3);
function roleCells(role,peer,pixels,positions,minimum){
  assert.ok(valid(role)&&role[3]>0&&valid(peer)&&peer[3]===255&&pixels.length===positions.length&&pixels.every(p=>valid(p)&&p[3]===255));
  const ink=source(role,peer),vec=ink.map((x,i)=>x-peer[i]),den=vec.reduce((n,v)=>n+v*v,0);
  if(den===0)return [];
  return pixels.flatMap((p,i)=>{
    const d=p.slice(0,3).map((x,k)=>x-peer[k]),fraction=d.reduce((n,x,k)=>n+x*vec[k],0)/den;
    const residual=Math.max(...d.map((x,k)=>Math.abs(x-fraction*vec[k])));
    return fraction>=minimum&&fraction<=1.05&&residual<=4&&relativePixelContrast(p.slice(0,3),peer.slice(0,3))>=3?[positions[i]]:[];
  });
}
export function assertBorderChoicePaint({before,after,focusPeer,focusStrip,marks}){
  assert.deepEqual(after,before,'same actual native focus, choice state, geometry and roles through original capture');
  assert.ok(before.same&&before.hasFocus&&before.dpr===1,'native original menu host and DPR-one focus');
  const focus=before.rows.find(row=>row.id===before.active&&row.active);assert.ok(focus,'actual focused native choice');
  assert.deepEqual(focus.outline.slice(0,3),['solid','2px','-2px']);
  if(before.forced){assert.equal(focus.outline[3],before.highlight);assert.deepEqual(focus.focusInk,before.highlightInk);}
  else assert.deepEqual(focus.focusInk,before.ordinaryFocus);
  assert.ok(valid(focusPeer)&&focusPeer[3]===255&&focusStrip.length===5&&focusStrip.every(p=>valid(p)&&p[3]===255)&&valid(focus.focusInk)&&focus.focusInk[3]>0);
  const expected=source(focus.focusInk,focusPeer);
  // Index zero lies outside the actual row and may be the previous item.
  // Only legal interior depths define the exact two-pixel native outline.
  assert.deepEqual(focusStrip.slice(1).map((p,i)=>near(p,expected)?i+1:-1).filter(i=>i>=0),[1,2],
    'exact native inset outline cells '+JSON.stringify({role:focus.focusInk,focusPeer,focusStrip}));
  for(const p of focusStrip.slice(3))assert.deepEqual(p,focusPeer,'quiet interior below native focus');
  const ratios=focusStrip.slice(1,3).map(p=>relativePixelContrast(p.slice(0,3),focusPeer.slice(0,3)));
  assert.ok(ratios.every(x=>x>=3),'native focus physical contrast');
  assert.deepEqual(marks.map(m=>m.id),['unchecked','checked','mixed','radio-a','radio-b'],'all original available choice loci');
  const counts={};
  for(const m of marks){
    const row=before.rows.find(r=>r.id===m.id);assert.ok(row);
    const shown=row.glyphs.filter(g=>g.shown);
    const kind=row.state==='unchecked'?'none':row.role==='menuitemradio'?'radio':row.state==='indeterminate'?'mixed':'check';
    assert.equal(m.kind,kind);assert.equal(shown.length,kind==='none'?0:1);
    const role=kind==='none'?row.ink:shown[0].ink;
    if(kind==='none'){
      assert.equal(row.indicator,null,'actual unchecked native indicator absent');
      const leaked=roleCells(role,m.peer,m.pixels,m.positions,.85);
      assert.equal(leaked.length,0,'actual unchecked locus lacks a foreground marker');
      if(row.active)for(const pixel of m.pixels)assert.deepEqual(pixel,m.peer,'focused unchecked actual fill remains quiet');
      counts[m.id]=0;continue;
    }
    assert.equal(shown[0].kind,kind);assert.deepEqual(role,row.ink,'native glyph uses current native choice ink');
    assert.ok(relativePixelContrast(source(role,m.peer),m.peer.slice(0,3))>=3,'actual marker role qualifies against measured backing');
    const cells=roleCells(role,m.peer,m.pixels,m.positions,.55);
    assert.ok(cells.length>=4,'actual '+kind+' has four physical role-bearing cells '+JSON.stringify({id:m.id,role,peer:m.peer,cells}));
    const span=k=>Math.max(...cells.map(p=>p[k]))-Math.min(...cells.map(p=>p[k]))+1;
    if(kind==='mixed')assert.ok(span(0)>=6&&span(1)<=3,'mixed glyph is a horizontal mark, not a check');
    if(kind==='check')assert.ok(span(0)>=4&&span(1)>=4,'checked glyph has real diagonal extent');
    if(kind==='radio')assert.ok(span(0)>=3&&span(1)>=3,'radio glyph is a real filled dot');
    counts[m.id]=cells.length;
  }
  return {focus:Math.min(...ratios),counts};
}
async function pixels(data,width,height,positions){
  const bmp=await createImageBitmap(new Blob([Uint8Array.from(atob(data),c=>c.charCodeAt(0))],{type:'image/png'}));
  try{
    if(bmp.width!==width||bmp.height!==height)throw Error('Wrong original Border Menubar viewport');
    const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
    const ctx=canvas.getContext('2d');ctx.drawImage(bmp,0,0);return positions.map(([x,y])=>[...ctx.getImageData(x,y,1,1).data]);
  }finally{bmp.close();}
}
const evidence=s=>({same:s.same,hasFocus:s.hasFocus,active:s.active,dpr:s.dpr,width:s.width,height:s.height,forced:s.forced,reduced:s.reduced,highlight:s.highlight,highlightInk:s.highlightInk,
  ordinaryFocus:s.ordinaryFocus,root:s.root,trigger:s.trigger,menu:s.menu,rows:s.rows});

/** Read-only failure boundary; do not focus, open, retry, or capture anything. */
export function readBorderOpeningBoundary(family){
  const observation=window.__borderChoiceObservation,root=document.querySelector(family+' [role="menubar"]');
  const trigger=[...root?.querySelectorAll(':scope > [role="menuitem"]')??[]].find(el=>el.textContent.trim()==='File');
  const active=document.activeElement;
  const describe=node=>{
    if(!node)return null;
    const b=node.getBoundingClientRect();
    return {tag:node.tagName,id:node.id||null,role:node.getAttribute('role'),state:node.getAttribute('data-state'),
      expanded:node.getAttribute('aria-expanded'),controls:node.getAttribute('aria-controls'),labelledBy:node.getAttribute('aria-labelledby'),
      tabindex:node.getAttribute('tabindex'),connected:node.isConnected,focused:node===active,
      choice:node.getAttribute('data-border-choice'),checked:node.getAttribute('aria-checked'),disabled:node.getAttribute('aria-disabled'),
      registered:node.hasAttribute('data-radix-collection-item'),text:node.textContent?.trim().slice(0,100)??null,
      box:[b.left,b.top,b.right,b.bottom]};
  };
  const controlledId=trigger?.getAttribute('aria-controls'),controlled=controlledId?document.getElementById(controlledId):null;
  const candidates=[...document.querySelectorAll('[role="menu"]')];
  const menus=candidates.slice(0,8).map(menu=>{
    const choices=[...menu.querySelectorAll('[data-border-choice]')];
    const items=[...menu.querySelectorAll('[role="menuitem"],[role="menuitemcheckbox"],[role="menuitemradio"]')];
    return {node:describe(menu),controlled:menu===controlled,choiceCount:choices.length,roleItemCount:items.length,
      collection:menu.querySelectorAll('[data-radix-collection-item]').length,
      choiceRows:choices.slice(0,16).map(describe),roleItems:items.slice(0,16).map(describe)};
  });
  return {root:{current:describe(root),original:describe(observation?.root),same:!!root&&observation?.root===root},
    trigger:{current:describe(trigger),original:describe(observation?.trigger),same:!!trigger&&observation?.trigger===trigger},
    active:describe(active),hasFocus:document.hasFocus(),controlled:describe(controlled),activeControlled:!!controlled&&active===controlled,menuCount:candidates.length,menus,
    eventCount:observation?.events?.length??0,events:observation?.events?.slice(-32)??[],
    viewport:[innerWidth,innerHeight,devicePixelRatio],media:[matchMedia('(forced-colors: active)').matches,matchMedia('(prefers-reduced-motion: reduce)').matches]};
}

const openingEvents=[['keydown','prior','Tab',true,null],['keydown','trigger','Enter',true,null]];
const openingItems=['New','Open','Save',...choiceIds];
const openingState=value=>value==='mixed'?'indeterminate':value?'checked':'unchecked';

// The existing held snapshots must identify the actually opened File menu,
// not a closed trigger, nested popup, unrelated action or already-ready New.
function candidateBorderMenuEntry(s,{width,mode,tabbed}){
  try{
    assert.ok((width===1440&&mode==='ordinary')||(width===320&&['reduced','forced'].includes(mode)));
    assert.deepEqual([tabbed.width,tabbed.dpr,tabbed.forced,tabbed.reduced,tabbed.hasFocus,tabbed.active,tabbed.same,tabbed.pinnedConnected],
      [width,1,mode==='forced',mode==='reduced',true,'trigger',false,false]);
    assert.deepEqual(tabbed.root,['DIV','menubar']);assert.ok(tabbed.trigger[2]);
    assert.deepEqual(tabbed.trigger,['BUTTON','menuitem',tabbed.trigger[2],null,'false']);
    assert.equal(tabbed.menu,null);assert.deepEqual(tabbed.rows,[]);assert.deepEqual(tabbed.events,openingEvents.slice(0,1));
    assert.deepEqual([s.width,s.height,s.dpr,s.forced,s.reduced,s.hasFocus,s.same,s.pinnedConnected],
      [width,tabbed.height,1,mode==='forced',mode==='reduced',true,false,false]);
    assert.deepEqual(s.root,tabbed.root);assert.ok(s.trigger[3]);
    assert.deepEqual(s.trigger,['BUTTON','menuitem',tabbed.trigger[2],s.trigger[3],'true']);
    assert.ok(typeof s.active==='string'&&!['trigger',...openingItems].includes(s.active));
    assert.deepEqual([s.menu.tag,s.menu.role,s.menu.id,s.menu.label,s.menu.shape,s.menu.items,s.menu.collection],
      ['DIV','menu',s.trigger[3],s.trigger[2],['none','0px'],openingItems,9]);
    assert.equal(s.rows.length,6);
    for(const [i,r] of s.rows.entries())assert.deepEqual([r.id,r.tag,r.role,r.checked,r.state,r.disabled,r.registered,r.ref,r.active,r.nested],
      [choiceIds[i],'DIV',i<4?'menuitemcheckbox':'menuitemradio',String(initial[i]),openingState(initial[i]),i===3,true,'DIV',false,0]);
    assert.deepEqual(s.events,openingEvents);
    return true;
  }catch{return false;}
}
export function canEnterBorderNativeMenu(s,context,boundary){
  if(!candidateBorderMenuEntry(s,context))return false;
  try{
    assert.equal(boundary.hasFocus,true);assert.equal(boundary.activeControlled,true);
    assert.deepEqual(boundary.viewport,[s.width,s.height,s.dpr]);assert.deepEqual(boundary.media,[s.forced,s.reduced]);
    assert.equal(boundary.eventCount,2);assert.deepEqual(boundary.events,openingEvents);
    assert.equal(boundary.root.same,true);assert.deepEqual(boundary.root.current,boundary.root.original);
    assert.deepEqual([boundary.root.current.tag,boundary.root.current.role,boundary.root.current.connected],['DIV','menubar',true]);
    assert.equal(boundary.trigger.same,true);assert.deepEqual(boundary.trigger.current,boundary.trigger.original);
    const trigger=boundary.trigger.current;
    assert.deepEqual([trigger.tag,trigger.role,trigger.id,trigger.controls,trigger.state,trigger.expanded,trigger.connected,trigger.focused,trigger.registered,trigger.text],
      ['BUTTON','menuitem',s.trigger[2],s.trigger[3],'open','true',true,false,true,'File']);
    const active=boundary.active;assert.deepEqual(active,boundary.controlled);
    assert.deepEqual([active.tag,active.role,active.id,active.labelledBy,active.state,active.tabindex,active.connected,active.focused,active.text,active.box],
      ['DIV','menu',s.menu.id,s.trigger[2],'open','-1',true,true,s.active,s.menu.box]);
    assert.equal(boundary.menuCount,1);assert.equal(boundary.menus.length,1);
    const menu=boundary.menus[0];assert.equal(menu.controlled,true);assert.deepEqual(menu.node,active);
    assert.deepEqual([menu.choiceCount,menu.roleItemCount,menu.collection,menu.roleItems.length,menu.choiceRows.length],[6,9,9,9,6]);
    for(const [i,row] of menu.roleItems.entries()){
      const choice=i>=3,expectedRole=choice?(i-3<4?'menuitemcheckbox':'menuitemradio'):'menuitem';
      assert.deepEqual([row.tag,row.role,row.connected,row.focused,row.tabindex,row.registered],
        ['DIV',expectedRole,true,false,'-1',true]);
      if(!choice)assert.deepEqual([row.text,row.choice,row.disabled,row.checked],[openingItems[i],null,null,null]);
      else{
        const native=s.rows[i-3];
        assert.deepEqual([row.choice,row.checked,row.state,row.disabled,row.box],
          [native.id,native.checked,native.state,native.disabled?'true':null,native.box]);
        assert.deepEqual(row,menu.choiceRows[i-3]);
      }
    }
    return true;
  }catch{return false;}
}

// Keep the original poll, label, predicate, timing and original error. The
// existing reads are retained locally. A single bounded passive native
// entry check inside the unchanged poll may send one real ArrowDown only
// when Radix has focused the connected controlled menu container. The
// original first-ordinary failure diagnostic remains available.
export async function waitForBorderNativeOpening(wait,{width,mode,tabbed},readBoundary,log=console.error,enter){
  const label='actual keyboard opens real Border menu and choices mount';
  const predicate=s=>s.active==='New'&&s.menu?.role==='menu'&&s.rows.length===6;
  let last=null,examined=false,entryAttempted=false,entryCompleted=false;
  const context={width,mode,tabbed};
  // Even if keyDown focused New, a failed keyUp is not a completed native
  // dispatch. Stay on the identical original deadline and fail closed.
  const ready=s=>(!entryAttempted||entryCompleted)&&predicate(s);
  try{return await wait(label,ready,async s=>{
    last=s;
    if(!enter||examined||!s||predicate(s)||!candidateBorderMenuEntry(s,context))return;
    examined=true;
    try{
      const boundary=await readBoundary();
      if(canEnterBorderNativeMenu(s,context,boundary)){
        entryAttempted=true;await enter();entryCompleted=true;
      }
    }catch{/* A failed entry attempt cannot extend or replace the original strict readiness wait. */}
  });}
  catch(error){
    if(error instanceof Error&&error.message==='Timed out: Border native Menubar '+label&&width===1440&&mode==='ordinary'&&tabbed?.active==='trigger'){
      try{
        if(!last||!ready(last)){
          const boundary=await readBoundary();
          log('Border Menubar native opening timeout: '+JSON.stringify({width,mode,tabbed,last,boundary}));
        }
      }catch{/* Failure-only diagnostics cannot replace the original timeout. */}
    }
    throw error;
  }
}

export async function assertBorderNativeMenubar({send,evaluate,poll,settle,viewport,setMedia,visit,tab}){
  const call=(fn,...args)=>evaluate('('+fn.toString()+')('+args.map(x=>JSON.stringify(x)).join(',')+')');
  const live=(fn)=>evaluate('('+fn.toString()+')(('+native.toString()+')('+[family,preceding,choiceIds].map(x=>JSON.stringify(x)).join(',')+'))');
  const state=()=>live(read);
  const wait=(label,pred,observe)=>poll('Border native Menubar '+label,async()=>{const s=await state();await observe?.(s);return s&&pred(s)?s:null;});
  const press=async name=>{
    const [key,code,number]=({Enter:['Enter','Enter',13],ArrowDown:['ArrowDown','ArrowDown',40],Space:[' ','Space',32],Escape:['Escape','Escape',27]})[name];
    const payload={key,code,windowsVirtualKeyCode:number,nativeVirtualKeyCode:number};
    await send('Input.dispatchKeyEvent',{type:'keyDown',...payload,...(name==='Space'?{text:' ',unmodifiedText:' '}: {})});
    await send('Input.dispatchKeyEvent',{type:'keyUp',...payload});
  };
  const checkedState=v=>v==='mixed'?'indeterminate':v?'checked':'unchecked';
  function check(s,width,values,focus){
    assert.ok(s.same&&s.hasFocus);assert.equal(s.width,width);assert.equal(s.dpr,1);assert.equal(s.active,focus);
    assert.deepEqual(s.root,['DIV','menubar']);assert.deepEqual(s.trigger.slice(0,2),['BUTTON','menuitem']);
    assert.ok(s.trigger[2]&&s.trigger[3]);assert.equal(s.trigger[4],'true');
    assert.deepEqual([s.menu.tag,s.menu.role,s.menu.id,s.menu.label],['DIV','menu',s.trigger[3],s.trigger[2]]);
    assert.deepEqual(s.menu.shape,['none','0px'],'existing Border square popup');
    assert.deepEqual(s.menu.items,['New','Open','Save',...choiceIds]);
    assert.equal(s.menu.collection,9,'only native action/choice rows in collection');
    assert.equal(s.rows.length,6);
    for(const [i,r] of s.rows.entries()){
      assert.deepEqual([r.id,r.tag,r.role,r.ref,r.checked,r.state,r.disabled,r.registered,r.nested,r.active],
        [choiceIds[i],'DIV',i<4?'menuitemcheckbox':'menuitemradio','DIV',String(values[i]),checkedState(values[i]),i===3,true,0,focus===choiceIds[i]]);
      assert.equal(r.slotHidden,'true');assert.equal(r.slotPointer,'none');assert.ok(r.slot);
      assert.ok(Math.abs(r.slot[0]-r.box[0]-8)<=.6&&Math.abs(r.slot[2]-r.slot[0]-14)<=.1&&Math.abs(r.slot[3]-r.slot[1]-14)<=.1,'actual original 14px indicator slot and 8px inset');
      if(i!==3)assert.ok(r.hit,'native choice receives hit at its passive indicator slot '+r.id);
      assert.equal(r.animations,0,'native state indicator is immediate, no replay');
      const shown=r.glyphs.filter(g=>g.shown);
      if(values[i]===false){assert.equal(r.indicator,null);assert.equal(r.glyphs.length,0);}
      else{
        assert.deepEqual(r.indicator,{tag:'SPAN',state:checkedState(values[i]),role:null,registered:false,tabindex:null});
        assert.equal(shown.length,1);assert.equal(shown[0].kind,i>=4?'radio':values[i]==='mixed'?'mixed':'check');
        for(const glyph of r.glyphs)assert.deepEqual([glyph.hidden,glyph.focusable,glyph.pointer],['true','false','none']);
      }
      assert.ok(r.box[0]>=0&&r.box[2]<=width&&r.box[1]>=0&&r.box[3]<=s.height,'actual native popup row fits viewport '+r.id+' '+JSON.stringify(r.box));
    }
  }
  async function paint(s){
    const before=evidence(s),focus=s.rows.find(r=>r.active);assert.ok(focus);
    const x=Math.floor((focus.box[0]+focus.box[2])/2),y=Math.round(focus.box[1]);
    const fp=[x,y+5],fpoints=Array.from({length:5},(_,i)=>[x,y-1+i]);
    const ids=['unchecked','checked','mixed','radio-a','radio-b'];
    const probes=ids.map(id=>{
      const r=s.rows.find(row=>row.id===id),glyph=r.glyphs.find(g=>g.shown),b=glyph?.box??r.slot;
      const peer=[Math.floor(r.slot[2]+3),Math.floor((r.slot[1]+r.slot[3])/2)],positions=[];
      if(glyph){
        for(let yy=Math.ceil(b[1]);yy<Math.floor(b[3]);yy++)for(let xx=Math.ceil(b[0]);xx<Math.floor(b[2]);xx++)positions.push([xx,yy]);
      }else{
        const a=Math.floor((b[0]+b[2])/2),c=Math.floor((b[1]+b[3])/2);
        for(let yy=c-1;yy<=c+1;yy++)for(let xx=a-1;xx<=a+1;xx++)positions.push([xx,yy]);
      }
      return {id,kind:glyph?.kind??'none',peer,positions};
    });
    const positions=[fp,...fpoints,...probes.flatMap(p=>[p.peer,...p.positions])];
    assert.ok(positions.every(([x,y])=>x>=0&&x<s.width&&y>=0&&y<s.height),'original native PNG focus/mark probes inside viewport');
    assert.deepEqual(evidence(await state()),before,'original state settled before capture');
    const {data}=await send('Page.captureScreenshot',{format:'png',fromSurface:true,captureBeyondViewport:false});
    const after=evidence(await state()),sample=await call(pixels,data,s.width,s.height,positions);let i=6;
    const marks=probes.map(p=>({id:p.id,kind:p.kind,peer:sample[i++],positions:p.positions,pixels:sample.slice(i,i+=p.positions.length)}));
    const actual=assertBorderChoicePaint({before,after,focusPeer:sample[0],focusStrip:sample.slice(1,6),marks});
    console.log('Border Menubar '+s.width+'px '+(s.forced?'forced':s.reduced?'reduced':'ordinary')+' actual native choice focus '+actual.focus.toFixed(2)+':1, original role-bearing marker cells '+JSON.stringify(actual.counts));
  }
  async function pointer(row){
    const [l,t,r,b]=row.box,x=(l+r)/2,y=(t+b)/2;
    assert.equal(await call((x,y)=>document.elementFromPoint(x,y)?.closest('[data-border-choice]')?.dataset.borderChoice,x,y),row.id);
    await send('Input.dispatchMouseEvent',{type:'mouseMoved',x,y});
    await send('Input.dispatchMouseEvent',{type:'mousePressed',x,y,button:'left',clickCount:1});
    await send('Input.dispatchMouseEvent',{type:'mouseReleased',x,y,button:'left',clickCount:1});
  }
  const sameValues=(s,values)=>s.rows.length===6&&s.rows.every((r,i)=>r.checked===String(values[i]));
  const ready=(label,focus,values)=>wait(label,s=>s.same&&s.active===focus&&sameValues(s,values));
  async function exercise(width,mode){
    await viewport(width);await setMedia(mode==='forced',mode==='reduced');
    assert.equal(await live(start),true,'actual preceding native Menubar Edit receives focus');
    await tab();const tabbed=await wait('trusted Tab focuses Border native File trigger',s=>s.active==='trigger');
    await call(selector=>document.querySelector(selector).scrollIntoView({block:'center',behavior:'instant'}),family);await settle();
    await press('Enter');
    let entryDispatched=false;
    const opened=await waitForBorderNativeOpening(wait,{width,mode,tabbed},()=>call(readBorderOpeningBoundary,family),console.error,async()=>{
      assert.equal(entryDispatched,false,'one bounded native menu entry key');
      entryDispatched=true;await press('ArrowDown');
    });
    const entryKeys=entryDispatched?[['menu-entry','ArrowDown',true]]:[];
    assert.deepEqual(opened.events.filter(e=>e[0]==='keydown').map(e=>[e[1],e[2],e[3]]),
      [['prior','Tab',true],['trigger','Enter',true],...entryKeys],'trusted native File open and optional controlled-menu entry only');
    assert.equal(await live(pin),true,'pin same native menu and six actual choice hosts');
    await press('ArrowDown');await ready('native action Open','Open',initial);
    await press('ArrowDown');await ready('native action Save','Save',initial);
    await press('ArrowDown');const first=await ready('first unchecked choice skips ghost actions','unchecked',initial);
    check(first,width,initial,'unchecked');await paint(first);
    const v=[...initial];await press('Space');v[0]=true;const firstSet=await ready('trusted Space toggles actual unchecked native checkbox','unchecked',v);check(firstSet,width,v,'unchecked');
    await press('ArrowDown');await ready('native checked choice, no nested registration','checked',v);
    await press('ArrowDown');const mixed=await ready('native mixed choice','mixed',v);check(mixed,width,v,'mixed');
    await press('Enter');v[2]=true;const resolved=await ready('trusted Enter resolves actual mixed checkbox','mixed',v);check(resolved,width,v,'mixed');
    await press('ArrowDown');const radioA=await ready('native roving skips disabled choice','radio-a',v);check(radioA,width,v,'radio-a');
    await press('ArrowDown');await ready('native radio B focus without selection','radio-b',v);
    await press('Space');v[4]=false;v[5]=true;const selected=await ready('trusted Space selects actual native radio B','radio-b',v);check(selected,width,v,'radio-b');
    await pointer(selected.rows[1]);v[1]=false;const clicked=await ready('trusted pointer toggles checked native checkbox','checked',v);check(clicked,width,v,'checked');
    assert.ok(clicked.events.some(e=>e[0]==='pointerdown'&&e[1]==='checked'&&e[3]&&e[4]),'actual trusted row pointer target is the native choice, not nested action');
    assert.deepEqual(clicked.events.filter(e=>e[0]==='keydown').map(e=>[e[1],e[2],e[3]]),
      [['prior','Tab',true],['trigger','Enter',true],...entryKeys,['New','ArrowDown',true],['Open','ArrowDown',true],['Save','ArrowDown',true],
       ['unchecked',' ',true],['unchecked','ArrowDown',true],['checked','ArrowDown',true],['mixed','Enter',true],
       ['mixed','ArrowDown',true],['radio-a','ArrowDown',true],['radio-b',' ',true]],'actual native menu keyboard navigation and activation sequence');
    if(width===1440)await paint(clicked);
    await press('Escape');await wait('native Escape closes menu and restores real File trigger',s=>s.active==='trigger'&&s.trigger[4]==='false'&&s.menu==null&&!s.pinnedConnected);
  }
  try{
    await visit('/ui/menubar','!!document.querySelector('+JSON.stringify(family+' [role="menubar"] button')+')');
    for(const [width,mode] of [[1440,'ordinary'],[320,'reduced'],[320,'forced']])await exercise(width,mode);
  }finally{
    await evaluate('window.__borderChoiceObservation?.stop(); delete window.__borderChoiceObservation;');
    await setMedia(false,false);await viewport(1440);
  }
}
