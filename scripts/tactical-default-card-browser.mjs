import assert from 'node:assert/strict';
import { tacticalMarkProbes, assertTacticalNaturalPixels } from './tactical-card-brackets-browser.mjs';
import { relativePixelContrast } from './outline-pixel-contract.mjs';
import { assertTerminalTextPixels } from './terminal-muted-foreground-browser.mjs';

const selector=variant=>'#consumer-tactical-default-'+variant;
const cases=[
  ['default',[30,41,59],[226,232,240],[0,255,170],[0,204,136]],
  ['primary',[6,182,212],[0,0,0],[0,0,0],[0,0,0]],
  ['accent',[139,92,246],[255,255,255],[0,255,170],[255,255,255]],
  ['inverse',[248,250,252],[15,23,42],[15,23,42],[15,23,42]],
];
const rgba=(rgb,alpha=255)=>[...rgb,alpha];
const composite=(fill,back)=>fill.slice(0,3).map((v,i)=>Math.round(v*fill[3]/255+back[i]*(1-fill[3]/255)));

function snapshot(id) {
  const host=document.querySelector(id),glyph=host?.querySelector('[data-default-card-glyph]'),
    layer=host?.querySelector(':scope > .arise-tactical-card-markings'),back=host?.closest('[data-default-card-backing]');
  if(!host||!glyph||!layer||!back)return null;
  const s=getComputedStyle(host),g=getComputedStyle(glyph),l=getComputedStyle(layer),b=getComputedStyle(back);
  const rect=el=>{const r=el.getBoundingClientRect();return [r.left,r.top,r.right,r.bottom];};
  const range=document.createRange();range.selectNodeContents(glyph);
  const canvas=document.createElement('canvas');canvas.width=canvas.height=1;const ctx=canvas.getContext('2d');
  const color=value=>{if(!CSS.supports('color',value))return null;ctx.clearRect(0,0,1,1);ctx.fillStyle=value;ctx.fillRect(0,0,1,1);return [...ctx.getImageData(0,0,1,1).data];};
  const nodes=window.__ariseDefaultCardNodes??=new WeakMap();
  const identify=e=>{if(!nodes.has(e))nodes.set(e,window.__ariseDefaultCardIndex=(window.__ariseDefaultCardIndex??0)+1);return nodes.get(e);};
  const box=rect(host),point=[(box[0]+box[2])/2,(box[1]+box[3])/2];
  const marks=[...layer.children].map(el=>{
    const c=getComputedStyle(el),corner=el.dataset.tacticalCorner,pip=el.dataset.tacticalPip;
    return {nodeId:identify(el),kind:corner?'corner':'pip',part:corner??pip,box:rect(el),pointer:c.pointerEvents,
      widths:[c.borderTopWidth,c.borderRightWidth,c.borderBottomWidth,c.borderLeftWidth],
      paint:color(corner?c.borderTopColor:c.backgroundColor),forcedAdjust:c.forcedColorAdjust};
  });
  return {hostId:identify(host),glyphId:identify(glyph),layerId:identify(layer),backId:identify(back),
    tag:host.tagName,role:host.getAttribute('role'),tabIndex:host.getAttribute('tabindex'),type:host.dataset.type,variant:host.dataset.variant,
    ref:host.dataset.defaultCardRootRef,connected:host.isConnected,hover:host.matches(':hover'),hit:host.contains(document.elementFromPoint(...point)),
    fill:color(s.backgroundColor),ink:color(s.color),glyphInk:color(g.color),back:color(b.backgroundColor),
    filter:s.filter,opacity:s.opacity,clip:s.clipPath,forcedAdjust:s.forcedColorAdjust,
    marks,layerBox:rect(layer),layerVisibility:l.visibility,layerStyle:layer.getAttribute('style'),layerPointer:l.pointerEvents,hidden:layer.getAttribute('aria-hidden'),
    forced:matchMedia('(forced-colors: active)').matches,reduced:matchMedia('(prefers-reduced-motion: reduce)').matches,
    transition:host.getAnimations({subtree:true}).some(a=>(a.pending||(a.playState==='running'&&a.playbackRate!==0))&&Number.isFinite(a.effect?.getComputedTiming().endTime)),
    fonts:document.fonts.status,point,box,text:rect(range),viewport:[innerWidth,innerHeight],scroll:[scrollX,scrollY],dpr:devicePixelRatio};
}

