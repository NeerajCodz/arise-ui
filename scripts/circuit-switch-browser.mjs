import assert from 'node:assert/strict';
import { relativePixelContrast } from './outline-pixel-contract.mjs';

const selector='#switch-circuit-board';
const center=([l,t,r,b])=>[Math.floor((l+r)/2),Math.floor((t+b)/2)];
const difference=(a,b)=>Math.max(...a.slice(0,3).map((channel,i)=>Math.abs(channel-b[i])));
const closeColor=(a,b)=>a?.[3]===255&&b?.[3]===255&&difference(a,b)<=2;

function readCircuitSwitch(captureIdentity=false) {
  const root=document.querySelector('#switch-circuit-board'),pad=root?.querySelector(':scope > [data-state]');
  if(!root||!pad)return null;
  const label=root.labels?.[0],form=root.form,proxy=form?.elements.namedItem('circuit-signal');
  const cs=getComputedStyle(root),ps=getComputedStyle(pad);
  const canvas=document.createElement('canvas');canvas.width=canvas.height=1;
  const ctx=canvas.getContext('2d'), rgba=value=>{
    ctx.clearRect(0,0,1,1);ctx.fillStyle='transparent';ctx.fillStyle=value;ctx.fillRect(0,0,1,1);
    return [...ctx.getImageData(0,0,1,1).data];
  };
  const rect=node=>{const {left,top,right,bottom}=node.getBoundingClientRect();return [left,top,right,bottom];};
  const rootBox=rect(root),middle=[(rootBox[0]+rootBox[2])/2,(rootBox[1]+rootBox[3])/2];
  if(captureIdentity){
    window.__ariseCircuitSwitch={root,pad,events:[]};
    const trace=event=>window.__ariseCircuitSwitch.events.push([event.type,event.code??null,event.isTrusted,event.detail??null]);
    root.addEventListener('keydown',trace);root.addEventListener('click',trace);
    window.__ariseCircuitSwitch.cleanup=()=>{root.removeEventListener('keydown',trace);root.removeEventListener('click',trace);};
  }
  const picked=document.elementFromPoint(...middle);
  const swatch=document.createElement('i');
  swatch.style.cssText='position:fixed;visibility:hidden;forced-color-adjust:none';
  document.body.append(swatch);
  const system=['ButtonFace','ButtonText','Highlight'].map(color=>{
    swatch.style.color=color;
    return rgba(getComputedStyle(swatch).color);
  });
  swatch.remove();
  return {
    same:window.__ariseCircuitSwitch?.root===root&&window.__ariseCircuitSwitch?.pad===pad,
    tag:root.tagName,type:root.type,role:root.getAttribute('role'),checked:root.getAttribute('aria-checked'),
    state:root.dataset.state,padState:pad.dataset.state,linked:label?.control===root&&label.htmlFor===root.id,
    proxy:proxy instanceof HTMLInputElement&&proxy.type==='checkbox'&&proxy.form===form,
    data:form?[...new FormData(form)]:null,events:window.__ariseCircuitSwitch?.events??[],
    width:innerWidth,height:innerHeight,dpr:devicePixelRatio,page:document.documentElement.scrollWidth,
    hit:picked===root||root.contains(picked),box:rootBox,padBox:rect(pad),
    border:[cs.borderTopWidth,cs.borderRightWidth,cs.borderBottomWidth,cs.borderLeftWidth],
    radius:cs.borderTopLeftRadius,track:rgba(cs.backgroundColor),edge:rgba(cs.borderTopColor),
    thumb:rgba(ps.backgroundColor),focusInk:rgba(cs.outlineColor),ringInk:rgba(cs.getPropertyValue('--tw-ring-color').trim()),
    focus:document.activeElement===root&&root.matches(':focus-visible'),
    outline:[cs.outlineStyle,cs.outlineWidth,cs.outlineOffset],thumbAdjust:ps.forcedColorAdjust,system,
    forced:matchMedia('(forced-colors: active)').matches,reduced:matchMedia('(prefers-reduced-motion: reduce)').matches,
    transitions:[cs.transitionProperty,ps.transitionProperty],pending:[root,pad].some(node=>
      node.getAnimations().some(animation=>animation.pending||animation.playState==='running')),
  };
}

