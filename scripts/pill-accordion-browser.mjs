import assert from 'node:assert/strict';

const selected='[data-pill-accordion-indicator]';
const caller='[data-pill-caller-svg]';
const slotRoot='#pill-accordion-slot-root';
const slotOrigin='#pill-accordion-slot-before';
const rawRoot='#pill-accordion-raw-root';
const colorA='rgb(255, 0, 255)',colorB='rgb(0, 255, 0)';
const frame=(family)=>'main [data-showcase-family="'+family+'"] [data-showcase-preview] [data-type][data-size][data-orientation="vertical"]';
const opening=(root)=>root+' > [data-state]:first-child';

function nativeState(root,indicator,caller) {
  const el=document.querySelector(root);
  if(!el)return null;
  const items=[...el.querySelectorAll(':scope > [data-state]')].map(item=>{
    const heading=item.querySelector(':scope > h3'),trigger=heading?.querySelector(':scope > button');
    if(!trigger)return null;
    const s=getComputedStyle(item),focus=getComputedStyle(trigger),id=trigger.getAttribute('aria-controls'),panel=document.getElementById(id);
    const marker=[...trigger.querySelectorAll(indicator)].map(svg=>[svg.localName,svg.getAttribute('aria-hidden'),svg.getAttribute('focusable'),getComputedStyle(svg).rotate,getComputedStyle(svg).transitionProperty,svg.getAnimations().length]);
    const icon=trigger.querySelector(caller);
    return {id:trigger.id,controls:id,state:item.dataset.state,expanded:trigger.getAttribute('aria-expanded'),
      tags:[item.tagName,heading.tagName,trigger.tagName],type:trigger.type,
      refs:[item.dataset.pillRef,trigger.dataset.pillRef,panel?.dataset.pillRef],
      panel:panel&&[panel.tagName,panel.getAttribute('role'),panel.getAttribute('aria-labelledby'),panel.hidden,panel.getClientRects().length>0],
      clip:s.clipPath,radii:[s.borderTopLeftRadius,s.borderTopRightRadius,s.borderBottomRightRadius,s.borderBottomLeftRadius].map(v=>v.includes('infinity')?Number.MAX_SAFE_INTEGER:parseFloat(v)),
      border:[s.borderTopWidth,s.borderRightWidth,s.borderBottomWidth,s.borderLeftWidth,s.borderTopStyle],
      bounds:[item.getBoundingClientRect().width,item.getBoundingClientRect().height],
      marker,caller:icon&&[icon.isConnected,getComputedStyle(icon).rotate],
      focused:document.activeElement===trigger&&trigger.matches(':focus-visible'),
      focus:[focus.outlineStyle,parseFloat(focus.outlineWidth),parseFloat(focus.outlineOffset),focus.outlineColor],
    };
  });
  return {root:el.tagName,ref:el.dataset.pillRef,items,focused:document.hasFocus(),width:innerWidth,
    horizontal:[document.documentElement.scrollWidth,document.documentElement.clientWidth],
    rem:parseFloat(getComputedStyle(document.documentElement).fontSize),forced:matchMedia('(forced-colors: active)').matches,reduced:matchMedia('(prefers-reduced-motion: reduce)').matches};
}

