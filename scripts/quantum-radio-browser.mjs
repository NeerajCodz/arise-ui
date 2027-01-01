import assert from 'node:assert/strict';
import { assertBrowserOutline, assertForcedFocus, relativePixelContrast } from './outline-pixel-contract.mjs';

const formSelector='[data-quantum-radio-form]';
const ids=['r1-quantum-gate','locked-quantum-gate','r2-quantum-gate'];
const options=['option1','locked','option2'];
const cuts=[3,0,3,0];
const witness='data-arise-quantum-radio-paint';
const key=(name,n)=>({key:name,code:name,windowsVirtualKeyCode:n,nativeVirtualKeyCode:n});

function readQuantumRadio(formSelector,ids) {
  const form=document.querySelector(formSelector),group=form?.querySelector('[role=radiogroup]');
  if(!(form instanceof HTMLFormElement)||!group)return null;
  const canvas=document.createElement('canvas');canvas.width=canvas.height=1;
  const context=canvas.getContext('2d');
  const color=value=>{
    context.clearRect(0,0,1,1);
    if(CSS.supports('color',value)){context.fillStyle=value;context.fillRect(0,0,1,1);}
    return Array.from(context.getImageData(0,0,1,1).data);
  };
  const box=node=>{const {left,top,right,bottom}=node.getBoundingClientRect();return [left,top,right,bottom];};
  const swatch=document.createElement('i');
  swatch.style.cssText='position:fixed;visibility:hidden;pointer-events:none;forced-color-adjust:none';
  document.body.append(swatch);
  const system={};
  try {
    for(const value of ['ButtonText','CanvasText','Highlight','GrayText']){
      swatch.style.color=value;system[value]=color(getComputedStyle(swatch).color);
    }
  } finally {swatch.remove();}
  const rows=ids.map((id,index)=>{
    const node=document.getElementById(id);
    if(!(node instanceof HTMLButtonElement))return null;
    const proxies=[...form.querySelectorAll('input[type=radio]')].filter(input=>input.value===node.value);
    const proxy=proxies[0],style=getComputedStyle(node),ring=getComputedStyle(node,'::before');
    const mark=node.querySelector('[data-quantum-radio-mark]');
    const markStyle=mark&&getComputedStyle(mark);
    const b=box(node),target=document.elementFromPoint((b[0]+b[2])/2,(b[1]+b[3])/2);
    return {id,role:node.getAttribute('role'),type:node.type,value:node.value,checked:node.getAttribute('aria-checked'),
      state:node.dataset.state,disabled:node.disabled,ref:node.dataset.quantumRadioRef,
      labelled:node.labels?.length===1&&node.labels[0].htmlFor===id,group:node.closest('[role=radiogroup]')===group,form:node.form===form,
      focused:document.activeElement===node,focusVisible:node.matches(':focus-visible'),hit:node.contains(target),
      same:window.__ariseQuantumRadio?.nodes[index]===node,box:b,clip:style.clipPath,
      cuts:['tl','tr','br','bl'].map(side=>parseFloat(style.getPropertyValue('--cyber-cut-'+side))),
      ink:color(style.getPropertyValue('--qg-iris-2').trim()),focusing:ring.getPropertyValue('--_cyber-render-width').trim(),
      ring:color(ring.backgroundColor),ringClip:ring.clipPath,ringContent:ring.content,ringPointer:ring.pointerEvents,
      pending:node.getAnimations({subtree:true}).some(a=>a.pending||a.playState==='running'),
      mark:mark&&{box:box(mark),clip:markStyle.clipPath,paint:color(markStyle.backgroundColor),visible:markStyle.visibility,
        hidden:mark.parentElement.getAttribute('aria-hidden')},
      proxy:proxies.length===1&&{type:proxy.type,name:proxy.name,required:proxy.required,disabled:proxy.disabled,
        checked:proxy.checked,associated:proxy.form===form,hidden:proxy.getAttribute('aria-hidden')},
    };
  });
  return {rows,system,width:innerWidth,height:innerHeight,dpr:devicePixelRatio,scrollWidth:document.documentElement.scrollWidth,
    orientation:group.getAttribute('aria-orientation'),label:group.getAttribute('aria-label'),required:group.getAttribute('aria-required'),
    valid:form.checkValidity(),data:Object.fromEntries(new FormData(form)),
    forced:matchMedia('(forced-colors: active)').matches,reduced:matchMedia('(prefers-reduced-motion: reduce)').matches,
    keys:[...window.__ariseQuantumRadio?.keys??[]]};
}

