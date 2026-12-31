import assert from 'node:assert/strict';
import { relativePixelContrast } from './outline-pixel-contract.mjs';

const galleryRoot='[data-showcase-family="ghost"] .arise-ghost-card';
const galleryControl=galleryRoot+' [data-ghost-card-focus-control]';
const handle='__ariseGhostCardFocusWitness';

// Three independent cross-sections on each straight edge, away from the
// existing small corner radius. The native outline is 2px outside its 2px gap.
export function ghostOutlineProbes([l,t,r,b]){
  assert.ok(r-l>=24&&b-t>=24,'Ghost native host is too small');
  return ['top','right','bottom','left'].flatMap(edge=>[.24,.50,.76].map(part=>{
    const x=Math.floor(l+(r-l)*part),y=Math.floor(t+(b-t)*part);
    const points=Array.from({length:8},(_,i)=>{
      if(edge==='top')return [x,Math.floor(t)-i-1];
      if(edge==='right')return [Math.floor(r)+i,y];
      if(edge==='bottom')return [x,Math.floor(b)+i];
      return [Math.floor(l)-i-1,y];
    });
    return {edge,points};
  }));
}

function measureGhostOutlinePixels(probes,rest,focus,restored,ink,forced,guardOutside){
  if(forced){
    assert.ok(ink.length===4&&Number.isInteger(ink[3])&&ink[3]>0&&ink[3]<=255,'Ghost native system focus paint must have positive alpha');
  }else{
    assert.equal(ink[3],255,'Ghost qualified focus paint is opaque');
  }
  // Forced-colors Highlight is system-defined and can be translucent.
  // Measure stroke coverage against the native ink composited over each quiet pixel.
  const alpha=ink[3]/255;
  assert.equal(probes.length,12);assert.equal(rest.length,probes.length);assert.equal(focus.length,probes.length);
  assert.deepEqual(restored,rest,'Ghost native outline/quiet pixels did not restore after real focus left');
  const rows=probes.map((p,i)=>{
    const base=rest[i],paint=focus[i];assert.equal(base.length,p.points.length);assert.equal(paint.length,p.points.length);
    const channelDelta=(a,b)=>Math.max(...a.map((v,j)=>Math.abs(v-b[j])));
    if(guardOutside)assert.ok(base.slice(-2).every((v,j)=>channelDelta(v,paint[j+base.length-2])<=2),'unexpected Ghost paint outside native outline '+p.edge);
    const profile=paint.map((rgb,j)=>{
      const target=ink.slice(0,3).map((c,k)=>(c-base[j][k])*alpha),denominator=target.reduce((n,c)=>n+c*c,0);
      if(!denominator)return 0;
      return Math.max(0,Math.min(1,rgb.reduce((n,c,k)=>n+(c-base[j][k])*target[k],0)/denominator));
    });
    const thickness=profile.reduce((n,c)=>n+c,0),peak=Math.max(...profile);
    assert.ok(Math.abs(thickness-2)<=.55&&peak>=56/255,'missing or wrong native Ghost outline '+p.edge+' '+JSON.stringify({thickness,profile}));
    const ratios=paint.map((rgb,j)=>relativePixelContrast(rgb,base[j]));
    const contrast=Math.max(...ratios);
    assert.ok(contrast>=3,'Ghost actual physical outline below 3:1 '+p.edge+' '+contrast);
    return {edge:p.edge,thickness,contrast};
  });
  return {profiles:rows.length,minWidth:Math.min(...rows.map(x=>x.thickness)),maxWidth:Math.max(...rows.map(x=>x.thickness)),minContrast:Math.min(...rows.map(x=>x.contrast))};
}


export function assertGhostOutlinePixels(probes,rest,focus,restored,ink,forced=false){
  return measureGhostOutlinePixels(probes,rest,focus,restored,ink,forced,true);
}

// The real powered gallery paints an ancestor drop shadow around the same
// native outline. Check its visible stroke independently, and distinguish
// ambient paint only via the strict no-spill counterfactual below.
export function assertGhostPoweredFocusPixels(probes,rest,focus,restored,ink){
  return measureGhostOutlinePixels(probes,rest,focus,restored,ink,true,false);
}

function outsideGhostPaintMaximum(probes,rest,focus){
  return Math.max(...probes.flatMap((g,i)=>g.points.slice(-2).map((_,k)=>{
    const j=g.points.length-2+k;
    return Math.max(...rest[i][j].map((c,ch)=>Math.abs(c-focus[i][j][ch])));
  })));
}