function begin(root,origin,marker,caller) {
  const host=document.querySelector(root),start=document.querySelector(origin);
  if(!host||!start)throw Error('Pill Accordion native root and predecessor must exist');
  const events=[], types=['keydown','click'];
  const f=e=>{if(e.target===start||host.contains(e.target))events.push([e.type,e.key??null,e.target===start?'origin':e.target.id,e.isTrusted,e.type==='click'?e.detail:null]);};
  const find=()=>[host,...[...host.querySelectorAll(':scope > [data-state]')].flatMap(item=>{
    const heading=item.querySelector(':scope > h3'),btn=heading?.querySelector(':scope > button');return [item,heading,btn,btn&&document.getElementById(btn.getAttribute('aria-controls')),btn?.querySelector(marker),btn?.querySelector(caller)];
  })];
  const initial=find();
  for(const k of types)document.addEventListener(k,f,true);
  window.__pillNativeTrace={events,finish(){for(const k of types)document.removeEventListener(k,f,true);const now=find();return initial.length===now.length&&initial.every((v,i)=>v==null||v.isConnected&&v===now[i]);}};
  start.focus();
  return document.activeElement===start&&document.hasFocus();
}
function finish() {
  const row=window.__pillNativeTrace;
  delete window.__pillNativeTrace;
  return row?{stable:row.finish(),events:row.events}:null;
}
function rawOrSlot(root,marker) {
  const el=document.querySelector(root),item=el?.querySelector(':scope > [data-state]'),btn=item?.querySelector(':scope > h3 > button');
  if(!btn)return null;
  const panel=document.getElementById(btn.getAttribute('aria-controls'));
  return {id:btn.id,item:[item.tagName,item.dataset.pillRef],trigger:[btn.tagName,btn.type,btn.dataset.pillRef,btn.dataset.pillChildRef??null,btn.getAttribute('aria-expanded'),btn.querySelector(marker)!==null,btn.querySelector('i')?.textContent??null],
    panel:panel&&[panel.tagName,panel.dataset.pillRef,panel.getAttribute('role'),panel.getAttribute('aria-labelledby'),panel.hidden,panel.firstElementChild?.textContent??null],
    plain:item.dataset.state==='open'||item.dataset.state==='closed',active:document.activeElement===btn&&btn.matches(':focus-visible')};
}

