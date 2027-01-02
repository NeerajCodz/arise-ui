import assert from 'node:assert/strict';
import { relativePixelContrast } from './outline-pixel-contract.mjs';

const rootSelector='#slider-tactical-hud',lease='__ariseTacticalSlider';
const modeSelector='[data-tactical-range-mode]',typeSelector='.arise-docs-showcase-controls select:has(option[value="vertical"])';
const directionSelector='[data-tactical-slider-demo] select[aria-label="Tactical direction"]',paletteSelector='[data-tactical-slider-demo] select[aria-label="Tactical palette"]';
const rgba=c=>Array.isArray(c)&&c.length===4&&c.every(n=>Number.isInteger(n)&&n>=0&&n<=255);
const opaque=c=>rgba(c)&&c[3]===255;
const same=(a,b)=>rgba(a)&&rgba(b)&&a.every((n,i)=>n===b[i]);
const near=(a,b,tolerance=2)=>opaque(a)&&opaque(b)&&a.slice(0,3).every((n,i)=>Math.abs(n-b[i])<=tolerance);
const over=(source,back)=>[...back.slice(0,3).map((n,i)=>Math.round((source[i]*source[3]+n*(255-source[3]))/255)),255];
const contrast=(a,b)=>relativePixelContrast(a.slice(0,3),b.slice(0,3));
const mid=([l,t,r,b])=>[(l+r)/2,(t+b)/2];
const approx=(a,b,t=.75)=>Math.abs(a-b)<=t;
const rangeName='hud-range[]';

