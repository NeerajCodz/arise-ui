import assert from 'node:assert/strict';
import { assertBrowserOutline, relativePixelContrast } from './outline-pixel-contract.mjs';

const lab = '#archive-index-lab';
const glow = lab + ' .arise-archive-index__glow';
const frame = lab + ' .arise-archive-index__frame';
const control = id => lab + ' [data-archive-control="' + id + '"]';
const recordTitles = ['Archive opened','Signal catalog','Frame geometry','Motion preferences','Input calibration','Focus map','Color notes','Accessibility log','Archive complete'];
const range = {
  1:['1','2','3','4','5','ellipsis-end','9'], 2:['1','2','3','4','5','ellipsis-end','9'],
  3:['1','2','3','4','5','ellipsis-end','9'], 4:['1','2','3','4','5','ellipsis-end','9'],
  5:['1','ellipsis-start','4','5','6','ellipsis-end','9'], 6:['1','ellipsis-start','5','6','7','8','9'],
  7:['1','ellipsis-start','5','6','7','8','9'], 8:['1','ellipsis-start','5','6','7','8','9'],
  9:['1','ellipsis-start','5','6','7','8','9'],
};
const stepLabels = { first:'First page',previous:'Previous page',next:'Next page',last:'Last page' };
const rgba = value=>Array.isArray(value)&&value.length===4&&value.every(v=>Number.isInteger(v)&&v>=0&&v<=255);
const opaque = value=>rgba(value)&&value[3]===255;
const sourceOver = (ink,backing)=>ink.slice(0,3).map((v,i)=>Math.round((ink[3]*v+(255-ink[3])*backing[i])/255));
const matches=(pixel,prediction)=>pixel.slice(0,3).every((v,i)=>Math.abs(v-prediction[i])<=3);

export function assertArchiveReceipt(state, expected) {
  const {page,focus,action,owner,from} = expected;
  assert.ok(state.same&&state.original,'original gallery and native Pagination root/endpoint hosts stay mounted');
  assert.equal(state.path,'/ui/pagination','local records never navigate away');
  assert.deepEqual(state.native,['NAV','navigation','Archive record pages',true,'UL','list',true]);
  assert.equal(state.page,page);
  assert.deepEqual(state.status,['status','polite','true','Record '+page+' of 9',recordTitles[page-1]]);
  assert.deepEqual(state.current,[String(page)]);
  const sequence=['first','previous',...range[page],'next','last'];
  assert.deepEqual(state.sequence,sequence,'vendor range, stable order and distinct gaps');
  assert.deepEqual(state.gaps,range[page].filter(id=>id.startsWith('ellipsis')).map(id=>[id,'SPAN','true']));
  const disabled=page===1?['first','previous']:page===9?['next','last']:[];
  assert.deepEqual(state.rows.map(row=>[row.id,row.tag,row.type,row.slot,row.label,row.tab,row.disabled,row.nativeDisabled,row.current]),
    sequence.filter(id=>!id.startsWith('ellipsis')).map(id=>[id,'BUTTON','button','pagination-'+(stepLabels[id]?id:'link'),
      stepLabels[id]||'Page '+id,0,disabled.includes(id),false,id===String(page)]),
    'native button-mode endpoint aria-disabled, native focusability and current semantics');
  if(focus)assert.deepEqual(state.focus,[focus,true,'solid','2px','2px'],'same native keyboard focus and exterior geometry');
  const events=state.events.slice(from);
  if(action==='click')assert.deepEqual(events,[{type:'click',key:null,owner,trusted:true}]);
  else if(action==='Tab')assert.deepEqual(events,[{type:'keydown',key:'Tab',owner,trusted:true}]);
  else if(action)assert.deepEqual(events,[{type:'keydown',key:action,owner,trusted:true},{type:'click',key:null,owner,trusted:true}]);
}

function coordinates(state) {
  const [l,t,r]=state.focusBox,[ml,mt,mr]=state.markBox;
  const x=Math.floor((l+r)/2),y=Math.floor(t),mx=Math.floor((ml+mr)/2),my=Math.floor(mt);
  return {focus:[-6,-5,-4,-3,-2,-1].map(d=>[x,y+d]),mark:[-1,0,1,2,3].map(d=>[mx,my+d])};
}

