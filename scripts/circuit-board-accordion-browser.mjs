import assert from 'node:assert/strict';
import { relativePixelContrast } from './outline-pixel-contract.mjs';

const root='main [data-showcase-family="circuit-board"] [data-showcase-preview] [data-type][data-orientation="vertical"]';
const prior='main [data-showcase-family="border"] [data-showcase-preview]';
const effects='button[aria-label="Effects"]';

function native(root,prior){
  const group=document.querySelector(root),previous=[...document.querySelectorAll(prior+' button')].at(-1);
  if(!group||!previous)return null;
  const rows=[...group.children].map(item=>{
    const heading=item.querySelector(':scope > h3'),button=heading?.querySelector(':scope > button');
    const icon=button?.querySelector(':scope > [data-circuit-accordion-indicator]');
    const panel=document.getElementById(button?.getAttribute('aria-controls')||'');
    return {item,heading,button,icon,panel};
  });
  return rows.length===3&&rows.every(r=>Object.values(r).every(Boolean))?{group,previous,rows}:null;
}
function snapshot(dom,effects){
  if(!dom)return null;
  const ctx=document.createElement('canvas').getContext('2d');
  const rgba=color=>{ctx.clearRect(0,0,1,1);ctx.fillStyle=color;ctx.fillRect(0,0,1,1);return [...ctx.getImageData(0,0,1,1).data];};
  const box=el=>{const r=el.getBoundingClientRect();return [r.left,r.top,r.right,r.bottom];};
  const system=document.createElement('span');system.style.cssText='position:fixed;width:0;height:0;color:Highlight;border-color:CanvasText';document.body.append(system);
  const roles=[getComputedStyle(system).color,getComputedStyle(system).borderTopColor];
  const forced=matchMedia('(forced-colors: active)').matches;
  const glyphRoles=forced?['ButtonText','GrayText'].map(role=>{system.style.color=role;return getComputedStyle(system).color;}):[];
  system.remove();
  const sheet=getComputedStyle(dom.group);
  const rows=dom.rows.map(({item,heading,button,icon,panel})=>{
    const edge=getComputedStyle(item),trigger=getComputedStyle(button),mark=getComputedStyle(icon);
    return {
      tags:[item.tagName,heading.tagName,button.tagName,button.type,panel.tagName,panel.getAttribute('role')],
      ids:[button.id,button.getAttribute('aria-controls'),panel.id,panel.getAttribute('aria-labelledby')],
      state:[item.dataset.state,button.dataset.state,button.getAttribute('aria-expanded'),panel.dataset.state,panel.hidden,panel.getClientRects().length>0,item.contains(panel)],
      disabled:button.disabled,active:document.activeElement===button&&button.matches(':focus-visible'),
      refs:[item,button,panel].map(el=>el.dataset.circuitAccordionRef??null),
      box:box(item),buttonBox:box(button),iconBox:box(icon),
      shape:[edge.clipPath,edge.borderRadius,edge.borderBottomStyle,edge.borderBottomWidth,edge.borderTopWidth,edge.borderLeftWidth,edge.borderRightWidth],
      edge:rgba(edge.borderBottomColor),text:rgba(trigger.color),stroke:rgba(mark.stroke),
      focus:[trigger.outlineStyle,trigger.outlineWidth,trigger.outlineOffset,trigger.outlineColor],focusInk:rgba(trigger.outlineColor),filter:trigger.filter,
      marker:[icon.localName,button.querySelectorAll('[data-circuit-accordion-indicator]').length,icon.getAttribute('aria-hidden'),icon.getAttribute('focusable')],
      motion:[mark.rotate,mark.transitionProperty,mark.transitionDuration,icon.getAnimations().length,panel.getAnimations().length,button.getAnimations().length],
    };
  });
  const trace=window.__ariseCircuitAccordion;
  return {rows,rootRef:dom.group.dataset.circuitAccordionRef??null,rootType:dom.group.dataset.type,
    sameHost:!!trace&&trace.group===dom.group&&dom.rows.every((r,i)=>Object.keys(r).every(k=>r[k]===trace.rows[i][k])),
    events:trace?.events??[],focused:document.hasFocus(),width:innerWidth,height:innerHeight,dpr:devicePixelRatio,
    page:[document.documentElement.scrollWidth,document.documentElement.clientWidth],
    forced,reduced:matchMedia('(prefers-reduced-motion: reduce)').matches,
    effects:document.querySelector(effects).getAttribute('aria-pressed')==='true',
    roles,systemInk:roles.map(rgba),glyphInk:glyphRoles.map(rgba),
    pcb:['--cb-trace-lit','--cb-trace','--cb-trace-dim'].map(name=>rgba(sheet.getPropertyValue(name).trim()))};
}
function begin(dom){
  window.__ariseCircuitAccordion?.stop();
  const events=[],types=['keydown','click','transitionrun','transitionend','transitioncancel'];
  const targets=[dom.previous,...dom.rows.map(r=>r.button),...dom.rows.map(r=>r.icon)];
  const listen=e=>{const index=targets.indexOf(e.target);if(index>=0)events.push([e.type,index,e.key??e.propertyName??null,e.isTrusted,e.type==='click'?e.detail:null]);};
  for(const type of types)document.addEventListener(type,listen,true);
  window.__ariseCircuitAccordion={group:dom.group,rows:dom.rows,events,stop(){for(const type of types)document.removeEventListener(type,listen,true);}};
  dom.previous.focus();
  return document.activeElement===dom.previous&&document.hasFocus();
}