export function assertGhostFilterControl(natural,isolated,restored){
  for(const receipt of [natural.owner,isolated.owner,restored]){
    assert.equal(receipt.same,true,'Ghost native filter control lost its original owner');
    assert.equal(receipt.filterTransition,false,'Ghost filter control sampled a running transition');
  }
  assert.match(natural.owner.filter,/^drop-shadow\(/,'actual forced Ghost effects wrapper has no native drop shadow');
  assert.equal(isolated.owner.filter,'none','Ghost filter-only control failed to isolate native geometry');
  const ownerInvariant=o=>Object.fromEntries(Object.entries(o).filter(([key])=>key!=='filter'&&key!=='style'));
  assert.deepEqual(ownerInvariant(isolated.owner),ownerInvariant(natural.owner),'Ghost filter-only control changed other native owner state');
  assert.deepEqual(restored,natural.owner,'Ghost native wrapper filter/inline style did not restore exactly');
  assert.deepEqual(isolated.states,natural.states,'Ghost filter-only control changed actual focus/ink/geometry state');
  assert.ok(isolated.outsideMax<=2,'Ghost filter-only control has unexpected outside native paint');
  return {naturalOutsideMax:natural.outsideMax,isolatedOutsideMax:isolated.outsideMax,filter:natural.owner.filter};
}

// Additional observations are allowed only after the existing strict assertion
// rejects forced outside paint. A diagnostic can never replace that verdict.
export async function diagnoseGhostForcedSpill(error,forced,capture,report=console.log){
  if(forced&&error?.code==='ERR_ASSERTION'&&error.message.startsWith('unexpected Ghost paint outside native outline ')){
    try{await capture();}
    catch(reason){try{report('DIAGNOSTIC: Ghost forced outside-paint collection unavailable '+String(reason));}catch{}}
  }
  throw error;
}

export function ghostOutsidePaintDiff(probes,a,b){
  return probes.flatMap((group,i)=>group.points.flatMap((point,j)=>{
    if(j<group.points.length-2)return [];
    const quiet=a[i][j],focused=b[i][j],delta=focused.map((v,k)=>v-quiet[k]);
    const maximum=Math.max(...delta.map(Math.abs));
    return maximum<=2?[]:[{edge:group.edge,profile:i,offset:j,point,quiet,focused,delta,maximum}];
  }));
}

function ghostDiagnosticContext(rootSelector,childSelector,originSelector,points){
  const inspect=e=>{
    if(!e)return null;
    const s=getComputedStyle(e),r=e.getBoundingClientRect();
    return {tag:e.tagName,id:e.id,classes:(e.getAttribute('class')||'').slice(0,240),
      family:e.getAttribute('data-showcase-family'),box:[r.left,r.top,r.right,r.bottom],
      focus:e===document.activeElement,focusWithin:e.matches(':focus-within'),focusVisible:e.matches(':focus-visible'),
      outline:[s.outlineWidth,s.outlineStyle,s.outlineColor,s.outlineOffset],
      border:[s.borderTopWidth,s.borderTopColor],background:s.backgroundColor,shadow:s.boxShadow,
      filter:s.filter,transform:s.transform,position:s.position,overflow:s.overflow,zIndex:s.zIndex};
  };
  const root=document.querySelector(rootSelector),child=document.querySelector(childSelector),origin=document.querySelector(originSelector);
  return {dpr:devicePixelRatio,viewport:[innerWidth,innerHeight],scroll:[scrollX,scrollY],documentFocus:document.hasFocus(),
    media:{forced:matchMedia('(forced-colors: active)').matches,reduced:matchMedia('(prefers-reduced-motion: reduce)').matches},
    root:inspect(root),child:inspect(child),origin:inspect(origin),ancestors:[root?.parentElement,root?.parentElement?.parentElement,root?.parentElement?.parentElement?.parentElement].map(inspect),
    pointOwners:points.map(([x,y])=>{const e=document.elementFromPoint(x,y);return {point:[x,y],hit:inspect(e),parent:inspect(e?.parentElement)};})};
}

function snapshot(rootSelector,childSelector,originSelector){
  const root=document.querySelector(rootSelector),child=document.querySelector(childSelector),origin=document.querySelector(originSelector);
  if(!root||!child||!origin)return null;
  const s=getComputedStyle(root),r=root.getBoundingClientRect(),cv=document.createElement('canvas');
  cv.width=cv.height=1;const ctx=cv.getContext('2d');const rgba=color=>{ctx.clearRect(0,0,1,1);ctx.fillStyle=color;ctx.fillRect(0,0,1,1);return [...ctx.getImageData(0,0,1,1).data];};
  const receipt=window.__ariseGhostCardFocusWitness;
  return {tag:root.tagName,child:child.tagName,contains:root.contains(child),role:root.getAttribute('role'),tabIndex:root.getAttribute('tabindex'),
    viewport:[innerWidth,innerHeight],dpr:devicePixelRatio,box:[r.left,r.top,r.right,r.bottom],scroll:[scrollX,scrollY],
    focusWithin:root.matches(':focus-within'),childFocus:child===document.activeElement,childVisible:child.matches(':focus-visible'),
    originFocus:origin===document.activeElement,documentFocus:document.hasFocus(),
    same:receipt?receipt.root===root&&receipt.child===child&&receipt.origin===origin&&root.isConnected&&child.isConnected:null,
    hover:root.matches(':hover'),outline:[s.outlineWidth,s.outlineStyle,s.outlineColor,s.outlineOffset],ink:rgba(s.outlineColor),
    border:[s.borderTopWidth,s.borderTopStyle,rgba(s.borderTopColor)],radius:[s.borderTopLeftRadius,s.borderTopRightRadius,s.borderBottomRightRadius,s.borderBottomLeftRadius],
    fill:rgba(s.backgroundColor),inkToken:s.getPropertyValue('--df-ring').trim(),qualifiedInk:rgba(s.getPropertyValue('--df-ring').trim()||'#f1f7ff'),
    transitions:[s.transitionProperty,s.transitionDuration],pressed:origin.getAttribute('aria-pressed'),
    forced:matchMedia('(forced-colors: active)').matches,reduced:matchMedia('(prefers-reduced-motion: reduce)').matches,
    rootRef:root.dataset.ghostRootRef??null,value:'value' in child?child.value:null};
}
async function pixels(encoded,probes,[width,height]){
  const data=Uint8Array.from(atob(encoded),c=>c.charCodeAt(0));
  const bmp=await createImageBitmap(new Blob([data],{type:'image/png'}));
  try{
    if(bmp.width!==width||bmp.height!==height)throw Error('Ghost screenshot viewport mismatch');
    const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
    const ctx=canvas.getContext('2d');ctx.drawImage(bmp,0,0);
    const raw=ctx.getImageData(0,0,width,height).data;
    return probes.map(group=>group.points.map(([x,y])=>{
      if(x<0||x>=width||y<0||y>=height)throw Error('Ghost actual native outline probe is clipped');
      const k=4*(y*width+x);if(raw[k+3]!==255)throw Error('Ghost screenshot backing is not opaque');
      return [...raw.slice(k,k+3)];
    }));
  }finally{bmp.close();}
}
const read=(evaluate,root,child,origin)=>evaluate('('+snapshot.toString()+')('+[root,child,origin].map(s=>JSON.stringify(s)).join(',')+')');
const affirmative=(p,key)=>assert.equal(p[key],true,'Ghost native '+key+' witness');
function assertCardRoot(p,kind){
  assert.ok(p,'Missing actual Ghost native Card');assert.equal(p.tag,'DIV');assert.equal(p.child,kind);
  assert.equal(p.role,null);assert.equal(p.tabIndex,null);affirmative(p,'contains');
}
const settleGhost=evaluate=>evaluate('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))');
const keyTab=(send,back=false)=>{
  const args={key:'Tab',code:'Tab',windowsVirtualKeyCode:9,nativeVirtualKeyCode:9,modifiers:back?8:0};
  return send('Input.dispatchKeyEvent',{type:'keyDown',...args}).then(()=>send('Input.dispatchKeyEvent',{type:'keyUp',...args}));
};
const quietInk=p=>p.outline[0]==='0px'||p.outline[1]==='none';
const staticMotion=p=>p.transitions[0]==='none'||p.transitions[1].split(',').every(v=>Number.parseFloat(v)===0);

async function remember(evaluate,root,child,origin){
  await evaluate(`(() => {
    if(window[${JSON.stringify(handle)}])throw Error('Existing Ghost focus probe');
    const [root,child,origin]=${JSON.stringify([root,child,origin])}.map(s=>document.querySelector(s));
    if(!root||!child||!origin)throw Error('Missing actual Ghost focus control');
    const receipt={root,child,origin,keys:[],focus:[]};
    receipt.key=e=>{if(e.key==='Tab')receipt.keys.push([e.target===origin,e.target===child,e.isTrusted,e.shiftKey]);};
    receipt.enter=e=>{if(e.target===child||e.target===origin)receipt.focus.push([e.target===child,e.target===origin,e.relatedTarget===origin,e.relatedTarget===child,e.isTrusted]);};
    document.addEventListener('keydown',receipt.key,true);document.addEventListener('focusin',receipt.enter,true);
    window[${JSON.stringify(handle)}]=receipt;
  })()`);
}
async function forget(evaluate){
  await evaluate(`(() => {const r=window[${JSON.stringify(handle)}];if(!r)return;
    document.removeEventListener('keydown',r.key,true);document.removeEventListener('focusin',r.enter,true);
    delete window[${JSON.stringify(handle)}];})()`);
}
const trace=evaluate=>evaluate(`(() => {const r=window[${JSON.stringify(handle)}];return {keys:r.keys,focus:r.focus};})()`);
async function originFocus(evaluate,selector){
  const p=JSON.stringify(selector);
  assert.equal(await evaluate(`(() => {const e=document.querySelector(${p});e.focus({preventScroll:true});return document.activeElement===e&&document.hasFocus();})()`),true);
}

function readGhostFilterOwner(id,rootSelector,childSelector,originSelector){
  const r=window[id];
  if(!r)return null;
  const box=e=>{const q=e.getBoundingClientRect();return [q.left,q.top,q.right,q.bottom];};
  const same=r.root===document.querySelector(rootSelector)&&r.child===document.querySelector(childSelector)&&
    r.origin===document.querySelector(originSelector)&&r.owner===r.root.parentElement&&
    [r.root,r.owner,r.child,r.origin].every(e=>e.isConnected);
  const style=r.owner.style,computed=getComputedStyle(r.owner);
  const filterTransition=r.owner.getAnimations().some(a=>a.transitionProperty==='filter'&&(a.pending||a.playState==='running'));
  return {same,filter:computed.filter,filterTransition,style:r.owner.getAttribute('style'),ownerClass:r.owner.getAttribute('class'),
    ownerPaint:[computed.backgroundColor,computed.color,computed.outline,computed.boxShadow,computed.opacity,computed.position,computed.transform],
    otherInline:Array.from(style).filter(k=>k!=='filter').map(k=>[k,style.getPropertyValue(k),style.getPropertyPriority(k)]),
    ownerBox:box(r.owner),rootBox:box(r.root),childBox:box(r.child),originBox:box(r.origin),
    viewport:[innerWidth,innerHeight],scroll:[scrollX,scrollY]};
}

export async function assertGhostCardFocus({send,evaluate,setMedia,click,poll,viewport,typeField,effectsButton}){
  const type=JSON.stringify(typeField),root=JSON.stringify(galleryRoot),effects=JSON.stringify(effectsButton);
  const initial=await evaluate(`(() => ({type:document.querySelector(${type}).value,effects:document.querySelector(${effects}).getAttribute('aria-pressed'),width:innerWidth,scroll:[scrollX,scrollY],forced:matchMedia('(forced-colors: active)').matches,reduced:matchMedia('(prefers-reduced-motion: reduce)').matches}))()`);
  const choose=async value=>evaluate(`(() => {const e=document.querySelector(${type});if(e.value!==${JSON.stringify(value)}){e.value=${JSON.stringify(value)};e.dispatchEvent(new Event('change',{bubbles:true}));}})()`);
  const setEffects=async value=>{if(await evaluate(`document.querySelector(${effects}).getAttribute('aria-pressed')`)!==value)await click(effectsButton);await poll('actual Ghost effects setting '+value,()=>evaluate(`document.querySelector(${effects}).getAttribute('aria-pressed')===${JSON.stringify(value)}`));};
  const state=()=>read(evaluate,galleryRoot,galleryControl,effectsButton);
  const home=async()=>{await send('Input.dispatchMouseEvent',{type:'mouseMoved',x:1,y:1});await evaluate(`document.querySelector(${root}).scrollIntoView({block:'center',inline:'nearest',behavior:'instant'})`);await settleGhost(evaluate);};
  const sample=(data,probes,p)=>evaluate('('+pixels.toString()+')('+JSON.stringify(data)+','+JSON.stringify(probes)+','+JSON.stringify(p.viewport)+')');
  const take=async(p,probes,keep)=>{const {data}=await send('Page.captureScreenshot',{format:'png',fromSurface:true,captureBeyondViewport:false});assert.ok(data);if(keep)keep(data);return sample(data,probes,p);};
  const systemHighlight=()=>evaluate(`(() => {const c=document.createElement('canvas');c.width=c.height=1;const x=c.getContext('2d'),p=document.createElement('span');p.style.backgroundColor='Highlight';p.style.forcedColorAdjust='none';p.hidden=true;document.body.append(p);try{x.fillStyle=getComputedStyle(p).backgroundColor;x.fillRect(0,0,1,1);return [...x.getImageData(0,0,1,1).data];}finally{p.remove();}})()`);
  const check=async(width,forced,mode='strict')=>{
    await viewport(width);await home();await originFocus(evaluate,effectsButton);await home();await remember(evaluate,galleryRoot,galleryControl,effectsButton);
    try{
      const a=await state();assertCardRoot(a,'SUMMARY');assert.equal(a.dpr,1);assert.equal(a.viewport[0],width);assert.equal(a.forced,forced);
      assert.equal(a.focusWithin,false);assert.equal(a.hover,false);assert.ok(quietInk(a));assert.ok(staticMotion(a));
      if(!forced){assert.equal(a.fill[3],0,'Ghost rest has actual native fill');assert.equal(a.border[2][3],0,'Ghost rest has actual native border');}
      let originalA,originalB,originalRestored;
      const probes=ghostOutlineProbes(a.box),aPixels=await take(a,probes,forced?data=>{originalA=data;}:null);
      await keyTab(send);await home();const b=await state();
      for(const k of ['focusWithin','childFocus','childVisible','documentFocus','same'])affirmative(b,k);
      assert.equal(b.hover,false);assert.deepEqual(b.box,a.box,'native focus changed Ghost layout');
      assert.deepEqual(b.scroll,a.scroll,'actual focused Ghost changed scoped screenshot position');
      assert.deepEqual([b.outline[0],b.outline[1],b.outline[3]],['2px','solid','2px']);
      assert.deepEqual(b.ink,forced?await systemHighlight():b.qualifiedInk);
      assert.ok(staticMotion(b));
      const bPixels=await take(b,probes,forced?data=>{originalB=data;}:null);
      await keyTab(send,true);await home();const c=await state();
      affirmative(c,'originFocus');affirmative(c,'same');assert.equal(c.focusWithin,false);assert.ok(quietInk(c));assert.deepEqual(c.box,a.box);assert.deepEqual(c.scroll,a.scroll);
      const record=await trace(evaluate);
      assert.deepEqual(record.keys,[[true,false,true,false],[false,true,true,true]]);
      assert.deepEqual(record.focus,[[true,false,true,false,true],[false,true,false,true,true]]);
      const cPixels=await take(c,probes,forced?data=>{originalRestored=data;}:null);
      try{
        const physical=mode==='powered'
          ?assertGhostPoweredFocusPixels(probes,aPixels,bPixels,cPixels,b.ink)
          :assertGhostOutlinePixels(probes,aPixels,bPixels,cPixels,b.ink,forced);
        if(mode==='strict')return physical;
        return {physical,states:[a,b,c],outsideMax:outsideGhostPaintMaximum(probes,aPixels,bPixels),
          outside:ghostOutsidePaintDiff(probes,aPixels,bPixels)};
      }
      catch(error){return await diagnoseGhostForcedSpill(error,forced,async()=>{
        const changed=ghostOutsidePaintDiff(probes,aPixels,bPixels).sort((x,y)=>y.maximum-x.maximum||x.profile-y.profile||x.offset-y.offset);
        const centers=[...new Map(changed.map(x=>[x.point.join(','),x.point])).values()].slice(0,4);
        const neighborhoods=centers.map(([x,y])=>({points:Array.from({length:25},(_,i)=>[x+i%5-2,y+Math.floor(i/5)-2])
          .filter(([px,py])=>px>=0&&px<a.viewport[0]&&py>=0&&py<a.viewport[1])}));
        console.log('DIAGNOSTIC: Ghost forced outside-paint original A/B/restored '+JSON.stringify({
          changed,centers,points:neighborhoods,states:{a,b,c},restoredExact:JSON.stringify(aPixels)===JSON.stringify(cPixels),
          original5x5:{a:await sample(originalA,neighborhoods,a),focus:await sample(originalB,neighborhoods,b),restore:await sample(originalRestored,neighborhoods,c)}
        }));
        const capture=async(label)=>{
          const p=await state(),context=await evaluate('('+ghostDiagnosticContext.toString()+')('+[galleryRoot,galleryControl,effectsButton,centers].map(x=>JSON.stringify(x)).join(',')+')');
          const all=await take(p,[...probes,...neighborhoods]);
          return {label,state:p,context,profiles:all.slice(0,probes.length),fiveByFive:all.slice(probes.length)};
        };
        const a0=await capture('unfocused-0'),a1=await capture('unfocused-1');
        await keyTab(send);await home();
        const b0=await capture('focused-0'),b1=await capture('focused-1');
        await keyTab(send,true);await home();
        const c0=await capture('restored-0'),c1=await capture('restored-1');
        const equivalent=(x,y)=>JSON.stringify(x.profiles)===JSON.stringify(y.profiles)&&JSON.stringify(x.fiveByFive)===JSON.stringify(y.fiveByFive);
        console.log('DIAGNOSTIC: Ghost forced outside-paint repeat controls '+JSON.stringify({
          controls:[a0,a1,b0,b1,c0,c1],keys:await trace(evaluate),
          unchanged:{a:equivalent(a0,a1),focus:equivalent(b0,b1),restore:equivalent(c0,c1),unfocusedToRestored:equivalent(a0,c0)}
        }));
      });}
    }finally{await forget(evaluate);}
  };
  try{
    await setMedia(false,false);await choose('default');await setEffects('false');
    await poll('actual published Ghost native disclosure',async()=>!!await state());
    const wide=await check(1440,false),narrow=await check(320,false);
    // Hover remains real and paint-only at the same native root.
    await home();const p=await state(),[l,t,r,b]=p.box;
    await send('Input.dispatchMouseEvent',{type:'mouseMoved',x:(l+r)/2,y:(t+b)/2});await settleGhost(evaluate);
    const hovered=await state();affirmative(hovered,'hover');assert.equal(hovered.focusWithin,false);assert.ok(hovered.fill[3]>0&&hovered.border[2][3]>0);assert.ok(quietInk(hovered));await home();
    await setEffects('true');await home();const on=await state();assert.ok(!staticMotion(on),'existing enabled Ghost transition must remain');
    await setMedia(false,true);await home();const reduced=await state();assert.equal(reduced.reduced,true);assert.ok(staticMotion(reduced),'Ghost reduced motion must remain static with effects on');
    await setMedia(true,true);await viewport(320);await home();
    const ownerId='__ariseGhostForcedFilterOwner';
    const ownerArgs=[ownerId,galleryRoot,galleryControl,effectsButton].map(x=>JSON.stringify(x)).join(',');
    const readOwner=()=>evaluate('('+readGhostFilterOwner.toString()+')('+ownerArgs+')');
    const settledOwner=async(label,expected)=>{
      const settled=value=>Boolean(value?.same&&!value.filterTransition&&expected(value));
      await poll(label,async()=>settled(await readOwner()));
      await settleGhost(evaluate);
      const actual=await readOwner();
      assert.ok(settled(actual),label);
      return actual;
    };
    const unlockFilter=()=>evaluate(`(() => {
      const lease=window[${JSON.stringify(ownerId)}];if(!lease||!lease.mutated)return;
      if(lease.raw===null)lease.owner.removeAttribute('style');else lease.owner.setAttribute('style',lease.raw);
      lease.mutated=false;
    })()`);
    await evaluate(`((id,rootSelector,childSelector,originSelector) => {
      if(window[id])throw Error('Existing Ghost filter control');
      const [root,child,origin]=[rootSelector,childSelector,originSelector].map(q=>document.querySelector(q));
      const owner=root?.parentElement;
      if(!owner||!child||!origin||!root.contains(child))throw Error('Missing original Ghost filter owner');
      window[id]={owner,root,child,origin,raw:owner.getAttribute('style'),mutated:false};
    })(${ownerArgs})`);
    try{
      await settledOwner('actual powered Ghost wrapper filter settles',s=>/^drop-shadow\(/.test(s.filter));
      const natural=await check(320,true,'powered');natural.owner=await readOwner();
      assert.equal(natural.owner.same,true,'Ghost powered witness replaced its native owner');
      assert.match(natural.owner.filter,/^drop-shadow\(/,'actual forced Ghost effects wrapper has no native drop shadow');
      console.log('DIAGNOSTIC: Ghost real powered forced stroke and ambient delta '+JSON.stringify({
        physical:natural.physical,outsideMax:natural.outsideMax,outside:natural.outside,filter:natural.owner.filter
      }));
      await evaluate(`(() => {
        const lease=window[${JSON.stringify(ownerId)}];
        if(!lease||lease.mutated||lease.root.parentElement!==lease.owner||lease.owner.getAttribute('style')!==lease.raw)
          throw Error('Ghost filter control owner or inline style changed');
        lease.mutated=true;lease.owner.style.setProperty('filter','none','important');
      })()`);
      await settledOwner('Ghost effects wrapper filter-only change settles',s=>s.filter==='none');
      const isolated=await check(320,true,'isolated');isolated.owner=await readOwner();
      await unlockFilter();
      const restored=await settledOwner('Ghost effects wrapper native filter/inline style restore settles',s=>
        s.filter===natural.owner.filter&&s.style===natural.owner.style);
      const control=assertGhostFilterControl(natural,isolated,restored);
      console.log('PASS: actual Ghost native child focus materializes an original Card with verified 2px paint and contrast, quiet rest/hover, FX-off, reduced and forced '+JSON.stringify({
        wide,narrow,forced:{natural:natural.physical,isolated:isolated.physical,...control}
      }));
    }finally{
      await unlockFilter();
      await evaluate(`delete window[${JSON.stringify(ownerId)}]`);
    }
  }finally{
    await forget(evaluate);await setMedia(initial.forced,initial.reduced);await viewport(initial.width);await choose(initial.type);await setEffects(initial.effects);
    await evaluate(`window.scrollTo({left:${initial.scroll[0]},top:${initial.scroll[1]},behavior:'instant'})`);
  }
}

export async function assertPackedGhostFocus({send,evaluate,poll,health,width}){
  for(const [name,kind,shape] of [['ordinary','INPUT',['2px','solid','rgb(148, 163, 184)','2px']],['caller','BUTTON',['4px','solid','rgb(120, 20, 180)','1px']]]){
    const id='#consumer-ghost-'+name,root=id+'-card',child=id+'-child',origin=id+'-before',after=id+'-after';
    const state=()=>read(evaluate,root,child,origin);
    await poll('actual Ghost '+name+' native ref',async()=>(await state())?.rootRef==='DIV',health);
    await originFocus(evaluate,origin);await remember(evaluate,root,child,origin);
    try{
      const a=await state();assertCardRoot(a,kind);assert.equal(a.focusWithin,false);assert.equal(a.fill[3],0);assert.equal(a.border[2][3],0);assert.ok(quietInk(a));
      const origValue=a.value;
      await keyTab(send);await settleGhost(evaluate);const b=await state();
      for(const k of ['focusWithin','childFocus','childVisible','documentFocus','same'])affirmative(b,k);
      assert.deepEqual(b.outline,shape,'actual Ghost caller outline and inline offset must win');
      assert.equal(b.value,origValue);assert.equal(b.rootRef,'DIV');
      assert.ok(b.box[0]>=0&&b.box[2]<=width,'actual Ghost native Card exceeds viewport');
      await keyTab(send);await settleGhost(evaluate);const c=await state();
      assert.equal(await evaluate(`document.activeElement===document.querySelector(${JSON.stringify(after)})`),true);
      assert.equal(c.focusWithin,false);assert.equal(c.value,origValue);affirmative(c,'same');assert.ok(quietInk(c));
      const actual=await trace(evaluate);
      assert.deepEqual(actual.keys,[[true,false,true,false],[false,true,true,false]]);
      assert.deepEqual(actual.focus,[[true,false,true,false,true]]);
    }finally{await forget(evaluate);}
  }
  console.log('PASS: actual packed Ghost native child keyboard focus, caller outline/inline precedence, refs and blur restore at '+width+'px');
}
