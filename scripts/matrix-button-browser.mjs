import assert from 'node:assert/strict';
import { assertActualNormalPaint, assertForcedFocus, relativePixelContrast } from './outline-pixel-contract.mjs';

const gallery='[data-showcase-family="matrix-grid"] button.arise-matrix-button-default';
const stock='#matrix-stock';
const effects='.arise-docs-showcase-controls button[aria-label="Effects"]';
const ring=[148,163,184], fill=[30,41,59], ink=[226,232,240];
function matrixButtonSnapshot(selector) {
  const host=document.querySelector(selector);
  if(!host)return null;
  const css=getComputedStyle(host),pseudo=getComputedStyle(host,'::before'),r=host.getBoundingClientRect();
  const canvas=document.createElement('canvas');canvas.width=canvas.height=1;const ctx=canvas.getContext('2d');
  const rgba=value=>{
    if(!CSS.supports('color',value))return null;
    ctx.clearRect(0,0,1,1);ctx.fillStyle=value;ctx.fillRect(0,0,1,1);
    return [...ctx.getImageData(0,0,1,1).data];
  };
  const swatch=document.createElement('span');
  swatch.style.cssText='position:absolute;visibility:hidden;forced-color-adjust:none;color:ButtonText;background-color:ButtonFace';
  document.body.append(swatch);const system=getComputedStyle(swatch);
  const systemColors=[rgba(system.color),rgba(system.backgroundColor)];swatch.remove();
  const point=[(r.left+r.right)/2,(r.top+r.bottom)/2];
  return {tag:host.tagName,type:host.getAttribute('type'),ref:host.dataset.matrixRef??null,childRef:host.dataset.matrixChildRef??null,
    href:host.getAttribute('href'),owned:host.hasAttribute('effects'),box:[r.left,r.top,r.right,r.bottom],point,
    hit:host.contains(document.elementFromPoint(...point)),width:document.documentElement.scrollWidth,viewport:[innerWidth,innerHeight],
    forced:matchMedia('(forced-colors: active)').matches,reduced:matchMedia('(prefers-reduced-motion: reduce)').matches,
    focused:host===document.activeElement&&host.matches(':focus-visible'),hover:host.matches(':hover'),disabled:host.disabled??false,
    fill:rgba(css.backgroundColor),ink:rgba(css.color),system:systemColors,
    border:['Top','Right','Bottom','Left'].map(k=>[css['border'+k+'Width'],css['border'+k+'Style'],rgba(css['border'+k+'Color'])]),
    radius:['TopLeft','TopRight','BottomRight','BottomLeft'].map(k=>css['border'+k+'Radius']),
    glyph:css.backgroundImage,gridSize:css.backgroundSize,clip:css.clipPath,
    lattice:host.classList.contains('arise-matrix-button-lattice'),
    sweep:host.classList.contains('arise-matrix-button-sweep'),
    pseudo:[pseudo.content,pseudo.backgroundImage,pseudo.pointerEvents,pseudo.animationName,pseudo.animationDuration,pseudo.animationIterationCount],
    animations:host.getAnimations({subtree:true}).map(a=>a.animationName??null).filter(Boolean),
    transitioning:host.getAnimations().some(a=>a.transitionProperty&&(a.pending||a.playState==='running')),
    nativeDecorations:host.querySelectorAll('div').length,dpr:devicePixelRatio};
}
const rgba=rgb=>[...rgb,255];

