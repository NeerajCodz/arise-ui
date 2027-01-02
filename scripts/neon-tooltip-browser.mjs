import assert from 'node:assert/strict';
import {relativePixelContrast} from './outline-pixel-contract.mjs';

const trigger='[data-neon-tooltip-trigger]';
const content='[data-neon-tooltip-content]';
const label='[data-neon-tooltip-label]';
const effectsControl='.arise-docs-showcase-controls button[aria-label="Effects"]';
const palette={default:[100,116,139,255],primary:[6,182,212,255]};
const opaque=x=>Array.isArray(x)&&x.length===4&&x[3]===255&&x.every(v=>Number.isInteger(v)&&v>=0&&v<=255);
const exact=(a,b)=>opaque(a)&&opaque(b)&&a.every((v,i)=>v===b[i]);
const near=(a,b)=>opaque(a)&&opaque(b)&&a.every((v,i)=>Math.abs(v-b[i])<=2);
const ratio=(a,b)=>relativePixelContrast(a.slice(0,3),b.slice(0,3));
const far=(a,b)=>Math.max(...a.map((v,i)=>Math.abs(v-b[i])));
const endpoints=(p,a,b)=>p.slice(0,3).every((v,i)=>v>=Math.min(a[i],b[i])-2&&v<=Math.max(a[i],b[i])+2);

export function assertNeonTooltipPaint(s,p,expected,after){
  const name='native Neon Tooltip '+JSON.stringify(expected);
  assert.deepEqual([s.triggerTag,s.contentTag,s.ref,s.sameTrigger,s.sameContent,s.focus,s.focusVisible,s.linked,s.role,s.label,s.hit],
    ['BUTTON','DIV','DIV',true,true,true,true,true,'tooltip','Tooltip content',true],name+' real native description and ref');
  assert.deepEqual(s.keys,[['Tab',true]],name+' trusted native Tab');
  assert.match(s.state,/^(instant-open|delayed-open)$/,name+' native disclosed tooltip');
  assert.deepEqual([s.width,s.dpr,s.forced,s.reduced,s.effects,s.pending,s.opacity],[expected.width,1,expected.forced,expected.reduced,expected.effects,false,'1'],name+' settled native media');
  assert.deepEqual(after,s,name+' native host and layout unchanged during PNG');
  const [l,t,r,b]=s.box,[tl,tt,tr,tb]=s.triggerBox;
  assert.ok(l>=0&&t>=0&&r<=s.width&&b<=s.height&&s.page<=s.width&&r>l&&b>t,name+' viewport-contained native Tooltip');
  if(s.side==='top')assert.ok(b<=tt+1,name+' native top placement');
  else if(s.side==='bottom')assert.ok(t>=tb-1,name+' native bottom placement');
  else if(s.side==='left')assert.ok(r<=tl+1,name+' native left placement');
  else if(s.side==='right')assert.ok(l>=tr-1,name+' native right placement');
  else assert.fail(name+' native side');
  assert.deepEqual([s.border,s.radius,s.textShadow,s.textStroke,s.textTransform,s.adjust],
    [Array(4).fill('2px'),Array(4).fill('0px'),'none','0px','uppercase','auto'],name+' physical square tube and original typography');
  assert.deepEqual(s.accent,palette[expected.variant],name+' actual variant');
  if(expected.effects&&!expected.forced)assert.match(s.shadow,/0px 0px 10px 0px/,name+' actual optional soft tube glow');
  else assert.equal(s.shadow,'none',name+' quiet/no generated glow');
  const roles=expected.forced?s.system:[s.background,s.paired,s.ring];
  assert.ok(exact(s.fill,roles[0])&&exact(s.ink,roles[1])&&exact(s.edge,roles[2]),name+' exact native palette paint');
  assert.ok(ratio(s.ink,s.fill)>=4.5,name+' qualified native label');
  if(expected.entry) {
    assert.equal(s.transition,'opacity',name+' actual scoped entry transition');
    assert.equal(s.duration,'0.15s',name+' actual finite entry duration');
    assert.deepEqual(s.motion.map(e=>e[0]),['transitionrun','transitionstart','transitionend'],name+' actual one complete finite entry');
    assert.ok(s.motion.every(e=>e[1]==='opacity'&&e[2]===true)&&Math.abs(s.motion[2][3]-.15)<.015,name+' trusted physical opacity transition');
  }else{
    assert.deepEqual(s.motion,[],name+' no generated motion');
    assert.ok(s.duration.split(',').every(x=>parseFloat(x)===0),name+' quiet immediate native popup');
  }
  assert.ok(p.edges?.length===8&&p.edges.every(x=>near(x,s.edge)),name+' eight physical continuous square edge pixels');
  assert.ok(p.quiet?.length>=1&&p.quiet.every(x=>opaque(x)&&ratio(p.edges[0],x)>=3),name+' actual outer edge contrast');
  assert.ok(Array.isArray(p.rows)&&p.rows.length>=4,name+' actual visible glyph crop');
  let legible=0,max=0;
  for(const row of p.rows){
    assert.ok(near(row.left,s.fill)&&near(row.right,s.fill),name+' actual opaque glyph-row backing');
    assert.ok(Array.isArray(row.pixels)&&row.pixels.length>=8,name+' physical glyph crop');
    for(const x of row.pixels){
      assert.ok(opaque(x),name+' native opaque screenshot pixel');
      if(far(x,row.left)<=2)continue;
      assert.ok(endpoints(x,row.left,s.ink),name+' unrelated glyph paint');
      const c=ratio(x,row.left);if(c>=4.5)legible++;max=Math.max(max,c);
    }
  }
  assert.ok(legible>=5,name+' actual legible native glyph pixels');
  return {pair:+ratio(s.ink,s.fill).toFixed(3),glyph:+max.toFixed(3),legible,
    edge:+Math.min(...p.quiet.map(x=>ratio(p.edges[0],x))).toFixed(3),fill:s.fill,ink:s.ink,border:s.edge};
}