function points(state,settings) {
  const [l,t,r,b]=state.box,[pl,,pr]=state.padBox,[x,y]=center(state.box);
  const [px,py]=center(state.padBox);
  const trackX=px < x ? Math.round((pr+r)/2) : Math.round((l+pl)/2);
  const pixel=(x,y)=>[Math.floor(x),Math.floor(y)];
  // Middle of each edge and a second point along each long edge sample the
  // native square border; physical paint is compared, not class presence.
  const edges=[[x,t+.5],[l+(r-l)*.66,t+.5],[r-.5,y],[x,b-.5],[l+(r-l)*.66,b-.5],[l+.5,y]].map(p=>pixel(...p));
  const probes={pad:[[px,py]],track:[[trackX,y]],edges,focus:[[Math.floor(l-3),y]],quiet:[[Math.floor(l-6),y]]};
  if(settings.forced&&settings.outline&&settings.focused){
    // Sample both full outline pixels, three untouched backing pixels and the
    // two-pixel gap from the same original viewport screenshot.
    probes.focus.push(pixel(l-4,y));
    probes.quiet.push(pixel(l-7,y),pixel(l-5,y));
    probes.gap=[pixel(l-2,y),pixel(l-1,y)];
  }
  return probes;
}

async function samplePng(png,width,height,probes) {
  const bitmap=await createImageBitmap(new Blob([Uint8Array.from(atob(png),c=>c.charCodeAt(0))],{type:'image/png'}));
  try {
    if(bitmap.width!==width||bitmap.height!==height)throw Error('Circuit Switch screenshot size differs from native viewport');
    const coords=Object.values(probes).flat(),left=Math.min(...coords.map(p=>p[0])),top=Math.min(...coords.map(p=>p[1]));
    const w=1+Math.max(...coords.map(p=>p[0]))-left,h=1+Math.max(...coords.map(p=>p[1]))-top;
    const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
    const ctx=canvas.getContext('2d');ctx.drawImage(bitmap,-left,-top);
    const out=ctx.getImageData(0,0,w,h).data;
    return Object.fromEntries(Object.entries(probes).map(([name,rows])=>[name,rows.map(([x,y])=>{
      const i=4*((y-top)*w+x-left);return [...out.slice(i,i+4)];
    })]));
  }finally{bitmap.close();}
}

// Failure-only receipt using the original screenshot. No extra paint cycle or
// replacement observation can satisfy the strict first-frame edge assertion.
function readCircuitSwitchEdgeFailureLayout(selector,points) {
  const root=document.querySelector(selector),pad=root?.querySelector(':scope > [data-state]');
  if(!root||!pad)return {missing:true};
  const inspect=node=>{
    const r=node.getBoundingClientRect(),s=getComputedStyle(node);
    return {tag:node.tagName,id:node.id||null,box:[r.left,r.top,r.right,r.bottom],
      overflow:[s.overflowX,s.overflowY],transform:s.transform,translate:s.translate,
      opacity:s.opacity,position:s.position,clip:s.clipPath,background:s.backgroundColor};
  };
  const style=getComputedStyle(root),sides=['Top','Right','Bottom','Left'],ancestors=[];
  for(let node=root.parentElement;node&&ancestors.length<8;node=node.parentElement)ancestors.push(inspect(node));
  return {root:inspect(root),pad:inspect(pad),ancestors,active:document.activeElement===root,
    same:window.__ariseCircuitSwitch?.root===root&&window.__ariseCircuitSwitch?.pad===pad,
    checked:root.getAttribute('aria-checked'),state:root.dataset.state,padState:pad.dataset.state,
    viewport:[innerWidth,innerHeight,devicePixelRatio],scroll:[scrollX,scrollY],
    border:sides.map(side=>[style['border'+side+'Color'],style['border'+side+'Style'],style['border'+side+'Width']]),
    outline:[style.outlineColor,style.outlineStyle,style.outlineWidth,style.outlineOffset],
    shadow:style.boxShadow,adjust:style.forcedColorAdjust,
    hits:points.map(([x,y])=>document.elementsFromPoint(x+.5,y+.5).slice(0,4).map(node=>[node.tagName,node.id||null,root.contains(node)]))};
}