export function assertMatrixButtonPaint(s,{width,forced=false,reduced=false,enabled=false,focused=false,hover=false}) {
  const label='actual Matrix Button '+width+'px';
  assert.ok(s,label+' missing native control');
  assert.deepEqual([s.tag,s.type,s.owned,s.disabled,s.lattice,s.sweep,s.nativeDecorations,s.dpr],
    ['BUTTON','button',false,false,true,enabled,0,1],label+' native ownership and stock artwork');
  assert.deepEqual([s.forced,s.reduced,s.focused,s.hover],[forced,reduced,focused,hover],label+' actual native/media state');
  const [l,t,r,b]=s.box;
  assert.ok(l>=0&&r<=width&&t>=0&&b<=s.viewport[1]&&r-l>=16&&b-t>=16&&s.width<=width&&s.hit,
    label+' visible real native hit and no viewport overflow');
  assert.equal(s.viewport[0],width);
  assert.deepEqual(s.radius,['0px','0px','0px','0px'],label+' square silhouette');
  assert.equal(s.clip,'none',label+' no clipped native edges');
  assert.deepEqual(s.border,Array.from({length:4},()=>['1px','solid',forced?s.system[0]:rgba(ring)]),label+' four continuous stock edges');
  if(forced){
    assert.deepEqual([s.ink,s.fill],s.system,label+' browser native ButtonText/Face roles');
    assert.equal(s.glyph,'none',label+' forced colors suppress lattice');
  }else{
    assert.deepEqual([s.fill,s.ink],[rgba(fill),rgba(ink)],label+' original opaque palette');
    assert.ok(relativePixelContrast(ink,fill)>=4.5&&relativePixelContrast(ring,fill)>=3);
    assert.match(s.glyph,/linear-gradient.*linear-gradient/,label+' two-axis lattice');
    assert.ok(s.gridSize.split(',').every(size=>size.trim()==='10px 10px'),label+' original compact cell rhythm');
  }
  const moving=enabled&&hover&&!forced&&!reduced;
  if(moving){
    assert.deepEqual([s.pseudo[0],s.pseudo[2],s.pseudo[3],s.pseudo[4],s.pseudo[5]],['""','none','arise-matrix-button-sweep','0.5s','1'],
      label+' one short noninteractive sweep');
    assert.ok(s.pseudo[1].startsWith('linear-gradient'),label+' actual sweep paint');
  }else{
    assert.equal(s.pseudo[3],'none',label+' ineligible motion must not run/replay');
    assert.ok(!s.animations.includes('arise-matrix-button-sweep'),label+' no live sweep');
  }
}
const sample=(api,selector)=>api.evaluate('('+matrixButtonSnapshot.toString()+')('+JSON.stringify(selector)+')');
const move=(api,p=[0,0])=>api.send('Input.dispatchMouseEvent',{type:'mouseMoved',button:'none',buttons:0,x:p[0],y:p[1]});
const scroll=(api,selector)=>api.evaluate('document.querySelector('+JSON.stringify(selector)+').scrollIntoView({block:"center",inline:"nearest",behavior:"instant"})');
async function press(api,key,code,keyCode,character='') {
  const fields={key,code,windowsVirtualKeyCode:keyCode,nativeVirtualKeyCode:keyCode};
  await api.send('Input.dispatchKeyEvent',{type:'keyDown',...fields,...(character?{text:character,unmodifiedText:character}:{})});
  await api.send('Input.dispatchKeyEvent',{type:'keyUp',...fields});
}
async function focus(api,selector,before) {
  await api.evaluate('((selector,before)=>{const target=document.querySelector(selector);const list=[...document.querySelectorAll("button:not([disabled]),a[href],input:not([type=hidden]),select,[tabindex]")].filter(el=>el.tabIndex>=0&&el.getClientRects().length>0);const prior=before?document.querySelector(before):list[list.indexOf(target)-1];if(!prior)throw Error("missing preceding native Matrix focus target");prior.focus({preventScroll:true});if(document.activeElement!==prior)throw Error("cannot focus actual preceding native Matrix control");})('+[selector,before??null].map(x=>JSON.stringify(x)).join(',')+')');
  await press(api,'Tab','Tab',9);
  await api.poll('trusted Tab to Matrix control '+selector,async()=> (await sample(api,selector))?.focused,api.health??(()=>{}));
}
const mode=async(api,forced,reduced)=>{
  if(api.setMedia)await api.setMedia(forced,reduced);
  else{await api.send('Emulation.setEmulatedMedia',{features:[{name:'forced-colors',value:forced?'active':'none'},{name:'prefers-reduced-motion',value:reduced?'reduce':'no-preference'}]});await api.settle();}
};
const blur=async(api,selector)=>{await api.evaluate('document.querySelector('+JSON.stringify(selector)+').blur()');await api.settle();};
async function settled(api,selector,expected) {
  return api.poll('actual Matrix mounted stock state '+selector,async()=>{
    const s=await sample(api,selector);
    if(!s||s.transitioning||s.sweep!==expected.enabled||s.hover!==expected.hover||s.focused!==expected.focused||s.forced!==expected.forced||s.reduced!==expected.reduced)return null;
    return s;
  },api.health??(()=>{}));
}


