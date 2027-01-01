import assert from 'node:assert/strict';
import { relativePixelContrast } from './outline-pixel-contract.mjs';

const family = name => 'main [data-showcase-family="' + name + '"] [data-showcase-preview] [data-type][data-orientation="vertical"]';
const root = family('tech-panel');
const origin = family('tactical-hud') + ' > [data-state]:last-child > h3 > button';
const marker = '[data-tech-accordion-indicator]';
const effects = 'button[aria-label="Effects"]';

function readNative(root, origin, marker) {
  const group=document.querySelector(root), prior=document.querySelector(origin);
  if (!group||!prior) return null;
  const rows=[...group.children].map(item=>{
    const heading=item.querySelector(':scope > h3'),button=heading?.querySelector(':scope > button');
    const icon=button?.querySelector(marker);
    const control=button?.getAttribute('aria-controls'),panel=control&&document.getElementById(control);
    return {item,heading,button,icon,panel};
  });
  if(!rows.length||rows.some(({button,icon,panel})=>!button||!icon||!panel))return null;
  return {group,prior,rows};
}

function readState(dom, effects) {
  if (!dom) return null;
  const asBox=el=>{const {left,top,right,bottom}=el.getBoundingClientRect();return [left,top,right,bottom];};
  const ink=document.createElement('canvas').getContext('2d');
  const rgba=color=>{ink.clearRect(0,0,1,1);ink.fillStyle=color;ink.fillRect(0,0,1,1);return [...ink.getImageData(0,0,1,1).data];};
  const rgb=color=>rgba(color).slice(0,3);
  const data=dom.rows.map(({item,heading,button,icon,panel})=>{
    const shape=getComputedStyle(item),focus=getComputedStyle(button),motion=getComputedStyle(icon);
    return {
      tags:[item.tagName,heading.tagName,button.tagName,button.type,panel.tagName,panel.getAttribute('role')],
      ids:[button.id,button.getAttribute('aria-controls'),panel.id,panel.getAttribute('aria-labelledby')],
      disclosure:[item.dataset.state,button.getAttribute('aria-expanded'),panel.hidden,panel.getClientRects().length>0,item.contains(panel)],
      unavailable:button.disabled,active:document.activeElement===button&&button.matches(':focus-visible'),
      outline:[focus.outlineStyle,focus.outlineWidth,focus.outlineOffset,focus.outlineColor],
      box:asBox(item),buttonBox:asBox(button),edge:rgb(shape.borderTopColor),focusInk:rgb(focus.outlineColor),focusPaint:rgba(focus.outlineColor),
      shape:[shape.clipPath,shape.borderRadius,shape.borderTopStyle,shape.borderWidth],
      chevron:[icon.localName,button.querySelectorAll('[data-tech-accordion-indicator]').length,icon.getAttribute('aria-hidden'),icon.getAttribute('focusable')],
      motion:[motion.rotate,motion.transitionProperty,motion.transitionDuration,icon.getAnimations().length,panel.getAnimations().length],
    };
  });
  const color=document.createElement('span');
  color.style.cssText='color:Highlight;position:fixed;width:0;height:0';document.body.append(color);
  const highlight=getComputedStyle(color).color;color.remove();
  return {data,highlight,highlightPaint:rgba(highlight),focused:document.hasFocus(),dpr:devicePixelRatio,width:innerWidth,height:innerHeight,
    scrollWidth:document.documentElement.scrollWidth,clientWidth:document.documentElement.clientWidth,
    effects:document.querySelector(effects).getAttribute('aria-pressed')==='true',
    forced:matchMedia('(forced-colors: active)').matches,reduced:matchMedia('(prefers-reduced-motion: reduce)').matches,
    events:window.__ariseTechAccordion?.events??[]};
}

function trace(dom) {
  window.__ariseTechAccordion?.stop();
  const events=[],types=['keydown','click','transitionrun','transitionend','transitioncancel'];
  const targets=[dom.prior,...dom.rows.map(row=>row.button),...dom.rows.map(row=>row.icon)];
  const listener=e=>{
    const index=targets.indexOf(e.target);
    if(index<0)return;
    events.push([e.type,index,e.key??e.propertyName??null,e.isTrusted,e.type==='click'?e.detail:null]);
  };
  for(const name of types)document.addEventListener(name,listener,true);
  window.__ariseTechAccordion={events,rows:dom.rows,stop(){for(const name of types)document.removeEventListener(name,listener,true);}};
  dom.prior.focus();
  return dom.prior===document.activeElement&&document.hasFocus();
}

