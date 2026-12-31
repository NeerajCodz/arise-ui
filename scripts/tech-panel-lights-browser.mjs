import assert from 'node:assert/strict';
import { relativePixelContrast } from './outline-pixel-contract.mjs';

const identityKey='__ariseTechLightsCallerNodes';
const rowMarker='[data-tech-panel-power-row]';
const rgb=rgba=>rgba.slice(0,3);
const opaque=rgba=>Array.isArray(rgba)&&rgba.length===4&&rgba[3]===255;
const delta=(a,b)=>Math.max(...a.map((v,i)=>Math.abs(v-b[i])));
const contains=(outer,inner)=>inner[0]>=outer[0]-.5&&inner[1]>=outer[1]-.5&&inner[2]<=outer[2]+.5&&inner[3]<=outer[3]+.5;
const near=(actual,expected)=>Math.abs(actual-expected)<=.05;

function geometry(selector){
  const host=document.querySelector(selector);
  if(!host)return null;
  const row=host.querySelector(':scope > [data-tech-panel-power-row]');
  if(!row)return null;
  const inner=row.querySelector(':scope > [aria-hidden="true"]');
  if(!inner)return null;
  const rect=el=>{const b=el.getBoundingClientRect();return [b.left,b.top,b.right,b.bottom];};
  const canvas=document.createElement('canvas');canvas.width=canvas.height=1;
  const ctx=canvas.getContext('2d');
  const rgba=color=>{
    if(!color||!CSS.supports('color',color))return null;
    ctx.clearRect(0,0,1,1);ctx.fillStyle=color;ctx.fillRect(0,0,1,1);
    return [...ctx.getImageData(0,0,1,1).data];
  };
  const h=getComputedStyle(host),r=getComputedStyle(row),i=getComputedStyle(inner);
  const dots=[...inner.children].map((el,index)=>{
    const s=getComputedStyle(el),box=rect(el),center=[Math.floor((box[0]+box[2])/2),Math.floor((box[1]+box[3])/2)];
    const hit=document.elementFromPoint(center[0]+.5,center[1]+.5);
    return {tag:el.tagName,box,center,ink:rgba(s.backgroundColor),roleInk:rgba(h.getPropertyValue('--tp-power-'+(index+1)).trim()),
      radius:s.borderTopLeftRadius,pointer:s.pointerEvents,opacity:s.opacity,visibility:s.visibility,
      adjust:s.forcedColorAdjust,static:el.getAnimations().every(a=>a.playState!=='running'&&!a.pending),
      hitWithinHost:!!hit&&host.contains(hit),hitDecoration:!!hit&&row.contains(hit)};
  });
  const active=host.getAnimations({subtree:true}).some(a=>(a.pending||a.playState==='running')&&Number.isFinite(a.effect?.getComputedTiming().endTime));
  const content=[...host.children].filter(el=>el!==row).map(el=>({id:el.id,tag:el.tagName,box:rect(el)}));
  return {tag:host.tagName,type:host.dataset.type,host:rect(host),background:rgba(h.backgroundColor),inset:rgba(h.getPropertyValue('--tp-inset').trim()),
    shadow:h.boxShadow,border:['Top','Right','Bottom','Left'].map(side=>[h['border'+side+'Width'],h['border'+side+'Style']]),
    row:rect(row),rowCount:host.querySelectorAll(':scope > [data-tech-panel-power-row]').length,display:r.display,position:r.position,pointer:r.pointerEvents,
    first:host.firstElementChild===row,innerChildren:inner.children.length,decorativeChildren:row.children.length,
    aria:inner.getAttribute('aria-hidden'),innerPointer:i.pointerEvents,dots,content,active,forced:matchMedia('(forced-colors: active)').matches,
    reduced:matchMedia('(prefers-reduced-motion: reduce)').matches,viewport:[innerWidth,innerHeight],dpr:devicePixelRatio};
}