export function assertTacticalDefaultNativeState(s,variant,surface,ink,corner,pip,label) {
  assert.deepEqual([s.tag,s.role,s.tabIndex,s.type,s.variant,s.ref,s.connected,s.filter,s.opacity,s.clip,s.forced,s.layerPointer,s.hidden],
    ['DIV','button','0','default',variant,'DIV',true,'none','1','none',false,'none','true'],label+' actual native default Tactical Card');
  assert.deepEqual([s.ink,s.glyphInk,s.back],[rgba(ink),rgba(ink),rgba([10,14,20])],label+' actual inherited ink and known dark backing');
  assert.ok(s.fill[3]===204&&s.fill.slice(0,3).every((v,i)=>Math.abs(v-surface[i])<=1),label+' real 80% native surface '+JSON.stringify(s.fill));
  assert.deepEqual(s.marks.map(m=>[m.kind,m.part,m.pointer,m.paint]),[
    ...['tl','tr','bl','br'].map(p=>['corner',p,'none',rgba(corner)]),
    ...['top','right','bottom','left'].map(p=>['pip',p,'none',rgba(pip)]),
  ],label+' actual independent native L and midpoint paints');
  assert.deepEqual(s.marks.slice(0,4).map(m=>m.widths),[
    ['2px','0px','0px','2px'],['2px','2px','0px','0px'],['0px','0px','2px','2px'],['0px','2px','2px','0px'],
  ],label+' native L arm dimensions');
  assert.deepEqual(s.layerBox,s.box,label+' independent paint layer follows native host');
  const fill=composite(rgba(surface,204),s.back);
  const contrast=relativePixelContrast(ink,fill);
  assert.ok(contrast>=4.5,label+' actual default text pair below 4.5:1');
  assert.ok(relativePixelContrast(corner,fill)>=3&&relativePixelContrast(pip,fill)>=3,label+' actual default marker pair below 3:1');
  return {fill,contrast};
}

async function picture(png,viewport,probes,text,host) {
  const bitmap=await createImageBitmap(new Blob([Uint8Array.from(atob(png),c=>c.charCodeAt(0))],{type:'image/png'}));
  try {
    if(bitmap.width!==viewport[0]||bitmap.height!==viewport[1])throw Error('Tactical default screenshot viewport mismatch');
    const canvas=document.createElement('canvas');canvas.width=bitmap.width;canvas.height=bitmap.height;
    const ctx=canvas.getContext('2d');ctx.drawImage(bitmap,0,0);
    const px=(x,y)=>{if(x<0||x>=bitmap.width||y<0||y>=bitmap.height)throw Error('Tactical default sample outside viewport '+JSON.stringify([x,y]));return [...ctx.getImageData(x,y,1,1).data.slice(0,3)];};
    const [l,t,r,b]=text,x0=Math.ceil(l),x1=Math.floor(r),y0=Math.ceil(t),y1=Math.floor(b),left=x0-4,right=x1+4;
    if(left<=host[0]+1||right>=host[2]-1||y0<=host[1]+1||y1>=host[3]-1)throw Error('Tactical default native glyph or quiet backing cropped '+JSON.stringify({text,host,viewport}));
    const glyph=Array.from({length:y1-y0},(_,i)=>{
      const data=ctx.getImageData(left,y0+i,right-left+1,1).data;
      const at=x=>[...data.slice((x-left)*4,(x-left)*4+3)];
      return {left:at(left),right:at(right),pixels:Array.from({length:x1-x0},(_,j)=>at(x0+j))};
    });
    return {marks:probes.map(p=>p.points.map(([x,y])=>px(x,y))),glyph};
  } finally{bitmap.close();}
}