async function readPixels(data,width,height,positions) {
  const bmp=await createImageBitmap(new Blob([Uint8Array.from(atob(data),ch=>ch.charCodeAt(0))],{type:'image/png'}));
  try {
    if(bmp.width!==width||bmp.height!==height)throw Error('Wrong Tech Panel screenshot viewport');
    const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
    const ctx=canvas.getContext('2d');ctx.drawImage(bmp,0,0);
    return positions.map(([x,y])=>[...ctx.getImageData(x,y,1,1).data]);
  } finally {bmp.close();}
}


export function assertForcedTechFocusStrip({before,after,peer,strip,label}) {
  const detail=label+' actual '+JSON.stringify({before,after,peer,strip});
  assert.deepEqual(after,before,'forced native focus witness changed during capture: '+detail);
  assert.ok(before.active&&before.sameHost&&before.forced,'original focused native host and forced media: '+detail);
  assert.equal(before.outline[3],before.systemColor,'actual native forced Highlight role: '+detail);
  assert.deepEqual(before.outline.slice(0,3),['solid','2px','-4px'],'original native outline geometry');
  assert.deepEqual(before.ink,before.systemInk,'actual computed outline RGBA matches resolved system Highlight: '+detail);
  const valid=rgba=>Array.isArray(rgba)&&rgba.length===4&&rgba.every(v=>Number.isInteger(v)&&v>=0&&v<=255);
  assert.ok(valid(before.ink)&&before.ink[3]>0,'actual resolved Highlight has valid measured nonzero alpha: '+detail);
  assert.ok(valid(peer)&&peer[3]===255&&strip.length===5&&strip.every(p=>valid(p)&&p[3]===255),
    'original five physical probes have an opaque local backing: '+detail);
  // Native system colors may be translucent. Source-over the measured
  // backing with the actual computed outline alpha, not an assumed role alpha.
  const expected=before.ink.slice(0,3).map((channel,i)=>Math.round((channel*before.ink[3]+peer[i]*(255-before.ink[3]))/255));
  const painted=strip.map((pixel,i)=>pixel.slice(0,3).every((v,k)=>Math.abs(v-expected[k])<=3)?i:-1).filter(i=>i>=0);
  assert.equal(painted.length,2,'exact two physical forced outline pixels: '+detail);
  assert.equal(painted[1]-painted[0],1,'continuous two-pixel forced outline: '+detail);
  for(const [i,pixel] of strip.entries())if(!painted.includes(i))assert.deepEqual(pixel,peer,'quiet backing remains exact: '+detail);
  const ratios=painted.map(i=>relativePixelContrast(strip[i].slice(0,3),peer.slice(0,3)));
  for(const ratio of ratios)assert.ok(ratio>=3,'actual forced outline paint contrast '+ratio.toFixed(2)+':1 '+detail);
  return Math.min(...ratios);
}