async function gridPixels(png,viewport,box) {
  const bitmap=await createImageBitmap(new Blob([Uint8Array.from(atob(png),c=>c.charCodeAt(0))],{type:'image/png'}));
  try {
    if(bitmap.width!==viewport[0]||bitmap.height!==viewport[1])throw Error('Matrix lattice screenshot dimensions');
    const canvas=document.createElement('canvas');canvas.width=bitmap.width;canvas.height=bitmap.height;
    const ctx=canvas.getContext('2d');ctx.drawImage(bitmap,0,0);
    // Stock packed small has 12px horizontal padding: use only the
    // left padding and near-top clear backing, not the text/glyph pixels.
    const x=box[0]+1,y=box[1]+1;
    const read=(px,py)=>[...ctx.getImageData(Math.floor(px),Math.floor(py),1,1).data].slice(0,3);
    return {quiet:read(x+5,y+5),vertical:[-1,0,1].map(v=>read(x+10+v,y+5)),
      horizontal:[-1,0,1].map(v=>read(x+5,y+10+v))};
  } finally {bitmap.close();}
}
export function assertMatrixLatticePixels(rows) {
  assert.ok(rows?.quiet?.length===3&&rows.vertical?.length===3&&rows.horizontal?.length===3,'missing physical Matrix lattice samples');
  assert.ok(rows.quiet.every((v,i)=>Math.abs(v-fill[i])<=2),'Matrix quiet cell backing must equal actual stock surface');
  for(const axis of ['vertical','horizontal']){
    assert.ok(rows[axis].some(p=>p.length===3&&p[1]-rows.quiet[1]>=5&&p[1]-rows.quiet[1]<=17&&
      Math.abs(p[0]-rows.quiet[0])<=5&&Math.abs(p[2]-rows.quiet[2])<=4),
      'actual physical '+axis+' Matrix cell line missing '+JSON.stringify(rows));
  }
}
async function verifyPackedLatticePixels(api) {
  await api.viewport(1440);await move(api);await scroll(api,stock);await blur(api,stock);
  const rest={width:1440,forced:false,reduced:false,enabled:false,focused:false,hover:false};
  const state=await settled(api,stock,rest);assertMatrixButtonPaint(state,rest);
  assert.ok(state.box[2]-state.box[0]>30&&state.box[3]-state.box[1]>24,'packed padded Matrix lattice sample must fit');
  const {data}=await api.send('Page.captureScreenshot',{format:'png',fromSurface:true,captureBeyondViewport:false});
  assert.ok(data,'actual Matrix lattice screenshot');
  const rows=await api.evaluate('('+gridPixels.toString()+')('+[data,state.viewport,state.box].map(v=>JSON.stringify(v)).join(',')+')');
  assert.deepEqual(await sample(api,stock),state,'same native Matrix state through physical cell capture');
  assertMatrixLatticePixels(rows);
  return rows;
}

async function verifyWidths(api,selector,before) {
  const report=[];
  for(const width of [1440,320]){
    await mode(api,false,false);await api.viewport(width);await move(api);await scroll(api,selector);await blur(api,selector);
    const rest={width,forced:false,reduced:false,enabled:false,focused:false,hover:false};
    assertMatrixButtonPaint(await settled(api,selector,rest),rest);
    const border=await assertActualNormalPaint(api.send,api.evaluate,{selector,pseudo:'',paint:'border-color',scroll:false});
    await focus(api,selector,before);
    const focused={...rest,focused:true};
    assertMatrixButtonPaint(await settled(api,selector,focused),focused);
    const outline=await assertActualNormalPaint(api.send,api.evaluate,{selector,pseudo:'',paint:'outline-color',focused:true,scroll:false,minWidth:2});
    await mode(api,true,true);
    const forced={...focused,forced:true,reduced:true};
    assertMatrixButtonPaint(await settled(api,selector,forced),forced);
    await assertForcedFocus(api.evaluate,{selector});
    await mode(api,false,false);await blur(api,selector);
    report.push({width,border,outline});
  }
  return report;
}