export function verifyQuantumRadioState(state,{width,selected,focus,forced=false,reduced=false}) {
  assert.ok(state?.rows.every(Boolean),'live Quantum native radio controls missing');
  assert.deepEqual([state.width,state.dpr,state.forced,state.reduced],[width,1,forced,reduced]);
  assert.deepEqual([state.orientation,state.label,state.required,state.valid],['vertical','quantum-gate preview choices','true',true]);
  assert.deepEqual(state.data,{aperture:selected},'actual same native form radio submitted');
  assert.ok(state.scrollWidth<=width,'native Quantum RadioGroup has no page overflow');
  for(const [index,row] of state.rows.entries()){
    const value=options[index],isChecked=value===selected,isDisabled=value==='locked',isFocus=value===focus;
    const label='actual Quantum '+value+' @ '+width;
    assert.deepEqual([row.id,row.role,row.type,row.ref,row.value,row.state,row.checked,row.disabled],
      [ids[index],'radio','button','BUTTON',value,isChecked?'checked':'unchecked',String(isChecked),isDisabled],label);
    assert.deepEqual([row.same,row.labelled,row.group,row.form,row.focusVisible,row.hit,row.pending],
      [true,true,true,true,isFocus,true,false],label+' native node, association, focus, hit and idle');
    if(focus)assert.equal(row.focused,isFocus,label+' exact keyboard focus target');
    assert.deepEqual(row.proxy,{type:'radio',name:'aperture',required:true,disabled:isDisabled,checked:isChecked,
      associated:true,hidden:'true'},label+' genuine associated input proxy');
    const [l,t,r,b]=row.box;
    assert.ok(l>=0&&t>=0&&r<=width&&b<=state.height&&Math.abs(r-l-16)<.025&&Math.abs(b-t-16)<.025,label+' 16px live box');
    assert.deepEqual(row.cuts,cuts,label+' 3px opposite folds');
    assert.match(row.clip,/^polygon\(/,label);
    assert.match(row.ringClip,/^polygon\(evenodd,/,label+' real hollow pseudo');
    assert.deepEqual([row.ringContent,row.ringPointer,row.focusing],['""','none',isFocus?'3px':'1px'],label);
    // A focused native Highlight may be translucent; its exact system role
    // is still mandatory, and the forced-only proof checks the actual composite.
    if(forced&&isFocus)assert.ok(row.ring.length===4&&row.ring.every(n=>Number.isInteger(n)&&n>=0&&n<=255)&&row.ring[3]>0,
      label+' valid visible native system focus paint');
    else assert.ok(row.ring[3]===255,label+' opaque rest/focus paint');
    if(forced)assert.deepEqual(row.ring,state.system[isFocus?'Highlight':isDisabled?'GrayText':'CanvasText'],label+' system perimeter role');
    else if(isFocus)assert.deepEqual(row.ring,row.ink,label+' bright iris focus role');
    if(!isChecked){assert.equal(row.mark,null,label+' no false selected paint');continue;}
    assert.equal(row.mark?.hidden,'true',label+' mark purely decorative');
    assert.equal(row.mark.visible,'visible',label);
    assert.match(row.mark.clip,/^polygon\(/,label+' folded inner mark');
    assert.deepEqual(row.mark.paint,forced?state.system.ButtonText:row.ink,label+' native ink role');
    const [ml,mt,mr,mb]=row.mark.box;
    assert.ok(Math.abs(mr-ml-8)<.025&&Math.abs(mb-mt-8)<.025,label+' 8px mark');
    assert.ok(Math.abs(ml+mr-l-r)<.025&&Math.abs(mt+mb-t-b)<.025,label+' centered inside the actual host');
  }
}

function controlRadioPaint(id,marker,enable) {
  const host=document.getElementById(id);
  if(!host)throw Error('Quantum radio paint probe host absent');
  if(!enable){document.getElementById(marker)?.remove();host.removeAttribute(marker);return;}
  if(document.getElementById(marker)||host.hasAttribute(marker))throw Error('Quantum radio paint probe collision');
  const style=document.createElement('style');style.id=marker;
  style.textContent='['+marker+']::before,['+marker+'] [data-quantum-radio-mark]{visibility:hidden !important}';
  host.setAttribute(marker,'');
  try {document.head.append(style);}catch(error){host.removeAttribute(marker);throw error;}
}

async function radioPixels(png,viewport,points) {
  const image=await createImageBitmap(new Blob([Uint8Array.from(atob(png),c=>c.charCodeAt(0))],{type:'image/png'}));
  try {
    if(image.width!==viewport[0]||image.height!==viewport[1])throw Error('Quantum screenshot has unexpected dimensions');
    const canvas=document.createElement('canvas');canvas.width=image.width;canvas.height=image.height;
    const ctx=canvas.getContext('2d');ctx.drawImage(image,0,0);
    return points.map(row=>row.map(([x,y])=>Array.from(ctx.getImageData(x,y,1,1).data).slice(0,3)));
  }finally {image.close();}
}

const same=(a,b)=>a.length===b.length&&a.every((n,i)=>n===b[i]);
const near=(a,b,delta=2)=>a.every((n,i)=>Math.abs(n-b[i])<=delta);

// Resolve the backing by removing only our two scoped paint layers on the same
// native host. Edge coverage can be fractional, so compare its intended opaque
// tone to that actual quiet frame rather than labeling every fringe pixel ink.
export function verifyQuantumRadioPixels(a,quiet,restored,ring,mark) {
  assert.equal(a.length,5);
  assert.equal(quiet.length,5);
  assert.equal(restored.length,5);
  for(const [edge,row] of a.slice(0,4).entries()){
    assert.ok(row.some((pixel,i)=>{
      const peer=quiet[edge][i],again=restored[edge][i];
      if(!peer||!again||!same(pixel,again)||relativePixelContrast(ring,peer)<3)return false;
      const v=ring.map((c,j)=>c-peer[j]),norm=v.reduce((s,c)=>s+c*c,0);
      const amount=v.reduce((s,c,j)=>s+c*(pixel[j]-peer[j]),0)/norm;
      return amount>=.37&&amount<=1.05&&near(pixel,v.map((c,j)=>peer[j]+amount*c),3);
    }),'Quantum actual restored, contrast-qualified paint on straight edge '+edge);
  }
  const contrasting=a[4].filter((pixel,i)=>near(pixel,mark)&&same(pixel,restored[4][i])
    &&relativePixelContrast(pixel,quiet[4][i])>=3).length;
  assert.ok(contrasting>=5,'Quantum native selected mark needs at least five restored contrasting center pixels');
  return contrasting;
}

async function proveQuantumRadioPaint({send,evaluate,settle},state,row) {
  const viewport=[state.width,state.height],[l,t,r,b]=row.box,[ml,mt,mr,mb]=row.mark.box;
  const x=Math.floor((l+r)/2),y=Math.floor((t+b)/2),mx=Math.floor((ml+mr)/2),my=Math.floor((mt+mb)/2);
  const points=[
    [0,1,2].map(i=>[x,Math.floor(t)+i]), [1,2,3].map(i=>[Math.ceil(r)-i,y]),
    [1,2,3].map(i=>[x,Math.ceil(b)-i]), [0,1,2].map(i=>[Math.floor(l)+i,y]),
    [-1,0,1].flatMap(dy=>[-1,0,1].map(dx=>[mx+dx,my+dy])),
  ];
  const call=(fn,...args)=>evaluate('('+fn.toString()+')('+args.map(value=>JSON.stringify(value)).join(',')+')');
  const shot=async()=>{
    const {data}=await send('Page.captureScreenshot',{format:'png',fromSurface:true,captureBeyondViewport:false});
    assert.ok(data,'real Quantum radio paint screenshot');
    return call(radioPixels,data,viewport,points);
  };
  const a=await shot();
  let quiet;
  await call(controlRadioPaint,row.id,witness,true);
  try{
    await settle();
    quiet=await shot();
  }finally{
    await call(controlRadioPaint,row.id,witness,false);
    await settle();
  }
  return verifyQuantumRadioPixels(a,quiet,await shot(),row.ring.slice(0,3),row.mark.paint.slice(0,3));
}



export function forcedQuantumRadioPoints(state) {
  const row=state.rows[2],[l,t,r,b]=row.box,[ml,mt,mr,mb]=row.mark.box;
  const x=Math.floor((l+r)/2),y=Math.floor((t+b)/2),mx=Math.floor((ml+mr)/2),my=Math.floor((mt+mb)/2);
  assert.deepEqual([state.width,state.dpr,row.focusing],[320,1,'3px'],'native forced 3px rim at DPR 1');
  const stroke=3;
  const points=[
    [0,1,2].map(i=>[x,Math.floor(t)+i]),[1,2,3].map(i=>[Math.ceil(r)-i,y]),
    [1,2,3].map(i=>[x,Math.ceil(b)-i]),[0,1,2].map(i=>[Math.floor(l)+i,y]),
    [-1,0,1].flatMap(dy=>[-1,0,1].map(dx=>[mx+dx,my+dy])),
  ];
  // A whole DPR-1 pixel must be inside the straight rim, not a fractional
  // fringe, an opposite cut, or the mark. Derive these positions before paint.
  const whole=([px,py],[left,top,right,bottom])=>px>=left&&py>=top&&px+1<=right&&py+1<=bottom;
  const rim=[[l+3,t,r-3,t+stroke],[r-stroke,t+3,r,b-3],[l+3,b-stroke,r-3,b],[l,t+3,l+stroke,b-3]];
  const legal=points.slice(0,4).map((edge,i)=>edge.flatMap((p,j)=>whole(p,rim[i])?[j]:[]));
  assert.ok(legal.every(edge=>edge.length>=2),'each straight rim has at least two whole legal physical pixels');
  const guards=[[x,Math.floor(t)-1],[Math.ceil(r),y],[x,Math.ceil(b)],[Math.floor(l)-1,y]];
  for(const [p,gap] of [
    [[Math.ceil(l+stroke),y],[l+stroke,mt,ml,mb]],[[Math.ceil(mr),y],[mr,mt,r-stroke,mb]],
    [[x,Math.ceil(t+stroke)],[ml,t+stroke,mr,mt]],[[x,Math.ceil(mb)],[ml,mb,mr,b-stroke]],
  ])if(whole(p,gap))guards.push(p);
  points.push(guards);
  assert.ok(points.flat().every(([px,py])=>Number.isSafeInteger(px)&&Number.isSafeInteger(py)&&
    px>=0&&py>=0&&px<state.width&&py<state.height),'every actual forced sample stays inside the viewport');
  return {points,legal};
}

const quietForcedRadioState=state=>({...state,rows:state.rows.map((row,i)=>i===2?
  {...row,mark:{...row.mark,visible:'hidden'}}:row)});

export function verifyForcedQuantumRadioPixels(state,frames) {
  // No other Quantum state may use the special compositor acceptance path.
  verifyQuantumRadioState(state,{width:320,selected:'option2',focus:'option2',forced:true,reduced:true});
  const {points,legal}=forcedQuantumRadioPoints(state),row=state.rows[2];
  const expectedStates=[state,quietForcedRadioState(state),state];
  assert.equal(frames.length,3,'three original/quiet/restored native frames');
  for(const [i,frame] of frames.entries()){
    assert.deepEqual(frame.before,expectedStates[i],'same native forced radio before frame '+i);
    assert.deepEqual(frame.after,expectedStates[i],'same native forced radio after frame '+i);
    assert.equal(frame.pixels.length,points.length);
    for(const [e,pixels] of frame.pixels.entries()){
      assert.equal(pixels.length,points[e].length,'exact coordinate sample count');
      assert.ok(pixels.every(rgb=>rgb.length===3&&rgb.every(n=>Number.isInteger(n)&&n>=0&&n<=255)),
        'actual opaque viewport RGB pixels');
    }
  }
  const [a,quiet,restored]=frames.map(frame=>frame.pixels);
  assert.deepEqual(a,restored,'all physical Quantum samples return after the exact paint control is removed');
  assert.deepEqual(a[5],quiet[5],'outside-rim and legal inner-gap guards stay quiet');
  for(const [edge,indices] of legal.entries())for(const i of indices){
    const pixel=a[edge][i],peer=quiet[edge][i],alpha=row.ring[3];
    // Compose the native system source over this very pixel's real quiet RGB,
    // not a guessed Canvas or a hard-coded palette/alpha.
    const composited=peer.map((back,j)=>Math.round((row.ring[j]*alpha+back*(255-alpha))/255));
    const label='Quantum actual forced composited physical edge '+edge+' point '+i;
    assert.ok(near(pixel,composited,3)&&relativePixelContrast(composited,peer)>=3&&relativePixelContrast(pixel,peer)>=3,label);
    const vector=composited.map((c,j)=>c-peer[j]),norm=vector.reduce((s,c)=>s+c*c,0);
    const amount=vector.reduce((s,c,j)=>s+c*(pixel[j]-peer[j]),0)/norm;
    assert.ok(amount>=.37&&amount<=1.05&&near(pixel,vector.map((c,j)=>peer[j]+amount*c),3),label+' coverage');
  }
  const contrasting=a[4].filter((pixel,i)=>near(pixel,row.mark.paint.slice(0,3))&&same(pixel,restored[4][i])&&
    relativePixelContrast(pixel,quiet[4][i])>=3).length;
  assert.ok(contrasting>=5,'Quantum native selected mark needs at least five restored contrasting center pixels');
  return contrasting;
}

async function proveForcedQuantumRadioPaint({send,evaluate,settle,read},state,row) {
  verifyQuantumRadioState(state,{width:320,selected:'option2',focus:'option2',forced:true,reduced:true});
  const {points}=forcedQuantumRadioPoints(state),viewport=[state.width,state.height];
  const call=(fn,...args)=>evaluate('('+fn.toString()+')('+args.map(value=>JSON.stringify(value)).join(',')+')');
  const shot=async expected=>{
    const before=await read();
    assert.deepEqual(before,expected,'same native forced Quantum radio before actual screenshot');
    const {data}=await send('Page.captureScreenshot',{format:'png',fromSurface:true,captureBeyondViewport:false});
    assert.ok(data,'actual forced Quantum radio paint PNG');
    const pixels=await call(radioPixels,data,viewport,points);
    const after=await read();
    assert.deepEqual(after,expected,'same native forced Quantum radio after actual screenshot');
    return {before,pixels,after};
  };
  const frames=[await shot(state)];
  await call(controlRadioPaint,row.id,witness,true);
  try{await settle();frames.push(await shot(quietForcedRadioState(state)));}
  finally{await call(controlRadioPaint,row.id,witness,false);await settle();}
  frames.push(await shot(state));
  const count=verifyForcedQuantumRadioPixels(state,frames),{legal}=forcedQuantumRadioPoints(state);
  const [a,quiet]=frames.map(frame=>frame.pixels);
  const edges=legal.map((indices,e)=>indices.map(i=>({point:points[e][i],paint:a[e][i],backing:quiet[e][i],
    contrast:relativePixelContrast(a[e][i],quiet[e][i])})));
  console.log('PASS: actual Quantum forced system composite '+JSON.stringify({id:row.id,source:row.ring,
    role:state.system.Highlight,edges,markCount:count,quietGuards:points[5],restored:true,sameNativeState:true}));
  return count;
}

// Failure-only evidence: retain the browser's raw CSSOM strings and canvas
// conversion beside the original strict state. Do not substitute these values
// for the normal acceptance oracle.
function quantumRadioFailurePaint(ids) {
  const canvas=document.createElement('canvas');canvas.width=canvas.height=1;
  const context=canvas.getContext('2d');
  const decode=value=>{
    context.clearRect(0,0,1,1);context.fillStyle='#010203';
    const supported=CSS.supports('color',value);
    if(supported){context.fillStyle=value;context.fillRect(0,0,1,1);}
    return {value,supported,assigned:context.fillStyle,rgba:Array.from(context.getImageData(0,0,1,1).data)};
  };
  const swatch=document.createElement('i');
  swatch.style.cssText='position:fixed;visibility:hidden;pointer-events:none;forced-color-adjust:none';
  document.body.append(swatch);
  const system={};
  try{
    for(const role of ['ButtonText','CanvasText','Highlight','GrayText','ButtonFace','Canvas']){
      swatch.style.color=role;swatch.style.backgroundColor=role;
      const style=getComputedStyle(swatch);
      system[role]={color:decode(style.color),background:decode(style.backgroundColor)};
    }
  }finally{swatch.remove();}
  const box=node=>{const b=node.getBoundingClientRect();return [b.left,b.top,b.right,b.bottom];};
  const surface=style=>({background:decode(style.backgroundColor),opacity:style.opacity,
    forcedColorAdjust:style.forcedColorAdjust,backgroundImage:style.backgroundImage,
    blend:style.mixBlendMode,filter:style.filter});
  const rows=ids.map((id,index)=>{
    const node=document.getElementById(id);
    if(!(node instanceof HTMLButtonElement))return null;
    const style=getComputedStyle(node),ring=getComputedStyle(node,'::before');
    const mark=node.querySelector('[data-quantum-radio-mark]');
    const ancestors=[];
    for(let a=node.parentElement;a&&ancestors.length<5;a=a.parentElement){
      const computed=getComputedStyle(a);
      ancestors.push({tag:a.tagName,box:box(a),...surface(computed)});
    }
    return {id,same:node===window.__ariseQuantumRadio?.nodes[index],box:box(node),
      focused:node===document.activeElement&&node.matches(':focus-visible'),checked:node.getAttribute('aria-checked'),
      host:surface(style),clip:style.clipPath,ring:surface(ring),ringClip:ring.clipPath,
      renderColor:ring.getPropertyValue('--_cyber-render-color').trim(),
      renderWidth:ring.getPropertyValue('--_cyber-render-width').trim(),
      mark:mark&&{box:box(mark),...surface(getComputedStyle(mark))},ancestors};
  });
  return {rows,system,viewport:[innerWidth,innerHeight],dpr:devicePixelRatio,
    forced:matchMedia('(forced-colors: active)').matches,reduced:matchMedia('(prefers-reduced-motion: reduce)').matches};
}

async function traceQuantumRadioFailure({send,evaluate,settle,read,call},last,selected,assertion) {
  const report={last,assertion};
  try{report.paint=await call(quantumRadioFailurePaint,ids);}catch(error){report.paintUnavailable=String(error);}
  try{
    const current=await read(),row=current?.rows.find(item=>item?.value===selected);
    const prior=last?.rows.find(item=>item?.value===selected);
    // A failure-only physical probe still belongs to the same native selected
    // host and the same failed geometry/roles. No substitute receipt can pass.
    if(!row||!prior||!row.same||!row.mark||!current.forced||current.width!==320
      ||JSON.stringify(current)!==JSON.stringify(last)){
      report.pixelsUnavailable='native forced state changed or was unavailable after failure';return report;
    }
    const viewport=[current.width,current.height],[l,t,r,b]=row.box,[ml,mt,mr,mb]=row.mark.box;
    const x=Math.floor((l+r)/2),y=Math.floor((t+b)/2),mx=Math.floor((ml+mr)/2),my=Math.floor((mt+mb)/2);
    const points=[
      [0,1,2].map(i=>[x,Math.floor(t)+i]),[1,2,3].map(i=>[Math.ceil(r)-i,y]),
      [1,2,3].map(i=>[x,Math.ceil(b)-i]),[0,1,2].map(i=>[Math.floor(l)+i,y]),
      [-1,0,1].flatMap(dy=>[-1,0,1].map(dx=>[mx+dx,my+dy])),
    ];
    if(points.some(edge=>edge.some(([px,py])=>px<0||py<0||px>=viewport[0]||py>=viewport[1]))){
      report.pixelsUnavailable='physical probe coordinates escaped the viewport';return report;
    }
    report.pixels={points};
    const shot=async()=>{
      const {data}=await send('Page.captureScreenshot',{format:'png',fromSurface:true,captureBeyondViewport:false});
      if(!data)throw Error('real Quantum failure screenshot unavailable');
      return call(radioPixels,data,viewport,points);
    };
    report.pixels.a=await shot();
    await call(controlRadioPaint,row.id,witness,true);
    try{await settle();report.pixels.quiet=await shot();}
    finally{await call(controlRadioPaint,row.id,witness,false);await settle();}
    report.pixels.restored=await shot();
    report.pixels.sameNativeState=JSON.stringify(await read())===JSON.stringify(current);
  }catch(error){report.pixelsUnavailable=String(error);}
  return report;
}

export async function assertGalleryQuantumRadio({send,evaluate,poll,settle,click,visit,viewport,setMedia}) {
  const call=(fn,...args)=>evaluate('('+fn.toString()+')('+args.map(value=>JSON.stringify(value)).join(',')+')');
  const read=()=>call(readQuantumRadio,formSelector,ids);
  const receive=async(width,selected,focus,forced=false,reduced=false)=>{
    let last,assertion;
    try{
      return await poll('actual Quantum radio '+selected+' @ '+width,async()=>{
        const state=await read(),row=state?.rows.find(row=>row?.value===selected);
        if(forced&&width===320){last=state;assertion=null;}
        if(!row||row.checked!=='true'||state.rows.some(row=>row?.pending)||focus&&!row.focusVisible)return null;
        try{verifyQuantumRadioState(state,{width,selected,focus,forced,reduced});}
        catch(error){if(forced&&width===320)assertion=String(error);throw error;}
        return state;
      });
    }catch(error){
      if(forced&&width===320){
        try{
          const report=await traceQuantumRadioFailure({send,evaluate,settle,read,call},last,selected,assertion);
          console.error('Quantum forced radio strict failure diagnostic: '+JSON.stringify(report));
        }catch(diagnostic){try{console.error('Quantum forced radio diagnostic unavailable: '+String(diagnostic));}catch{}}
      }
      throw error;
    }
  };
  const sendKey=(type,name,n)=>send('Input.dispatchKeyEvent',{type,...key(name,n)});
  const receipts=[];
  try {
    await viewport(1440);await setMedia(false,false);
    await visit('/ui/radio-group','Boolean(document.querySelector('+JSON.stringify(formSelector+' button[role=radio]')+'))');
    await call((selector,ids)=>{
      const form=document.querySelector(selector);
      window.__ariseQuantumRadio={nodes:ids.map(id=>document.getElementById(id)),keys:[]};
      form.addEventListener('keydown',event=>{
        if(window.__ariseQuantumRadio.keys.length<12)
          window.__ariseQuantumRadio.keys.push([event.key,event.target.id,event.isTrusted]);
      });
      form.scrollIntoView({block:'center',behavior:'instant'});
    },formSelector,ids);
    for(const width of [1440,320]){
      const reduced=width===320;
      await viewport(width);await setMedia(false,reduced);
      await click('label[for="'+ids[0]+'"]');
      const rest=await receive(width,'option1',null,false,reduced);
      const native=rest.rows[0];
      await assertBrowserOutline(send,evaluate,{selector:'#'+native.id,cuts,stroke:1,scroll:false});
      const ordinary=await proveQuantumRadioPaint({send,evaluate,settle},rest,native);
      // Setup outside the RadioGroup; the trusted Tab must enter the checked
      // native roving stop and the held Arrow must skip the disabled button.
      await call(selector=>{
        const group=document.querySelector(selector+' [role=radiogroup]');
        const tabbable=[...document.querySelectorAll('button:not([disabled]),a[href],input:not([disabled]),select:not([disabled]),[tabindex]')]
          .filter(el=>el.tabIndex>=0&&el.getClientRects().length&&!!(group.compareDocumentPosition(el)&Node.DOCUMENT_POSITION_PRECEDING)&&!group.contains(el));
        if(!tabbable.length)throw Error('Quantum RadioGroup lacks a preceding focus stop');
        tabbable.at(-1).focus({preventScroll:true});
      },formSelector);
      await sendKey('keyDown','Tab',9);await sendKey('keyUp','Tab',9);
      const entered=await receive(width,'option1','option1',false,reduced);
      await sendKey('keyDown','ArrowDown',40);
      let moved;
      try {moved=await receive(width,'option2','option2',false,reduced);}
      finally {await sendKey('keyUp','ArrowDown',40);}
      assert.ok(moved.keys.slice(entered.keys.length).some(event=>event[0]==='ArrowDown'&&event[1]===ids[0]&&event[2]===true),
        'trusted ArrowDown on actual first radio moves to same existing next host');
      await assertBrowserOutline(send,evaluate,{selector:'#'+ids[2],cuts,stroke:3,focused:true,scroll:false});
      const focus=await proveQuantumRadioPaint({send,evaluate,settle},moved,moved.rows[2]);
      receipts.push({width,reduced,restMark:ordinary,focusMark:focus});
      if(width===320){
        await setMedia(true,true);
        const forced=await receive(width,'option2','option2',true,true);
        await assertForcedFocus(evaluate,{selector:'#'+ids[2],pseudo:'::before',minWidth:3});
        const mark=await proveForcedQuantumRadioPaint({send,evaluate,settle,read},forced,forced.rows[2]);
        receipts.push({width,forced:true,reduced:true,focusMark:mark});
      }
    }
    console.log('PASS: actual Quantum Gate native radio folds, paired paint, trusted Tab/Arrow, required form, forced and reduced '+JSON.stringify(receipts));
  } finally {
    await setMedia(false,false);await viewport(1440);
  }
}
