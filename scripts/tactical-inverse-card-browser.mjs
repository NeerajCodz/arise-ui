import assert from 'node:assert/strict';
import { relativePixelContrast } from './outline-pixel-contract.mjs';
import { assertTerminalTextPixels } from './terminal-muted-foreground-browser.mjs';

const selector=variant=>'#consumer-tactical-inverse-'+variant;
const cases=[
  ['primary',[6,182,212,255],[0,0,0,255]],
  ['secondary',[71,85,105,255],[255,255,255,255]],
  ['neutral',[30,41,59,255],[255,255,255,255]],
  ['inverse',[248,250,252,255],[0,0,0,255]],
];

function snapshot(selector) {
  const host=document.querySelector(selector),glyph=host?.querySelector('[data-inverse-card-glyph]');
  if(!host||!glyph)return null;
  const range=document.createRange();range.selectNodeContents(glyph);
  const rect=e=>[e.left,e.top,e.right,e.bottom],box=host.getBoundingClientRect(),s=getComputedStyle(host),g=getComputedStyle(glyph);
  const canvas=document.createElement('canvas');canvas.width=canvas.height=1;const ctx=canvas.getContext('2d');
  const rgba=color=>{if(!CSS.supports('color',color))return null;ctx.clearRect(0,0,1,1);ctx.fillStyle=color;ctx.fillRect(0,0,1,1);return [...ctx.getImageData(0,0,1,1).data];};
  const point=[(box.left+box.right)/2,(box.top+box.bottom)/2];
  const nodes=window.__ariseInverseCardNodes??=new WeakMap();
  const identify=e=>{if(!nodes.has(e))nodes.set(e,(window.__ariseInverseCardIndex=(window.__ariseInverseCardIndex??0)+1));return nodes.get(e);};
  return {tag:host.tagName,role:host.getAttribute('role'),tabIndex:host.getAttribute('tabindex'),type:host.dataset.type,variant:host.dataset.variant,ref:host.dataset.inverseRootRef,
    hostId:identify(host),glyphId:identify(glyph),hover:host.matches(':hover'),hit:host.contains(document.elementFromPoint(...point)),
    markers:host.querySelectorAll('[data-tactical-corner],[data-tactical-pip]').length,
    fill:rgba(s.backgroundColor),ink:rgba(s.color),glyphInk:rgba(g.color),fillToken:rgba(s.getPropertyValue('--th-primary').trim()),inkToken:rgba(s.getPropertyValue('--df-accent-foreground').trim()),
    filter:s.filter,opacity:s.opacity,forcedAdjust:s.forcedColorAdjust,clip:s.clipPath,
    forced:matchMedia('(forced-colors: active)').matches,reduced:matchMedia('(prefers-reduced-motion: reduce)').matches,
    transition:host.getAnimations({subtree:true}).some(a=>(a.pending||(a.playState==='running'&&a.playbackRate!==0))&&Number.isFinite(a.effect?.getComputedTiming().endTime)),
    fonts:document.fonts.status,point,box:rect(box),text:rect(range.getBoundingClientRect()),viewport:[innerWidth,innerHeight],dpr:devicePixelRatio};
}

export function assertTacticalInversePair(s,variant,fill,ink,label) {
  assert.deepEqual([s.tag,s.role,s.tabIndex,s.type,s.variant,s.ref,s.markers,s.filter,s.opacity,s.forced,s.clip],
    ['DIV','button','0','inverse',variant,'DIV',0,'none','1',false,'none'],label+' exact native inverse Card host');
  assert.deepEqual([s.fill,s.ink,s.glyphInk,s.fillToken,s.inkToken],[fill,ink,ink,fill,ink],label+' actual visible opaque inverse role pair');
  const value=relativePixelContrast(s.ink.slice(0,3),s.fill.slice(0,3));
  assert.ok(value>=4.5,label+' actual inverse Card ink must contrast by 4.5:1');
  return value;
}