export function assertArchivePaint(receipt) {
  const {before,after,coordinates:points,focusPixels,markPixels}=receipt;
  assert.deepEqual(after,before,'native focus, current marker and system roles stay unchanged during capture');
  assert.ok(before.same&&before.markVisible&&before.page===1,'original selected page 1 and focused unavailable first step');
  assert.deepEqual(before.focus,['first',true,'solid','2px','2px']);
  const [w,h,dpr]=before.viewport;
  assert.equal(dpr,1);
  const [l,t,r,b]=before.focusBox,[ml,mt,mr,mb]=before.markBox,[pl,pt,pr,pb]=before.markParent;
  assert.ok([w,h,l,t,r,b,ml,mt,mr,mb,pl,pt,pr,pb].every(Number.isFinite));
  assert.ok(r-l>=44&&b-t>=44&&pr-pl>=44&&pb-pt>=44);
  assert.ok(Math.abs(mr-ml-16)<=.01&&Math.abs(mb-mt-3)<=.01&&Math.abs(ml+mr-pl-pr)<=.01
    &&Math.abs(pb-mb-5)<=1&&mt>pt,'independent selected marker geometry on a native numbered button');
  assert.deepEqual(points,coordinates(before),'original PNG coordinates derive from native boxes');
  assert.ok([...points.focus,...points.mark].every(([x,y])=>x>=0&&y>=0&&x<w&&y<h));
  assert.ok(rgba(before.focusInk)&&before.focusInk[3]>0&&rgba(before.markInk)&&before.markInk[3]>0);
  assert.ok(opaque(before.focusBacking)&&opaque(before.markBacking));
  if(before.forced) {
    assert.deepEqual(before.roles,[true,true,true,true],'actual system Highlight and Canvas CSSOM independently resolved');
    assert.deepEqual(before.nativeColorAdjust,['auto','none']);
    assert.deepEqual(before.focusInk,before.system[0]);assert.deepEqual(before.markInk,before.system[0]);
    assert.deepEqual(before.focusBacking,before.system[1]);assert.deepEqual(before.markBacking,before.system[1]);
  } else {
    assert.equal(before.focusInk[3],255);assert.equal(before.markInk[3],255);
  }
  function strip(pixels,positions,from,to,ink,backing,count){
    assert.equal(pixels.length,positions.length);assert.ok(pixels.every(opaque));
    const painted=positions.map(([,y],i)=>y+.5>=from&&y+.5<to?i:-1).filter(i=>i>=0);
    assert.equal(painted.length,count,'exact geometry-defined paint depths');
    const predicted=sourceOver(ink,backing);
    const ratios=[];
    for(const [i,pixel] of pixels.entries()){
      if(painted.includes(i)){
        assert.ok(matches(pixel,predicted),'actual paint equals native source-over above its measured quiet backing');
        ratios.push(relativePixelContrast(pixel.slice(0,3),backing.slice(0,3)));
      } else assert.deepEqual(pixel,backing,'actual quiet pixels on both sides of paint');
    }
    assert.ok(ratios.every(x=>x>=3),'actual physical contrast is below 3:1');
    return Math.min(...ratios);
  }
  return {focus:strip(focusPixels,points.focus,t-4,t-2,before.focusInk,before.focusBacking,2),
    mark:strip(markPixels,points.mark,mt,mb,before.markInk,before.markBacking,3)};
}

export function assertArchiveFrameShape(frame) {
  const [pointerEvents,,ringClip,,,outerClip]=frame;
  assert.equal(pointerEvents,'none','decorative Archive frame does not intercept native input');
  assert.match(outerClip,/^polygon\((?!evenodd,|nonzero,).+\)$/,'actual cut-corner fill polygon');
  assert.match(ringClip,/^polygon\(evenodd,.+\)$/,'actual hollow perimeter polygon');
  // CSSOM serializes the same outer contour for the host fill and the ring.
  // Ignore only spacing around separators, not a coordinate or a missing inner contour.
  const normalize=clip=>clip.replace(/\s+/g,' ').replace(/\s*,\s*/g,',').trim();
  const outside=normalize(outerClip).slice('polygon('.length,-1);
  const ring=normalize(ringClip),prefix='polygon(evenodd,'+outside+',';
  assert.ok(ring.startsWith(prefix)&&ring.slice(prefix.length,-1).length>0,
    'ring keeps the original host outer contour followed by its inner contour');
}