async function reportCircuitSwitchEdgeFailure(evaluate,state,pixels,probes,png) {
  const failed=probes.edges.flatMap((point,i)=>closeColor(pixels.edges[i],state.edge)?[]:
    [{side:['top-center','top-offset','right-center','bottom-center','bottom-offset','left-center'][i],
      point,physical:pixels.edges[i]}]);
  const neighbors=Object.fromEntries(failed.map(({side,point:[x,y]})=>[side,
    [-1,0,1].map(d=>side.startsWith('left')||side.startsWith('right')?[x+d,y]:[x,y+d])
      .filter(([nx,ny])=>nx>=0&&nx<state.width&&ny>=0&&ny<state.height)]));
  const args=[png,state.width,state.height,neighbors].map(value=>JSON.stringify(value)).join(',');
  const around=await evaluate('('+samplePng.toString()+')('+args+')');
  const layout=await evaluate('('+readCircuitSwitchEdgeFailureLayout.toString()+')('+
    [selector,failed.map(row=>row.point)].map(value=>JSON.stringify(value)).join(',')+')');
  console.error('Circuit Switch strict edge failure: '+JSON.stringify({
    measured:state.edge,failed,neighbors,around,track:pixels.track,pad:pixels.pad,layout,
    reference:{same:state.same,box:state.box,padBox:state.padBox,border:state.border,focus:state.focus,
      checked:state.checked,forced:state.forced,reduced:state.reduced},
  }));
}

// Inspect the original failing screenshot, not a newly focused or repainted frame.
async function reportCircuitSwitchForcedFocusFailure(evaluate,state,pixels,probes,png) {
  const [x,y]=probes.focus[0];
  const neighbors=Array.from({length:9},(_,i)=>[x+i-4,y])
    .filter(([nx,ny])=>nx>=0&&nx<state.width&&ny>=0&&ny<state.height);
  const args=[png,state.width,state.height,{neighbors}].map(value=>JSON.stringify(value)).join(',');
  const around=await evaluate('('+samplePng.toString()+')('+args+')');
  const layout=await evaluate('('+readCircuitSwitchEdgeFailureLayout.toString()+')('+
    [selector,neighbors].map(value=>JSON.stringify(value)).join(',')+')');
  console.error('Circuit Switch strict forced focus failure: '+JSON.stringify({
    expected:state.system[2],computed:state.focusInk,actual:pixels.focus[0],
    quiet:pixels.quiet[0],point:[x,y],neighbors,around:around.neighbors,layout,
    reference:{same:state.same,box:state.box,padBox:state.padBox,outline:state.outline,
      focus:state.focus,dpr:state.dpr,checked:state.checked,forced:state.forced,reduced:state.reduced},
  }));
}

