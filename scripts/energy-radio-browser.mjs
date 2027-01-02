import assert from 'node:assert/strict';
import { relativePixelContrast } from './outline-pixel-contract.mjs';

const selector='form[data-energy-radio-form]';
const ids=['r1-energy-shield','locked-energy-shield','r2-energy-shield'],values=['option1','locked','option2'];
const valid=p=>Array.isArray(p)&&p.length===4&&p.every(v=>Number.isInteger(v)&&v>=0&&v<=255);
const opaque=p=>valid(p)&&p[3]===255;
const exact=(a,b)=>valid(a)&&valid(b)&&a.every((v,i)=>v===b[i]);
const near=(a,b)=>opaque(a)&&opaque(b)&&a.every((v,i)=>Math.abs(v-b[i])<=2);
const blend=(ink,back)=>[...ink.slice(0,3).map((v,i)=>Math.round((v*ink[3]+back[i]*(255-ink[3]))/255)),255];
const contrast=(a,b)=>relativePixelContrast(a.slice(0,3),b.slice(0,3));
const center=b=>[(b[0]+b[2])/2,(b[1]+b[3])/2];
const square=(b,size)=>Array.isArray(b)&&b.length===4&&b.every(Number.isFinite)&&Math.abs(b[2]-b[0]-size)<.02&&Math.abs(b[3]-b[1]-size)<.02;

export function assertEnergyNativeRadio(s,{width,selected,forced=false,reduced=false}){
  const name='Energy native radio '+width+' '+selected;
  assert.deepEqual([s.width,s.dpr,s.forced,s.reduced,s.effects,s.group,s.orientation,s.required,s.label,s.valid],
    [width,1,forced,reduced,false,'radiogroup','vertical','true','energy-shield preview choices',true],name);
  assert.ok(s.same&&s.focused&&s.client<=width&&s.page<=s.client+1);
  assert.deepEqual(s.form,[['energy-choice',selected]],name+' actual selected native FormData');
  assert.equal(s.rows.length,3);
  for(const [i,row] of s.rows.entries()){
    const checked=row.value===selected,disabled=i===1;
    assert.deepEqual([row.id,row.tag,row.type,row.role,row.value,row.checked,row.state,row.disabled,row.ref,row.linked,row.form,row.group,row.proxy,row.same,row.pending],
      [ids[i],'BUTTON','button','radio',values[i],String(checked),checked?'checked':'unchecked',disabled,'BUTTON',true,true,true,true,true,false],name+' actual host/proxy/ref');
    assert.equal(row.tab,checked?0:-1);assert.deepEqual([row.focus,row.focusVisible],[checked,checked]);
    assert.ok(square(row.box,16),name+' original 16px square');
    assert.deepEqual([row.border,row.radius,row.clip],[Array(4).fill('1px'),Array(4).fill('0px'),'none']);
    assert.ok(row.box[0]>=0&&row.box[2]<=s.client&&row.box[1]>=0&&row.box[3]<=s.height&&row.hit);
    if(checked){
      assert.equal(row.markTag,'DIV');assert.ok(square(row.markBox,10),name+' original 10px square selected mark');
      const [x,y]=center(row.box),[mx,my]=center(row.markBox);
      assert.ok(Math.abs(x-mx)<.51&&Math.abs(y-my)<.51&&row.markBox[0]>row.box[0]+1&&row.markBox[2]<row.box[2]-1&&row.markBox[1]>row.box[1]+1&&row.markBox[3]<row.box[3]-1);
    }else assert.deepEqual([row.markTag,row.markBox,row.markInk],[null,null,null],name+' unchecked/disabled mark absent');
    if(disabled)continue;
    const [face,ink,highlight,canvas]=s.system;
    assert.ok([face,ink,canvas].every(opaque)&&valid(highlight));
    if(forced){
      assert.equal(row.adjust,'auto','native stock host retains UA system ownership');
      assert.ok(row.edges.every(p=>exact(p,ink))&&exact(row.text,ink),'native ButtonText rims and ink');
      assert.ok(exact(row.background,face)||exact(row.background,[0,0,0,0]),'native ButtonFace or authored transparent backing');
      assert.equal(row.shadow,'none','actual forced colors removes shadow ring');
      if(checked){
        assert.deepEqual(row.outline,['solid','2px','2px']);assert.deepEqual(row.focusInk,highlight);
        assert.deepEqual(row.markInk,ink);assert.equal(row.markAdjust,'none');
      }else assert.equal(row.outline[0],'none');
    }else{
      const blue=[0,170,255,255];
      assert.ok(row.edges.every(p=>exact(p,blue))&&exact(row.text,blue)&&exact(row.background,[0,0,0,0]),'authored ordinary plasma and transparent face');
      if(checked){
        assert.deepEqual(row.markInk,blue);assert.equal(row.outline[0],'none');
        assert.ok(row.shadow!=='none'&&exact(row.ringInk,blue)&&row.ringOffset==='2px','original ordinary 2px ring/offset still native');
      }
    }
  }
}