function observeArchive(selector, expectedFamilies) {
  const section=document.querySelector(selector),root=section?.querySelector('nav[data-slot="pagination"]'),
    list=root?.querySelector('ul[data-slot="pagination-list"]'),status=root?.querySelector('[role=status]'),
    frame=section?.querySelector('.arise-archive-index__frame'),glow=section?.querySelector('.arise-archive-index__glow');
  const query=id=>list?.querySelector('[data-archive-control="'+id+'"]');
  const stableIds=['first','previous','1','9','next','last'];
  const stable=stableIds.map(query);
  if(!section||!root||!list||!status||!frame||!glow||stable.some(x=>!x))throw Error('actual native Archive parts missing');
  const events=[];
  let pressed=null;
  const pin=id=>{pressed=id==='glow'?{id,node:glow}:{id,node:query(id)};if(!pressed.node)throw Error('Missing pressed native Archive host');};
  const record=e=>{
    const el=e.target.closest?.('[data-archive-control]'),owner=e.target===glow?'glow':el?.dataset.archiveControl;
    if(owner)events.push({type:e.type,key:e.type==='keydown'?e.key:null,owner,trusted:e.isTrusted});
  };
  section.addEventListener('keydown',record,true);section.addEventListener('click',record,true);
  const rect=node=>{const r=node.getBoundingClientRect();return [r.left,r.top,r.right,r.bottom];};
  const color=value=>{
    const c=document.createElement('canvas');c.width=c.height=1;
    const ctx=c.getContext('2d');ctx.fillStyle=value;ctx.fillRect(0,0,1,1);return Array.from(ctx.getImageData(0,0,1,1).data);
  };
  function snapshot(){
    const s=getComputedStyle(frame),fs=getComputedStyle(frame,'::before'),ls=getComputedStyle(list),focused=document.activeElement;
    const children=Array.from(list.children).map(li=>li.firstElementChild);
    const controls=children.filter(node=>node.hasAttribute('data-archive-control'));
    const current=controls.filter(el=>el.getAttribute('aria-current')==='page');
    const currentHost=current[0],mark=currentHost?.querySelector('.arise-archive-index__mark');
    const markStyle=mark&&getComputedStyle(mark),currentStyle=currentHost&&getComputedStyle(currentHost);
    const focusStyle=controls.includes(focused)?getComputedStyle(focused):null;
    const forced=matchMedia('(forced-colors: active)').matches,reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
    const probe=document.createElement('span');
    probe.style.cssText='position:absolute;visibility:hidden;pointer-events:none;forced-color-adjust:none;color:Highlight;background:Canvas;border:1px solid CanvasText';
    document.body.append(probe);
    let system;
    try{const sw=getComputedStyle(probe);system={highlight:sw.color,canvas:sw.backgroundColor,text:sw.borderTopColor,ink:color(sw.color),backing:color(sw.backgroundColor)};}
    finally{probe.remove();}
    const same=section===document.querySelector(selector)&&root===section.querySelector('nav[data-slot="pagination"]')
      &&list===root.querySelector('ul[data-slot="pagination-list"]')&&status===root.querySelector('[role=status]')
      &&stable.every((node,i)=>node===query(stableIds[i]))
      &&(!pressed||pressed.node===(pressed.id==='glow'?glow:query(pressed.id)));
    const focus=focusStyle?[focused.dataset.archiveControl,focused.matches(':focus-visible'),focusStyle.outlineStyle,focusStyle.outlineWidth,focusStyle.outlineOffset]:null;
    const rows=controls.map(el=>{
      const box=rect(el),[l,t,r,b]=box;
      return {id:el.dataset.archiveControl,tag:el.tagName,type:el.type,slot:el.dataset.slot,label:el.getAttribute('aria-label'),
        tab:el.tabIndex,disabled:el.getAttribute('aria-disabled')==='true',nativeDisabled:el.disabled,
        current:el.getAttribute('aria-current')==='page',box,hit:el.contains(document.elementFromPoint((l+r)/2,(t+b)/2))};
    });
    const grid=Array.from(document.querySelectorAll('[data-showcase-family]'));
    const original=grid.length===expectedFamilies.length&&grid.every((tile,i)=>tile.dataset.showcaseFamily===expectedFamilies[i]&&!!tile.querySelector('nav a[href]'));
    return {same,original,path:location.pathname,native:[root.tagName,root.getAttribute('role'),root.getAttribute('aria-label'),
      section.contains(document.getElementById(root.getAttribute('aria-describedby'))),list.tagName,list.getAttribute('role'),
      Array.from(list.children).every(li=>li.tagName==='LI'&&li.getAttribute('role')==='listitem')],
      width:innerWidth,height:innerHeight,dpr:devicePixelRatio,client:document.documentElement.clientWidth,pageScroll:document.documentElement.scrollWidth,
      sectionBox:rect(section),sectionScroll:section.scrollWidth,sectionWidth:section.clientWidth,listBox:rect(list),
      page:Number(currentHost?.dataset.archiveControl),status:[status.getAttribute('role'),status.getAttribute('aria-live'),status.getAttribute('aria-atomic'),
        status.querySelector('p')?.textContent,status.querySelector('h3')?.textContent],
      current:current.map(el=>el.dataset.archiveControl),gaps:children.filter(el=>el.hasAttribute('data-archive-gap')).map(el=>[el.dataset.archiveGap,el.tagName,el.getAttribute('aria-hidden')]),
      rows,sequence:children.map(el=>el.dataset.archiveControl||el.dataset.archiveGap),focus,events:[...events],forced,reduced,
      frame:[s.pointerEvents,s.filter,fs.clipPath,fs.backgroundColor,s.transitionDuration,s.clipPath],
      glow:[glow.getAttribute('aria-pressed'),glow.type],system,
      paint:focusStyle&&markStyle?{
        same,forced,reduced,viewport:[innerWidth,innerHeight,devicePixelRatio],focus,page:Number(currentHost.dataset.archiveControl),
        focusBox:rect(focused),markBox:rect(mark),markParent:rect(currentHost),
        markVisible:markStyle.display!=='none'&&markStyle.visibility==='visible'&&mark.getClientRects().length===1,
        focusInk:color(focusStyle.outlineColor),markInk:color(markStyle.backgroundColor),
        focusBacking:color(ls.backgroundColor),markBacking:color(currentStyle.backgroundColor),
        system:forced?[system.ink,system.backing]:null,roles:[focusStyle.outlineColor===system.highlight,markStyle.backgroundColor===system.highlight,
          ls.backgroundColor===system.canvas,currentStyle.backgroundColor===system.canvas],
        nativeColorAdjust:[focusStyle.forcedColorAdjust,markStyle.forcedColorAdjust],
      }:null};
  }
  window.__ariseArchiveObservation={snapshot,pin,stop:()=>{section.removeEventListener('keydown',record,true);section.removeEventListener('click',record,true);}};
}