export function assertCircuitSwitchPaint(state,pixels,{checked,outline=false,forced=false,reduced=false,focused=false,width},after) {
  const name=width+' '+(outline?'outline':'default')+' '+(checked?'on':'off');
  assert.deepEqual([state.same,state.tag,state.type,state.role,state.linked,state.proxy,state.dpr,state.width],
    [true,'BUTTON','button','switch',true,true,1,width],name+' actual native control and form association');
  assert.deepEqual([state.checked,state.state,state.padState],[String(checked),...Array(2).fill(checked?'checked':'unchecked')],name+' native state');
  assert.deepEqual(state.data,checked?[['circuit-signal','enabled']]:[],name+' actual native form submission state');
  assert.deepEqual([state.forced,state.reduced,state.pending],[forced,reduced,false],name+' settled actual media');
  if(forced||reduced)assert.deepEqual(state.transitions,['none','none'],name+' quiet native paint');
  assert.deepEqual(state.border,Array(4).fill('1px'),name+' continuous square 1px native boundary');
  assert.equal(state.radius,'0px',name+' distinct PCB square silhouette');
  assert.ok(state.hit&&state.page<=width,name+' free native hit and no horizontal overflow');
  const [l,t,r,b]=state.box,[pl,pt,pr,pb]=state.padBox;
  assert.ok(l>=0&&r<=width&&t>=0&&b<=state.height&&pl>l&&pr<r&&pt>t&&pb<b,name+' contained native pad');
  assert.ok((center(state.padBox)[0]<center(state.box)[0])!==checked,name+' pad moves to the native state side');
  assert.ok(closeColor(pixels.pad[0],state.thumb),name+' actual solder pad paint');
  if(!outline||forced) assert.ok(closeColor(pixels.track[0],state.track),name+' actual native track paint');
  else assert.equal(state.track[3],0,name+' unchanged transparent outline');
  assert.ok(relativePixelContrast(pixels.pad[0].slice(0,3),pixels.track[0].slice(0,3))>=3,name+' actual pad/backing contrast');
  assert.ok(pixels.edges.every(pixel=>closeColor(pixel,state.edge)),name+' continuous actual ink along the square edges');
  if(!checked) assert.ok(relativePixelContrast(pixels.edges[0].slice(0,3),pixels.track[0].slice(0,3))>=3,name+' actual off boundary contrast');
  if(forced){
    assert.deepEqual([state.track,state.edge,state.thumb],[state.system[0],state.system[1],state.system[1]],name+' ButtonFace and ButtonText');
    assert.equal(state.thumbAdjust,'none',name+' system-role paint only on generated pad');
  }
  if(focused){
    assert.equal(state.focus,true,name+' true native keyboard focus');
    if(forced)assert.deepEqual(state.outline,['solid','2px','2px'],name+' native forced outline thickness and gap');
    const ink=forced?state.system[2]:state.ringInk;
    if(forced&&outline){
      assert.deepEqual(state.focusInk,ink,name+' computed Highlight');
      assert.deepEqual(after,state,name+' stable original keyboard focus observation');
      const white=[255,255,255,255];
      assert.deepEqual([pixels.quiet,pixels.gap],[Array(3).fill(white),Array(2).fill(white)],name+' actual opaque white focus backing and clear gap');
      // Native Highlight can be translucent; compare only its source-over
      // result on independently measured opaque backing, not unpainted ink.
      const backing=pixels.quiet[0];
      const paint=[...backing.slice(0,3).map((channel,i)=>Math.round((ink[i]*ink[3]+channel*(255-ink[3]))/255)),255];
      assert.ok(pixels.focus?.length===2&&closeColor(pixels.focus[0],paint)&&closeColor(pixels.focus[1],paint),name+' actual keyboard focus paint');
      assert.ok(pixels.focus.every(pixel=>relativePixelContrast(pixel.slice(0,3),backing.slice(0,3))>=3),name+' physical focus contrast against backing');
    }else{
      assert.ok(closeColor(pixels.focus[0],ink),name+' actual keyboard focus paint');
      assert.ok(relativePixelContrast(pixels.focus[0].slice(0,3),pixels.quiet[0].slice(0,3))>=3,name+' physical focus contrast against backing');
    }
  }
}