export async function assertTechPanelAccordion({send,evaluate,poll,settle,viewport,setMedia,click}) {
  const call=(fn,...args)=>evaluate('('+fn.toString()+')('+args.map(x=>JSON.stringify(x)).join(',')+')');
  const withDom=(fn,...args)=>evaluate('('+fn.toString()+')(('+readNative.toString()+')('+[root,origin,marker].map(x=>JSON.stringify(x)).join(',')+'),'+args.map(x=>JSON.stringify(x)).join(',')+')');
  let last=null;
  const spin=(label,ready)=>poll('Tech Panel Accordion '+label,async()=>{
    last=await withDom(readState,effects);return last&&ready(last)?last:null;
  }).catch(error=>{throw new Error('Tech Panel Accordion '+label+': '+JSON.stringify(last),{cause:error});});
  const key=async(name)=>{
    const [number,code]=({Tab:[9,'Tab'],ArrowDown:[40,'ArrowDown'],' ':[32,'Space']})[name];
    const input={key:name,code,windowsVirtualKeyCode:number,nativeVirtualKeyCode:number};
    await send('Input.dispatchKeyEvent',{type:'keyDown',...input,...(name===' '?{text:' ',unmodifiedText:' '}: {})});
    await send('Input.dispatchKeyEvent',{type:'keyUp',...input});
  };
  const select=async()=>{
    assert.equal(await withDom(trace),true,'predecessor is native and focused');
    await key('Tab');
    return spin('trusted first native focus',s=>s.focused&&s.data[0].active);
  };
  function check(s,width,expanded=false) {
    assert.equal(s.width,width);
    assert.ok(s.scrollWidth<=s.clientWidth+1,'Tech rack does not force horizontal scroll');
    assert.equal(s.dpr,1);assert.equal(s.data.length,3);
    const ids=[];
    for(const [i,row] of s.data.entries()){
      const open=i===0&&expanded,[left,,right]=row.box;
      assert.ok(left>=0&&right<=s.clientWidth+1&&right-left>=32,'rack fits its real gallery viewport');
      assert.deepEqual(row.tags,['DIV','H3','BUTTON','button','DIV','region']);
      assert.ok(row.ids[0]&&row.ids[1]);assert.deepEqual(row.ids.slice(2),[row.ids[1],row.ids[0]]);
      ids.push(...row.ids.slice(0,2));
      assert.deepEqual(row.disclosure,[open?'open':'closed',String(open),!open,open,true]);
      assert.equal(row.unavailable,i===2);
      assert.deepEqual(row.shape,['none','0px','solid','1px']);
      assert.deepEqual(row.chevron,['svg',1,'true','false']);
      assert.equal(row.motion[4],0,'no native region or retained height animation');
    }
    assert.equal(new Set(ids).size,6,'three independent native trigger/content links');
  }
  const forcedEvidenceFrom=(state,row,sameHost)=>({
    active:state.focused&&row.active,sameHost,forced:state.forced,box:row.buttonBox,
    viewport:[state.width,state.height,state.dpr],outline:row.outline,
    ink:row.focusPaint,systemColor:state.highlight,systemInk:state.highlightPaint,
  });
  const forcedEvidence=async()=>{
    const live=await withDom(readState,effects);
    const sameHost=await withDom(dom=>Object.keys(dom.rows[0]).every(k=>dom.rows[0][k]===window.__ariseTechAccordion.rows[0][k]));
    return forcedEvidenceFrom(live,live.data[0],sameHost);
  };
  async function paint(row,state,focus) {
    const [l,t,r,b]=focus?row.buttonBox:row.box;
    const rgb=focus?row.focusInk:row.edge;
    const x=Math.floor((l+r)/2),y=Math.floor((t+b)/2);
    const f=Math.floor;
    const strips=focus
      ? [{at:[x,t+2],along:[0,1],peer:[x,t+9],length:5,pixels:2}]
      : [
          {at:[x,t-1],along:[0,1],peer:[x,t+8],length:4,pixels:1},
          {at:[x,b-2],along:[0,1],peer:[x,b-8],length:4,pixels:1},
          {at:[l-1,y],along:[1,0],peer:[l+8,y],length:4,pixels:1},
          {at:[r-2,y],along:[1,0],peer:[r-8,y],length:4,pixels:1},
          ...[[l,t,1,1],[r,t,-1,1],[l,b,1,-1],[r,b,-1,-1]].map(([a,c,dx,dy])=>(
            {at:[a+3*dx,c-2],along:[0,1],peer:[a+8*dx,c+8*dy],length:5,pixels:1}
          )),
        ];
    // Compare stock paint on each straight segment and near each native corner.
    // The strip searches at most one raster-rounded position around a CSS edge.
    const positions=strips.flatMap(({at,along,peer,length})=>[peer.map(f),...Array.from({length},(_,i)=>at.map((v,j)=>f(v+i*along[j])))]);
    assert.ok(positions.every(([xx,yy])=>xx>=0&&yy>=0&&xx<state.width&&yy<state.height),'all physical rack probes in viewport');
    const nativeForcedFocus=focus&&state.forced;
    const before=nativeForcedFocus?await forcedEvidence():null;
    if(nativeForcedFocus)assert.deepEqual(before,forcedEvidenceFrom(state,row,true),'actual original forced native focus before capture');
    const {data}=await send('Page.captureScreenshot',{format:'png',fromSurface:true,captureBeyondViewport:false});
    const after=nativeForcedFocus?await forcedEvidence():null;
    const samples=await call(readPixels,data,state.width,state.height,positions);
    if(nativeForcedFocus)return assertForcedTechFocusStrip({before,after,peer:samples[0],strip:samples.slice(1),label:'Tech forced focus @'+state.width}).toFixed(2);
    const pixels=samples.map(pixel=>pixel.slice(0,3));
    let n=0;
    const ratios=[];
    for(const {length,pixels:expected} of strips){
      const peer=pixels[n++],strip=pixels.slice(n,n+=length);
      const painted=strip.filter(actual=>actual.every((value,i)=>Math.abs(value-rgb[i])<=3));
      assert.equal(painted.length,expected,
        'exact physical '+(focus?'focus':'unclipped rack')+' width @'+state.width+' actual '+JSON.stringify({rgb,strip}));
      for(const sample of painted){
        const ratio=relativePixelContrast(sample,peer);
        assert.ok(ratio>=3,'physical rack/focus ink against the adjacent native fill: '+ratio.toFixed(2)+':1');
        ratios.push(ratio);
      }
    }
    return Math.min(...ratios).toFixed(2);
  }
  async function exercise(width,mode) {
    const first=await select();check(first,width);
    assert.deepEqual(first.data[0].outline.slice(0,3),['solid','2px','-4px']);
    if(mode==='forced')assert.equal(first.data[0].outline[3],first.highlight,'actual forced Highlight');
    const focusContrast=await paint(first.data[0],first,true);
    await key('ArrowDown');await spin('second native trigger',s=>s.data[1].active);
    await key('ArrowDown');await spin('skip disabled and return to first',s=>s.data[0].active&&!s.data[2].active);
    await key(' ');
    const live=mode==='on';
    const still=(row,rotate)=>row.motion[0]===rotate&&row.motion[3]===0;
    const ended=(s,n)=>s.events.filter(e=>e[0]==='transitionend'&&e[1]===4&&e[2]==='rotate').length===n;
    await settle();
    const nativeOpen=await withDom(readState,effects);
    check(nativeOpen,width,true);
    if(!live)assert.ok(still(nativeOpen.data[0],'180deg'),'quiet native opening is already at the static endpoint');
    const open=live?await spin('trusted completes first owned rotation',s=>still(s.data[0],'180deg')&&ended(s,1)):nativeOpen;
    if(live)assert.deepEqual(open.data[0].motion.slice(1,3),['rotate','0.16s'],'only the owned rotate property uses the 160ms transition');
    if(mode==='reduced'||mode==='forced')assert.equal(open.data[0].motion[1],'none');
    if(mode==='off')assert.equal(open.data[0].motion[2],'0s');
    await key(' ');
    await settle();
    const nativeClosed=await withDom(readState,effects);
    check(nativeClosed,width);
    if(!live)assert.ok(still(nativeClosed.data[0],'none'),'quiet native closing is already at the static endpoint');
    const closed=live?await spin('trusted completes second owned rotation',s=>still(s.data[0],'none')&&ended(s,2)):nativeClosed;
    const keyboard=closed.events.filter(e=>e[0]==='keydown'||e[0]==='click');
    assert.deepEqual(keyboard,[['keydown',0,'Tab',true,null],['keydown',1,'ArrowDown',true,null],['keydown',2,'ArrowDown',true,null],
      ['keydown',1,' ',true,null],['click',1,null,true,0],['keydown',1,' ',true,null],['click',1,null,true,0]]);
    const transitions=closed.events.filter(e=>e[0].startsWith('transition'));
    assert.deepEqual(transitions,live?['transitionrun','transitionend','transitionrun','transitionend'].map(name=>[name,4,'rotate',true,null]):[]);
    assert.equal(await withDom(dom=>dom.rows.every((row,i)=>Object.keys(row).every(k=>row[k]===window.__ariseTechAccordion.rows[i][k]))),true,'ordinary native hosts are stable through toggles');
    console.log('Tech Panel Accordion '+width+'px '+mode+' native focus physical contrast '+focusContrast+':1');
  }

  try {
    for(const width of [1440,320]){
      await viewport(width);await setMedia(false,false);
      if(await evaluate('document.querySelector('+JSON.stringify(effects)+').getAttribute("aria-pressed")==="true"')) await click(effects);
      const closed=await spin('actual gallery rack with Effects Off',s=>!s.effects&&s.data[0].motion[2]==='0s');
      check(closed,width);
      await call(selector=>document.querySelector(selector).scrollIntoView({block:'center',behavior:'instant'}),root);
      await settle();
      const settled=await withDom(readState,effects);
      const contrast=await paint(settled.data[0],settled,false);
      console.log('Tech Panel Accordion '+width+'px physical native rack contrasting seam '+contrast+':1');
      await exercise(width,'off');
      await click(effects);await spin('actual Effects On chevron',s=>s.effects&&s.data[0].motion[2]==='0.16s');
      await exercise(width,'on');
    }
    await setMedia(false,true);await spin('reduced-only media',s=>s.reduced&&!s.forced);await exercise(320,'reduced');
    await setMedia(true,false);await spin('forced-only media',s=>s.forced&&!s.reduced);await exercise(320,'forced');
  } finally {
    await evaluate('window.__ariseTechAccordion?.stop(); delete window.__ariseTechAccordion;');
    await viewport(1440);await setMedia(false,false);
  }
}