function assertGeometry(s,label,forced,reduced){
  assert.ok(s,label+' actual Tech Card row');
  assert.deepEqual([s.tag,s.type,s.rowCount,s.display,s.position,s.pointer,s.innerPointer,s.first,s.aria,s.decorativeChildren,s.innerChildren],
    ['DIV','solid',1,'flex','static','none','none',true,'true',1,3],label+' native in-flow decoration');
  assert.deepEqual([s.forced,s.reduced,s.dpr],[forced,reduced,1],label+' actual display preferences');
  assert.ok(s.border.every(e=>e[0]==='1px'&&e[1]==='solid'),label+' original native Tech solid edge');
  assert.ok(contains(s.host,s.row),label+' native row remains inside Card');
  assert.ok(s.content.length>0&&s.content.every(c=>c.box[1]>=s.row[3]-.5),label+' status row must reserve vertical space, never overlay caller content');
  if(!forced){
    assert.ok(s.shadow.includes('inset')&&s.shadow.includes('2px'),label+' original solid recessed tray');
    assert.deepEqual(s.background,s.inset,label+' original actual opaque solid background');
  }
  assert.ok(opaque(s.background),label+' known opaque ordinary or system backing');
  assert.equal(s.dots.length,3);
  for(const d of s.dots){
    assert.equal(d.tag,'SPAN',label);
    assert.ok(near(d.box[2]-d.box[0],4)&&near(d.box[3]-d.box[1],4),label+' documented 4px dot '+JSON.stringify(d));
    assert.ok(Number.parseFloat(d.radius)>=2&&contains(s.row,d.box),label+' whole round dot inside native row');
    assert.deepEqual([d.pointer,d.opacity,d.visibility,d.static,d.hitWithinHost,d.hitDecoration],['none','1','visible',true,true,false],label+' pointerless static paint');
    assert.ok(opaque(d.ink),label+' actual opaque ink');
    if(!forced)assert.deepEqual(d.ink,d.roleInk,label+' source power token');
    else assert.equal(d.adjust,'none',label+' decorative forced system ink opt-out');
  }
  assert.ok(s.dots.slice(1).every((d,index)=>d.box[0]>s.dots[index].box[2]),label+' distinct visible dot spacing');
  if(!forced)assert.equal(new Set(s.dots.map(d=>JSON.stringify(d.ink))).size,3,label+' distinct actual source powers');
}

async function physicalPixelSamples(png,viewport,points){
  const image=await createImageBitmap(new Blob([Uint8Array.from(atob(png),c=>c.charCodeAt(0))],{type:'image/png'}));
  try{
    if(image.width!==viewport[0]||image.height!==viewport[1])throw Error('Tech lights screenshot viewport mismatch');
    const canvas=document.createElement('canvas');canvas.width=image.width;canvas.height=image.height;
    const c=canvas.getContext('2d');c.drawImage(image,0,0);
    return points.map(([x,y])=>[...c.getImageData(x,y,1,1).data]);
  }finally{image.close();}
}