export async function assertGalleryCircuitSwitch({send,evaluate,poll,settle,setMedia,viewport}) {
  const apiRead=capture=>evaluate('('+readCircuitSwitch.toString()+')('+capture+')');
  const key=async(name,code,n,text)=>{
    const data={key:name,code,windowsVirtualKeyCode:n,nativeVirtualKeyCode:n};
    await send('Input.dispatchKeyEvent',{type:'keyDown',...data,...(text?{text,unmodifiedText:text}:{})});
    await send('Input.dispatchKeyEvent',{type:'keyUp',...data});
  };
  const inView=async()=>{
    await evaluate('document.querySelector('+JSON.stringify(selector)+').scrollIntoView({block:"center",inline:"nearest",behavior:"instant"})');
    await settle();
  };
  const type=async value=>{
    await evaluate('(()=>{const label=[...document.querySelectorAll(".arise-docs-showcase-controls label")].find(e=>e.textContent.trim()==="Type");const select=label?.control;if(!(select instanceof HTMLSelectElement))throw Error("missing native showcase Type control");select.value='+JSON.stringify(value)+';select.dispatchEvent(new Event("change",{bubbles:true}));})()');
    await settle();
  };
  const focus=async()=>{
    await evaluate('(()=>{const root=document.querySelector('+JSON.stringify(selector)+');if(document.activeElement===root&&root.matches(":focus-visible"))return;const tabs=[...document.querySelectorAll("button:not([disabled]),a[href],input:not([disabled]),select:not([disabled]),[tabindex]")].filter(e=>e.tabIndex>=0&&e.getClientRects().length>0);const before=tabs[tabs.indexOf(root)-1];if(!before)throw Error("missing previous native tab stop");before.focus({preventScroll:true});})()');
    if(!(await apiRead(false)).focus)await key('Tab','Tab',9);
  };
  const capture=async settings=>{
    const state=await poll('settled actual Circuit Switch '+JSON.stringify(settings),async()=>{
      await settle();const row=await apiRead(false);
      return row?.same&&row.hit&&!row.pending&&row.checked===String(settings.checked)&&row.data?.length===Number(settings.checked)?row:null;
    });
    const probes=points(state,settings);
    assert.ok(Object.values(probes).flat().every(([x,y])=>x>=0&&x<state.width&&y>=0&&y<state.height),'all physical Circuit Switch samples within viewport');
    const {data}=await send('Page.captureScreenshot',{format:'png',fromSurface:true,captureBeyondViewport:false});
    const pixels=await evaluate('('+samplePng.toString()+')('+[data,state.width,state.height,probes].map(x=>JSON.stringify(x)).join(',')+')');
    const after=settings.forced&&settings.outline&&settings.focused?await apiRead(false):undefined;
    try {assertCircuitSwitchPaint(state,pixels,settings,after);}
    catch(error) {
      if(error instanceof assert.AssertionError&&error.message.endsWith('continuous actual ink along the square edges')){
        try {await reportCircuitSwitchEdgeFailure(evaluate,state,pixels,probes,data);}
        catch(trace){console.error('Circuit Switch edge diagnostic unavailable: '+String(trace).slice(0,280));}
      } else if(settings.width===320&&settings.outline&&settings.forced&&settings.focused&&
        error instanceof assert.AssertionError&&error.message.endsWith('actual keyboard focus paint')){
        try {await reportCircuitSwitchForcedFocusFailure(evaluate,state,pixels,probes,data);}
        catch(trace){console.error('Circuit Switch forced focus diagnostic unavailable: '+String(trace).slice(0,280));}
      }
      throw error;
    }
    return state;
  };
  const pressSpace=()=>key(' ','Space',32,' ');
  try {
    await viewport(1440);await setMedia(false,false);await inView();
    assert.ok((await apiRead(true)).same,'same linked native Circuit control and pad');
    await focus();
    const start=await capture({checked:false,focused:true,width:1440});
    await pressSpace();
    const on=await capture({checked:true,focused:true,width:1440});
    assert.deepEqual(on.events.slice(start.events.length),[['keydown','Space',true,0],['click',null,true,0]],'actual trusted Space and one native activation');
    await viewport(320);await inView();await setMedia(false,true);
    await pressSpace();
    await capture({checked:false,reduced:true,focused:true,width:320});
    await type('outline');await inView();await focus();
    await capture({checked:false,outline:true,reduced:true,focused:true,width:320});
    await setMedia(true,true);await inView();await focus();
    await capture({checked:false,outline:true,forced:true,reduced:true,focused:true,width:320});
    await pressSpace();
    await capture({checked:true,outline:true,forced:true,reduced:true,focused:true,width:320});
    await pressSpace();await settle();
    const reset=await apiRead(false);
    assert.ok(reset.same&&reset.checked==='false'&&reset.data.length===0,'same Circuit Switch and empty form after native reset toggle');
    console.log('PASS: native Circuit Board Switch PCB track, pad contrast, physical focus, trusted Space and FormData at 1440/320 in default, outline, reduced and forced');
  }finally{
    try{await evaluate('(()=>{window.__ariseCircuitSwitch?.cleanup();delete window.__ariseCircuitSwitch;})()');}
    finally{try{await type('default');}finally{try{await setMedia(false,false);}finally{await viewport(1440);}}}
  }
}