const valid=rgba=>Array.isArray(rgba)&&rgba.length===4&&rgba.every(x=>Number.isInteger(x)&&x>=0&&x<=255);
const near=(a,b)=>a.slice(0,3).every((x,i)=>Math.abs(x-b[i])<=3);
// The measured original native bottom focus occupied normalY-3/-2;
// the remaining inner gap and exterior belong to the distinct 1px seam.
// Keep a contiguous 5-cell seam strip and a separate exterior peer.
export function circuitSeamStrips(box){
  const [l,,right,b]=box,normalY=Math.round(b)-1;
  return [.25,.75].map(p=>{
    const x=Math.floor(l+(right-l)*p);
    return {label:'bottom seam',kind:'seam',peer:[x,normalY+4],points:Array.from({length:5},(_,i)=>[x,normalY-1+i])};
  });
}
export function assertCircuitStrip({before,after,kind,peer,pixels,label}){
  assert.ok(kind==='seam'||kind==='focus','known native strip kind');
  const role=kind==='seam'?before.edge:before.focusInk,expected=kind==='seam'?[1]:[2,3];
  assert.deepEqual(before.shape,['none','0px','solid','1px','0px','0px','0px']);
  assert.deepEqual(before.focus.slice(0,3),['solid','2px','-3px']);
  if(before.forced){
    assert.equal(before.focus[3],before.roles[0]);
    assert.deepEqual(before.focusInk,before.systemInk[0]);
    assert.deepEqual(before.edge,before.systemInk[1]);
  }
  assert.deepEqual(after,before,label+' native host/geometry/state changed across original PNG');
  assert.ok(before.sameHost&&before.focused&&before.active&&before.dpr===1,label+' actual native trusted focus');
  assert.ok(valid(role)&&role[3]>0&&valid(peer)&&peer[3]===255&&pixels.length===5&&pixels.every(p=>valid(p)&&p[3]===255),label+' real opaque screenshot and nonzero role');
  const paint=role.slice(0,3).map((v,i)=>Math.round((v*role[3]+peer[i]*(255-role[3]))/255));
  const observed=pixels.map((p,i)=>near(p,paint)?i:-1).filter(i=>i>=0);
  assert.deepEqual(observed,expected,label+' exact physical paint cells '+JSON.stringify({role,peer,pixels,expected,observed}));
  if(before.forced)for(const [i,pixel] of pixels.entries())if(!expected.includes(i))assert.deepEqual(pixel,peer,label+' forced quiet backing');
  const ratios=observed.map(i=>relativePixelContrast(pixels[i].slice(0,3),peer.slice(0,3)));
  for(const ratio of ratios)assert.ok(ratio>=3,label+' real physical contrast '+ratio);
  return Math.min(...ratios);
}
// The original raster oracle remains authoritative. Independently ensure
// every owned native forced glyph uses its enabled/disabled system stroke,
// sampled from real CSSOM role colors rather than a hard-coded palette.
export function assertCircuitForcedGlyphRoles(before,after){
  assert.ok(before?.forced&&after?.forced&&before.sameHost&&after.sameHost);
  assert.ok(Array.isArray(before.glyphInk)&&before.glyphInk.length===2&&before.glyphInk.every(ink=>valid(ink)&&ink[3]>0));
  const [buttonText,grayText]=before.glyphInk;
  assert.deepEqual(before.glyphStrokes,[[false,buttonText],[false,buttonText],[true,grayText]],'actual native enabled/disabled stock SVG system strokes');
  assert.deepEqual(before.stroke,buttonText,'original focused native SVG uses ButtonText');
  assert.deepEqual(after.stroke,before.stroke);
  assert.deepEqual(after.glyphInk,before.glyphInk);
  assert.deepEqual(after.glyphStrokes,before.glyphStrokes);
  return true;
}
// Read only the held Circuit row, its ancestors to the known gallery
// tile, and that tile's one authored backdrop. A pointer-events:none
// backdrop may not appear in hit stacks, so identify it independently.
export function readCircuitForcedSeamBacking(dom,coords){
  const trace=window.__ariseCircuitAccordion,row=dom?.rows[0];
  if(!row||trace?.group!==dom.group||!dom.rows.every((r,i)=>Object.keys(r).every(k=>r[k]===trace.rows[i]?.[k])))return null;
  const tile=dom.group.closest('[data-showcase-family="circuit-board"]');
  const backdrops=tile?.querySelectorAll(':scope > div > .arise-docs-version-backdrop');
  if(backdrops?.length!==1)return null;
  const backdrop=backdrops[0];
  const box=el=>{const r=el.getBoundingClientRect();return [r.left,r.top,r.right,r.bottom];};
  const fields=['backgroundColor','backgroundImage','backgroundSize','backgroundPosition','forcedColorAdjust','opacity','filter','mixBlendMode',
    'clipPath','boxShadow','borderBottomColor','transform','pointerEvents','display','position','content'];
  const paint=(el,pseudo)=>{const css=getComputedStyle(el,pseudo);return fields.map(key=>css[key]);};
  const describe=(role,el)=>({role,tag:el.tagName,box:box(el),paint:paint(el)});
  const chain=[];
  for(let el=dom.group;el&&chain.length<12;el=el.parentElement){chain.push(el);if(el===tile)break;}
  if(chain.at(-1)!==tile||!chain.includes(backdrop.parentElement))return null;
  const {item,button,panel,icon}=row;
  const nodes=new Map([[item,'item'],[button,'button'],[backdrop,'backdrop'],...chain.map((el,i)=>[el,el===dom.group?'group':el===tile?'tile':'ancestor-'+i])]);
  const stack=point=>document.elementsFromPoint(...point).map(el=>(nodes.get(el)||'other')+':'+el.tagName);
  return {
    native:{same:true,focused:document.hasFocus(),active:document.activeElement===button&&button.matches(':focus-visible'),
      viewport:[innerWidth,innerHeight,devicePixelRatio],media:[matchMedia('(forced-colors: active)').matches,matchMedia('(prefers-reduced-motion: reduce)').matches],
      box:box(item),buttonBox:box(button),iconBox:box(icon),refs:[item,button,panel].map(el=>el.dataset.circuitAccordionRef??null),
      ids:[button.id,button.getAttribute('aria-controls'),panel.id,panel.getAttribute('aria-labelledby')],
      state:[item.dataset.state,button.dataset.state,button.getAttribute('aria-expanded'),panel.dataset.state,panel.hidden,panel.getClientRects().length>0,item.contains(panel)]},
    rows:[describe('item',item),describe('button',button)],ancestors:chain.map(el=>describe(nodes.get(el),el)),
    backdrop:{...describe('backdrop',backdrop),before:paint(backdrop,'::before'),after:paint(backdrop,'::after')},
    hits:[coords.peer,...coords.points].map(point=>{const center=point.map(n=>n+.5);return {point,center,at:stack(point),centerStack:stack(center)};})
  };
}

const circuitNaturalFilter='drop-shadow(rgba(34, 211, 238, 0.35) 0px 0px 12px)';
const circuitAmbientClass='transition-all duration-300 drop-shadow-[0_0_12px_rgba(34,211,238,0.35)]';