export function capsuleProbes(box,radius) {
  const {x,y,w,h}=box;
  assert.ok(radius>=20&&radius<=Math.min(w,h)/2);
  const shots=[];
  const floor=(a,b)=>[Math.floor(a),Math.floor(b)];
  for(const [sx,sy] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
    const edgeX=x+(sx===1?w:0),edgeY=y+(sy===1?h:0);
    const cx=edgeX-sx*radius,cy=edgeY-sy*radius;
    for(const angle of [20,45,70]){
      const t=angle*Math.PI/180;
      const px=cx+sx*(radius-1)*Math.cos(t),py=cy+sy*(radius-1)*Math.sin(t);
      const points=[];
      for(let xx=Math.floor(px)-1;xx<=Math.floor(px)+1;xx++)for(let yy=Math.floor(py)-1;yy<=Math.floor(py)+1;yy++)
        if(Math.hypot(xx+.5-px,yy+.5-py)<=.95)points.push([xx,yy]);
      shots.push({points,want:'arc'});
    }
    shots.push({points:[floor(edgeX-sx*2.5,edgeY-sy*2.5)],want:'clear'});
  }
  shots.push({points:Array.from({length:8},(_,i)=>floor(x+w/2,y+i-3)),want:'width'});
  shots.push({points:Array.from({length:8},(_,i)=>floor(x+i-3,y+h/2)),want:'width'});
  shots.push({points:[floor(x+w/2,y+h/2)],want:'clear'});
  return shots;
}
export function assertCapsulePixels(probes,deltas,label) {
  assert.equal(deltas.length,probes.length);
  for(const [i,{want,points}] of probes.entries()){
    const d=deltas[i];
    assert.ok(Number.isFinite(d),label+' invalid paint '+JSON.stringify(points));
    if(want==='width')assert.ok(Math.abs(d/255-2)<=.55,label+' native border width '+d/255);
    else if(want==='arc')assert.ok(d>=55,label+' missing rounded arc at '+JSON.stringify(points)+': '+d);
    else assert.ok(d<=24,label+' corner/interior unexpectedly painted at '+JSON.stringify(points)+': '+d);
  }
}
function boxState(selector,scroll) {
  const el=document.querySelector(selector);
  if(!el)throw Error('Missing actual Pill item');
  if(scroll)el.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'});
  const r=el.getBoundingClientRect(),s=getComputedStyle(el);
  return {box:{x:r.x,y:r.y,w:r.width,h:r.height},view:[innerWidth,innerHeight],dpr:devicePixelRatio,
    radius:s.borderTopLeftRadius.includes('infinity')?Number.MAX_SAFE_INTEGER:parseFloat(s.borderTopLeftRadius),original:el.getAttribute('style'),state:el.dataset.state,
    border:s.borderTopColor,background:s.backgroundColor};
}
async function decodePaint(images,view,probes) {
  const all=probes.flatMap(x=>x.points),left=Math.min(...all.map(x=>x[0])),top=Math.min(...all.map(x=>x[1]));
  const w=Math.max(...all.map(x=>x[0]))-left+1,h=Math.max(...all.map(x=>x[1]))-top+1;
  const buffer=async data=>{
    const bmp=await createImageBitmap(new Blob([Uint8Array.from(atob(data),n=>n.charCodeAt(0))],{type:'image/png'}));
    try {
      if(bmp.width!==view[0]||bmp.height!==view[1])throw Error('Wrong actual Pill screenshot viewport');
      const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
      const ctx=canvas.getContext('2d');ctx.drawImage(bmp,-left,-top);return ctx.getImageData(0,0,w,h).data;
    } finally {bmp.close();}
  };
  const [a,b]=await Promise.all(images.map(buffer));
  return probes.map(({points,want})=>{
    const values=points.map(([x,y])=>{const n=4*((y-top)*w+x-left);return Math.max(0,Math.round((a[n]-b[n]+b[n+1]-a[n+1]+a[n+2]-b[n+2])/3));});
    return want==='width'?values.reduce((sum,n)=>sum+n,0):Math.max(...values);
  });
}
async function assertPaint({send,call,settle,poll,health},selector,state,rem) {
  await call(boxState,selector,true);await settle();
  const base=await call(boxState,selector,false), label='Pill '+state+' physical native contour @'+base.view[0];
  assert.equal(base.dpr,1);assert.equal(base.state,state);assert.notEqual(base.border,base.background,label+' original native edge');
  const half=Math.min(base.box.w,base.box.h)/2;
  const radius=state==='closed'?half:1.75*rem;
  if(state==='closed') assert.ok(base.radius>half,label+' is not capsule');
  else assert.equal(base.radius,radius,label+' wrong open shoulder');
  const probes=capsuleProbes(base.box,Math.min(half,radius)), images=[];
  assert.ok(probes.flatMap(x=>x.points).every(([x,y])=>x>=0&&y>=0&&x<base.view[0]&&y<base.view[1]),label+' samples must remain onscreen');
  try {
    for(const paint of [colorA,colorB]){
      await call((q,c)=>document.querySelector(q).style.setProperty('border-color',c,'important'),selector,paint);
      const ready=await poll(label+' settled paint channel',async()=>{const s=await call(boxState,selector,false);return s.border===paint?s:null;},health);
      assert.deepEqual([ready.box,ready.view,ready.radius,ready.state],[base.box,base.view,base.radius,base.state],label+' probe changed geometry');
      const {data}=await send('Page.captureScreenshot',{format:'png',fromSurface:true,captureBeyondViewport:false});
      assert.ok(data,label+' missing actual Chrome pixels');images.push(data);
    }
    assertCapsulePixels(probes,await call(decodePaint,images,base.view,probes),label);
  } finally {
    await call((q,s)=>{const el=document.querySelector(q);if(s===null)el.removeAttribute('style');else el.setAttribute('style',s);},selector,base.original);
    await settle();
  }
}