export function assertTechPanelDotPixels(dots,quiet,expected,backing,label){
  assert.equal(dots.length,3,label+' three physical samples');
  assert.equal(expected.length,3,label+' three computed source inks');
  assert.ok(opaque(quiet)&&opaque(backing)&&delta(quiet,backing)<=2,label+' actual quiet native tray backing');
  const contrast=dots.map((paint,i)=>{
    assert.ok(opaque(paint)&&opaque(expected[i])&&delta(paint,expected[i])<=2,label+' physical center does not match computed dot '+i+' '+JSON.stringify({paint,expected:expected[i]}));
    const ratio=relativePixelContrast(rgb(paint),rgb(quiet));assert.ok(ratio>=3,label+' visible 4px dot contrast '+i+' '+ratio);
    return ratio;
  });
  return {contrast,min:Math.min(...contrast),quiet,dots};
}
async function actualSystemInk(api){
  return api.evaluate(`(() => {const el=document.createElement('span');el.hidden=true;el.style.forcedColorAdjust='none';el.style.backgroundColor='CanvasText';document.body.append(el);
    try{const c=document.createElement('canvas');c.width=c.height=1;const ctx=c.getContext('2d');ctx.fillStyle=getComputedStyle(el).backgroundColor;ctx.fillRect(0,0,1,1);return [...ctx.getImageData(0,0,1,1).data];}finally{el.remove();}})()`);
}
async function measure(api,selector,label,forced=false,reduced=false){
  const read=()=>api.evaluate('('+geometry.toString()+')('+JSON.stringify(selector)+')');
  await api.evaluate('document.querySelector('+JSON.stringify(selector)+').scrollIntoView({block:"center",inline:"center",behavior:"instant"})');
  const s=await api.poll(label+' actual native light geometry',async()=>{await api.settle();const state=await read();return state&&!state.active&&state.forced===forced&&state.reduced===reduced?state:null;},api.health??(()=>{}));
  assertGeometry(s,label,forced,reduced);
  if(forced){
    const ink=await actualSystemInk(api);
    for(const d of s.dots)assert.deepEqual(d.ink,ink,label+' real CanvasText decoration');
  }
  const quiet=[Math.floor(s.dots[0].box[0])-2,s.dots[0].center[1]];
  const points=[...s.dots.map(d=>d.center),quiet];
  assert.ok(points.every(([x,y])=>x>=0&&y>=0&&x<s.viewport[0]&&y<s.viewport[1]&&contains(s.row,[x,y,x+1,y+1])),label+' physical probes in viewport and native row');
  const {data}=await api.send('Page.captureScreenshot',{format:'png',fromSurface:true,captureBeyondViewport:false});
  assert.ok(data,label+' actual Chrome screenshot');
  const after=await read();assert.deepEqual(after,s,label+' stable native screenshot context');
  const samples=await api.evaluate('('+physicalPixelSamples.toString()+')('+[data,s.viewport,points].map(a=>JSON.stringify(a)).join(',')+')');
  return {width:s.viewport[0],forced,reduced,boxes:s.dots.map(d=>d.box),...assertTechPanelDotPixels(samples.slice(0,3),samples[3],s.dots.map(d=>d.ink),s.background,label)};
}

function callerSnapshot(){
  const ids=['consumer-tech-lights','tech-lights-input','tech-lights-action'];
  const [host,input,action]=ids.map(id=>document.getElementById(id)),toggle=document.getElementById('tech-lights-toggle'),report=document.getElementById('tech-lights-refs');
  const raw=document.getElementById('consumer-tech-lights-raw');
  if(!host||!input||!action||!toggle||!report?.textContent||!raw)return null;
  const original=window.__ariseTechLightsCallerNodes;
  return {show:toggle.getAttribute('aria-pressed'),tag:host.tagName,rows:host.querySelectorAll(':scope > [data-tech-panel-power-row]').length,
    children:[...host.children].filter(el=>!el.matches('[data-tech-panel-power-row]')).map(el=>el.id),
    raw:{tag:raw.tagName,body:raw.querySelector(':scope > [data-tech-raw-native="yes"]')?.textContent,rows:raw.querySelectorAll('[data-tech-panel-power-row]').length,children:raw.children.length},
    value:input.value,count:action.textContent,focused:document.activeElement===input,life:JSON.parse(report.textContent),
    same:original?original.map((node,i)=>node===[host,input,action][i]):null,connected:original?original.map(node=>node.isConnected):null,
    trusted:[toggle.dataset.techTrustedDown??null,toggle.dataset.techTrustedClick??null]};
}