// Revalidate the exact original coordinates and error. B can only establish
// causality; the original A remains a failing strict browser gate.
export function assertCircuitFilterOnlyControl({error,input,coords,strips,positions,natural,isolated,restored}){
  const {before,after}=input;
  assert.ok(error instanceof assert.AssertionError&&error.message.split('\n')[0]==='bottom seam @320 forced quiet backing'&&
    error.operator==='deepStrictEqual'&&input.kind==='seam'&&input.label==='bottom seam @320');
  assert.ok(before.width===320&&before.dpr===1&&before.forced&&!before.reduced&&before.effects&&before.rootType==='outline');
  assert.deepEqual(after,before);
  assert.throws(()=>assertCircuitStrip(input),candidate=>candidate instanceof assert.AssertionError&&candidate.message===error.message&&
    candidate.operator===error.operator&&assert.deepEqual(candidate.actual,error.actual)===undefined&&assert.deepEqual(candidate.expected,error.expected)===undefined);
  const original=circuitSeamStrips(before.box),index=original.findIndex(q=>q.peer[0]===coords.peer[0]);
  assert.ok(index>=0);assert.deepEqual(coords,original[index]);
  const [bl,t,br]=before.buttonBox,[il,it,ir,ib]=before.iconBox;
  const focusY=Math.round(t)+1,focusX=Math.floor((bl+br)/2);
  original.push({label:'inset focus',kind:'focus',peer:[focusX,focusY+4],points:Array.from({length:5},(_,i)=>[focusX,focusY-2+i])});
  assert.deepEqual(strips,original);
  const x0=Math.ceil(il),y0=Math.ceil(it),x1=Math.floor(ir)-1,y1=Math.floor(ib)-1,glyph=[];
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)glyph.push([x,y]);
  assert.ok(glyph.length>=180);
  assert.deepEqual(positions,[...original.flatMap(q=>[q.peer,...q.points]),[x0+1,y0+1],...glyph]);
  assert.ok(positions.every(([x,y])=>x>=0&&x<before.width&&y>=0&&y<before.height));
  for(const sample of [natural,isolated,restored]){
    assert.deepEqual(sample.before,before);assert.deepEqual(sample.after,before);
    assert.ok(sample.owner.same===true&&sample.owner.running===false&&sample.owner.ownerClass===circuitAmbientClass);
    assert.deepEqual(sample.owner.viewport,[before.width,before.height,before.dpr]);
    assert.ok(sample.pixels.length===positions.length&&sample.pixels.every(p=>valid(p)&&p[3]===255));
  }
  assert.equal(natural.owner.filter,circuitNaturalFilter);assert.equal(natural.owner.style,null);
  assert.deepEqual(natural.owner.inlineFilter,['','']);assert.deepEqual(natural.owner.otherInline,[]);
  assert.equal(isolated.owner.filter,'none');assert.equal(isolated.owner.style,'filter: none !important;');
  assert.deepEqual(isolated.owner.inlineFilter,['none','important']);
  const invariant=owner=>Object.fromEntries(Object.entries(owner).filter(([key])=>!['filter','style','inlineFilter'].includes(key)));
  assert.deepEqual(invariant(isolated.owner),invariant(natural.owner),'only the scoped gallery filter may change');
  assert.deepEqual(restored.owner,natural.owner,'original wrapper filter and exact inline style restored');
  assert.deepEqual(restored.pixels,natural.pixels,'all original predetermined PNG samples restored exactly');
  const offset=index*6;assert.deepEqual(natural.pixels.slice(offset,offset+6),[input.peer,...input.pixels]);
  const ratios=original.map((q,i)=>{
    const peer=isolated.pixels[i*6],pixels=isolated.pixels.slice(i*6+1,i*6+6);
    assert.deepEqual(peer,[255,255,255,255],'real unfiltered white gallery backing');
    return assertCircuitStrip({before:isolated.before,after:isolated.after,kind:q.kind,peer,pixels,label:q.label+' @320'});
  });
  return {ratios,restoredExact:true,pixelCount:positions.length,filter:natural.owner.filter};
}

// Lease only the direct, known ambient wrapper from ShowcaseTemplate. No
// pointer/key/state/viewport/style changes other than the one filter lease;
// restore the exact original style attribute even if a receipt later fails.
export function circuitFilterOwner(dom,action='read'){
  const token='__ariseCircuitFilterOnlyControl',trace=window.__ariseCircuitAccordion;
  const knownClass='transition-all duration-300 drop-shadow-[0_0_12px_rgba(34,211,238,0.35)]';
  const knownFilter='drop-shadow(rgba(34, 211, 238, 0.35) 0px 0px 12px)';
  let lease=window[token];
  if(action==='restore'||action==='clear'){
    if(lease?.mutated){
      if(lease.raw===null)lease.owner.removeAttribute('style');else lease.owner.setAttribute('style',lease.raw);
      lease.mutated=false;
    }
    if(action==='clear'){delete window[token];return true;}
  }
  const row=dom?.rows[0],owner=dom?.group?.parentElement;
  const held=!!row&&!!owner&&trace?.group===dom.group&&dom.rows.every((r,i)=>Object.keys(r).every(k=>r[k]===trace.rows[i]?.[k]))&&
    [owner,dom.group,row.item,row.button,row.icon,row.panel].every(e=>e.isConnected)&&document.activeElement===row.button&&document.hasFocus()&&
    row.button.matches(':focus-visible')&&matchMedia('(forced-colors: active)').matches;
  if(action==='install'){
    const className=owner?.getAttribute('class')??null,rawStyle=owner?.getAttribute('style')??null;
    const filter=owner?getComputedStyle(owner).filter:null,animations=owner?owner.getAnimations():[];
    const animationGate=animations.map(a=>({pending:a.pending,playState:a.playState}));
    const unavailable=!!lease||!held||className!==knownClass||rawStyle!==null||filter!==knownFilter||
      animationGate.some(a=>a.pending||a.playState==='running');
    if(unavailable){
      // Capture only the failed pre-lease guard. The exact values above
      // govern installation; no animation is awaited or relaxed here.
      const rowMatches=(dom?.rows??[]).map((r,i)=>Object.keys(r).map(k=>[k,r[k]===trace?.rows?.[i]?.[k]]));
      const connected=[['owner',owner],['group',dom?.group],['item',row?.item],['button',row?.button],['icon',row?.icon],['panel',row?.panel]]
        .map(([role,node])=>[role,!!node?.isConnected]);
      const identity={rowPresent:!!row,ownerPresent:!!owner,sameGroup:!!dom?.group&&trace?.group===dom.group,
        rowMatches,rowsPresent:!!dom?.rows,connected,
        activeButton:!!row&&document.activeElement===row.button,documentFocus:document.hasFocus(),
        focusVisible:!!row?.button&&row.button.matches(':focus-visible'),forced:matchMedia('(forced-colors: active)').matches,
        active:[document.activeElement?.tagName??null,document.activeElement?.id??null],leasePresent:!!lease};
      const time=v=>v==null?null:typeof v==='number'&&Number.isFinite(v)?v:String(v);
      const animationState=animations.map((a,i)=>{
        const timing=a.effect?.getComputedTiming?.();
        return {...animationGate[i],transitionProperty:a.transitionProperty??null,animationName:a.animationName??null,
          currentTime:time(a.currentTime),startTime:time(a.startTime),timing:timing?{duration:time(timing.duration),delay:time(timing.delay),
            endTime:time(timing.endTime),activeDuration:time(timing.activeDuration),progress:time(timing.progress)}:null};
      });
      const guard={leaseAbsent:!lease,rowPresent:identity.rowPresent,ownerPresent:identity.ownerPresent,sameGroup:identity.sameGroup,
        sameRows:identity.rowsPresent&&rowMatches.every(r=>r.every(([,same])=>same)),allConnected:connected.every(([,value])=>value),
        activeButton:identity.activeButton,documentFocus:identity.documentFocus,focusVisible:identity.focusVisible,forced:identity.forced,
        held,classMatches:!!owner&&className===knownClass,styleNull:!!owner&&rawStyle===null,filterMatches:!!owner&&filter===knownFilter,
        animationsSettled:!!owner&&!animationState.some(a=>a.pending||a.playState==='running')};
      const describe=node=>{if(!node)return null;const r=node.getBoundingClientRect();return {tag:node.tagName,id:node.id||null,box:[r.left,r.top,r.right,r.bottom]};};
      return {installRejected:true,receipt:{guard,held,className,style:rawStyle,filter,animations:animationState,identity,
        owner:describe(owner),group:describe(dom?.group),item:describe(row?.item),button:describe(row?.button),icon:describe(row?.icon),
        viewport:[innerWidth,innerHeight,devicePixelRatio],scroll:[scrollX,scrollY]}};
    }
    lease=window[token]={owner,group:dom.group,rows:dom.rows,raw:rawStyle,mutated:false};
  }
  const same=held&&!!lease&&lease.owner===owner&&lease.group===dom.group&&dom.rows.every((r,i)=>Object.keys(r).every(k=>r[k]===lease.rows[i]?.[k]));
  if(action==='isolate'){
    if(!same||lease.mutated||owner.getAttribute('style')!==lease.raw||getComputedStyle(owner).filter!==knownFilter)
      throw Error('native Circuit filter-only owner changed');
    lease.mutated=true;owner.style.setProperty('filter','none','important');
  }
  if(!lease||!same)return null;
  const style=owner.style,css=getComputedStyle(owner),box=el=>{const r=el.getBoundingClientRect();return [r.left,r.top,r.right,r.bottom];};
  return {same:true,filter:css.filter,running:owner.getAnimations().some(a=>a.pending||a.playState==='running'),
    style:owner.getAttribute('style'),inlineFilter:[style.getPropertyValue('filter'),style.getPropertyPriority('filter')],
    otherInline:Array.from(style).filter(key=>key!=='filter').map(key=>[key,style.getPropertyValue(key),style.getPropertyPriority(key)]),
    ownerClass:owner.getAttribute('class'),paint:[css.backgroundColor,css.backgroundImage,css.opacity,css.transform,css.transitionProperty,css.transitionDuration],
    ownerBox:box(owner),rootBox:box(dom.group),viewport:[innerWidth,innerHeight,devicePixelRatio],scroll:[scrollX,scrollY]};
}