// Runtime.evaluate requests returnByValue. Store the live native node on the
// page without attempting to serialize that DOM object across CDP.
export function rememberMatrixNativeButton(api,selector) {
  return api.evaluate('void(window.__ariseMatrixNativeButton=document.querySelector('+JSON.stringify(selector)+'))');
}
// A cleanup error must remain a real failure, but must not replace an earlier
// strict browser failure. Diagnostic faults must not change either verdict.
export async function withMatrixCleanup(run,cleanup,report) {
  let failed=false;
  const record=async(phase,error)=>{try{await report(phase,error);}catch{}};
  try{return await run();}
  catch(error){failed=true;await record('primary',error);throw error;}
  finally{
    try{await cleanup();}
    catch(error){await record('cleanup',error);if(!failed)throw error;}
  }
}
const matrixFailureDiagnostic=(api,owner,selector,stage)=>async(phase,error)=>{
  let page;
  try{
    page=await api.evaluate('({url:location.href,owner:!!document.querySelector('+JSON.stringify(owner)+'),selector:!!document.querySelector('+JSON.stringify(selector)+')})');
  }catch(probe){page={unavailable:String(probe).slice(0,300)};}
  console.error('Matrix browser witness '+JSON.stringify({phase,stage:stage(),error:String(error).slice(0,500),page}));
};