export function energyRadioProbes(row){
  const [l,t,r,b]=row.box,[cx,cy]=center(row.box),x=Math.floor(cx),y=Math.floor(cy);
  const left=Math.round(l),top=Math.round(t),right=Math.round(r),bottom=Math.round(b);
  const side=(edge,mid,axis,dir)=>({
    rim:axis===0?[edge+(dir===1?-1:0),mid]:[mid,edge+(dir===1?-1:0)],
    outside:Array.from({length:6},(_,i)=>{const cell=edge+(dir===1?i:-1-i);return axis===0?[cell,mid]:[mid,cell];}),
  });
  const face=[[Math.ceil(l+1),y],[Math.floor(r-1)-1,y],[x,Math.ceil(t+1)],[x,Math.floor(b-1)-1]];
  const mark=[];
  if(row.markBox){
    const [ml,mt,mr,mb]=row.markBox;
    for(let yy=Math.ceil(mt);yy<Math.floor(mb);yy++)for(let xx=Math.ceil(ml);xx<Math.floor(mr);xx++)mark.push([xx,yy]);
  }else mark.push([x,y]);
  const sides=[side(left,y,0,-1),side(top,x,1,-1),side(right,y,0,1),side(bottom,x,1,1)];
  return {rim:sides.map(s=>s.rim),outer:sides.flatMap(s=>s.outside),face,mark};
}
export function assertEnergyForcedRadioPaint({before:s,after,settings,requests,pixels}){
  assert.deepEqual(after,s,'same original native form, refs, roles, focus, geometry and preferences across PNG');
  assert.equal(settings.forced,true);assertEnergyNativeRadio(s,settings);
  const rows=[s.rows[0],s.rows[2]],role=s.system,[face,ink,highlight,canvas]=role;
  assert.deepEqual(requests,rows.map(energyRadioProbes),'predetermined original native geometry, no search');
  assert.ok(requests.flatMap(r=>Object.values(r).flat()).every(([x,y])=>x>=0&&x<s.width&&y>=0&&y<s.height));
  const receipts=[];
  for(const [j,row] of rows.entries()){
    const p=pixels[j],selected=row.value===settings.selected,background=exact(row.background,face)?face:canvas;
    assert.deepEqual(Object.keys(p),['rim','outer','face','mark']);
    for(const key of Object.keys(p))assert.ok(p[key].length===requests[j][key].length&&p[key].every(opaque),'original opaque '+key);
    assert.ok(p.rim.every(v=>near(v,ink)&&contrast(v,canvas)>=3),'actual four native 1px ButtonText edges');
    assert.ok(p.face.every(v=>exact(v,background)),'actual clear native face around mark');
    const focus=blend(highlight,canvas),focusRatios=[];
    for(let k=0;k<4;k++)for(let n=0;n<6;n++){
      const pixel=p.outer[k*6+n],painted=selected&&(n===2||n===3);
      if(painted){assert.ok(near(pixel,focus),'actual two exterior Highlight pixels');focusRatios.push(contrast(pixel,canvas));}
      else assert.deepEqual(pixel,canvas,'actual quiet exterior and 2px offset gap');
    }
    if(selected){
      assert.ok(p.mark.length>=81&&p.mark.every(v=>near(v,ink)&&contrast(v,background)>=3),'complete actual 10px selected square mark and contrast');
      assert.ok(focusRatios.length===8&&focusRatios.every(v=>v>=3),'four complete actual focus strips');
    }else assert.deepEqual(p.mark,[background],'unchecked center has no mark');
    receipts.push({value:row.value,rim:Math.min(...p.rim.map(v=>contrast(v,canvas))),focus:selected?Math.min(...focusRatios):null,
      mark:selected?Math.min(...p.mark.map(v=>contrast(v,background))):null,markPixels:p.mark.length});
  }
  return receipts;
}