// The mounted forced witness measured one still-running, authored 300ms
// color transition on the unique powered wrapper. Await only that exact
// native animation before A, without changing a property, replaying or
// leasing the wrapper. Unknown motion never gets a wait or a waiver.
export async function awaitCircuitForcedColorOwner(dom,expected,rootSelector,effectsSelector){
  const unavailable=reason=>({status:'unavailable',reason});
  const trace=window.__ariseCircuitAccordion,group=dom?.group,owner=group?.parentElement,row=dom?.rows[0];
  const knownClass='transition-all duration-300 drop-shadow-[0_0_12px_rgba(34,211,238,0.35)] forced-colors:[filter:none] forced-colors:[transition-property:color]';
  let ownerProof=null;
  const scroll=[scrollX,scrollY];
  const same=()=>{
    if(!row||!owner||!group||dom.rows.length!==3||trace?.rows?.length!==3||
      window.__ariseCircuitAccordion!==trace||trace.group!==group||group.parentElement!==owner||
      document.querySelector(rootSelector)!==group||group.dataset.type!=='outline'||
      !dom.rows.every((r,i)=>Object.keys(r).every(k=>r[k]===trace.rows[i]?.[k]&&r[k]?.isConnected))||
      !owner.isConnected||!group.isConnected||document.activeElement!==row.button||!document.hasFocus()||!row.button.matches(':focus-visible')||
      window.__ariseCircuitFilterOnlyControl||innerWidth!==expected.width||innerHeight!==expected.height||devicePixelRatio!==expected.dpr||
      scrollX!==scroll[0]||scrollY!==scroll[1]||!matchMedia('(forced-colors: active)').matches||
      matchMedia('(prefers-reduced-motion: reduce)').matches||
      document.querySelector(effectsSelector)?.getAttribute('aria-pressed')!=='true'||
      owner.getAttribute('class')!==knownClass||owner.getAttribute('style')!==null)return false;
    const css=getComputedStyle(owner);
    if(css.filter!=='none'||css.transitionProperty!=='color'||css.transitionDuration!=='0.3s')return false;
    ownerProof={className:owner.getAttribute('class'),style:owner.getAttribute('style'),filter:css.filter,
      transitionProperty:css.transitionProperty,transitionDuration:css.transitionDuration};
    return true;
  };
  if(!expected||expected.width!==320||expected.dpr!==1||expected.forced!==true||expected.reduced!==false||
    expected.effects!==true||expected.rootType!=='outline'||!expected.sameHost||!expected.focused||!expected.active||!same())
    return unavailable('native owner and forced focus unavailable');
  const animations=owner.getAnimations();
  if(!animations.length)return {status:'already-settled',owner:ownerProof};
  if(animations.length!==1)return unavailable('not one native owner transition');
  const animation=animations[0],timing=animation.effect?.getComputedTiming?.();
  const nativeColor=typeof CSSTransition==='function'&&animation instanceof CSSTransition&&
    animation.transitionProperty==='color'&&animation.animationName==null&&animation.effect?.target===owner&&
    !animation.pending&&animation.playbackRate===1&&Number.isFinite(animation.startTime)&&timing?.duration===300&&timing.delay===0&&
    timing.endTime===300&&timing.activeDuration===300&&timing.iterations===1;
  if(!nativeColor)return unavailable('unexpected or non-finite native owner motion');
  if(animation.playState==='finished')return {status:'already-settled',owner:ownerProof};
  const currentTime=animation.currentTime,originalEffect=animation.effect,originalStart=animation.startTime;
  if(animation.playState!=='running'||!Number.isFinite(currentTime)||currentTime<0||currentTime>=300||
    !Number.isFinite(timing.progress)||timing.progress<0||timing.progress>1)return unavailable('not the measured finite running color transition');
  let timer;
  try{
    const finished=await Promise.race([
      animation.finished.then(()=>true,()=>false),
      new Promise(resolve=>{timer=setTimeout(()=>resolve(false),400);}),
    ]);
    if(!finished)return unavailable('native owner color transition did not finish naturally within its bound');
    const after=owner.getAnimations();
    if(!same()||animation.playState!=='finished'||animation.pending||animation.playbackRate!==1||
      animation.transitionProperty!=='color'||animation.effect!==originalEffect||originalEffect.target!==owner||animation.startTime!==originalStart||
      after.some(a=>a!==animation||a.pending||a.playState!=='finished'))
      return unavailable('native owner or transition changed during settlement');
    return {status:'finished',duration:300,currentTime,owner:ownerProof};
  }finally{if(timer!==undefined)clearTimeout(timer);}
}