async function pictureRows(png,viewport,text,host) {
  const bitmap=await createImageBitmap(new Blob([Uint8Array.from(atob(png),c=>c.charCodeAt(0))],{type:'image/png'}));
  try {
    if(bitmap.width!==viewport[0]||bitmap.height!==viewport[1])throw Error('inverse Card screenshot viewport mismatch');
    const canvas=document.createElement('canvas');canvas.width=bitmap.width;canvas.height=bitmap.height;
    const ctx=canvas.getContext('2d');ctx.drawImage(bitmap,0,0);
    const [l,t,r,b]=text,x0=Math.ceil(l),x1=Math.floor(r),y0=Math.ceil(t),y1=Math.floor(b),left=x0-4,right=x1+4;
    if(left<=host[0]+1||right>=host[2]-1||y0<=host[1]||y1>=host[3]||left<0||y0<0||right>=bitmap.width||y1>=bitmap.height)
      throw Error('inverse Card glyph and adjacent quiet backing must fit native surface '+JSON.stringify({text,host,viewport}));
    return Array.from({length:y1-y0},(_,i)=>{
      const data=ctx.getImageData(left,y0+i,right-left+1,1).data;
      const px=x=>Array.from(data.slice((x-left)*4,(x-left)*4+3));
      return {left:px(left),right:px(right),pixels:Array.from({length:x1-x0},(_,j)=>px(x0+j))};
    });
  } finally {bitmap.close();}
}

function callerState() {
  const rows=['classes','inline','slot'].map(kind=>{
    const el=document.getElementById('consumer-tactical-inverse-'+kind);if(!el)return null;
    const s=getComputedStyle(el),r=el.getBoundingClientRect();
    return {kind,tag:el.tagName,type:el.dataset.type,role:el.getAttribute('role'),ref:el.dataset.inverseRootRef,childRef:el.dataset.inverseChildRef??null,
      count:el.children.length,markers:el.querySelectorAll('[data-tactical-corner],[data-tactical-pip]').length,child:el.firstElementChild?.tagName,
      className:el.getAttribute('class')?.split(/\s+/),fill:s.backgroundColor,ink:s.color,border:s.borderTopWidth,hover:el.matches(':hover'),
      point:[(r.left+r.right)/2,(r.top+r.bottom)/2],bounds:[r.left,r.right]};
  });
  const form=document.getElementById('tactical-inverse-card-fixture'),button=document.getElementById('tactical-inverse-slot-action');
  return {rows,actions:Number(button?.dataset.hits??0),trusted:button?.dataset.trusted??null,submits:Number(form?.dataset.submits??0),formValue:form?new FormData(form).get('tactical-inverse-command'):null};
}

// Observe only on the original strict failure. No DOM, media, pointer or
// stylesheet changes are made; the original failed witness remains required.
function callerHoverDiagnostic(point) {
  const host=document.getElementById('consumer-tactical-inverse-classes');
  if(!host)return {missingHost:true};
  const style=getComputedStyle(host),box=host.getBoundingClientRect(),hit=document.elementFromPoint(...point);
  const queries=['(hover: hover)','(any-hover: hover)','(pointer: fine)','(any-pointer: fine)',
    '(hover: none)','(pointer: none)','(forced-colors: active)','(prefers-reduced-motion: reduce)'];
  const hoverRules=[];let inaccessibleSheets=0;
  function scan(rules,parents=[]) {
    for(const rule of rules) {
      const name=rule.constructor.name,query=rule.conditionText;
      const condition=typeof query==='string'?{name,query,matches:name==='CSSMediaRule'?matchMedia(query).matches:name==='CSSSupportsRule'?CSS.supports(query):null}:null;
      const text=rule.cssText;
      if((rule.selectorText||condition)&&/fedcba|254,\s*220,\s*186/i.test(text)&&hoverRules.length<12) {
        let matches=false;try{matches=host.matches(rule.selectorText);}catch{}
        const contexts=[...parents,...(condition?[condition]:[])];
        hoverRules.push({selector:rule.selectorText??null,matches,contexts,rule:text.slice(0,360)});
      }
      if(rule.cssRules&&hoverRules.length<12)scan(rule.cssRules,[...parents,...(condition?[condition]:[])]);
    }
  }
  for(const sheet of document.styleSheets) {
    try{scan(sheet.cssRules);}catch{inaccessibleSheets++;}
  }
  return {connected:host.isConnected,tag:host.tagName,hover:host.matches(':hover'),ownsPoint:!!hit&&host.contains(hit),
    hit:hit?{id:hit.id,tag:hit.tagName}:null,classes:host.className,fill:style.backgroundColor,ink:style.color,
    box:[box.left,box.top,box.right,box.bottom],point,viewport:[innerWidth,innerHeight],scroll:[scrollX,scrollY],
    media:Object.fromEntries(queries.map(query=>[query,matchMedia(query).matches])),
    animations:host.getAnimations().map(a=>({state:a.playState,pending:a.pending,timing:a.effect?.getComputedTiming()})),
    hoverRules,inaccessibleSheets};
}