function callerState() {
  const rows=['classes','inline','slot','inherited','stylesheet'].map(kind=>{
    const el=document.getElementById('consumer-tactical-default-'+kind);if(!el)return null;
    const s=getComputedStyle(el),r=el.getBoundingClientRect(),corner=el.querySelector('[data-tactical-corner]'),pip=el.querySelector('[data-tactical-pip]');
    return {kind,tag:el.tagName,type:el.dataset.type,role:el.getAttribute('role'),ref:el.dataset.defaultCardRootRef,childRef:el.dataset.defaultCardChildRef??null,
      count:el.querySelectorAll('[data-tactical-corner],[data-tactical-pip]').length,child:el.firstElementChild?.tagName,
      className:el.getAttribute('class')?.split(/\s+/),fill:s.backgroundColor,ink:s.color,border:s.borderTopWidth,
      corner:corner?getComputedStyle(corner).borderTopColor:null,pip:pip?getComputedStyle(pip).backgroundColor:null,
      hover:el.matches(':hover'),point:[(r.left+r.right)/2,(r.top+r.bottom)/2],bounds:[r.left,r.right]};
  });
  const form=document.getElementById('tactical-default-card-fixture'),button=document.getElementById('tactical-default-slot-action');
  return {rows,actions:Number(button?.dataset.hits??0),trusted:button?.dataset.trusted??null,submits:Number(form?.dataset.submits??0),formValue:form?new FormData(form).get('tactical-default-command'):null};
}