export function assertCircuitForcedOwnerSettlement(value){
  assert.ok(value&&typeof value==='object'&&['already-settled','finished'].includes(value.status),
    'native forced owner was not naturally settled: '+JSON.stringify(value));
  assert.deepEqual(value.owner,{className:circuitAmbientClass+' forced-colors:[filter:none] forced-colors:[transition-property:color]',
    style:null,filter:'none',transitionProperty:'color',transitionDuration:'0.3s'});
  if(value.status==='already-settled')assert.deepEqual(Object.keys(value).sort(),['owner','status']);
  else{
    assert.deepEqual(Object.keys(value).sort(),['currentTime','duration','owner','status']);
    assert.equal(value.duration,300);assert.ok(Number.isFinite(value.currentTime)&&value.currentTime>=0&&value.currentTime<300);
  }
  return true;
}

// Check that a rejection receipt cannot assert a fabricated failed guard.
// These are diagnostic booleans, never permission to relax the lease.
export function assertCircuitFilterInstallRejection(receipt){
  const {guard,identity,animations}=receipt;
  assert.ok(identity&&Array.isArray(identity.rowMatches)&&identity.rowMatches.length<=3&&identity.rowMatches.every(row=>Array.isArray(row)&&
    row.every(entry=>Array.isArray(entry)&&entry.length===2&&typeof entry[0]==='string'&&typeof entry[1]==='boolean')));
  assert.deepEqual(identity.connected.map(([role])=>role),['owner','group','item','button','icon','panel']);
  assert.ok(identity.connected.every(([,value])=>typeof value==='boolean'));
  for(const key of ['rowPresent','ownerPresent','sameGroup','rowsPresent','activeButton','documentFocus','focusVisible','forced','leasePresent'])
    assert.equal(typeof identity[key],'boolean');
  assert.ok(Array.isArray(identity.active)&&identity.active.length===2&&identity.active.every(v=>v===null||typeof v==='string'));
  assert.ok(Array.isArray(animations)&&animations.length<=32&&animations.every(a=>typeof a.pending==='boolean'&&
    ['idle','running','paused','finished'].includes(a.playState)&&[a.transitionProperty,a.animationName].every(v=>v===null||typeof v==='string')));
  const time=v=>v===null||typeof v==='string'||(typeof v==='number'&&Number.isFinite(v));
  assert.ok(animations.every(a=>time(a.currentTime)&&time(a.startTime)&&(a.timing===null||['duration','delay','endTime','activeDuration','progress'].every(k=>time(a.timing[k])))));
  for(const key of ['className','style','filter'])assert.ok(receipt[key]===null||typeof receipt[key]==='string');
  const core={rowPresent:identity.rowPresent,ownerPresent:identity.ownerPresent,sameGroup:identity.sameGroup,
    sameRows:identity.rowsPresent&&identity.rowMatches.every(r=>r.every(([,same])=>same)),
    allConnected:identity.connected.every(([,value])=>value),activeButton:identity.activeButton,
    documentFocus:identity.documentFocus,focusVisible:identity.focusVisible,forced:identity.forced};
  const held=Object.values(core).every(Boolean);
  assert.deepEqual(guard,{leaseAbsent:!identity.leasePresent,...core,held,
    classMatches:identity.ownerPresent&&receipt.className===circuitAmbientClass,
    styleNull:identity.ownerPresent&&receipt.style===null,filterMatches:identity.ownerPresent&&receipt.filter===circuitNaturalFilter,
    animationsSettled:identity.ownerPresent&&!animations.some(a=>a.pending||a.playState==='running')});
  assert.equal(receipt.held,held);
  assert.ok(!guard.leaseAbsent||!held||!guard.classMatches||!guard.styleNull||!guard.filterMatches||!guard.animationsSettled);
  return true;
}

// The exact forced equality remains authoritative: this receipt may describe
// a failed non-seam cell, but cannot accept it or substitute another peer.
async function reportCircuitForcedQuietFailure(error,input,coords,{readDepth,readBacking,controlFilter,reportFailure}){
  const {before,after,kind,peer,pixels,label}=input;
  if(!(error instanceof assert.AssertionError)||kind!=='seam'||label!=='bottom seam @320'||
     typeof error.message!=='string'||error.message.split('\n')[0]!==label+' forced quiet backing'||error.operator!=='deepStrictEqual'||
     before?.width!==320||before.forced!==true||before.reduced!==false||before.effects!==true||before.rootType!=='outline')return;
  try{
    assert.deepEqual(after,before);
    assert.deepEqual(before.state,['closed','closed','false','closed',true,false,true]);
    assert.throws(()=>assertCircuitStrip(input),candidate=>candidate instanceof assert.AssertionError&&candidate.message===error.message&&
      candidate.operator===error.operator&&assert.deepEqual(candidate.actual,error.actual)===undefined&&assert.deepEqual(candidate.expected,error.expected)===undefined);
    const original=circuitSeamStrips(before.box).find(q=>q.peer[0]===coords.peer[0]);
    assert.deepEqual(coords,original);
    const index=pixels.findIndex((pixel,i)=>i!==1&&pixel.some((n,j)=>n!==peer[j]));
    assert.ok(index>=0);assert.deepEqual(error.actual,pixels[index]);assert.deepEqual(error.expected,peer);
    const normalY=Math.round(before.box[3])-1,x=coords.peer[0];
    const depthPoints=Array.from({length:13},(_,i)=>[x,normalY-8+i]);
    assert.ok(depthPoints.every(([px,py])=>px>=0&&px<before.width&&py>=0&&py<before.height));
    const depth=await readDepth(depthPoints);
    assert.ok(Array.isArray(depth)&&depth.length===depthPoints.length&&depth.every(p=>valid(p)&&p[3]===255));
    const at=point=>depth[point[1]-depthPoints[0][1]];
    assert.deepEqual(at(coords.peer),peer);
    for(const [i,point]of coords.points.entries())assert.deepEqual(at(point),pixels[i]);

    const backing=await readBacking(coords);
    assert.deepEqual(backing.native,{same:true,focused:before.focused,active:before.active,
      viewport:[before.width,before.height,before.dpr],media:[before.forced,before.reduced],
      box:before.box,buttonBox:before.buttonBox,iconBox:before.iconBox,refs:before.refs,ids:before.ids,state:before.state});
    const strings=(value,length)=>Array.isArray(value)&&value.length===length&&value.every(v=>typeof v==='string');
    const rect=b=>Array.isArray(b)&&b.length===4&&b.every(Number.isFinite)&&b[2]>b[0]&&b[3]>b[1];
    const describe=row=>row&&typeof row.role==='string'&&typeof row.tag==='string'&&rect(row.box)&&strings(row.paint,16);
    assert.ok(backing.rows.length===2&&backing.rows.every(describe));
    assert.deepEqual(backing.rows.map(r=>[r.role,r.tag,r.box]),[['item','DIV',before.box],['button','BUTTON',before.buttonBox]]);
    assert.ok(backing.ancestors.length>=2&&backing.ancestors.length<=12&&backing.ancestors.every(describe));
    assert.equal(backing.ancestors[0].role,'group');assert.equal(backing.ancestors.at(-1).role,'tile');
    assert.ok(describe(backing.backdrop)&&backing.backdrop.role==='backdrop'&&backing.backdrop.tag==='SPAN'&&
      strings(backing.backdrop.before,16)&&strings(backing.backdrop.after,16));
    const locations=[coords.peer,...coords.points];
    assert.equal(backing.hits.length,locations.length);
    for(const [i,hit] of backing.hits.entries()){
      assert.deepEqual([hit.point,hit.center],[locations[i],locations[i].map(n=>n+.5)]);
      assert.ok([hit.at,hit.centerStack].every(stack=>Array.isArray(stack)&&stack.length>0&&stack.every(v=>typeof v==='string')));
    }
    await reportFailure('Circuit Accordion original forced quiet backing failure witness: '+JSON.stringify({
      label,before,after,role:before.edge,focusRole:before.focusInk,
      mismatch:{index,point:coords.points[index],actual:error.actual,expected:error.expected,operator:error.operator},
      peer:{point:coords.peer,pixel:peer},strip:coords.points.map((point,i)=>({point,pixel:pixels[i]})),
      depth:depthPoints.map((point,i)=>({point,pixel:depth[i]})),backing
    }),error);
    // The passive native receipt identifies exactly ShowcaseTemplate's
    // direct ambient wrapper against a white, image-free backdrop.
    const filters=backing.ancestors.map(row=>row.paint[6]);
    const owned=backing.ancestors[1]?.role==='ancestor-1'&&filters[1]===circuitNaturalFilter&&
      filters.every((filter,i)=>i===1||filter==='none')&&backing.rows.every(row=>row.paint[6]==='none')&&
      backing.backdrop.paint[0]==='rgb(255, 255, 255)'&&backing.backdrop.paint[1]==='none'&&
      [backing.backdrop.paint,backing.backdrop.before,backing.backdrop.after].every(paint=>paint[6]==='none');
    if(owned&&typeof controlFilter==='function'){
      try{
        const proof=await controlFilter({error,input,coords});
        const result=assertCircuitFilterOnlyControl({...proof,error,input,coords});
        await reportFailure('Circuit Accordion filter-only causal witness: '+JSON.stringify({
          before,coords,result,owners:[proof.natural.owner,proof.isolated.owner,proof.restored.owner],
          strips:proof.strips,original:proof.natural.pixels.slice(0,18),isolated:proof.isolated.pixels.slice(0,18),
          restored:proof.restored.pixels.slice(0,18)
        }),error);
      }catch(controlError){
        if(controlError instanceof Error&&controlError.message==='actual native Circuit ambient filter owner unavailable'&&controlError.installReceipt){
          try{
            assertCircuitFilterInstallRejection(controlError.installReceipt);
            await reportFailure('Circuit Accordion filter-only install rejection: '+JSON.stringify(controlError.installReceipt),error);
          }catch{/* A malformed rejection receipt cannot replace the true error. */}
        }
        try{await reportFailure('Circuit Accordion filter-only control did not prove cause: '+String(controlError?.message??controlError).slice(0,500),error);}catch{}
      }
    }
  }catch{/* A failed diagnostic cannot replace or accept the original error. */}
}