async function verifySweep(api,selector,toggle) {
  await api.viewport(1440);await toggle(true);await scroll(api,selector);await move(api);await blur(api,selector);
  const base={width:1440,enabled:true,focused:false,hover:false,forced:false,reduced:false};
  const before=await settled(api,selector,base);assertMatrixButtonPaint(before,base);
  await rememberMatrixNativeButton(api,selector);
  let stage='sweep hover';
  await withMatrixCleanup(async()=>{
    await move(api,before.point);
    const on={...base,hover:true};
    assertMatrixButtonPaint(await settled(api,selector,on),on);
    stage='sweep reduced motion';
    await mode(api,false,true);
    const reduced={...on,reduced:true};
    assertMatrixButtonPaint(await settled(api,selector,reduced),reduced);
    stage='sweep forced colors';
    await mode(api,true,true);
    const forced={...reduced,forced:true};
    assertMatrixButtonPaint(await settled(api,selector,forced),forced);
    stage='sweep same native host';
    assert.equal(await api.evaluate('window.__ariseMatrixNativeButton===document.querySelector('+JSON.stringify(selector)+')'),true,'same native Matrix host through media preferences');
  },async()=>{await mode(api,false,false);await move(api);await toggle(false);await api.evaluate('delete window.__ariseMatrixNativeButton');},
  matrixFailureDiagnostic(api,selector===stock?'#matrix-button-fixture':'[data-showcase-family="matrix-grid"]',selector,()=>stage));
}
function selectField(label,value) {
  const fields=[...document.querySelectorAll('.arise-docs-showcase-controls label')].filter(l=>l.textContent.trim()===label);
  const field=fields[0]?.control;
  if(fields.length!==1||!(field instanceof HTMLSelectElement))throw Error('missing actual Matrix Button '+label);
  if(value!==undefined&&field.value!==value){
    if(![...field.options].some(o=>o.value===value))throw Error('missing actual '+label+' '+value);
    field.value=value;field.dispatchEvent(new Event('change',{bubbles:true}));
  }
  return field.value;
}
const effectToggle=(api,selector)=>async active=>{
  const read=()=>api.evaluate('document.querySelector('+JSON.stringify(selector)+').getAttribute("aria-pressed")');
  if(await read()!==String(active))await api.click(selector);
  await api.poll('actual Matrix Effects '+active,async()=>await read()===String(active),api.health??(()=>{}));
};
export async function assertGalleryMatrixButton(api) {
  const choose=(l,v)=>api.evaluate('('+selectField.toString()+')('+JSON.stringify(l)+(v===undefined?'':','+JSON.stringify(v))+')');
  const prev=[await choose('Type'),await choose('Variant'),await api.evaluate('document.querySelector('+JSON.stringify(effects)+').getAttribute("aria-pressed")')];
  const toggle=effectToggle(api,effects);
  try{
    await choose('Type','default');await choose('Variant','default');await toggle(false);
    await api.poll('actual Matrix stock native gallery button',async()=>!!await sample(api,gallery));
    const report=await verifyWidths(api,gallery);
    await verifySweep(api,gallery,toggle);
    console.log('PASS: actual Matrix Grid Button gallery square perimeter, keyboard focus, two-axis lattice and bounded sweep 1440/320 forced/reduced '+JSON.stringify(report));
  }finally{await mode(api,false,false);await api.viewport(1440);await move(api);await choose('Type',prev[0]);await choose('Variant',prev[1]);await toggle(prev[2]==='true');}
}
export async function assertPackedMatrixButton(api) {
  const old=await api.evaluate('({w:innerWidth,x:scrollX,y:scrollY})');
  const toggle=effectToggle(api,'#matrix-effects');
  const read=id=>api.evaluate('JSON.parse(document.getElementById('+JSON.stringify(id)+').textContent)');
  let stage='packed effects off';
  await withMatrixCleanup(async()=>{
    await toggle(false);
    stage='packed physical lattice';
    const lattice=await verifyPackedLatticePixels(api);
    stage='packed native widths and focus';
    const report=await verifyWidths(api,stock,'#matrix-before');
    stage='packed sweep';
    await verifySweep(api,stock,toggle);
    stage='packed narrow native focus';
    await api.viewport(320);await move(api);await scroll(api,stock);
    await focus(api,stock,'#matrix-before');
    stage='packed trusted Enter';
    await press(api,'Enter','Enter',13,'\r');
    stage='packed trusted Space';
    await press(api,' ','Space',32,' ');
    stage='packed trusted action receipt';
    await api.poll('native Matrix trusted actions',async()=> (await read('matrix-activations')).length===2,api.health);
    assert.deepEqual(await read('matrix-activations'),[true,true]);
    assert.deepEqual(await read('matrix-submits'),[],'ordinary Matrix native action must not submit');
    assert.equal((await sample(api,stock)).ref,'BUTTON','stock native ref');
    stage='packed native Slot focus';
    await press(api,'Tab','Tab',9);
    const slot=await api.poll('actual native Matrix form Slot focused',async()=>{const s=await sample(api,'#matrix-slot-submit');return s?.focused?s:null;},api.health);
    assert.deepEqual([slot.tag,slot.type,slot.ref,slot.childRef,slot.lattice,slot.sweep,slot.nativeDecorations],['BUTTON','submit','BUTTON','BUTTON',false,false,0]);
    stage='packed native Slot Enter';
    await press(api,'Enter','Enter',13,'\r');
    stage='packed native Slot submit receipt';
    await api.poll('native Matrix form submit',async()=> (await read('matrix-submits')).length===1,api.health);
    assert.deepEqual(await read('matrix-submits'),['ready:true']);
    stage='packed caller Slot/paint';
    const link=await sample(api,'#matrix-slot-link');
    assert.deepEqual([link.tag,link.type,link.href,link.ref,link.lattice,link.sweep,link.fill,link.ink],
      ['A',null,'#matrix-button-fixture','A',false,false,[221,238,255,255],[17,34,51,255]]);
    const caller=await sample(api,'#matrix-caller');
    assert.deepEqual([caller.lattice,caller.sweep,caller.fill,caller.ink,caller.border[0]],
      [false,false,[220,229,238,255],[18,52,86,255],['1px','solid',[52,86,120,255]]]);
    assert.equal(caller.pseudo[0],'""','caller pseudo is retained');
    const disabled=await sample(api,'#matrix-disabled');
    assert.ok(disabled.disabled&&disabled.lattice&&!disabled.sweep);
    console.log('PASS: actual installed Matrix Grid Button square perimeter, keyboard focus, caller Slot/form/refs/paint and bounded sweep 1440/320 forced/reduced '+JSON.stringify({lattice,report}));
  },async()=>{await mode(api,false,false);await toggle(false);await api.viewport(old.w);await api.evaluate('window.scrollTo({left:'+old.x+',top:'+old.y+',behavior:"instant"})');await api.settle();},
  matrixFailureDiagnostic(api,'#matrix-button-fixture',stock,()=>stage));
}