export async function assertPackedTacticalDefaultInk(api) {
  const prior=await api.evaluate('({width:innerWidth,x:scrollX,y:scrollY,id:document.activeElement?.id,forced:matchMedia("(forced-colors: active)").matches,reduced:matchMedia("(prefers-reduced-motion: reduce)").matches})');
  const media=(forced,reduced)=>api.send('Emulation.setEmulatedMedia',{features:[{name:'forced-colors',value:forced?'active':'none'},{name:'prefers-reduced-motion',value:reduced?'reduce':'no-preference'}]});
  const move=(point=[0,0])=>api.send('Input.dispatchMouseEvent',{type:'mouseMoved',button:'none',buttons:0,x:point[0],y:point[1]});
  const scroll=id=>api.evaluate('document.querySelector('+JSON.stringify(id)+').scrollIntoView({block:"center",inline:"center",behavior:"instant"})');
  const read=id=>api.evaluate('('+snapshot.toString()+')('+JSON.stringify(id)+')');
  const observe=(id,expected)=>api.poll('actual Tactical default Card '+id+' '+JSON.stringify(expected),async()=>{
    await api.settle();const s=await read(id);
    if(!s?.ref||s.transition||s.fonts!=='loaded'||Object.entries(expected).some(([k,v])=>s[k]!==v))return null;
    return s;
  },api.health);
  function fit(s,id) {
    assert.equal(s.dpr,1,id+' exact native pixel scale');
    assert.ok(s.box[0]>=4&&s.box[1]>=4&&s.box[2]<=s.viewport[0]-4&&s.box[3]<=s.viewport[1]-4,id+' complete native Card and mark probes visible');
    assert.equal(s.hit,true,id+' native Card owns actual pointer center');
  }
  async function capture(id,s,probes) {
    const shot=await api.send('Page.captureScreenshot',{format:'png',fromSurface:true,captureBeyondViewport:false});assert.ok(shot.data);
    assert.deepEqual(await read(id),s,id+' native identity, geometry, paint and context remained stable during capture');
    return api.evaluate('('+picture.toString()+')('+[shot.data,s.viewport,probes,s.text,s.box].map(x=>JSON.stringify(x)).join(',')+')');
  }
  async function natural(id,s,backing) {
    fit(s,id);const probes=tacticalMarkProbes(s.box,true);
    const a=await capture(id,s,probes);
    const layer='document.querySelector('+JSON.stringify(id)+').querySelector(":scope > .arise-tactical-card-markings")';
    let b,restored;
    try {
      await api.evaluate(layer+'.style.visibility="hidden"');
      const quiet=await observe(id,{layerVisibility:'hidden'});
      assert.deepEqual({...quiet,layerVisibility:s.layerVisibility,layerStyle:s.layerStyle},s,id+' only the dedicated paint layer may be hidden');
      b=await capture(id,quiet,probes);
    }finally{
      await api.evaluate(s.layerStyle===null?layer+'.removeAttribute("style")':layer+'.setAttribute("style",'+JSON.stringify(s.layerStyle)+')');
      restored=await observe(id,{layerVisibility:s.layerVisibility});
    }
    assert.deepEqual(restored,s,id+' same original native host, text, marker identity and context restored');
    const aPrime=await capture(id,restored,probes);
    assert.deepEqual(aPrime,a,id+' physical natural samples and glyph restored');
    assert.deepEqual(a.glyph,b.glyph,id+' physical independent paint cannot alter native caller glyph');
    const inks={corner:s.marks[0].paint,pip:s.marks[4].paint};
    const marks=assertTacticalNaturalPixels(probes,a.marks,b.marks,aPrime.marks,inks);
    const glyph=assertTerminalTextPixels(a.glyph,s.ink.slice(0,3),backing,0,id);
    return {marks,glyph,physical:a,probes};
  }
  const receipts=[];
  try {
    await media(false,false);
    for(const width of [1440,320]){
      await api.viewport(width);await move();
      assert.deepEqual(await api.evaluate('({hover:matchMedia("(hover: hover)").matches,pointer:matchMedia("(pointer: fine)").matches})'),
        {hover:true,pointer:true},width+'px actual installed responsive desktop pointer capability');
      for(const [variant,surface,ink,corner,pip] of cases){
        const id=selector(variant);await scroll(id);await move();
        const rest=await observe(id,{variant,hover:false,forced:false,reduced:false});
        const pair=assertTacticalDefaultNativeState(rest,variant,surface,ink,corner,pip,id+' rest');
        const actual=await natural(id,rest,pair.fill);
        await move(rest.point);const hover=await observe(id,{hover:true});
        assertTacticalDefaultNativeState(hover,variant,surface,ink,corner,pip,id+' actual stock hover');
        assert.deepEqual({...hover,hover:false},rest,id+' no stock fade, remount, or geometry change under trusted hover');
        // Actual hover pixels, not merely a computed color assertion, must
        // retain the same physical corner/pip and inherited glyph samples.
        const hoverPaint=await capture(id,hover,actual.probes);
        assert.deepEqual(hoverPaint,actual.physical,id+' physical stock hover pair');
        receipts.push({width,variant,pair:pair.contrast,marks:actual.marks,glyph:actual.glyph});
        await move();
      }
      const call=()=>api.evaluate('('+callerState.toString()+')()');
      const states=await api.poll('actual Tactical default caller native hosts/refs',async()=>{const s=await call();return s.rows.every(r=>r?.ref)&&s.rows[2].childRef?s:null;},api.health);
      const [classes,inline,slot,inherited,stylesheet]=states.rows;
      for(const row of states.rows){assert.equal(row.type,'default');assert.ok(row.bounds[0]>=-.5&&row.bounds[1]<=width+.5);}
      assert.deepEqual([classes.tag,classes.role,classes.ref,classes.fill,classes.ink,classes.count],['DIV','button','DIV','rgb(171, 205, 239)','rgb(18, 52, 86)',8]);
      assert.ok(classes.className.includes('hover:bg-[#fedcba]')&&classes.className.includes('text-lg'));
      await scroll(selector('classes'));const visible=(await call()).rows[0];await move(visible.point);
      await api.poll('caller Tactical default hover paint wins',async()=>{const s=(await call()).rows[0];return s.hover&&s.fill==='rgb(254, 220, 186)'&&s.ink===classes.ink?s:null;},api.health);
      await move();
      assert.deepEqual([inline.tag,inline.ref,inline.role,inline.fill,inline.ink,inline.count,inline.corner,inline.pip],
        ['DIV','DIV',null,'rgb(210, 220, 230)','rgb(12, 34, 56)',8,'rgb(18, 52, 86)','rgb(101, 67, 33)']);
      assert.deepEqual([inherited.tag,inherited.ref,inherited.count,inherited.corner,inherited.pip],
        ['DIV','DIV',8,'rgb(18, 52, 86)','rgb(0, 0, 0)'],'inherited raw bracket wins without disabling the stock pip correction');
      assert.ok(stylesheet.className.includes('bg-tactical-marker-canary'));
      assert.deepEqual([stylesheet.tag,stylesheet.ref,stylesheet.count,stylesheet.corner,stylesheet.pip],
        ['DIV','DIV',8,'rgb(0, 0, 0)','rgb(101, 67, 33)'],'stylesheet raw pip wins without disabling the stock bracket correction');
      assert.deepEqual([slot.tag,slot.ref,slot.childRef,slot.role,slot.fill,slot.ink,slot.border,slot.child,slot.count],
        ['SECTION','SECTION','SECTION',null,'rgb(119, 136, 153)','rgb(51, 68, 85)','3px','BUTTON',0]);
      assert.ok(slot.className.includes('text-[#253746]')&&slot.className.includes('font-bold'));
      assert.equal(states.formValue,'telemetry');assert.equal(states.submits,0);
      await api.click('#tactical-default-slot-action');
      const hit=await api.poll('actual trusted Tactical default Slot child and original form data',async()=>{const s=await call();return s.actions===states.actions+1&&s.trusted==='true'?s:null;},api.health);
      assert.equal(hit.submits,0);assert.equal(hit.formValue,'telemetry');assert.equal(hit.rows[2].ref,'SECTION');assert.equal(hit.rows[2].childRef,'SECTION');
      await move();
    }
    await media(true,true);const id=selector('primary');await scroll(id);await move();
    const forced=await observe(id,{forced:true,reduced:true,hover:false});
    assert.equal(forced.tag,'DIV');assert.equal(forced.ref,'DIV');assert.equal(forced.role,'button');assert.equal(forced.forcedAdjust,'auto');
    assert.equal(forced.marks.length,8);assert.ok(forced.marks.every(m=>m.forcedAdjust==='none'&&m.pointer==='none'&&m.paint[3]>0));
    assert.deepEqual(forced.ink,forced.glyphInk);assert.equal(forced.back[3],255);
    const backing=composite(forced.fill,forced.back);
    const result=await natural(id,forced,backing);
    receipts.push({width:320,forced:true,reduced:true,backing,ink:forced.ink,marks:result.marks,glyph:result.glyph});
    console.log('PASS: real installed Tactical stock-default native role glyphs and open L/pip paint, trusted hover, caller ink/inline/inherited/stylesheet marker overrides and Slot refs, 1440/320 forced/reduced '+JSON.stringify(receipts));
  }finally{
    await move();await media(prior.forced,prior.reduced);await api.viewport(prior.width);
    await api.evaluate('(()=>{const p='+JSON.stringify(prior)+';if(p.id)document.getElementById(p.id)?.focus({preventScroll:true});else document.activeElement?.blur();window.scrollTo({left:p.x,top:p.y,behavior:"instant"});delete window.__ariseDefaultCardNodes;delete window.__ariseDefaultCardIndex})()');
    await api.settle();
  }
}