function readEnergyRadio(selector,ids,install=false){
  const form=document.querySelector(selector),group=form?.querySelector('[role=radiogroup]');
  if(!(form instanceof HTMLFormElement)||!group)return null;
  if(install){
    const keys=[],held={form,group,nodes:ids.map(id=>document.getElementById(id)),entry:null,keys};
    const on=e=>{const owner=held.nodes.indexOf(e.target)>=0?e.target.id:e.target===held.entry?'entry':'outside';
      if(owner!=='outside'&&keys.length<96)keys.push([e.type,owner,e.key,e.isTrusted]);};
    for(const type of ['keydown','keyup'])document.addEventListener(type,on,true);
    window.__ariseEnergyRadio={...held,stop:()=>{for(const type of ['keydown','keyup'])document.removeEventListener(type,on,true);},setEntry:node=>{held.entry=node;}};
  }
  const held=window.__ariseEnergyRadio;
  const ctx=document.createElement('canvas').getContext('2d');
  const rgba=value=>{if(!CSS.supports('color',value))return null;ctx.clearRect(0,0,1,1);ctx.fillStyle=value;ctx.fillRect(0,0,1,1);return [...ctx.getImageData(0,0,1,1).data];};
  const swatch=document.createElement('i');swatch.style.cssText='position:fixed;visibility:hidden;forced-color-adjust:none';document.body.append(swatch);
  let system;try{system=['ButtonFace','ButtonText','Highlight','Canvas'].map(role=>{swatch.style.color=role;return rgba(getComputedStyle(swatch).color);});}finally{swatch.remove();}
  const box=node=>{const r=node.getBoundingClientRect();return [r.left,r.top,r.right,r.bottom];};
  const rows=ids.map((id,i)=>{
    const node=document.getElementById(id);if(!(node instanceof HTMLButtonElement))return null;
    const cs=getComputedStyle(node),mark=node.querySelector(':scope > span > div'),ms=mark&&getComputedStyle(mark);
    const rect=box(node),x=(rect[0]+rect[2])/2,y=(rect[1]+rect[3])/2,hit=document.elementFromPoint(x,y);
    const proxies=[...form.querySelectorAll('input[type=radio]')].filter(p=>p.value===node.value),proxy=proxies[0];
    return {id,tag:node.tagName,type:node.type,role:node.getAttribute('role'),value:node.value,checked:node.getAttribute('aria-checked'),state:node.dataset.state,
      disabled:node.disabled,ref:node.dataset.energyRadioRef,linked:node.labels?.length===1&&node.labels[0].control===node&&node.labels[0].htmlFor===id,
      form:node.form===form,group:node.closest('[role=radiogroup]')===group,same:held?.nodes[i]===node,
      proxy:proxies.length===1&&proxy.form===form&&proxy.name==='energy-choice'&&proxy.required&&proxy.disabled===node.disabled&&proxy.checked===(node.getAttribute('aria-checked')==='true'),
      tab:node.tabIndex,focus:node===document.activeElement,focusVisible:node.matches(':focus-visible'),pending:node.getAnimations({subtree:true}).some(a=>a.pending||a.playState==='running'),
      hit:node.contains(hit),box:rect,markTag:mark?.tagName??null,markBox:mark?box(mark):null,markInk:ms?rgba(ms.backgroundColor):null,markAdjust:ms?.forcedColorAdjust??null,
      border:[cs.borderTopWidth,cs.borderRightWidth,cs.borderBottomWidth,cs.borderLeftWidth],
      radius:[cs.borderTopLeftRadius,cs.borderTopRightRadius,cs.borderBottomRightRadius,cs.borderBottomLeftRadius],clip:cs.clipPath,
      edges:[cs.borderTopColor,cs.borderRightColor,cs.borderBottomColor,cs.borderLeftColor].map(rgba),text:rgba(cs.color),background:rgba(cs.backgroundColor),
      outline:[cs.outlineStyle,cs.outlineWidth,cs.outlineOffset],focusInk:rgba(cs.outlineColor),adjust:cs.forcedColorAdjust,shadow:cs.boxShadow,
      ringInk:rgba(cs.getPropertyValue('--tw-ring-color').trim()),ringOffset:cs.getPropertyValue('--tw-ring-offset-width').trim()};
  });
  return {same:held?.form===form&&held.group===group&&rows.every(r=>r?.same),focused:document.hasFocus(),
    width:innerWidth,height:innerHeight,dpr:devicePixelRatio,page:document.documentElement.scrollWidth,client:document.documentElement.clientWidth,
    forced:matchMedia('(forced-colors: active)').matches,reduced:matchMedia('(prefers-reduced-motion: reduce)').matches,
    effects:document.querySelector('button[aria-label="Effects"]')?.getAttribute('aria-pressed')==='true',
    group:group.getAttribute('role'),orientation:group.getAttribute('aria-orientation'),required:group.getAttribute('aria-required'),label:group.getAttribute('aria-label'),
    form:[...new FormData(form)],valid:form.checkValidity(),system,rows,keys:[...held?.keys??[]]};
}
async function readEnergyPng(data,width,height,requests){
  const image=await createImageBitmap(new Blob([Uint8Array.from(atob(data),c=>c.charCodeAt(0))],{type:'image/png'}));
  try{
    if(image.width!==width||image.height!==height)throw Error('actual Energy screenshot viewport mismatch');
    const coords=requests.flatMap(r=>Object.values(r).flat()),x=Math.min(...coords.map(p=>p[0])),y=Math.min(...coords.map(p=>p[1]));
    const w=Math.max(...coords.map(p=>p[0]))-x+1,h=Math.max(...coords.map(p=>p[1]))-y+1;
    const c=document.createElement('canvas');c.width=w;c.height=h;const ctx=c.getContext('2d');ctx.drawImage(image,-x,-y);
    const pixels=ctx.getImageData(0,0,w,h).data;
    return requests.map(r=>Object.fromEntries(Object.entries(r).map(([k,points])=>[k,points.map(([px,py])=>{const offset=4*((py-y)*w+px-x);return [...pixels.slice(offset,offset+4)];})])));
  }finally{image.close();}
}