export async function assertPackedTechPanelLights(api){
  const selector='#consumer-tech-lights',ids=['consumer-tech-lights','tech-lights-input','tech-lights-action'];
  const read=()=>api.evaluate('('+callerSnapshot.toString()+')()');
  const previous=await api.evaluate('({width:innerWidth,x:scrollX,y:scrollY,forced:matchMedia("(forced-colors: active)").matches,reduced:matchMedia("(prefers-reduced-motion: reduce)").matches})');
  const mode=async(forced,reduced)=>{
    await api.send('Emulation.setEmulatedMedia',{features:[{name:'forced-colors',value:forced?'active':'none'},{name:'prefers-reduced-motion',value:reduced?'reduce':'no-preference'}]});
    await api.settle();
  };
  const reports=[];
  try{
    await api.viewport(1440);await mode(false,false);
    const initial=await api.poll('actual Tech caller refs and raw HTML',async()=>{const s=await read();return s?.life.refs.every((x,i)=>x===ids[i])?s:null;},api.health);
    assert.deepEqual([initial.show,initial.tag,initial.rows,initial.children,initial.value,initial.count],['false','DIV',0,ids.slice(1),'initial','Count 0']);
    assert.deepEqual(initial.raw,{tag:'DIV',body:'Raw native body',rows:0,children:1},'actual mounted raw HTML with explicit lights must remain native');
    assert.ok(initial.life.attach.every((n,i)=>n-initial.life.cleanup[i]===1),'one active native ref per real caller');
    await api.evaluate('(() => {if(window.'+identityKey+')throw Error("Tech caller marker exists");window.'+identityKey+'='+JSON.stringify(ids)+'.map(id=>document.getElementById(id));})()');
    const edit=async(text)=>{await api.click('#tech-lights-input');await api.key('End','End',35);await api.send('Input.insertText',{text});};
    const check=async(show,value,count)=>{
      const s=await api.poll('actual Tech caller state '+show,async()=>{const q=await read();return q?.show===String(show)&&q.rows===(show?1:0)?q:null;},api.health);
      assert.deepEqual([s.tag,s.children,s.same,s.connected,s.life,s.raw],['DIV',ids.slice(1),[true,true,true],[true,true,true],initial.life,initial.raw],'same native host/children/refs and raw caller');
      assert.equal(s.value,value,'caller text survives lights toggle');assert.equal(s.count,'Count '+count,'stateful caller action survives lights toggle');
      assert.equal(s.focused,true,'native caller input retains focus through trusted toggle');assert.deepEqual(s.trusted,['true','true']);
    };
    await api.click('#tech-lights-action');await edit('-edited');
    await api.poll('actual Tech caller edits',async()=>{const s=await read();return s?.value==='initial-edited'&&s.count==='Count 1'&&s.focused?s:null;},api.health);
    await api.click('#tech-lights-toggle');await check(true,'initial-edited',1);
    reports.push(await measure(api,selector,'packed Tech 1440 normal'));
    await api.viewport(320);reports.push(await measure(api,selector,'packed Tech 320 normal'));
    await mode(true,true);reports.push(await measure(api,selector,'packed Tech 320 forced/reduced',true,true));
    await mode(false,false);
    await api.click('#tech-lights-action');await edit('-narrow');
    await api.click('#tech-lights-toggle');await check(false,'initial-edited-narrow',2);
    console.log('PASS: actual packed Tech Panel opt-in native in-flow 4px lights, physical source/system pixels, no content overlap, trusted caller state/refs/focus and raw HTML '+JSON.stringify(reports));
  }finally{
    await api.evaluate('delete window.'+identityKey);await mode(previous.forced,previous.reduced);await api.viewport(previous.width);
    await api.evaluate('window.scrollTo({left:'+previous.x+',top:'+previous.y+',behavior:"instant"})');
  }
}