async function pixelsFromPng(png,width,height,points) {
  const bitmap=await createImageBitmap(new Blob([Uint8Array.from(atob(png),c=>c.charCodeAt(0))],{type:'image/png'}));
  try {
    if(bitmap.width!==width||bitmap.height!==height)throw Error('Archive screenshot viewport mismatch');
    const c=document.createElement('canvas');c.width=width;c.height=height;
    const ctx=c.getContext('2d');ctx.drawImage(bitmap,0,0);
    return points.map(([x,y])=>Array.from(ctx.getImageData(x,y,1,1).data));
  } finally {bitmap.close();}
}

export async function assertArchiveIndexBrowser({send,evaluate,poll,settle,viewport,setMedia,visit,click,tab,families}) {
  const read=()=>evaluate('window.__ariseArchiveObservation.snapshot()');
  const key=async name=>{
    const args={key:name==='Enter'?'Enter':' ',code:name==='Enter'?'Enter':'Space',windowsVirtualKeyCode:name==='Enter'?13:32,nativeVirtualKeyCode:name==='Enter'?13:32};
    const text=name==='Enter'?'\r':' ';
    await send('Input.dispatchKeyEvent',{type:'keyDown',...args,text,unmodifiedText:text});
    await send('Input.dispatchKeyEvent',{type:'keyUp',...args});
  };
  async function action(fn,page,focus,action,owner) {
    const from=(await read()).events.length;
    if(action!=='Tab')await evaluate('window.__ariseArchiveObservation.pin('+JSON.stringify(owner)+')');
    await fn();
    return poll('Archive '+action+' '+owner+' → '+page,async()=>{const s=await read();assertArchiveReceipt(s,{page,focus,action,owner,from});return s;});
  }
  const checkLayout=(s,width)=>{
    assert.equal(s.width,width);assert.equal(s.dpr,1);
    assert.ok(s.same&&s.original&&s.pageScroll<=s.client+1&&s.sectionScroll<=s.sectionWidth+1,'Archive and original gallery fit');
    const [l,,r]=s.sectionBox;
    assert.ok(l>=4&&r<=s.client-4);assertArchiveFrameShape(s.frame);
    assert.ok(s.rows.every(row=>row.box[0]>=l&&row.box[2]<=r&&row.box[2]-row.box[0]>=44&&row.box[3]-row.box[1]>=44&&row.hit),
      'native controls remain unobscured, wrapped and at least 44 pixels');
    if(width===320)assert.ok(new Set(s.rows.map(row=>row.box[1])).size>1,'actual native controls wrap at narrow width');
  };
  async function provePaint(state) {
    const before=(await read()).paint;
    assert.deepEqual(before,state.paint);
    const metrics=coordinates(before),points=[...metrics.focus,...metrics.mark];
    const {data}=await send('Page.captureScreenshot',{format:'png',fromSurface:true,captureBeyondViewport:false});
    const after=(await read()).paint;
    const samples=await evaluate('('+pixelsFromPng.toString()+')('+[data,state.width,state.height,points].map(v=>JSON.stringify(v)).join(',')+')');
    try{
      const result=assertArchivePaint({before,after,coordinates:metrics,focusPixels:samples.slice(0,6),markPixels:samples.slice(6)});
      console.log('Archive Index '+state.width+'px '+(state.forced?'forced':state.reduced?'reduced':'ordinary')+' native physical focus '+result.focus.toFixed(2)+':1, current mark '+result.mark.toFixed(2)+':1');
    }catch(error){
      console.error('Archive Index original paint failure '+JSON.stringify({before,after,metrics,samples}));
      throw error;
    }
  }
  try {
    for(const width of [1440,320]){
      await viewport(width);await setMedia(false,false);
      await visit('/ui/pagination','!!document.querySelector("#archive-index-lab nav[data-slot=pagination]") && !!document.querySelector("[data-showcase-family] nav a")');
      await evaluate('('+observeArchive.toString()+')('+JSON.stringify(lab)+','+JSON.stringify(families)+')');
      try{
        await evaluate('document.querySelector('+JSON.stringify(lab)+').scrollIntoView({block:"center",behavior:"instant"})');await settle();
        let state=await read();checkLayout(state,width);assertArchiveReceipt(state,{page:1,from:0});
        assert.deepEqual([state.frame[1],state.frame[4],state.glow[0]],['none','0s','false']);
        await assertBrowserOutline(send,evaluate,{selector:frame,cuts:[12,12,12,12],stroke:1,scroll:false});
        await action(()=>click(glow),1,null,'click','glow');
        await poll('Archive optional frame glow',async()=>{const s=await read();assert.equal(s.glow[0],'true');assert.match(s.frame[1],/^drop-shadow\(/);assert.equal(s.frame[4],'0.12s');return true;});
        await evaluate('document.querySelector('+JSON.stringify(glow)+').focus()');
        await action(tab,1,'first','Tab','glow');
        state=await action(()=>key('Enter'),1,'first','Enter','first');
        await evaluate('document.querySelector('+JSON.stringify(lab)+').scrollIntoView({block:"center",behavior:"instant"})');await settle();
        state=await read();checkLayout(state,width);assertArchiveReceipt(state,{page:1,focus:'first',from:state.events.length});await provePaint(state);
        if(width===320){
          await setMedia(false,true);await settle();state=await read();checkLayout(state,width);
          assert.ok(state.reduced&&!state.forced);assert.deepEqual([state.frame[1],state.frame[4]],['none','0s']);assertArchiveReceipt(state,{page:1,focus:'first',from:state.events.length});await provePaint(state);
          await setMedia(true,false);await settle();state=await read();checkLayout(state,width);
          assert.ok(state.forced&&!state.reduced);assert.deepEqual([state.frame[1],state.frame[4],state.frame[3]],['none','0s',state.system.text]);assertArchiveReceipt(state,{page:1,focus:'first',from:state.events.length});await provePaint(state);
        }
        await action(tab,1,'previous','Tab','first');
        await action(()=>key('Space'),1,'previous',' ','previous');
        await action(tab,1,'1','Tab','previous');await action(tab,1,'2','Tab','1');
        await action(()=>key('Enter'),2,'2','Enter','2');
        await action(tab,2,'3','Tab','2');await action(()=>key('Space'),3,'3',' ','3');
        await action(()=>click(control('5')),5,null,'click','5');
        await action(()=>click(control('next')),6,null,'click','next');
        await action(()=>click(control('last')),9,null,'click','last');
        await action(()=>click(control('last')),9,null,'click','last');
        await evaluate('document.querySelector('+JSON.stringify(control('9'))+').focus()');
        await action(tab,9,'next','Tab','9');await action(()=>key('Space'),9,'next',' ','next');
        await action(tab,9,'last','Tab','next');await action(()=>key('Enter'),9,'last','Enter','last');
        await action(()=>click(control('first')),1,null,'click','first');
      }finally{await evaluate('window.__ariseArchiveObservation.stop();delete window.__ariseArchiveObservation;');}
    }
  }finally{await viewport(1440);await setMedia(false,false);}
}