// Cleanup is independent of the native oracle. Attempt each restoration
// once, but never let a secondary cleanup/logger failure replace A.
export async function restoreEnergyRadioObservation({stop,media,viewport},hasPrimary,emit=console.error){
  const failures=[];
  for(const [name,restore] of [['observer',stop],['media',media],['viewport',viewport]]){
    try{await restore();}catch(error){failures.push({name,error});}
  }
  if(!failures.length)return;
  if(!hasPrimary)throw failures[0].error;
  try{emit('Energy Radio cleanup after original failure '+failures.map(({name,error})=>name+': '+String(error)).join('; '));}catch{}
}

export async function assertGalleryEnergyRadio({send,evaluate,poll,settle,visit,viewport,setMedia}){
  const call=(fn,...args)=>evaluate('('+fn.toString()+')('+args.map(a=>JSON.stringify(a)).join(',')+')');
  const read=()=>call(readEnergyRadio,selector,ids);
  const prior=await evaluate('({width:innerWidth,forced:matchMedia("(forced-colors: active)").matches,reduced:matchMedia("(prefers-reduced-motion: reduce)").matches})');
  const key=async(name,code,number,text)=>{const input={key:name,code,windowsVirtualKeyCode:number,nativeVirtualKeyCode:number};
    await send('Input.dispatchKeyEvent',{type:'keyDown',...input,...(text?{text,unmodifiedText:text}:{})});await send('Input.dispatchKeyEvent',{type:'keyUp',...input});};
  const view=async()=>{await call(s=>document.querySelector(s).scrollIntoView({block:'center',inline:'nearest',behavior:'instant'}),selector);await settle();};
  const wait=async settings=>{
    const current=await poll('actual Energy native radio '+settings.width+' '+settings.selected,async()=>{
      const s=await read(),row=s?.rows.find(r=>r?.value===settings.selected);
      return row?.focus&&row.focusVisible&&row.checked==='true'&&s.rows.every(r=>r?.same&&!r.pending)&&s.forced===!!settings.forced&&s.reduced===!!settings.reduced?s:null;
    });
    assertEnergyNativeRadio(current,settings);return current;
  };
  const capture=async settings=>{
    const before=await wait(settings),requests=[before.rows[0],before.rows[2]].map(energyRadioProbes);
    const {data}=await send('Page.captureScreenshot',{format:'png',fromSurface:true,captureBeyondViewport:false});
    const after=await read(),pixels=await call(readEnergyPng,data,before.width,before.height,requests);
    const receipt={before,after,settings,requests,pixels};
    try{return {state:after,proof:assertEnergyForcedRadioPaint(receipt)};}
    catch(e){console.error('Energy Radio original PNG failure '+JSON.stringify(receipt));throw e;}
  };
  const enter=async settings=>{
    await view();
    await call(s=>{
      const group=document.querySelector(s+' [role=radiogroup]');
      const preceding=[...document.querySelectorAll('button:not([disabled]),a[href],input:not([disabled]),select:not([disabled]),[tabindex]')]
        .filter(el=>el.tabIndex>=0&&el.getClientRects().length&&(group.compareDocumentPosition(el)&Node.DOCUMENT_POSITION_PRECEDING)&&!group.contains(el)).at(-1);
      if(!preceding)throw Error('missing preceding native Energy radio tab stop');
      window.__ariseEnergyRadio.setEntry(preceding);preceding.focus({preventScroll:true});
      if(document.activeElement!==preceding)throw Error('actual preceding Energy tab stop unavailable');
    },selector);
    const start=(await read()).keys.length;await key('Tab','Tab',9);
    const next=await wait(settings);assert.deepEqual(next.keys.slice(start),[['keydown','entry','Tab',true],['keyup',ids[0],'Tab',true]]);
  };
  const receipts=[];let failed=false;
  try{
    await viewport(1440);await setMedia(false,false);
    await visit('/ui/radio-group','Boolean(document.querySelector('+JSON.stringify(selector+' button[role=radio]')+'))');
    await call(readEnergyRadio,selector,ids,true);
    for(const width of [1440,320]){
      const reduced=width===320,first={width,selected:'option1',reduced,forced:false};
      await viewport(width);await setMedia(false,reduced);await enter(first);
      await setMedia(true,reduced);await view();
      const a=await capture({...first,forced:true});receipts.push({width,reduced,selected:'option1',proof:a.proof});
      await key('ArrowDown','ArrowDown',40);
      const second={width,selected:'option2',reduced,forced:true};
      const b=await capture(second);receipts.push({width,reduced,selected:'option2',proof:b.proof});
      assert.deepEqual(b.state.keys.slice(a.state.keys.length),[['keydown',ids[0],'ArrowDown',true],['keyup',ids[2],'ArrowDown',true]],'actual trusted roving skips disabled');
      await key(' ','Space',32,' ');const space=await wait(second);
      assert.deepEqual(space.keys.slice(b.state.keys.length),[['keydown',ids[2],' ',true],['keyup',ids[2],' ',true]],'actual trusted Space retains single selected value');
      await key('ArrowUp','ArrowUp',38);const reset=await wait({...first,forced:true});
      assert.deepEqual(reset.keys.slice(space.keys.length),[['keydown',ids[2],'ArrowUp',true],['keyup',ids[0],'ArrowUp',true]],'actual trusted backward native roving');
    }
    console.log('PASS: actual Energy Shield native radio 16px square and 10px mark, forced system focus and selected FormData at 1440/320 '+JSON.stringify(receipts));
  }catch(error){failed=true;throw error;}
  finally{
    await restoreEnergyRadioObservation({stop:()=>evaluate('window.__ariseEnergyRadio?.stop();delete window.__ariseEnergyRadio;'),
      media:()=>setMedia(prior.forced,prior.reduced),viewport:()=>viewport(prior.width)},failed);
  }
}