export async function assertGalleryTechPanelLights(api){
  const {evaluate,click,poll,viewport,setMedia,typeField,variantField,effectsButton}=api;
  const selector='[data-showcase-family="tech-panel"] [data-type][data-size]';
  const control=()=>evaluate('(() => {const card=document.querySelector('+JSON.stringify(selector)+'),button=document.querySelector('+JSON.stringify(effectsButton)+');return card&&button?{type:card.dataset.type,variant:card.dataset.variant,pressed:button.getAttribute("aria-pressed"),rows:card.querySelectorAll(":scope > [data-tech-panel-power-row]").length,width:innerWidth,x:scrollX,y:scrollY,forced:matchMedia("(forced-colors: active)").matches,reduced:matchMedia("(prefers-reduced-motion: reduce)").matches}:null;})()');
  const initial=await control();assert.ok(initial,'actual Tech Card gallery');
  const select=async(field,value)=>evaluate('(() => {const el=document.querySelector('+JSON.stringify(field)+'),value='+JSON.stringify(value)+';if(!el||![...el.options].some(o=>o.value===value))throw Error("missing Tech Card gallery control");if(el.value!==value){el.value=value;el.dispatchEvent(new Event("change",{bubbles:true}));}})()');
  const choose=async(type,variant)=>{
    await select(typeField,type);await select(variantField,variant);
    return poll('actual Tech gallery '+type+'/'+variant,async()=>{const s=await control();return s?.type===type&&s.variant===variant&&s.rows===(type==='solid'?1:0)?s:null;});
  };
  const effects=async(value)=>{
    if((await control()).pressed!==value)await click(effectsButton);
    await poll('actual Tech gallery effects '+value,async()=>(await control())?.pressed===value);
  };
  const reports=[];
  try{
    await viewport(1440);await setMedia(false,false);await effects('false');
    await choose('outline','default');await choose('default','default');
    await evaluate('(() => {const host=document.querySelector('+JSON.stringify(selector)+');window.__ariseTechGalleryLights=[host,host.querySelector("h3")];})()');
    await choose('solid','default');
    assert.equal(await evaluate('(() => {const h=document.querySelector('+JSON.stringify(selector)+');return h===window.__ariseTechGalleryLights[0]&&h.querySelector("h3")===window.__ariseTechGalleryLights[1];})()'),true,'actual Tech visual type retains native host and heading');
    reports.push(await measure(api,selector,'gallery Tech solid 1440 normal'));
    const heading=selector+' h3';
    await evaluate('(() => {const el=document.querySelector('+JSON.stringify(heading)+');el.addEventListener("click",e=>{if(e.isTrusted&&el.contains(e.target))el.setAttribute("data-tech-gallery-hit","");},{once:true});})()');
    await click(heading);
    assert.equal(await evaluate('document.querySelector('+JSON.stringify(heading)+').hasAttribute("data-tech-gallery-hit")'),true,'real Tech Card heading remains hittable');
    await evaluate('document.querySelector('+JSON.stringify(heading)+').removeAttribute("data-tech-gallery-hit")');
    await viewport(320);reports.push(await measure(api,selector,'gallery Tech solid 320 normal'));
    await setMedia(true,true);reports.push(await measure(api,selector,'gallery Tech solid 320 forced/reduced',true,true));
    await setMedia(false,false);await choose('outline','default');
    assert.equal(await evaluate('(() => {const h=document.querySelector('+JSON.stringify(selector)+');return h===window.__ariseTechGalleryLights[0]&&h.querySelector("h3")===window.__ariseTechGalleryLights[1];})()'),true,'removing Tech row preserves actual gallery content');
    console.log('PASS: actual Tech Panel gallery solid-only native mechanical light row, 4px physical source/system ink, no overlap and trusted content hit '+JSON.stringify(reports));
  }finally{
    await setMedia(initial.forced,initial.reduced);await viewport(initial.width);await choose(initial.type,initial.variant);await effects(initial.pressed);
    await evaluate('delete window.__ariseTechGalleryLights;window.scrollTo({left:'+initial.x+',top:'+initial.y+',behavior:"instant"})');
  }
}