// Failure-only evidence: decode a bounded depth from the same original PNG
// already used by the strict strip oracle. Never adjust its coordinates,
// source roles, one-/two-cell requirement, contrast floor or original error.
export async function rethrowCircuitSeamContrastFailure(error,input,coords,{
  readDepth,readBacking,controlFilter,reportFailure=line=>process.stderr.write(line+'\n')
}={}){
  const {before,after,kind,peer,pixels,label}=input;
  await reportCircuitForcedQuietFailure(error,input,coords,{readDepth,readBacking,controlFilter,reportFailure});
  if(error instanceof assert.AssertionError&&kind==='seam'&&label==='bottom seam @1440'&&before.width===1440&&
     !before.effects&&!before.reduced&&!before.forced&&error.message.startsWith(label+' real physical contrast ')){
    try{
      assert.deepEqual(after,before);
      assert.throws(()=>assertCircuitStrip(input),candidate=>candidate instanceof assert.AssertionError&&candidate.message===error.message);
      const normalY=Math.round(before.box[3])-1,x=coords.peer[0];
      const original=circuitSeamStrips(before.box).find(q=>q.peer[0]===x);
      assert.ok(original);
      assert.deepEqual(coords.peer,original.peer);
      assert.deepEqual(coords.points,original.points);
      const depthPoints=Array.from({length:13},(_,i)=>[x,normalY-8+i]);
      assert.ok(depthPoints.every(([px,py])=>px>=0&&px<before.width&&py>=0&&py<before.height));
      const depth=await readDepth(depthPoints);
      assert.ok(Array.isArray(depth)&&depth.length===depthPoints.length&&depth.every(p=>valid(p)&&p[3]===255));
      const at=point=>depth[point[1]-depthPoints[0][1]];
      assert.deepEqual(at(coords.peer),peer);
      for(const [i,point]of coords.points.entries())assert.deepEqual(at(point),pixels[i]);
      const ratio=relativePixelContrast(pixels[1].slice(0,3),peer.slice(0,3));
      assert.equal(error.message,label+' real physical contrast '+ratio);
      await reportFailure('Circuit Accordion original seam contrast failure witness: '+JSON.stringify({
        label,before,after,role:before.edge,focusRole:before.focusInk,contrast:ratio,
        peer:{point:coords.peer,pixel:peer},strip:coords.points.map((point,i)=>({point,pixel:pixels[i]})),
        depth:depthPoints.map((point,i)=>({point,pixel:depth[i]}))
      }),error);
    }catch{/* The original strict strip error remains authoritative. */}
  }
  throw error;
}

function readPixels(data,width,height,positions){
  return createImageBitmap(new Blob([Uint8Array.from(atob(data),c=>c.charCodeAt(0))],{type:'image/png'})).then(bmp=>{
    try{
      if(bmp.width!==width||bmp.height!==height)throw Error('Wrong Circuit Accordion screenshot viewport');
      const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
      const ctx=canvas.getContext('2d');ctx.drawImage(bmp,0,0);
      return positions.map(([x,y])=>[...ctx.getImageData(x,y,1,1).data]);
    }finally{bmp.close();}
  });
}
const mix=(a,b,p)=>a.slice(0,3).map((x,i)=>Math.round(x*p+b[i]*(1-p)));
const evidence=s=>({sameHost:s.sameHost,focused:s.focused,active:s.rows[0].active,forced:s.forced,reduced:s.reduced,effects:s.effects,
  dpr:s.dpr,width:s.width,height:s.height,rootType:s.rootType,box:s.rows[0].box,buttonBox:s.rows[0].buttonBox,iconBox:s.rows[0].iconBox,
  refs:s.rows[0].refs,ids:s.rows[0].ids,state:s.rows[0].state,shape:s.rows[0].shape,focus:s.rows[0].focus,focusInk:s.rows[0].focusInk,
  edge:s.rows[0].edge,text:s.rows[0].text,stroke:s.rows[0].stroke,motion:s.rows[0].motion,roles:s.roles,systemInk:s.systemInk,
  glyphInk:s.glyphInk,glyphStrokes:s.rows.map(row=>[row.disabled,row.stroke])});