export async function assertPillAccordion({send,evaluate,poll,settle,viewport,setMedia,visit,health=()=>{}}) {
  const gallery=typeof visit==='function', root=gallery?frame('pill'):'#pill-accordion-consumer';
  const origin=gallery?frame('quantum-gate')+' > [data-state]:last-child > h3 > button':'#pill-accordion-native-before';
  const call=(f,...a)=>evaluate('('+f.toString()+')('+a.map(v=>JSON.stringify(v)).join(',')+')');
  const read=()=>call(nativeState,root,selected,caller);
  let last=null;
  const spin=(label,fn)=>poll('Pill Accordion '+label,async()=>{last=await read();return last&&fn(last)?last:null;},health).catch(error=>{throw new Error('Pill Accordion '+label+': '+JSON.stringify(last),{cause:error});});
  const key=async(name)=>{
    const [n,code]=({Tab:[9,'Tab'],ArrowDown:[40,'ArrowDown'],' ':[32,'Space']})[name];
    const k={key:name,code,windowsVirtualKeyCode:n,nativeVirtualKeyCode:n};
    await send('Input.dispatchKeyEvent',{type:'keyDown',...k,...(n===32?{text:' ',unmodifiedText:' '}:{})});
    await send('Input.dispatchKeyEvent',{type:'keyUp',...k});
  };
  const media=setMedia??(async(forced,reduced)=>{
    await send('Emulation.setEmulatedMedia',{features:[{name:'forced-colors',value:forced?'active':'none'},{name:'prefers-reduced-motion',value:reduced?'reduce':'no-preference'}]});
    await settle();
  });
  const ready=s=>s.items.length===2&&s.items.every(x=>x?.panel&&x.marker.length===1);
  const focus=(s,i,color)=>s.focused&&s.items[i].focused&&JSON.stringify(s.items[i].focus.slice(0,3))===JSON.stringify(['solid',2,-4])&&(!color||s.items[i].focus[3]===color);
  const check=(s,width,open=-1)=>{
    assert.equal(s.width,width);assert.equal(s.root,'DIV');
    if(!gallery)assert.equal(s.ref,'DIV');
    assert.ok(s.horizontal[0]<=s.horizontal[1]+1,'Pill disclosure would horizontally overflow');
    for(const [i,x] of s.items.entries()){
      const expanded=i===open;
      assert.deepEqual(x.tags,['DIV','H3','BUTTON']);assert.equal(x.type,'button');assert.equal(x.clip,'none');
      assert.deepEqual(x.border,['2px','2px','2px','2px','solid']);
      assert.ok(x.id&&x.controls);assert.notEqual(x.id,x.controls);
      assert.equal(x.state,expanded?'open':'closed');assert.equal(x.expanded,String(expanded));
      assert.deepEqual(x.panel,['DIV','region',x.id,!expanded,expanded]);
      assert.deepEqual(x.marker[0].slice(0,4),['svg','true','false',expanded?'180deg':'none']);
      assert.ok(x.radii.every(r=>expanded?r===s.rem*1.75:r>Math.min(...x.bounds)/2),'Pill item must transition capsule to open shoulders');
      if(!gallery){
        assert.deepEqual(x.refs,['DIV','BUTTON','DIV']);
        if(i===0)assert.deepEqual(x.caller,[true,'none'],'the same caller-owned SVG must not rotate');
      }
    }
  };
  try {
    await viewport(1440);await media(false,false);
    const readiness=JSON.stringify([root,origin])+'.every(selector=>Boolean(document.querySelector(selector)))';
    if(gallery&&!await evaluate(readiness))await visit('/ui/accordion',readiness);
    for(const width of [1440,320]){
      if(width===320)await viewport(320);
      const closed=await spin('initial closed native capsules',ready);check(closed,width);
      await assertPaint({send,call,settle,poll,health},opening(root),'closed',closed.rem);
      assert.equal(await call(begin,root,origin,selected,caller),true);
      await key('Tab');const first=await spin('trusted initial focus',s=>focus(s,0));
      await key(' ');const open=await spin('first Space opens native disclosure',s=>ready(s)&&s.items[0].expanded==='true'&&s.items[0].marker[0][3]==='180deg'&&!s.items[0].panel[3]);check(open,width,0);
      await assertPaint({send,call,settle,poll,health},opening(root),'open',open.rem);
      await key('ArrowDown');const second=await spin('trusted ArrowDown roves without selection',s=>s.items[0].expanded==='true'&&focus(s,1));
      await key(' ');check(await spin('second Space switches actual linked panels',s=>ready(s)&&s.items[0].panel[3]&&!s.items[1].panel[3]&&s.items[1].marker[0][3]==='180deg'&&s.items[0].marker[0][3]==='none'),width,1);
      await key(' ');check(await spin('final Space collapses to the same capsules',s=>ready(s)&&s.items.every(x=>x.panel[3]&&x.marker[0][3]==='none')),width);
      const trace=await call(finish);
      assert.equal(trace.stable,true);
      const a=first.items[0].id,b=second.items[1].id;
      assert.deepEqual(trace.events,[['keydown','Tab','origin',true,null],['keydown',' ',a,true,null],['click',null,a,true,0],
        ['keydown','ArrowDown',a,true,null],['keydown',' ',b,true,null],['click',null,b,true,0],['keydown',' ',b,true,null],['click',null,b,true,0]]);
    }
    await media(false,true);
    assert.equal(await call(begin,root,origin,selected,caller),true);await key('Tab');await key(' ');
    const reduced=await spin('real reduced-only native activation and static owned Chevron',s=>s.reduced&&!s.forced&&s.items[0].expanded==='true'&&s.items[0].marker[0][3]==='180deg');
    assert.deepEqual(reduced.items[0].marker[0].slice(4),['none',0]);
    await key(' ');await spin('reduced still closes',s=>s.items[0].panel[3]);
    const reducedTrace=await call(finish);assert.equal(reducedTrace.stable,true);
    const reducedId=reduced.items[0].id;
    assert.deepEqual(reducedTrace.events,[['keydown','Tab','origin',true,null],['keydown',' ',reducedId,true,null],['click',null,reducedId,true,0],['keydown',' ',reducedId,true,null],['click',null,reducedId,true,0]]);
    await media(true,false);
    const highlight=await call(()=>{const x=document.createElement('span');x.style.color='Highlight';document.body.append(x);const c=getComputedStyle(x).color;x.remove();return c;});
    assert.equal(await call(begin,root,origin,selected,caller),true);await key('Tab');
    const forced=await spin('actual forced-only Highlight native focus',s=>s.forced&&!s.reduced&&focus(s,0,highlight));
    check(forced,320);
    const trace=await call(finish);assert.equal(trace.stable,true);assert.deepEqual(trace.events,[['keydown','Tab','origin',true,null]]);
    if(!gallery){
      await media(false,false);
      const readFallback=selector=>call(rawOrSlot,selector,selected);
      const raw=await poll('installed Pill caller raw refs',async()=>{const s=await readFallback(rawRoot);return s?.panel?.[1]==='DIV'&&s.trigger[2]==='BUTTON'?s:null;},health);
      assert.deepEqual(raw.trigger,['BUTTON','button','BUTTON',null,'true',false,'Pill caller raw']);
      assert.deepEqual(raw.panel,['DIV','DIV','region',raw.id,false,'Pill caller body']);
      const slot=await poll('installed Pill caller Article and Button refs',async()=>{const s=await readFallback(slotRoot);return s?.trigger[3]==='BUTTON'?s:null;},health);
      assert.deepEqual(slot.item,['ARTICLE','ARTICLE']);assert.deepEqual(slot.trigger,['BUTTON','button','BUTTON','BUTTON','false',false,null]);
      assert.equal(await call(begin,slotRoot,slotOrigin,selected,caller),true);await key('Tab');
      await poll('installed Pill caller Tab focus',async()=>{const s=await readFallback(slotRoot);return s?.active?s:null;},health);
      await key(' ');
      const opened=await poll('installed Pill caller native Space links original Section',async()=>{const s=await readFallback(slotRoot);return s?.panel?.[1]==='SECTION'&&s.trigger[4]==='true'?s:null;},health);
      assert.deepEqual(opened.panel,['SECTION','SECTION','region',slot.id,false,null]);
      const final=await call(finish);assert.equal(final.stable,true);assert.deepEqual(final.events,[['keydown','Tab','origin',true,null],['keydown',' ',slot.id,true,null],['click',null,slot.id,true,0]]);
    }
  } finally {
    await call(finish);
    await viewport(1440);await media(false,false);
  }
}