export async function assertPackedTacticalInverseInk(api) {
  const prior=await api.evaluate('({width:innerWidth,x:scrollX,y:scrollY,id:document.activeElement?.id,forced:matchMedia("(forced-colors: active)").matches,reduced:matchMedia("(prefers-reduced-motion: reduce)").matches})');
  const media=(forced,reduced)=>api.send('Emulation.setEmulatedMedia',{features:[{name:'forced-colors',value:forced?'active':'none'},{name:'prefers-reduced-motion',value:reduced?'reduce':'no-preference'}]});
  const move=(point=[0,0])=>api.send('Input.dispatchMouseEvent',{type:'mouseMoved',button:'none',buttons:0,x:point[0],y:point[1]});
  const scroll=id=>api.evaluate('document.querySelector('+JSON.stringify(id)+').scrollIntoView({block:"center",inline:"center",behavior:"instant"})');
  const read=id=>api.evaluate('('+snapshot.toString()+')('+JSON.stringify(id)+')');
  const observe=(id,expected)=>api.poll('actual inverse Tactical Card '+id+' '+JSON.stringify(expected),async()=>{
    await api.settle();const s=await read(id);
    if(!s?.ref||s.transition||s.fonts!=='loaded'||Object.entries(expected).some(([k,v])=>s[k]!==v))return null;
    return s;
  },api.health);
  async function actualGlyph(id,s){
    assert.equal(s.dpr,1);assert.ok(s.fill?.[3]===255&&s.ink?.[3]===255,id+' opaque physical native glyph/backing');
    assert.deepEqual(s.ink,s.glyphInk,id+' actual inherited glyph');
    const shot=await api.send('Page.captureScreenshot',{format:'png',fromSurface:true,captureBeyondViewport:false});assert.ok(shot.data);
    assert.deepEqual(await read(id),s,id+' native paint or identity changed during screenshot');
    const rows=await api.evaluate('('+pictureRows.toString()+')('+[shot.data,s.viewport,s.text,s.box].map(x=>JSON.stringify(x)).join(',')+')');
    return assertTerminalTextPixels(rows,s.ink.slice(0,3),s.fill.slice(0,3),0,id);
  }
  const receipts=[];
  try {
    await media(false,false);
    for(const width of [1440,320]){
      await api.viewport(width);await move();
      const desktop=await api.evaluate('({hover:matchMedia("(hover: hover)").matches,pointer:matchMedia("(pointer: fine)").matches})');
      assert.deepEqual(desktop,{hover:true,pointer:true},width+'px installed responsive desktop hover/fine pointer capabilities');
      for(const [variant,fill,ink] of cases){
        const id=selector(variant);await scroll(id);
        // A previous scroll can put content underneath an unchanged mouse.
        await move();const rest=await observe(id,{variant,hover:false,forced:false,reduced:false});
        assert.equal(rest.hit,true,id+' native Card owns the actual pointer center');
        const pair=assertTacticalInversePair(rest,variant,fill,ink,id+' rest'),glyph=await actualGlyph(id,rest);
        await move(rest.point);const hover=await observe(id,{hover:true});
        assert.equal(hover.hit,true);assertTacticalInversePair(hover,variant,fill,ink,id+' actual hover');
        assert.deepEqual([hover.hostId,hover.glyphId,hover.box,hover.fill,hover.ink],[rest.hostId,rest.glyphId,rest.box,rest.fill,rest.ink],id+' inverse hover cannot fade the native pair or remount content');
        receipts.push({width,variant,pair,glyph,...(variant==='primary'?{hoverGlyph:await actualGlyph(id,hover)}:{})});
        await move();
      }
      const call=()=>api.evaluate('('+callerState.toString()+')()');
      const states=await api.poll('actual inverse Tactical caller native hosts/refs',async()=>{const s=await call();return s.rows.every(r=>r?.ref)&&s.rows[2].childRef?s:null;},api.health);
      const [classes,inline,slot]=states.rows;
      for(const row of states.rows){assert.equal(row.type,'inverse');assert.equal(row.count,1);assert.equal(row.markers,0);assert.ok(row.bounds[0]>=-.5&&row.bounds[1]<=width+.5);}
      assert.deepEqual([classes.tag,classes.ref,classes.role,classes.fill,classes.ink,classes.hover],['DIV','DIV','button','rgb(171, 205, 239)','rgb(18, 52, 86)',false]);
      assert.ok(classes.className.includes('hover:bg-[#fedcba]')&&classes.className.includes('text-lg'));
      await scroll(selector('classes'));const visible=(await call()).rows[0];await move(visible.point);
      try {
        await api.poll('caller inverse hover paint wins',async()=>{const s=(await call()).rows[0];return s.hover&&s.fill==='rgb(254, 220, 186)'&&s.ink===classes.ink?s:null;},api.health);
      } catch (error) {
        if(String(error?.message).startsWith('Timed out: caller inverse hover paint wins')) {
          try {
            const observed=await api.evaluate('('+callerHoverDiagnostic.toString()+')('+JSON.stringify(visible.point)+')');
            console.log('DIAGNOSTIC: original caller inverse hover failure '+JSON.stringify({width,beforeMove:visible,expected:{hover:true,fill:'rgb(254, 220, 186)',ink:classes.ink},observed}));
          } catch (diagnosticError) {
            console.log('DIAGNOSTIC: caller inverse hover snapshot unavailable '+String(diagnosticError));
          }
        }
        throw error;
      }
      await move();
      assert.deepEqual([inline.tag,inline.ref,inline.role,inline.fill,inline.ink],['DIV','DIV',null,'rgb(210, 220, 230)','rgb(12, 34, 56)']);
      assert.deepEqual([slot.tag,slot.ref,slot.childRef,slot.role,slot.fill,slot.ink,slot.border,slot.child],['SECTION','SECTION','SECTION',null,'rgb(119, 136, 153)','rgb(51, 68, 85)','3px','BUTTON']);
      assert.ok(slot.className.includes('text-[#253746]')&&slot.className.includes('font-bold'));
      assert.equal(states.formValue,'telemetry');assert.equal(states.submits,0);
      await api.click('#tactical-inverse-slot-action');
      const hit=await api.poll('actual trusted native inverse Slot child action and original form data',async()=>{const s=await call();return s.actions===states.actions+1&&s.trusted==='true'?s:null;},api.health);
      assert.equal(hit.submits,0);assert.equal(hit.formValue,'telemetry');assert.equal(hit.rows[2].tag,'SECTION');assert.equal(hit.rows[2].ref,'SECTION');assert.equal(hit.rows[2].childRef,'SECTION');
      await move();
    }
    // Browser system colors, not a guessed black/white palette. The user agent
    // owns the forced fill and native text; the actual raster is still tested.
    await media(true,true);const id=selector('primary');await scroll(id);await move();
    const forced=await observe(id,{forced:true,reduced:true,hover:false});
    assert.equal(forced.markers,0);assert.equal(forced.forcedAdjust,'auto');assert.equal(forced.role,'button');assert.equal(forced.ref,'DIV');
    const forcedGlyph=await actualGlyph(id,forced);receipts.push({width:320,forced:true,reduced:true,fill:forced.fill,ink:forced.ink,glyph:forcedGlyph});
    console.log('PASS: real installed Tactical inverse native opaque role glyphs and hover, caller colors/Slot refs/trusted form action, 1440/320 and actual forced/reduced paint '+JSON.stringify(receipts));
  } finally {
    await move();await media(prior.forced,prior.reduced);await api.viewport(prior.width);
    await api.evaluate('(()=>{const p='+JSON.stringify(prior)+';if(p.id)document.getElementById(p.id)?.focus({preventScroll:true});else document.activeElement?.blur();window.scrollTo({left:p.x,top:p.y,behavior:"instant"});delete window.__ariseInverseCardNodes;delete window.__ariseInverseCardIndex})()');
    await api.settle();
  }
}