export async function assertCircuitAccordion({send,evaluate,poll,settle,viewport,setMedia,click}){
  const call=(fn,...args)=>evaluate('('+fn.toString()+')('+args.map(x=>JSON.stringify(x)).join(',')+')');
  const live=(fn,...args)=>evaluate('('+fn.toString()+')(('+native.toString()+')('+[root,prior].map(x=>JSON.stringify(x)).join(',')+'),'+args.map(x=>JSON.stringify(x)).join(',')+')');
  const read=()=>live(snapshot,effects);
  const wait=(label,predicate)=>poll('Circuit Accordion '+label,async()=>{const s=await read();return s&&predicate(s)?s:null;});
  const key=async name=>{
    const [number,code]=({Tab:[9,'Tab'],ArrowDown:[40,'ArrowDown'],' ':[32,'Space']})[name];
    const input={key:name,code,windowsVirtualKeyCode:number,nativeVirtualKeyCode:number};
    await send('Input.dispatchKeyEvent',{type:'keyDown',...input,...(name===' '?{text:' ',unmodifiedText:' '}: {})});
    await send('Input.dispatchKeyEvent',{type:'keyUp',...input});
  };
  function check(s,width,open){
    assert.equal(s.width,width);assert.equal(s.dpr,1);assert.equal(s.rootType,'outline');assert.equal(s.rootRef,'DIV');
    assert.ok(s.page[0]<=s.page[1]+1,'native PCB rows fit real viewport');assert.equal(s.rows.length,3);assert.ok(s.sameHost);
    assert.deepEqual(s.rows[0].refs,['DIV','BUTTON','DIV'],'actual forwarded native refs');
    const ids=[];
    for(const [i,r] of s.rows.entries()){
      const expanded=i===0&&open,[l,,right]=r.box;
      assert.deepEqual(r.tags,['DIV','H3','BUTTON','button','DIV','region']);
      assert.ok(r.ids[0]&&r.ids[1]);assert.deepEqual(r.ids.slice(2),[r.ids[1],r.ids[0]]);ids.push(...r.ids.slice(0,2));
      assert.deepEqual(r.state,[expanded?'open':'closed',expanded?'open':'closed',String(expanded),expanded?'open':'closed',!expanded,expanded,true]);
      assert.equal(r.disabled,i===2);assert.ok(l>=0&&right<=s.page[1]+1&&right-l>=32);
      assert.deepEqual(r.shape,['none','0px','solid','1px','0px','0px','0px']);
      assert.deepEqual(r.marker,['svg',1,'true','false']);
      assert.deepEqual(r.motion.slice(4),[0,0],'no owned panel/host animation or retained exit');
    }
    assert.equal(new Set(ids).size,6);
    const r=s.rows[0];
    if(s.forced){
      assert.deepEqual(r.edge,s.systemInk[1],'native forced PCB CanvasText edge');
    }else{
      assert.ok(near(r.edge,mix(s.pcb[0],s.pcb[1],.58)),'actual authored seam mix');
      assert.ok(near(r.text,open?s.pcb[0]:mix(s.pcb[0],s.pcb[2],.70)),'actual authored closed/open label role');
      assert.ok(near(r.stroke,s.pcb[0]),'owned actual chevron trace role');
    }
  }
  async function paint(s){
    const r=s.rows[0],before=evidence(s);assert.deepEqual(before.focus.slice(0,3),['solid','2px','-3px']);
    if(s.forced){assert.equal(before.focus[3],s.roles[0],'actual system Highlight');assert.deepEqual(before.focusInk,s.systemInk[0]);}
    else assert.deepEqual(before.focusInk,s.pcb[0]);
    const [bl,t,br]=r.buttonBox,[il,it,ir,ib]=r.iconBox;
    const focusY=Math.round(t)+1,focusX=Math.floor((bl+br)/2);
    const strips=circuitSeamStrips(r.box);
    strips.push({label:'inset focus',kind:'focus',peer:[focusX,focusY+4],points:Array.from({length:5},(_,i)=>[focusX,focusY-2+i])});
    // The original mounted native chevron's own SVG, not a separate fixture.
    const x0=Math.ceil(il),y0=Math.ceil(it),x1=Math.floor(ir)-1,y1=Math.floor(ib)-1;
    const glyph=[];for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)glyph.push([x,y]);
    assert.ok(glyph.length>=180,'native 16px chevron fits screenshot');
    const glyphPeer=[x0+1,y0+1];
    const positions=[...strips.flatMap(q=>[q.peer,...q.points]),glyphPeer,...glyph];
    assert.ok(positions.every(([x,y])=>x>=0&&x<s.width&&y>=0&&y<s.height),'original native pixels in viewport');
    let ownerSettlement=null;
    const ownerPreflight=s.width===320&&s.forced&&!s.reduced&&s.effects;
    if(ownerPreflight){
      try{ownerSettlement=await live(awaitCircuitForcedColorOwner,before,root,effects);}
      catch(error){ownerSettlement={status:'unavailable',reason:String(error)};}
      console.log('Circuit Accordion original forced owner pre-A settlement: '+JSON.stringify(ownerSettlement));
    }
    const current=evidence(await read());assert.deepEqual(current,before,'native before screenshot settled');
    const {data}=await send('Page.captureScreenshot',{format:'png',fromSurface:true,captureBeyondViewport:false});
    const after=evidence(await read());
    const pixels=await call(readPixels,data,s.width,s.height,positions);
    let cursor=0;
    const ratios=[];
    for(const q of strips){
      const peer=pixels[cursor++],strip=pixels.slice(cursor,cursor+=q.points.length);
      const input={before,after,kind:q.kind,peer,pixels:strip,label:q.label+' @'+s.width};
      try{ratios.push(assertCircuitStrip(input));}
      catch(error){await rethrowCircuitSeamContrastFailure(error,input,q,{
        readDepth:points=>call(readPixels,data,s.width,s.height,points),
        readBacking:coords=>live(readCircuitForcedSeamBacking,coords),
        controlFilter:async()=>{
          const readOwner=()=>live(circuitFilterOwner,'read');
          const settledOwner=async(label,filter)=>{
            const qualified=value=>value?.same&&!value.running&&value.filter===filter;
            await poll('Circuit Accordion failure-only '+label,async()=>qualified(await readOwner()));
            await settle();const value=await readOwner();assert.ok(qualified(value),label);return value;
          };
          const capture=async owner=>{
            const pre=evidence(await read());assert.deepEqual(pre,before);
            assert.deepEqual(await readOwner(),owner);
            const {data:controlData}=await send('Page.captureScreenshot',{format:'png',fromSurface:true,captureBeyondViewport:false});
            const post=evidence(await read());assert.deepEqual(post,before);
            assert.deepEqual(await readOwner(),owner);
            const sample=await call(readPixels,controlData,s.width,s.height,positions);
            return {owner,before:pre,after:post,pixels:sample};
          };
          let rejectedInstall=false;
          try{
            const owner=await live(circuitFilterOwner,'install');
            if(owner?.installRejected===true){
              rejectedInstall=true;
              throw Object.assign(Error('actual native Circuit ambient filter owner unavailable'),{installReceipt:owner.receipt});
            }
            assert.deepEqual(evidence(await read()),before);
            const natural={owner,before,after,pixels};
            await live(circuitFilterOwner,'isolate');
            const isolatedOwner=await settledOwner('native scoped ambient filter is isolated','none');
            const isolated=await capture(isolatedOwner);
            await live(circuitFilterOwner,'restore');
            const restoredOwner=await settledOwner('native ambient filter and original inline style restore',circuitNaturalFilter);
            const restored=await capture(restoredOwner);
            return {strips,positions,natural,isolated,restored};
          }finally{if(!rejectedInstall)await live(circuitFilterOwner,'clear');}
        }
      });}
    }
    const peer=pixels[cursor++],patch=pixels.slice(cursor),stroke=r.stroke;
    assert.ok(valid(peer)&&peer[3]===255&&valid(stroke)&&stroke[3]>0);
    const ink=stroke.slice(0,3).map((x,i)=>Math.round((x*stroke[3]+peer[i]*(255-stroke[3]))/255));
    // Diagonal 2/24 strokes at 16px have anti-aliased corners. A real
    // core stroke must contribute >=80% of the native role at >=3:1 contrast.
    const vec=ink.map((x,i)=>x-peer[i]),d=vec.reduce((n,x)=>n+x*x,0);
    assert.ok(d>0,'actual glyph role is distinct from backing');
    const marks=patch.filter(pixel=>{
      if(!valid(pixel)||pixel[3]!==255)return false;
      const delta=pixel.slice(0,3).map((v,i)=>v-peer[i]);
      const a=delta.reduce((n,v,i)=>n+v*vec[i],0)/d;
      const residual=Math.max(...delta.map((v,i)=>Math.abs(v-a*vec[i])));
      return a>=.8&&a<=1.05&&residual<=3&&relativePixelContrast(pixel.slice(0,3),peer.slice(0,3))>=3;
    });
    assert.ok(marks.length>=4,'actual owned chevron has four role-bearing core pixels '+JSON.stringify({stroke,peer,marks:marks.length}));
    const labelRatio=relativePixelContrast(r.text.slice(0,3),peer.slice(0,3));
    assert.ok(labelRatio>=4.5,'actual label role against measured native backing');
    if(s.forced){
      assertCircuitForcedGlyphRoles(before,after);
      console.log('Circuit Accordion actual forced owned SVG system roles: '+JSON.stringify({ink:before.glyphInk,rows:before.glyphStrokes}));
    }
    // The original physical seam/focus/glyph/label checks above remain
    // authoritative. An unsuccessful pre-A wait cannot replace their error
    // or falsely bless a successful capture as a settled owner.
    if(ownerPreflight){
      assertCircuitForcedOwnerSettlement(ownerSettlement);
      console.log('Circuit Accordion original strict forced paint passed after '+ownerSettlement.status+' owner pre-A settlement');
    }
    console.log('Circuit Accordion '+s.width+'px '+(s.forced?'forced':s.reduced?'reduced':s.effects?'on':'off')+
      ' native seam/focus physical '+ratios.map(n=>n.toFixed(2)).join('/')+':1; chevron '+marks.length+' core cells; label role '+labelRatio.toFixed(2)+':1');
  }
  async function exercise(width,mode){
    assert.equal(await live(begin),true,'actual preceding native disclosure focused');
    await key('Tab');
    const first=await wait('trusted first PCB focus',x=>x.focused&&x.rows[0].active);
    check(first,width,false);await paint(first);
    await key('ArrowDown');await wait('second native row focus',x=>x.rows[1].active);
    await key('ArrowDown');await wait('disabled native row skipped',x=>x.rows[0].active&&!x.rows[2].active);
    const powered=mode==='on',endpoint=(s,open)=>s.rows[0].motion[0]===(open?'180deg':'none')&&s.rows[0].motion[3]===0;
    const count=(s,n)=>s.events.filter(e=>e[0]==='transitionend'&&e[1]===4&&e[2]==='rotate'&&e[3]).length===n;
    await key(' ');await settle();
    const opened=powered?await wait('owned finite native opening rotation',s=>endpoint(s,true)&&count(s,1)):await read();
    check(opened,width,true);assert.ok(endpoint(opened,true));
    assert.equal(opened.rows[0].filter!=='none',powered||mode==='reduced','only owned powered ordinary glow, never forced/off');
    if(powered)assert.deepEqual(opened.rows[0].motion.slice(1,3),['rotate','0.16s']);
    if(mode==='reduced'||mode==='forced')assert.equal(opened.rows[0].motion[1],'none');
    if(mode==='off')assert.equal(opened.rows[0].motion[2],'0s');
    await key(' ');await settle();
    const closed=powered?await wait('owned finite native closing rotation',s=>endpoint(s,false)&&count(s,2)):await read();
    check(closed,width,false);assert.ok(endpoint(closed,false));
    assert.deepEqual(closed.events.filter(e=>e[0]==='keydown'||e[0]==='click'),
      [['keydown',0,'Tab',true,null],['keydown',1,'ArrowDown',true,null],['keydown',2,'ArrowDown',true,null],
       ['keydown',1,' ',true,null],['click',1,null,true,0],['keydown',1,' ',true,null],['click',1,null,true,0]]);
    assert.deepEqual(closed.events.filter(e=>e[0].startsWith('transition')),
      powered?['transitionrun','transitionend','transitionrun','transitionend'].map(e=>[e,4,'rotate',true,null]):[]);
  }
  const enabled=()=>evaluate('document.querySelector('+JSON.stringify(effects)+').getAttribute("aria-pressed")==="true"');
  const initial=await enabled();
  const configure=async(width,mode)=>{
    await viewport(width);await setMedia(mode==='forced',mode==='reduced');
    if(await enabled()!==(mode!=='off'))await click(effects);
    await wait('actual preference and powered mode',s=>s.effects===(mode!=='off')&&s.forced===(mode==='forced')&&s.reduced===(mode==='reduced')&&
      s.rows[0].motion[0]==='none'&&s.rows[0].motion[3]===0);
    await call(selector=>document.querySelector(selector).scrollIntoView({block:'center',behavior:'instant'}),root);
    await settle();await exercise(width,mode);
  };
  try{
    for(const [width,mode] of [[1440,'off'],[1440,'on'],[320,'reduced'],[320,'forced']])await configure(width,mode);
  }finally{
    await evaluate('window.__ariseCircuitAccordion?.stop(); delete window.__ariseCircuitAccordion;');
    await setMedia(false,false);await viewport(1440);
    if(await enabled()!==initial)await click(effects);
  }
}