/** A failed physical edge keeps its original strict result. The only added
 * evidence uses the same captured PNG samples and passive live layout. */
export async function assertNeonTooltipPaintWithReceipt(s,p,expected,after,probes,{
  readLayout,reportFailure=line=>process.stderr.write(line+'\n')
}={}){
  try { return assertNeonTooltipPaint(s,p,expected,after); }
  catch(error) {
    if(error instanceof assert.AssertionError&&error.code==='ERR_ASSERTION'&&error.operator==='=='&&
      error.message==='native Neon Tooltip '+JSON.stringify(expected)+' eight physical continuous square edge pixels'){
      try {
        let layout;
        try { layout=await readLayout(); }
        catch(diagnostic){layout={unavailable:String(diagnostic).slice(0,320)};}
        const samples=probes.edges.map((point,i)=>({point,rgba:p.edges?.[i]??null}));
        reportFailure('Neon Tooltip physical edge failure witness: '+JSON.stringify({
          expected,computedEdge:s.edge,box:s.box,dpr:s.dpr,stroke:{widths:s.border,radii:s.radius},
          samples,before:s,after,layout
        }),error);
      } catch { /* never replace the original strict physical edge failure */ }
    }
    throw error;
  }
}

export function assertNeonTooltipAmbientPlacement(layout,expected){
  const name='native Neon Tooltip ambient placement '+JSON.stringify(expected),p=layout.placement;
  assert.deepEqual([layout.sameTrigger,layout.sameContent,layout.focus,layout.focusVisible,p.nativeFixedWrapper,p.triggerOutsidePopup],
    [true,true,true,true,true,true],name+' original native fixed sibling popup');
  assert.ok(p.ancestors.length>0&&p.reachedDocument&&p.ancestors.every(row=>row.filter==='none'&&row.backdropFilter==='none'),name+' no filtered containing ancestor for native fixed popup');
  assert.ok(p.hidden&&p.hidden.overflow[0]==='hidden'&&p.hidden.overflow[1]==='hidden',name+' original hidden tile spill boundary');
  if(expected.effects&&!expected.forced){
    assert.equal((p.triggerFilter.match(/drop-shadow\(/g)??[]).length,2,name+' actual original intrinsic plus ambient trigger glow');
    assert.match(p.triggerFilter,/0px 0px 5px/,name+' actual intrinsic Neon trigger shadow');
    assert.match(p.triggerFilter,/0px 0px 12px/,name+' actual ambient trigger shadow');
    assert.match(p.triggerFilter,/rgba\(34,\s*211,\s*238,\s*0\.35\)/,name+' unchanged actual ambient color');
  }else if(!expected.effects)assert.equal(p.triggerFilter,'none',name+' Effects Off native trigger');
  else assert.doesNotMatch(p.triggerFilter,/0px 0px 12px/,name+' no added ambient glow in forced colors');
  if(expected.effects&&!expected.forced&&expected.width===1440&&expected.variant==='primary'){
    assert.ok(layout.box[0]<p.hidden.box[0],name+' actual left edge protrudes past the original hidden tile');
    assert.deepEqual(p.leftNativeHits,[true,true,true],name+' actual previously clipped left edge now hits native popup');
  }
  return {triggerFilter:p.triggerFilter,filteredAncestors:p.ancestors.filter(row=>row.filter!=='none'||row.backdropFilter!=='none').length,
    hiddenBox:p.hidden.box,box:layout.box,leftNativeHits:p.leftNativeHits};
}

export async function assertNeonTooltipAmbientPlacementWithReceipt(layout,expected,{readTrigger,reportFailure=(line)=>console.warn(line)}={}){
  try{return assertNeonTooltipAmbientPlacement(layout,expected);}
  catch(error){
    if(error?.code==='ERR_ASSERTION'){
      try{
        let trigger;
        try{trigger=await readTrigger();}catch(failure){trigger={unavailable:String(failure)};}
        await reportFailure('Neon Tooltip ambient placement failure witness: '+JSON.stringify({expected,placement:layout?.placement,trigger}),error);
      }catch{}
    }
    throw error;
  }
}

// Failure-only passive receipt: distinguish a missing compiled ambient rule,
// lost intrinsic custom property, and a running trigger filter transition.
function readNeonTooltipTriggerEffectDiagnostic(selector){
  const root=document.querySelector(selector),probe=window.__ariseNeonTooltip;
  if(!(root instanceof HTMLButtonElement)||!probe)throw Error('missing native Neon Tooltip trigger diagnostic');
  const cs=getComputedStyle(root),short=value=>String(value??'').slice(0,420);
  const names=['--tw-blur','--tw-brightness','--tw-contrast','--tw-grayscale','--tw-hue-rotate','--tw-invert','--tw-saturate','--tw-sepia','--tw-drop-shadow','--tw-drop-shadow-size','--tw-drop-shadow-color','--ne-primary'];
  const ownedClasses=node=>[...node.classList].filter(value=>/drop-shadow|filter|transition|data-neon-tooltip-trigger/.test(value)).slice(0,12).map(short);
  const ancestors=[];
  for(let node=root.parentElement;node&&ancestors.length<12;node=node.parentElement){
    const classes=ownedClasses(node),style=getComputedStyle(node);
    ancestors.push({classes,filter:style.filter});
  }
  const inventory=[];let visited=0,unavailable=0;
  const scan=(rules,parents=[])=>{
    for(const rule of rules){
      if(++visited>30000)return;
      const selector=rule.selectorText??'',condition=rule.conditionText??'';
      const context=parents.slice(-5);
      const style=rule.style;
      const filter=style?.getPropertyValue('filter')??'',intrinsic=style?.getPropertyValue('--tw-drop-shadow-size')??'',drop=style?.getPropertyValue('--tw-drop-shadow')??'';
      const name=[...context.map(row=>row.selector),selector].join(' ');
      if(inventory.length<12&&(filter||intrinsic||drop)&&(/data-neon-tooltip-trigger/.test(name)||/drop-shadow/.test(name)&&/5px|12px/.test(name))){
        inventory.push({selector:short(selector),context,filter:short(filter),intrinsic:short(intrinsic),drop:short(drop)});
      }
      try{
        if(rule.cssRules)scan(rule.cssRules,[...context,{selector:short(selector),condition:short(condition)}]);
      }catch{unavailable++;}
    }
  };
  for(const sheet of document.styleSheets){
    if(visited>30000)break;
    try{scan(sheet.cssRules);}catch{unavailable++;}
  }
  return {sameTrigger:root===probe.root,focus:root===document.activeElement,marker:root.hasAttribute('data-neon-tooltip-trigger'),
    effectsClasses:ownedClasses(root),filter:cs.filter,transition:[cs.transitionProperty,cs.transitionDuration,cs.transitionDelay],
    animations:root.getAnimations().slice(0,8).map(a=>[a.playState,a.pending,a.transitionProperty??a.animationName??null]),
    forced:matchMedia('(forced-colors: active)').matches,ordinaryMedia:matchMedia('(forced-colors:none)').matches,
    props:Object.fromEntries(names.map(name=>[name,short(cs.getPropertyValue(name).trim())])),
    ancestors,rules:{visited,truncated:visited>30000,unavailable,matches:inventory}};
}

function readNeonTooltipEdgeLayout(triggerSelector,contentSelector,samples){
  const root=document.querySelector(triggerSelector),node=document.querySelector(contentSelector),probe=window.__ariseNeonTooltip;
  if(!root||!node||!probe)throw Error('missing native Neon Tooltip edge diagnostic host');
  const rect=e=>{const b=e.getBoundingClientRect();return [b.left,b.top,b.right,b.bottom];};
  const identify=e=>[e.tagName,e.id||null,e.getAttribute('data-showcase-family'),e.getAttribute('data-state')];
  const describe=e=>{
    const c=getComputedStyle(e);
    return {host:identify(e),box:rect(e),overflow:[c.overflowX,c.overflowY],clip:c.clipPath,contain:c.contain,
      filter:c.filter,backdropFilter:c.backdropFilter,opacity:c.opacity,shadow:c.boxShadow,
      transform:c.transform,position:c.position,zIndex:c.zIndex};
  };
  const css=getComputedStyle(node),sides=['Top','Right','Bottom','Left'];
  const ancestry=[];
  for(let el=node;el&&ancestry.length<10;el=el.parentElement)ancestry.push(describe(el));
  const wrapper=node.parentElement,placementAncestors=[];
  let ancestor=wrapper?.parentElement;
  for(;ancestor&&placementAncestors.length<30;ancestor=ancestor.parentElement){
    const c=getComputedStyle(ancestor);
    placementAncestors.push({box:rect(ancestor),filter:c.filter,backdropFilter:c.backdropFilter,overflow:[c.overflowX,c.overflowY]});
  }
  const placement={nativeFixedWrapper:!!wrapper?.hasAttribute('data-radix-popper-content-wrapper')&&getComputedStyle(wrapper).position==='fixed',
    triggerOutsidePopup:!!wrapper?.parentElement?.contains(root)&&!root.contains(wrapper)&&!wrapper.contains(root),
    triggerFilter:getComputedStyle(root).filter,ancestors:placementAncestors,reachedDocument:ancestor===null,
    hidden:placementAncestors.find(row=>row.overflow[0]==='hidden'&&row.overflow[1]==='hidden')??null,
    leftNativeHits:[0,6,7].map(i=>{const [x,y]=samples[i];return document.elementsFromPoint(x+.5,y+.5).includes(node);})};
  return {placement,sameTrigger:root===probe.root,sameContent:node===probe.content&&node.isConnected,
    focus:root===document.activeElement,focusVisible:root.matches(':focus-visible'),
    description:root.getAttribute('aria-describedby'),viewport:[innerWidth,innerHeight,devicePixelRatio],scroll:[scrollX,scrollY],
    box:rect(node),triggerBox:rect(root),
    stroke:sides.map(side=>[css['border'+side+'Width'],css['border'+side+'Style'],css['border'+side+'Color']]),
    radius:['TopLeft','TopRight','BottomRight','BottomLeft'].map(side=>css['border'+side+'Radius']),
    shadow:css.boxShadow,filter:css.filter,backdropFilter:css.backdropFilter,opacity:css.opacity,
    transition:[css.transitionProperty,css.transitionDuration,css.transitionDelay,css.transitionTimingFunction],
    animations:node.getAnimations({subtree:true}).slice(0,6).map(a=>[a.playState,a.pending,a.transitionProperty??a.animationName??null]),
    ancestry,hits:samples.map(([x,y])=>({point:[x,y],stack:document.elementsFromPoint(x+.5,y+.5).slice(0,5).map(identify)}))};
}

function installProbe(triggerSelector,contentSelector){
  const root=document.querySelector(triggerSelector);
  if(!(root instanceof HTMLButtonElement)||window.__ariseNeonTooltip)throw Error('missing or occupied native Neon Tooltip probe');
  const motion=[],keys=[],onMotion=e=>{
    if(e.target.matches?.(contentSelector)&&e.propertyName==='opacity')motion.push([e.type,e.propertyName,e.isTrusted,e.elapsedTime]);
  };
  const onKey=e=>{if(e.code==='Tab'||e.code==='Escape')keys.push([e.code,e.isTrusted]);};
  const transitions=['transitionrun','transitionstart','transitionend','transitioncancel'];
  transitions.forEach(t=>document.addEventListener(t,onMotion,true));document.addEventListener('keydown',onKey,true);
  window.__ariseNeonTooltip={root,content:null,motion,keys,
    clear(){this.content=null;motion.splice(0);keys.splice(0);},
    cleanup(){transitions.forEach(t=>document.removeEventListener(t,onMotion,true));document.removeEventListener('keydown',onKey,true);delete window.__ariseNeonTooltip;}};
}
function readTooltip(triggerSelector,contentSelector,labelSelector,fx,hold=false){
  const root=document.querySelector(triggerSelector),node=document.querySelector(contentSelector),probe=window.__ariseNeonTooltip;
  if(!root||!probe)return null;
  if(!node)return {open:false,sameTrigger:root===probe.root,focus:root===document.activeElement,id:root.getAttribute('aria-describedby'),keys:[...probe.keys]};
  if(hold&&!probe.content)probe.content=node;
  const text=node.querySelector(labelSelector);if(!text)return null;
  const range=document.createRange();range.selectNodeContents(text);
  const css=getComputedStyle(node),ink=getComputedStyle(text),rect=e=>{const b=e.getBoundingClientRect();return [b.left,b.top,b.right,b.bottom];};
  const canvas=document.createElement('canvas');canvas.width=canvas.height=1;const ctx=canvas.getContext('2d');
  const color=s=>{if(!CSS.supports('color',s))return null;ctx.clearRect(0,0,1,1);ctx.fillStyle=s;ctx.fillRect(0,0,1,1);return [...ctx.getImageData(0,0,1,1).data];};
  const swatch=document.createElement('i');swatch.style.cssText='position:fixed;visibility:hidden;forced-color-adjust:none;color:CanvasText;background:Canvas';
  document.body.append(swatch);const sw=getComputedStyle(swatch),system=[color(sw.backgroundColor),color(sw.color),color(sw.color)];swatch.remove();
  const token=k=>color(css.getPropertyValue(k).trim());
  const desc=root.getAttribute('aria-describedby'),role=desc&&document.getElementById(desc),box=rect(node),glyph=rect(range);
  const target=document.elementFromPoint((box[0]+box[2])/2,(box[1]+box[3])/2);
  const outline=getComputedStyle(node);
  return {open:true,triggerTag:root.tagName,contentTag:node.tagName,ref:node.dataset.neonTooltipRef,sameTrigger:root===probe.root,
    sameContent:node===probe.content&&node.isConnected,focus:root===document.activeElement,focusVisible:root.matches(':focus-visible'),linked:!!role&&node.contains(role)&&role.textContent===text.textContent,
    role:role?.getAttribute('role'),label:text.textContent,hit:target===node||node.contains(target),state:node.dataset.state,side:node.dataset.side,
    width:innerWidth,height:innerHeight,page:document.documentElement.scrollWidth,dpr:devicePixelRatio,box,glyph,triggerBox:rect(root),scroll:[scrollX,scrollY],
    forced:matchMedia('(forced-colors: active)').matches,reduced:matchMedia('(prefers-reduced-motion: reduce)').matches,effects:document.querySelector(fx)?.getAttribute('aria-pressed')==='true',
    pending:node.getAnimations({subtree:true}).some(a=>a.pending||a.playState==='running'),opacity:css.opacity,transition:css.transitionProperty,duration:css.transitionDuration,
    border:[css.borderTopWidth,css.borderRightWidth,css.borderBottomWidth,css.borderLeftWidth],radius:[css.borderTopLeftRadius,css.borderTopRightRadius,css.borderBottomRightRadius,css.borderBottomLeftRadius],
    shadow:css.boxShadow,textShadow:ink.textShadow,textStroke:ink.getPropertyValue('-webkit-text-stroke-width'),textTransform:ink.textTransform,adjust:outline.forcedColorAdjust,
    accent:token('--ne-primary'),background:token('--ne-bg'),paired:token('--ne-choice-surface-foreground'),ring:token('--df-ring'),system,
    fill:color(css.backgroundColor),ink:color(ink.color),edge:color(css.borderTopColor),motion:[...probe.motion],keys:[...probe.keys]};
}
function points(s){
  const [l,t,r,b]=s.box,[gl,gt,gr,gb]=s.glyph;
  const x=Math.floor((l+r)/2),y=Math.floor((t+b)/2);
  const il=Math.ceil(l),ir=Math.floor(r)-1,it=Math.ceil(t),ib=Math.floor(b)-1;
  const gx=Math.ceil(gl),grx=Math.floor(gr),gy=Math.ceil(gt),gby=Math.floor(gb);
  const left=gx-4,right=grx+3;
  if(left<=l+2||right>=r-2||gy<=t+2||gby>=b-2||grx-gx<8||gby-gy<4)throw Error('native Neon Tooltip glyph crop outside opaque content '+JSON.stringify({box:s.box,glyph:s.glyph}));
  const edges=[[il,it],[x,it],[ir,it],[ir,y],[ir,ib],[x,ib],[il,ib],[il,y]];
  // Far enough to sample the adjacent gallery rather than the optional soft tube halo;
  // no claim about arbitrary surrounding surfaces. Native collision may leave one side.
  const quiet=[[Math.floor(l)-8,y],[Math.ceil(r)+7,y]].filter(([px,py])=>px>=0&&px<s.width&&py>=0&&py<s.height);
  if(!quiet.length)throw Error('native Neon Tooltip has no contained outer samples');
  const rows=Array.from({length:gby-gy},(_,i)=>({left:[left,gy+i],right:[right,gy+i],pixels:Array.from({length:grx-gx},(_,j)=>[gx+j,gy+i])}));
  return {edges,quiet,rows};
}
async function screenshotPixels(png,width,height,probes){
  const image=await createImageBitmap(new Blob([Uint8Array.from(atob(png),c=>c.charCodeAt(0))],{type:'image/png'}));
  try {
    if(image.width!==width||image.height!==height)throw Error('Neon Tooltip native screenshot dimensions');
    const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;const ctx=canvas.getContext('2d');ctx.drawImage(image,0,0);
    const at=([x,y])=>[...ctx.getImageData(x,y,1,1).data];
    return {edges:probes.edges.map(at),quiet:probes.quiet.map(at),rows:probes.rows.map(row=>({left:at(row.left),right:at(row.right),pixels:row.pixels.map(at)}))};
  }finally{image.close();}
}
function selectVariant(value){
  const label=[...document.querySelectorAll('.arise-docs-showcase-controls label')].find(e=>e.textContent.trim()==='Variant'),control=label?.control;
  if(!(control instanceof HTMLSelectElement))throw Error('missing native Tooltip Variant control');
  if(value!==undefined&&control.value!==value){if(![...control.options].some(o=>o.value===value))throw Error('missing native Tooltip Variant option');control.value=value;control.dispatchEvent(new Event('change',{bubbles:true}));}
  return control.value;
}
export async function assertGalleryNeonTooltip({send,evaluate,click,poll,settle,viewport,setMedia,visit}){
  const select=value=>evaluate('('+selectVariant.toString()+')('+(value===undefined?'':JSON.stringify(value))+')');
  const read=hold=>evaluate('('+readTooltip.toString()+')('+[trigger,content,label,effectsControl,!!hold].map(x=>JSON.stringify(x)).join(',')+')');
  const press=async(name,n)=>{const packet={key:name,code:name,windowsVirtualKeyCode:n,nativeVirtualKeyCode:n};await send('Input.dispatchKeyEvent',{type:'keyDown',...packet});await send('Input.dispatchKeyEvent',{type:'keyUp',...packet});};
  const media=await evaluate('({width:innerWidth,x:scrollX,y:scrollY,forced:matchMedia("(forced-colors: active)").matches,reduced:matchMedia("(prefers-reduced-motion: reduce)").matches})');
  await visit('/ui/tooltip','!!document.querySelector('+JSON.stringify(trigger)+')');
  const previous={variant:await select(),effects:await evaluate('document.querySelector('+JSON.stringify(effectsControl)+')?.getAttribute("aria-pressed")==="true"')};
  const setEffects=async value=>{if(await evaluate('document.querySelector('+JSON.stringify(effectsControl)+')?.getAttribute("aria-pressed")==="true"')!==value)await click(effectsControl);await settle();};
  const receipts=[];
  async function open(expected){
    await viewport(expected.width);await setMedia(expected.forced,expected.reduced);await select(expected.variant);await setEffects(expected.effects);
    // Focus a genuine preceding enabled native tab stop then trusted Tab to Tooltip.
    // All scrolling completes before disclosure to preserve native Radix dismissal.
    await evaluate('(()=>{const t=document.querySelector('+JSON.stringify(trigger)+');t.scrollIntoView({block:"center",inline:"nearest",behavior:"instant"});const tabs=[...document.querySelectorAll("button:not([disabled]),a[href],input:not([disabled]),select:not([disabled]),[tabindex]")].filter(e=>e.tabIndex>=0&&e.getClientRects().length>0);const before=tabs[tabs.indexOf(t)-1];if(!before)throw Error("missing Neon Tooltip predecessor");before.focus({preventScroll:true});})()');await settle();
    await poll('native Neon Tooltip is closed before Tab',async()=>{const row=await read(false);return row&&!row.open&&!row.focus&&row.sameTrigger;});
    await evaluate('window.__ariseNeonTooltip.clear()');await press('Tab',9);
    const native=await poll('settled native Neon Tooltip disclosure '+JSON.stringify(expected),async()=>{await settle();const row=await read(true);return row?.open&&row.sameContent&&row.focus&&row.linked&&row.hit&&!row.pending&&row.opacity==='1'&&(!expected.entry||row.motion.some(e=>e[0]==='transitionend'))?row:null;});
    const probes=points(native);const {data}=await send('Page.captureScreenshot',{format:'png',fromSurface:true,captureBeyondViewport:false});
    const after=await read(false);
    const pixels=await evaluate('('+screenshotPixels.toString()+')('+[data,native.width,native.height,probes].map(x=>JSON.stringify(x)).join(',')+')');
    const readLayout=()=>evaluate('('+readNeonTooltipEdgeLayout.toString()+')('+[trigger,content,probes.edges].map(x=>JSON.stringify(x)).join(',')+')');
    const receipt=await assertNeonTooltipPaintWithReceipt(native,pixels,expected,after,probes,{readLayout});
    const placement=await assertNeonTooltipAmbientPlacementWithReceipt(await readLayout(),expected,{
      readTrigger:()=>evaluate('('+readNeonTooltipTriggerEffectDiagnostic.toString()+')('+JSON.stringify(trigger)+')')});
    receipts.push({...expected,...receipt,placement});return native;
  }
  const close=async previousOpen=>{
    await press('Escape',27);
    const closed=await poll('actual native Neon Tooltip Escape closes while retaining focus',async()=>{const row=await read(false);return row&&!row.open&&row.sameTrigger&&row.focus&&!row.id?row:null;});
    assert.deepEqual(closed.keys.slice(previousOpen.keys.length),[['Escape',true]],'trusted native Escape');
  };
  try{
    await evaluate('('+installProbe.toString()+')('+[trigger,content].map(x=>JSON.stringify(x)).join(',')+')');
    await close(await open({width:1440,variant:'default',effects:false,reduced:false,forced:false,entry:false}));
    await close(await open({width:1440,variant:'primary',effects:true,reduced:false,forced:false,entry:true}));
    const reduced=await open({width:320,variant:'primary',effects:true,reduced:true,forced:false,entry:false});
    await setMedia(false,false);await settle();
    const restored=await read(false);
    assert.ok(restored?.open&&restored.sameContent&&restored.sameTrigger&&restored.focus&&restored.linked,!restored?.open?'native Neon Tooltip unexpectedly closed on preference release':'native Neon Tooltip released preference');
    assert.deepEqual([restored.scroll,restored.box,restored.motion,restored.pending],[reduced.scroll,reduced.box,[],false],'same native Tooltip no replay on preference release');
    await close(restored);
    await close(await open({width:320,variant:'primary',effects:true,reduced:true,forced:true,entry:false}));
    console.log('PASS: actual native Neon Tooltip square tube, physical glyph/edge, scoped opacity entry, no preference replay and trusted Tab/Escape '+JSON.stringify(receipts));
  }finally{
    try{await evaluate('window.__ariseNeonTooltip?.cleanup()');}
    finally{try{await setEffects(previous.effects);await select(previous.variant);}finally{try{await setMedia(media.forced,media.reduced);}finally{await viewport(media.width);await evaluate('window.scrollTo({left:'+media.x+',top:'+media.y+',behavior:"instant"})');await settle();}}}
  }
}