function readSlider(install=false){
  const root=document.querySelector('#slider-tactical-hud'),demo=root?.closest('[data-tactical-slider-demo]'),form=root?.closest('form');
  const track=root?.querySelector(':scope > .overflow-hidden'),range=track?.querySelector(':scope > [data-orientation]');
  const thumbs=[...root?.querySelectorAll('[role=slider]')??[]],mode=demo?.querySelector('[data-tactical-range-mode]'),
    direction=demo?.querySelector('select[aria-label="Tactical direction"]'),palette=demo?.querySelector('select[aria-label="Tactical palette"]');
  if(!(root instanceof HTMLSpanElement)||!(form instanceof HTMLFormElement)||!(track instanceof HTMLSpanElement)||!(range instanceof HTMLSpanElement)||
     !(mode instanceof HTMLButtonElement)||!(direction instanceof HTMLSelectElement)||!(palette instanceof HTMLSelectElement)||!thumbs.length)return null;
  const wrapper=root.parentElement,controlsRow=wrapper?.nextElementSibling;
  if(!(wrapper instanceof HTMLDivElement)||!(controlsRow instanceof HTMLDivElement))return null;
  const inputs=[...form.elements].filter(e=>e instanceof HTMLInputElement&&e.name.startsWith('hud-range'));
  const saved=window.__ariseTacticalSlider;
  if(install){
    saved?.cleanup();
    const events=[],observe=e=>events.push([e.type,e.code??e.key??null,e.isTrusted,thumbs.indexOf(e.target)]);
    root.addEventListener('keydown',observe);
    window.__ariseTacticalSlider={root,track,range,thumbs,form,inputs,mode,direction,palette,wrapper,controlsRow,events,cleanup:()=>root.removeEventListener('keydown',observe)};
  }
  const held=window.__ariseTacticalSlider,canvas=document.createElement('canvas');canvas.width=canvas.height=1;
  const ctx=canvas.getContext('2d'),decode=value=>{
    if(!CSS.supports('color',value))return null;
    ctx.clearRect(0,0,1,1);ctx.fillStyle=value;ctx.fillRect(0,0,1,1);return [...ctx.getImageData(0,0,1,1).data];
  };
  const swatch=document.createElement('i');swatch.style.cssText='position:fixed;visibility:hidden;pointer-events:none;forced-color-adjust:none';
  document.body.append(swatch);const system={};
  try{for(const role of ['Canvas','ButtonFace','ButtonText','Highlight']){swatch.style.color=role;system[role]=decode(getComputedStyle(swatch).color);}}
  finally{swatch.remove();}
  const box=node=>{const r=node.getBoundingClientRect();return[r.left,r.top,r.right,r.bottom];};
  const style=getComputedStyle(root),token=(s,key)=>decode(s.getPropertyValue(key).trim());
  const roles={base:token(style,'--th-bg'),surface:token(style,'--th-surface'),accent:token(style,'--th-primary'),text:token(style,'--th-text'),
    pair:token(style,'--df-accent-foreground'),ring:token(style,'--df-ring'),bracket:token(style,'--th-bracket'),pip:token(style,'--th-pip'),
    quiet:decode('color-mix(in oklab, '+style.getPropertyValue('--th-bg').trim()+' 50%, transparent)')};
  const paint=node=>{const s=getComputedStyle(node),b=box(node),m=[(b[0]+b[2])/2,(b[1]+b[3])/2],hit=document.elementFromPoint(...m);
    const sizes=s.backgroundSize.split(',').map(v=>{const n=v.trim().split(/\s+/).map(parseFloat);return n.length===1?[n[0],n[0]]:n;});
    return {box:b,background:decode(s.backgroundColor),bracket:token(s,'--th-bracket'),pip:token(s,'--th-pip'),sizes,
      layers:(s.backgroundImage.match(/linear-gradient\(/g)??[]).length,outline:[s.outlineStyle,parseFloat(s.outlineWidth),parseFloat(s.outlineOffset)],
      outlineInk:decode(s.outlineColor),border:['Top','Right','Bottom','Left'].map(side=>[parseFloat(s['border'+side+'Width']),decode(s['border'+side+'Color'])]),
      radii:['TopLeft','TopRight','BottomRight','BottomLeft'].map(side=>parseFloat(s['border'+side+'Radius'])),adjust:s.forcedColorAdjust,
      transition:s.transitionProperty,pending:node.getAnimations().some(a=>a.pending||a.playState==='running'),hit:hit===node||node.contains(hit)};
  };
  const peers=[...document.querySelectorAll('[data-showcase-family] [role=slider]')].length,orientation=root.dataset.orientation;
  const wrapperStyle=getComputedStyle(wrapper),clearance={
    same:held?.wrapper===wrapper&&held?.controlsRow===controlsRow&&wrapper.isConnected&&controlsRow.isConnected,
    controlsActual:wrapper.parentElement===form&&controlsRow.parentElement===form&&wrapper.firstElementChild===root&&wrapper.nextElementSibling===controlsRow&&
      controlsRow.contains(mode)&&controlsRow.contains(direction)&&controlsRow.contains(palette),
    wrapperClass:wrapper.className,display:wrapperStyle.display,alignItems:wrapperStyle.alignItems,minHeight:parseFloat(wrapperStyle.minHeight),
    wrapperBox:box(wrapper),controlsBox:box(controlsRow),
  };
  return {sameRoot:held?.root===root,sameParts:held?.track===track&&held?.range===range&&held?.form===form&&held?.mode===mode&&held?.direction===direction&&held?.palette===palette,
    sameThumbs:held?.thumbs.length===thumbs.length&&thumbs.every((t,i)=>held.thumbs[i]===t),sameFirst:held?.thumbs[0]===thumbs[0],sameInputs:held?.inputs.length===inputs.length&&inputs.every((t,i)=>held.inputs[i]===t),
    priorDisconnected:!!held&&held.root!==root&&!held.root.isConnected&&!held.track.isConnected&&held.thumbs.every(t=>!t.isConnected),
    rootLabel:root.getAttribute('aria-label'),native:[root.tagName,root.dataset.tacticalSliderRef,orientation,root.dir],variant:demo.dataset.tacticalSliderVariant,mode:[mode.getAttribute('aria-pressed'),mode.type],
    controls:[direction.value,palette.value],thumbs:thumbs.map(t=>({tag:t.tagName,role:t.getAttribute('role'),label:t.getAttribute('aria-label'),min:t.getAttribute('aria-valuemin'),
      max:t.getAttribute('aria-valuemax'),value:t.getAttribute('aria-valuenow'),orientation:t.getAttribute('aria-orientation'),tab:t.tabIndex,focus:document.activeElement===t&&t.matches(':focus-visible'),paint:paint(t)})),
    inputs:inputs.map(i=>[i.tagName,i.name,i.value,i.form===form,i.style.display]),data:[...new FormData(form)],peers,
    width:innerWidth,height:innerHeight,dpr:devicePixelRatio,page:document.documentElement.scrollWidth,
    forced:matchMedia('(forced-colors: active)').matches,reduced:matchMedia('(prefers-reduced-motion: reduce)').matches,
    track:paint(track),range:paint(range),rootBox:box(root),roles,system,events:held?.events??[],clearance,
  };
}

const sizes=(corner,pip)=>[...Array.from({length:8},()=>[corner,corner]),...Array.from({length:4},()=>[pip,pip])];
// Gallery-only clearance for the original horizontal 8px rail and 20px
// square thumbs. Reserve a 28px cross-axis envelope (2px outline + 2px
// offset on each side) before the existing 8px controls-row gap. The native
// Slider and all original physical coordinates/oracles remain unchanged.
export function verifyTacticalHorizontalClearance(s){
  const c=s?.clearance,vertical=s?.native?.[2]==='vertical';
  if(vertical){
    assert.ok(c?.same&&c.controlsActual&&c.wrapperClass==='w-full flex justify-center','Tactical gallery vertical wrapper unchanged');
    return;
  }
  const name='Tactical gallery horizontal focus clearance';
  assert.ok(c?.same&&c.controlsActual&&c.wrapperClass==='w-full flex min-h-7 items-center justify-center'&&
    c.display==='flex'&&c.alignItems==='center'&&c.minHeight===28,name+' actual original horizontal wrapper and adjacent controls');
  const valid=box=>Array.isArray(box)&&box.length===4&&box.every(Number.isFinite)&&box[2]>box[0]&&box[3]>box[1];
  assert.ok([c.wrapperBox,c.controlsBox,s.rootBox,s.track.box,...s.thumbs.map(t=>t.paint.box)].every(valid),name+' actual original visible geometry');
  const [l,t,r,b]=c.wrapperBox,[rl,rt,rr,rb]=s.rootBox;
  assert.deepEqual(s.rootBox,s.track.box,name+' unchanged native rail/root box');
  assert.ok(b-t>=28&&c.controlsBox[1]-b>=8,name+' reserved 28px cross-axis and existing 8px controls clearance');
  assert.ok(approx(rb-rt,8,.1)&&approx((rt+rb)/2,(t+b)/2,.1)&&rl>=l-.1&&rr<=r+.1,name+' unchanged centered 8px native root');
  assert.ok(s.thumbs.length>0&&s.thumbs.every(({paint:{box}})=>approx(box[3]-box[1],20,.1)&&approx(box[2]-box[0],20,.1)&&
    box[1]-4>=t-.1&&box[3]+4<=b+.1),name+' every original 20px thumb plus native outline and offset fits before controls');
}

export function verifyTacticalSingle(s){
  assert.ok(s,'original mounted native single Tactical Slider');
  assert.deepEqual([s.sameRoot,s.sameParts,s.sameThumbs,s.sameInputs,s.native,s.rootLabel,s.variant,s.mode,s.controls,s.peers],
    [true,true,true,true,['SPAN','SPAN','horizontal','ltr'],'Tactical HUD range','default',['false','button'],['ltr','gallery'],21],
    'original native single Tactical Slider root/ref, mode and 21-family route');
  assert.deepEqual(s.thumbs.map(t=>[t.tag,t.role,t.min,t.max,t.value,t.orientation,t.tab]),
    [['SPAN','slider','0','100','50','horizontal',0]],'original actual single native thumb role/value/tab stop');
  assert.deepEqual(s.inputs,[['INPUT','hud-range','50',true,'none']],'original actual single native form name/value');
  assert.deepEqual(s.data,[['hud-range','50']],'original actual single native FormData');
}
export function verifyTacticalSliderState(s,{width,values,orientation='horizontal',direction='ltr',variant='default',focused=0,reduced=false,forced=false}){
  const name='Tactical Slider '+variant+'/'+width+'/'+orientation+'/'+direction;
  assert.ok(s,name+' mounted native Slider');
  assert.deepEqual([s.sameRoot,s.sameParts,s.sameThumbs,s.sameInputs,s.native,s.variant,s.mode,s.controls,s.width,s.dpr,s.peers,s.forced,s.reduced],
    [true,true,true,true,['SPAN','SPAN',orientation,direction],variant,['true','button'],[direction,variant==='inverse'?'inverse':'gallery'],width,1,22,forced,reduced],name+' same native root, two thumbs and controls');
  assert.deepEqual(s.thumbs.map((t,i)=>[t.tag,t.role,t.label,t.min,t.max,t.value,t.orientation,t.tab,t.focus]),values.map((v,i)=>['SPAN','slider',i===0?'Minimum':'Maximum','0','100',String(v),orientation,0,i===focused]),name+' native indexed values and independent keyboard focus');
  assert.deepEqual(s.inputs,values.map(v=>['INPUT',rangeName,String(v),true,'none']),name+' actual native hidden fields');
  assert.deepEqual(s.data,values.map(v=>[rangeName,String(v)]),name+' actual native FormData');
  assert.ok(s.page<=width&&[s.track,s.range,...s.thumbs.map(t=>t.paint)].every(p=>p.box[0]>=6&&p.box[1]>=6&&p.box[2]<=width-6&&p.box[3]<=s.height-6&&!p.pending),name+' visible stable native geometry');
  const vertical=orientation==='vertical',axis=vertical?1:0,cross=vertical?0:1;
  const trackLength=s.track.box[axis+2]-s.track.box[axis],crossLength=s.track.box[cross+2]-s.track.box[cross];
  assert.ok(trackLength>=80&&approx(crossLength,8,.1),name+' original 8px rail cross section');
  assert.ok(approx(s.range.box[axis+2]-s.range.box[axis],trackLength*(values[1]-values[0])/100,1),name+' true native selected range geometry');
  for(const [i,t] of s.thumbs.entries()){
    const p=t.paint,b=p.box;assert.ok(approx(b[2]-b[0],20,.1)&&approx(b[3]-b[1],20,.1)&&p.radii.every(n=>n===0),name+' original square 20px thumb');
    const reverse=vertical||direction==='rtl',fraction=reverse?1-values[i]/100:values[i]/100;
    const expected=s.track.box[axis]+10+(trackLength-20)*fraction;
    assert.ok(approx(mid(b)[axis],expected,1.1),name+' actual native in-bounds logical thumb position');
    assert.ok(p.hit,name+' real native thumb pointer hit');
    if(forced||reduced)assert.equal(p.transition,'none',name+' static preference');
    else assert.ok(p.transition.includes('background-color'),name+' original finite color transition');
    if(i===focused)assert.deepEqual(p.outline,['solid',2,2],name+' independent native focus and gap');
  }
  const r=s.roles;
  assert.deepEqual([r.base,r.surface,r.accent,r.text,r.pair,r.ring],variant==='inverse'?
    [[248,250,252,255],[248,250,252,255],[248,250,252,255],[15,23,42,255],[0,0,0,255],[110,128,152,255]]:
    [[30,41,59,255],[30,41,59,255],[100,116,139,255],[226,232,240,255],[255,255,255,255],[148,163,184,255]],name+' actual selected provider roles');
  assert.ok(rgba(r.quiet)&&r.quiet[3]===128&&same(r.bracket,[0,255,170,255])&&same(r.pip,[0,204,136,255]),name+' original 50% HUD track and authored marker roles');
  const focus=s.thumbs[focused].paint;
  if(forced){
    assert.ok(same(s.track.background,s.system.ButtonFace)&&same(s.track.outlineInk,s.system.ButtonText)&&same(s.range.background,s.system.Highlight)&&s.range.adjust==='none',name+' independently resolved system rail/range roles');
    assert.deepEqual(s.track.outline,['solid',1,-1]);
    assert.ok(s.thumbs.every(t=>same(t.paint.background,s.system.ButtonFace)&&t.paint.border.every(([w,c])=>w===2&&same(c,s.system.ButtonText))),name+' native system thumb rim');
    assert.ok(same(focus.outlineInk,s.system.Highlight),name+' native system focus');
  }else{
    assert.ok(same(s.track.background,r.quiet)&&same(s.range.background,r.text)&&same(s.track.bracket,variant==='inverse'?r.text:r.bracket)&&same(s.track.pip,variant==='inverse'?r.text:r.pip),name+' actual preserved translucent face and qualified weak range/markers');
    assert.deepEqual(s.track.sizes,sizes(2,4),name+' actual 2px stock track layers');
    assert.equal(s.track.layers,12);
    for(const t of s.thumbs){
      assert.deepEqual(t.paint.sizes,sizes(4,0),name+' actual mounted 4px bracket/zero pip layers');
      assert.equal(t.paint.layers,12);assert.ok(same(t.paint.background,r.surface)&&same(t.paint.bracket,variant==='inverse'?r.pair:r.bracket),name+' actual native thumb bracket role');
    }
    assert.ok(same(focus.outlineInk,r.ring),name+' actual independent qualified native focus');
  }
}

const point=([x,y])=>[Math.floor(x),Math.floor(y)];
const unique=a=>[...new Set(a)];
function cells(x,y){return unique([Math.floor(x-.5),Math.ceil(x-.5)]).flatMap(px=>unique([Math.floor(y-.5),Math.ceil(y-.5)]).map(py=>[px,py]));}
function arms([l,t,r,b]){return [[l,t,1,1],[r,t,-1,1],[r,b,-1,-1],[l,b,1,-1]].flatMap(([x,y,sx,sy])=>[cells(x+sx*1.5,y+sy*.5),cells(x+sx*.5,y+sy*1.5)]);}
function thumbArms([l,t,r,b]){const xL=Math.floor(l),xR=Math.ceil(r),yT=Math.floor(t),yB=Math.ceil(b);
  return [[xL+2,yT+1],[xL+1,yT+2],[xR-3,yT+1],[xR-2,yT+2],[xR-3,yB-2],[xR-2,yB-3],[xL+2,yB-2],[xL+1,yB-3]];}
function edgeCells([l,t,r,b]){const [x,y]=point(mid([l,t,r,b]));return [
  unique([Math.floor(t),Math.ceil(t)]).map(py=>[x,py]),unique([Math.floor(r),Math.ceil(r)]).map(px=>[px-1,y]),
  unique([Math.floor(b),Math.ceil(b)]).map(py=>[x,py-1]),unique([Math.floor(l),Math.ceil(l)]).map(px=>[px,y])];}
function thumbMids([l,t,r,b]){const [x,y]=point(mid([l,t,r,b]));return [[x,Math.floor(t)+1],[Math.ceil(r)-2,y],[x,Math.ceil(b)-2],[Math.floor(l)+1,y]];}
export function tacticalSliderPoints(s){
  const vertical=s.native[2]==='vertical',[l,t,r,b]=s.track.box,[x,y]=mid(s.track.box);
  const quiet=vertical?[x,t+(b-t)*.12]:[l+(r-l)*.12,y];
  const groups={quiet:[point(quiet)],backing:[vertical?[Math.floor(l)-6,Math.floor(quiet[1])]:[Math.floor(quiet[0]),Math.floor(t)-6]],
    range:[point(mid(s.range.box))],
    pips:vertical?[[Math.floor(x),Math.floor(t)+2],[Math.floor(x),Math.ceil(b)-3]]:[[Math.floor(l)+2,Math.floor(y)],[Math.ceil(r)-3,Math.floor(y)]],
    guards:vertical?[[Math.ceil(l),Math.floor(t)+6],[Math.floor(r)-1,Math.ceil(b)-7]]:[[Math.floor(l)+6,Math.ceil(t)],[Math.ceil(r)-7,Math.floor(b)-1]]};
  arms(s.track.box).forEach((g,i)=>{groups['trackArm'+i]=g;});edgeCells(s.track.box).forEach((g,i)=>{groups['trackEdge'+i]=g;});
  for(const [i,t] of s.thumbs.entries()){
    const box=t.paint.box,[tl,tt,tr,tb]=box,[tx,ty]=point(mid(box));
    groups['thumbFill'+i]=[[tx,ty]];groups['thumbMids'+i]=thumbMids(box);groups['thumbArms'+i]=thumbArms(box);
    if(t.focus){
      groups.focus=vertical?[[Math.floor(tl)-3,ty],[Math.ceil(tr)+2,ty]]:[[tx,Math.floor(tt)-3],[tx,Math.ceil(tb)+2]];
      groups.gap=vertical?[[Math.floor(tl)-1,ty],[Math.ceil(tr),ty]]:[[tx,Math.floor(tt)-1],[tx,Math.ceil(tb)]];
      groups.outside=vertical?[[Math.floor(tl)-6,ty],[Math.ceil(tr)+6,ty]]:[[tx,Math.floor(tt)-6],[tx,Math.ceil(tb)+6]];
    }
  }
  assert.ok(Object.values(groups).flat().every(([px,py])=>Number.isSafeInteger(px)&&Number.isSafeInteger(py)&&px>=0&&py>=0&&px<s.width&&py<s.height),'all predetermined Tactical Slider physical probe cells in actual viewport');
  return groups;
}

function rolePaint(pixel,role,back){
  if(near(pixel,role)&&contrast(pixel,back)>=3)return true;
  // For a single-pixel gradient edge, fractional DOM cells can contain
  // coverage of the true role. Require color-vector agreement with the
  // actual quiet backing AND real contrast, never a merely similar color.
  const vector=role.slice(0,3).map((n,i)=>n-back[i]),delta=pixel.slice(0,3).map((n,i)=>n-back[i]),length=vector.reduce((a,v)=>a+v*v,0);
  if(!length)return false;
  const coverage=delta.reduce((a,v,i)=>a+v*vector[i],0)/length;
  return coverage>=.55&&coverage<=1.02&&delta.every((v,i)=>Math.abs(v-coverage*vector[i])<=3)&&contrast(pixel,back)>=3;
}
export function verifyTacticalSliderPaint(s,p,after,settings){
  verifyTacticalSliderState(s,settings);assert.deepEqual(after,s,'same full native Tactical Slider state before/after original screenshot');
  const probes=tacticalSliderPoints(s);assert.deepEqual(Object.keys(p),Object.keys(probes));
  for(const [key,points] of Object.entries(probes))assert.ok(p[key].length===points.length&&p[key].every(opaque),'complete original native '+key);
  const quiet=p.quiet[0],back=p.backing[0],expectedQuiet=over(s.track.background,back);
  assert.ok(near(quiet,expectedQuiet),'actual original translucent HUD track over measured adjacent backing');
  const range=over(s.range.background,quiet);assert.ok(near(p.range[0],range)&&contrast(p.range[0],quiet)>=3,'actual qualified selected native range against quiet face');
  const markRatios=[];
  if(s.forced){
    for(let i=0;i<4;i++){const group=p['trackEdge'+i].filter(pixel=>near(pixel,s.system.ButtonText)&&contrast(pixel,quiet)>=3);
      assert.ok(group.length,'actual native forced rail edge '+i);markRatios.push(Math.min(...group.map(pixel=>contrast(pixel,quiet))));}
  }else{
    for(let i=0;i<8;i++){const group=p['trackArm'+i].filter(pixel=>rolePaint(pixel,s.track.bracket,quiet));
      assert.ok(group.length,'actual native short rail L-bracket arm '+i);markRatios.push(Math.min(...group.map(pixel=>contrast(pixel,quiet))));}
    assert.ok(p.pips.every(pixel=>near(pixel,s.track.pip)&&contrast(pixel,quiet)>=3),'actual native endpoint rail pips');
    assert.ok(p.guards.every(pixel=>near(pixel,quiet)),'no 15px rail bracket arm leakage into quiet endpoint guards');
  }
  for(const [i,t] of s.thumbs.entries()){
    const fill=p['thumbFill'+i][0],mids=p['thumbMids'+i],arms=p['thumbArms'+i];
    assert.ok(near(fill,t.paint.background),'actual native square thumb surface '+i);
    if(s.forced){
      assert.ok(mids.every(pixel=>near(pixel,s.system.ButtonText)&&contrast(pixel,fill)>=3),'actual native forced thumb rim '+i);
      markRatios.push(...mids.map(pixel=>contrast(pixel,fill)));
    }else{
      assert.ok(arms.every(pixel=>near(pixel,t.paint.bracket)&&contrast(pixel,fill)>=3),'actual native short 4px thumb L-bracket arms '+i);
      assert.ok(mids.every(pixel=>near(pixel,fill)),'actual thumb midpoint pips are suppressed as authored '+i);
      markRatios.push(...arms.map(pixel=>contrast(pixel,fill)));
    }
  }
  const focus=s.thumbs[settings.focused??0].paint.outlineInk;
  assert.ok(p.focus.every((pixel,i)=>near(pixel,over(focus,p.gap[i]))&&contrast(pixel,p.gap[i])>=3&&contrast(pixel,p.outside[i])>=3&&near(p.gap[i],p.outside[i])),'actual independent focused native thumb outline and quiet gap on both perpendicular sides');
  return {rangeContrast:+contrast(p.range[0],quiet).toFixed(3),markContrast:+Math.min(...markRatios).toFixed(3),
    focusContrast:+Math.min(...p.focus.map((pixel,i)=>contrast(pixel,p.gap[i]))).toFixed(3),quiet,range:p.range[0],focus,trackRole:s.track.bracket,thumbRole:s.thumbs[0].paint.bracket};
}

// Failure-only receipt for the original strict independent thumb focus test.
// The callback decodes bounded perpendicular cells from the same original
// PNG bytes. Never recapture, search for acceptance or change the oracle.

function readTacticalFocusBacking(groups,expected){
  const root=document.querySelector('#slider-tactical-hud'),demo=root?.closest('[data-tactical-slider-demo]'),form=root?.closest('form');
  const track=root?.querySelector(':scope > .overflow-hidden'),range=track?.querySelector(':scope > [data-orientation]');
  const thumbs=[...root?.querySelectorAll('[role=slider]')??[]],mode=demo?.querySelector('[data-tactical-range-mode]'),
    direction=demo?.querySelector('select[aria-label="Tactical direction"]'),palette=demo?.querySelector('select[aria-label="Tactical palette"]');
  const held=window.__ariseTacticalSlider,target=thumbs[expected.index];
  if(!root||!demo||!form||!track||!range||!target||!mode||!direction||!palette||!held)throw Error('original native Tactical backing host missing');
  const inputs=[...form.elements].filter(e=>e instanceof HTMLInputElement&&e.name.startsWith('hud-range')),controls=[track,range,...thumbs,mode,direction,palette,...inputs];
  const box=el=>{const b=el.getBoundingClientRect();return [b.left,b.top,b.right,b.bottom];};
  const identity=()=>{const s=getComputedStyle(target);return {
    sameRoot:held.root===root&&root.isConnected,sameParts:held.track===track&&held.range===range&&held.form===form&&held.mode===mode&&held.direction===direction&&held.palette===palette,
    sameThumbs:held.thumbs.length===thumbs.length&&thumbs.every((t,i)=>held.thumbs[i]===t&&t.isConnected),
    sameInputs:held.inputs.length===inputs.length&&inputs.every((t,i)=>held.inputs[i]===t&&t.isConnected),
    index:expected.index,viewport:[innerWidth,innerHeight,devicePixelRatio],rootBox:box(root),trackBox:box(track),rangeBox:box(range),thumbBox:box(target),
    orientation:root.dataset.orientation,values:thumbs.map(t=>t.getAttribute('aria-valuenow')),
    focuses:thumbs.map(t=>document.activeElement===t&&t.matches(':focus-visible')),
    outline:[s.outlineStyle,parseFloat(s.outlineWidth),parseFloat(s.outlineOffset)],
    variant:demo.dataset.tacticalSliderVariant,mode:[mode.getAttribute('aria-pressed'),mode.type],controls:[direction.value,palette.value],
    forced:matchMedia('(forced-colors: active)').matches,reduced:matchMedia('(prefers-reduced-motion: reduce)').matches,
    pending:thumbs.map(t=>t.getAnimations().some(a=>a.pending||a.playState==='running')),events:held.events.length,
    scroll:[scrollX,scrollY],outlineColor:s.outlineColor
  };};
  const before=identity();
  for(const [key,value] of Object.entries(expected))if(JSON.stringify(before[key])!==JSON.stringify(value))
    throw Error('original Tactical native backing state drift '+key);

  // Passive CSSOM and hit-stack receipt only. No probe elements, mutations,
  // scroll, pointer moves, screenshot or alternative coordinates.
  const nodes=[],seen=new Map();let recordsTruncated=false;
  const bounds=el=>{const r=el.getBoundingClientRect();return [r.left,r.top,r.right,r.bottom];};
  const shortened=value=>typeof value==='string'?value.slice(0,800):value;
  const paint=s=>({backgroundColor:s.backgroundColor,backgroundImage:shortened(s.backgroundImage),
    backgroundImageTruncated:s.backgroundImage.length>800,backgroundSize:s.backgroundSize,backgroundPosition:s.backgroundPosition,
    backgroundRepeat:s.backgroundRepeat,backgroundAttachment:s.backgroundAttachment,backgroundOrigin:s.backgroundOrigin,backgroundClip:s.backgroundClip,
    opacity:s.opacity,position:s.position,zIndex:s.zIndex,pointerEvents:s.pointerEvents,display:s.display,visibility:s.visibility,
    overflow:[s.overflowX,s.overflowY],clipPath:shortened(s.clipPath),transform:s.transform,filter:s.filter,backdropFilter:s.backdropFilter,
    mixBlendMode:s.mixBlendMode,isolation:s.isolation,forcedColorAdjust:s.forcedColorAdjust,boxShadow:shortened(s.boxShadow),
    outline:[s.outlineStyle,s.outlineWidth,s.outlineOffset,s.outlineColor],border:[s.borderTopWidth,s.borderTopColor]});
  const record=el=>{
    if(!el)return null;
    if(seen.has(el))return seen.get(el);
    if(nodes.length>=64){recordsTruncated=true;return null;}
    const id=nodes.length;seen.set(el,id);
    const pseudo=name=>{const p=getComputedStyle(el,name);return {content:shortened(p.content),width:p.width,height:p.height,
      inset:[p.top,p.right,p.bottom,p.left],...paint(p)};};
    nodes.push({tag:el.tagName,id:el.id,className:shortened(String(el.className?.baseVal??el.className??'')),
      role:el.getAttribute('role'),label:el.getAttribute('aria-label'),family:el.getAttribute('data-showcase-family'),state:el.getAttribute('data-state'),
      parent:el.parentElement?{tag:el.parentElement.tagName,id:el.parentElement.id,className:shortened(String(el.parentElement.className??''))}:null,
      box:bounds(el),paint:paint(getComputedStyle(el)),before:pseudo('::before'),after:pseudo('::after')});
    return id;
  };
  const ancestors=[];let tail=target;
  for(;tail&&ancestors.length<16;tail=tail.parentElement)ancestors.push(record(tail));
  const related=Object.fromEntries(Object.entries({parentChildren:[...root.parentElement?.children??[]],
    formChildren:[...form.children],demoChildren:[...demo.children],controls}).map(([name,rows])=>
      [name,{count:rows.length,nodes:rows.slice(0,16).map(record)}]));
  const hits=Object.fromEntries(Object.entries(groups).map(([name,rows])=>[name,rows.map(([x,y])=>{
    const hitAt=[x+.5,y+.5],stack=document.elementsFromPoint(...hitAt);
    return {point:[x,y],hitAt,top:record(document.elementFromPoint(...hitAt)),stack:stack.slice(0,12).map(record),truncated:stack.length>12};
  })]));
  if(JSON.stringify(identity())!==JSON.stringify(before))throw Error('native focus backing state changed during passive CSSOM receipt');
  return {identity:before,nodes,ancestors,ancestorsTruncated:!!tail,related,hits,recordsTruncated};
}

export async function rethrowTacticalFocusFailure(error,s,p,points,settings,readDepth,log=console.error,readLayout){
  if(!(error instanceof assert.AssertionError)||error.code!=='ERR_ASSERTION'||error.operator!=='=='||
    error.actual!==false||error.expected!==true||
    error.message.split('\n',1)[0]!=='actual independent focused native thumb outline and quiet gap on both perpendicular sides')throw error;
  try{
    const index=settings.focused??0,thumb=s.thumbs[index],role=thumb.paint.outlineInk;
    const specs=s.native[2]==='vertical'?[['left',[1,0]],['right',[-1,0]]]:[['top',[0,1]],['bottom',[0,-1]]];
    const original=specs.map(([side],i)=>{
      const focus=p.focus[i],gap=p.gap[i],outside=p.outside[i],composed=over(role,gap);
      const nearRole=near(focus,composed),gapContrast=contrast(focus,gap),outsideContrast=contrast(focus,outside),clearGap=near(gap,outside);
      return {side,focus:{point:points.focus[i],rgba:focus},gap:{point:points.gap[i],rgba:gap},outside:{point:points.outside[i],rgba:outside},
        composed,nearRole,gapContrast,outsideContrast,clearGap,qualified:nearRole&&gapContrast>=3&&outsideContrast>=3&&clearGap};
    });
    // Fixed perpendicular offsets centered on each ORIGINAL focus cell;
    // cover its adjacent gap, measured quiet exterior, and thumb-side cells.
    const offsets=[-5,-4,-3,-2,-1,0,1,2,3,4,5];
    let depth=null,depthError=null;
    try{
      const groups=Object.fromEntries(specs.map(([side,direction],i)=>[side,offsets.map(offset=>
        points.focus[i].map((coordinate,j)=>coordinate+offset*direction[j]))]));
      assert.ok(Object.values(groups).flat().every(([x,y])=>Number.isSafeInteger(x)&&Number.isSafeInteger(y)&&x>=0&&y>=0&&x<s.width&&y<s.height),
        'Tactical Slider focus depth outside original viewport');
      const pixels=await readDepth(groups);
      assert.ok(specs.every(([side])=>pixels?.[side]?.length===offsets.length&&pixels[side].every(opaque)),
        'incomplete original Tactical Slider PNG focus perpendicular depth');
      depth=specs.map(([side],i)=>({side,samples:offsets.map((offset,j)=>({offset,point:groups[side][j],rgba:pixels[side][j],
        nearRole:near(pixels[side][j],original[i].composed),gapContrast:contrast(pixels[side][j],p.gap[i]),
        outsideContrast:contrast(pixels[side][j],p.outside[i]),nearGap:near(pixels[side][j],p.gap[i]),nearOutside:near(pixels[side][j],p.outside[i])}))}));
    }catch(failure){depthError=String(failure?.message??failure);}
    let layout=null,layoutError=null;
    if(readLayout)try{
      // Copy only the original three coordinate groups. No new samples,
      // coordinate adjustment, screenshot, or truth-value for acceptance.
      const groups=Object.fromEntries(['focus','gap','outside'].map(key=>[key,points[key].map(point=>[...point])]));
      assert.ok(Object.values(groups).every(rows=>rows.length===specs.length&&rows.every(([x,y])=>
        Number.isSafeInteger(x)&&Number.isSafeInteger(y)&&x>=0&&y>=0&&x<s.width&&y<s.height)),
        'Tactical Slider passive layout outside original viewport');
      const result=await readLayout(structuredClone(groups));
      assert.ok(result?.identity&&Array.isArray(result.nodes)&&result.hits,'Tactical Slider passive layout receipt incomplete');
      for(const [key,rows] of Object.entries(groups)){
        assert.deepEqual(result.hits[key]?.map(row=>row.point),rows,'Tactical Slider passive layout original coordinate mismatch');
        assert.deepEqual(result.hits[key]?.map(row=>row.hitAt),rows.map(([x,y])=>[x+.5,y+.5]),'Tactical Slider passive layout original coordinate center mismatch');
      }
      layout=result;
    }catch(failure){layoutError=String(failure?.message??failure);}
    log('Tactical Slider focus failure original PNG '+JSON.stringify({
      settings,width:s.width,height:s.height,dpr:s.dpr,rootBox:s.rootBox,track:s.track,range:s.range,thumbs:s.thumbs,focusedIndex:index,
      native:s.native,rootLabel:s.rootLabel,variant:s.variant,mode:s.mode,controls:s.controls,peers:s.peers,
      sameRoot:s.sameRoot,sameParts:s.sameParts,sameThumbs:s.sameThumbs,sameInputs:s.sameInputs,inputs:s.inputs,data:s.data,
      forced:s.forced,reduced:s.reduced,roles:s.roles,system:s.system,role,original,depth,depthError,
      ...(readLayout?{layout,layoutError}:{})
    }));
  }catch{/* Decoder, role calculation or logger failure cannot replace the original assertion. */}
  throw error;
}

async function readPixels(png,width,height,groups){
  const image=await createImageBitmap(new Blob([Uint8Array.from(atob(png),c=>c.charCodeAt(0))],{type:'image/png'}));
  try{
    if(image.width!==width||image.height!==height)throw Error('actual Tactical Slider original PNG dimensions');
    const points=Object.values(groups).flat(),l=Math.min(...points.map(p=>p[0])),t=Math.min(...points.map(p=>p[1])),
      w=Math.max(...points.map(p=>p[0]))-l+1,h=Math.max(...points.map(p=>p[1]))-t+1;
    const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;const c=canvas.getContext('2d');c.drawImage(image,-l,-t);const data=c.getImageData(0,0,w,h).data;
    return Object.fromEntries(Object.entries(groups).map(([key,points])=>[key,points.map(([x,y])=>{const i=4*((y-t)*w+x-l);return Array.from(data.slice(i,i+4));})]));
  }finally{image.close();}
}

export function verifyTacticalArrow(before,after,code,index,values){
  assert.deepEqual(after.events.slice(before.events.length).filter(e=>e[0]==='keydown'),[['keydown',code,true,index]],'actual trusted native Tactical thumb keyboard event');
  assert.deepEqual(after.thumbs.map(t=>Number(t.value)),values,'actual native stepped range values');
  assert.deepEqual(after.data,values.map(v=>[rangeName,String(v)]),'actual native form proxies after keyboard');
  assert.ok(after.sameRoot&&after.sameParts&&after.sameThumbs&&after.sameInputs,'actual same native hosts across range keyboard change');
}

export function verifyTacticalSecondThumbTransition(before,tabbed,moved,restored){
  verifyTacticalSliderState(before,{width:1440,values:[30,75]});
  verifyTacticalSliderState(tabbed,{width:1440,values:[30,75],focused:1});
  verifyTacticalSliderState(moved,{width:1440,values:[30,80],focused:1});
  verifyTacticalSliderState(restored,{width:1440,values:[30,75],focused:1});
  assert.deepEqual(tabbed.events.slice(before.events.length).filter(e=>e[0]==='keydown'),[['keydown','Tab',true,0]],
    'actual trusted native Tab from first Tactical thumb to second');
  verifyTacticalArrow(tabbed,moved,'ArrowRight',1,[30,80]);
  verifyTacticalArrow(moved,restored,'ArrowLeft',1,[30,75]);
}

export async function assertGalleryTacticalSlider({send,evaluate,poll,settle,click,viewport,setMedia}){
  const call=(fn,...args)=>evaluate('('+fn.toString()+')('+args.map(a=>JSON.stringify(a)).join(',')+')');
  const read=install=>call(readSlider,!!install);
  const key=async name=>{const n={Tab:9,ArrowRight:39,ArrowLeft:37,ArrowUp:38,ArrowDown:40}[name];const data={key:name,code:name,windowsVirtualKeyCode:n,nativeVirtualKeyCode:n};
    await send('Input.dispatchKeyEvent',{type:'keyDown',...data});await send('Input.dispatchKeyEvent',{type:'keyUp',...data});};
  const choose=async(selector,value)=>{await call((selector,value)=>{const field=document.querySelector(selector);
    if(!(field instanceof HTMLSelectElement)||![...field.options].some(o=>o.value===value))throw Error('actual Tactical Slider selection missing '+value);
    if(field.value!==value){field.value=value;field.dispatchEvent(new Event('change',{bubbles:true}));}},selector,value);await settle();};
  const inView=async()=>{await call(sel=>document.querySelector(sel)?.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'}),rootSelector);await settle();};
  const focus=async index=>{
    const needed=await call((selector,index)=>{
      const target=document.querySelectorAll(selector+' [role=slider]')[index];
      if(document.activeElement===target&&target?.matches(':focus-visible'))return false;
      const tabs=[...document.querySelectorAll('button:not([disabled]),a[href],input:not([disabled]),select:not([disabled]),[tabindex]')].filter(e=>e.tabIndex>=0&&e.getClientRects().length>0&&!e.closest('[hidden],[inert]'));
      const previous=tabs[tabs.indexOf(target)-1];if(!previous)throw Error('actual Tactical slider native Tab predecessor missing');
      previous.focus({preventScroll:true});return true;
    },rootSelector,index);
    if(needed)await key('Tab');
    await poll('trusted Tactical native slider thumb Tab',async()=>{const s=await read(false);return s?.sameThumbs&&s.thumbs[index]?.focus?s:null;});
  };
  const first=await read(true);
  verifyTacticalSingle(first);verifyTacticalHorizontalClearance(first);
  const prior=await call(type=>({width:innerWidth,x:scrollX,y:scrollY,forced:matchMedia('(forced-colors: active)').matches,reduced:matchMedia('(prefers-reduced-motion: reduce)').matches,type:document.querySelector(type)?.value}),typeSelector);
  const receipts=[];
  const nativeState=async settings=>poll('actual settled Tactical Slider '+JSON.stringify(settings),async()=>{
    await settle();const row=await read(false);
    if(!row?.sameThumbs||!row.thumbs[settings.focused??0]?.focus||row.thumbs.some(t=>t.paint.pending)||!row.sameInputs)return null;
    verifyTacticalSliderState(row,settings);verifyTacticalHorizontalClearance(row);return row;
  });
  const capture=async settings=>{
    const s=await nativeState(settings);
    const points=tacticalSliderPoints(s),{data}=await send('Page.captureScreenshot',{format:'png',fromSurface:true,captureBeyondViewport:false});
    assert.ok(data,'actual original Tactical HUD Slider PNG');
    const pixels=await call(readPixels,data,s.width,s.height,points);
    const after=await read(false);verifyTacticalHorizontalClearance(after);
    try{receipts.push({...settings,...verifyTacticalSliderPaint(s,pixels,after,settings)});}
    catch(error){
      const index=settings.focused??0;
      await rethrowTacticalFocusFailure(error,s,pixels,points,settings,groups=>call(readPixels,data,s.width,s.height,groups),console.error,
        groups=>call(readTacticalFocusBacking,groups,{
          sameRoot:s.sameRoot,sameParts:s.sameParts,sameThumbs:s.sameThumbs,sameInputs:s.sameInputs,index,viewport:[s.width,s.height,s.dpr],
          rootBox:s.rootBox,trackBox:s.track.box,rangeBox:s.range.box,thumbBox:s.thumbs[index].paint.box,orientation:s.native[2],
          values:s.thumbs.map(t=>t.value),focuses:s.thumbs.map(t=>t.focus),outline:s.thumbs[index].paint.outline,
          variant:s.variant,mode:s.mode,controls:s.controls,forced:s.forced,reduced:s.reduced,
          pending:s.thumbs.map(t=>t.paint.pending),events:s.events.length
        }));
    }
    return s;
  };
  const arrow=async(before,code,settings)=>{
    await key(code);const s=await capture(settings);verifyTacticalArrow(before,s,code,settings.focused??0,settings.values);return s;
  };
  let primary;
  try{
    await viewport(1440);await setMedia(false,false);await inView();
    await click(modeSelector);
    await poll('actual native two-thumb addition without replacing original root or first thumb',async()=>{
      const s=await read(false);return s?.sameRoot&&s.sameParts&&s.sameFirst&&s.peers===22&&s.thumbs.length===2&&s.inputs.length===2&&s.thumbs.every(t=>t.value!==null)?s:null;});
    assert.ok((await read(true))?.sameThumbs);await focus(0);await inView();
    const start=await capture({width:1440,values:[25,75]});
    const firstMoved=await arrow(start,'ArrowRight',{width:1440,values:[30,75]});
    await focus(1);
    const secondFocused=await nativeState({width:1440,values:[30,75],focused:1});
    await key('ArrowRight');
    const secondMoved=await nativeState({width:1440,values:[30,80],focused:1});
    await key('ArrowLeft');
    const secondRestored=await nativeState({width:1440,values:[30,75],focused:1});
    verifyTacticalSecondThumbTransition(firstMoved,secondFocused,secondMoved,secondRestored);
    console.log('PASS: actual Tactical native single form and trusted second-thumb Tab/right/left restoration, same hosts and FormData');
    await focus(0);
    await choose(paletteSelector,'inverse');await choose(directionSelector,'rtl');await viewport(320);await setMedia(false,true);await inView();await focus(0);
    const rtl=await capture({width:320,values:[30,75],direction:'rtl',variant:'inverse',reduced:true});
    await arrow(rtl,'ArrowRight',{width:320,values:[25,75],direction:'rtl',variant:'inverse',reduced:true});
    await choose(directionSelector,'ltr');await choose(typeSelector,'vertical');
    await poll('actual native orientation replacement and disconnected prior slider nodes',async()=>{
      const s=await read(false);return s?.priorDisconnected&&s.native[2]==='vertical'&&s.thumbs.length===2&&s.inputs.length===2&&s.thumbs.every(t=>t.value!==null)?s:null;});
    assert.ok((await read(true))?.sameThumbs);await inView();await focus(0);
    const vertical=await capture({width:320,values:[25,75],orientation:'vertical',variant:'inverse',reduced:true});
    await arrow(vertical,'ArrowUp',{width:320,values:[30,75],orientation:'vertical',variant:'inverse',reduced:true});
    await setMedia(true,true);await inView();await focus(0);
    const forced=await capture({width:320,values:[30,75],orientation:'vertical',variant:'inverse',reduced:true,forced:true});
    await arrow(forced,'ArrowDown',{width:320,values:[25,75],orientation:'vertical',variant:'inverse',reduced:true,forced:true});
    console.log('PASS: actual Tactical HUD Slider original 2px/4px brackets, suppressed thumb pips, native two-thumb form/RTL/vertical and forced/reduced paint '+JSON.stringify(receipts));
  }catch(error){primary=error;throw error;}
  finally{
    try{
      try{
        const ranged=await call(sel=>document.querySelector(sel)?.getAttribute('aria-pressed')==='true',modeSelector);
        if(ranged){await click(modeSelector);await poll('restore original single native Tactical slider',async()=>{const s=await read(false);return s?.thumbs.length===1&&s.peers===21&&s.thumbs[0].value==='50';});}
        await choose(directionSelector,first.controls[0]);await choose(paletteSelector,first.controls[1]);await choose(typeSelector,prior.type);
      }finally{
        try{await setMedia(prior.forced,prior.reduced);await viewport(prior.width);await evaluate('window.scrollTo({left:'+prior.x+',top:'+prior.y+',behavior:"instant"})');await settle();}
        finally{await call(key=>{window[key]?.cleanup();delete window[key];},lease);}
      }
    }catch(cleanup){if(!primary)throw cleanup;console.error('Tactical Slider cleanup failure '+String(cleanup));}
  }
}
