import assert from 'node:assert/strict';
import { relativePixelContrast, assertForcedFocus } from './outline-pixel-contract.mjs';

// No text color substitution. Samples compare actual glyph pixels to the
// same-row local backing, and allow only physically possible shared-alpha
// antialiasing of the measured computed ink under at most the real CRT stripes.
const near=(a,b,tolerance=2)=>a.length===3&&b.length===3&&a.every((v,i)=>Math.abs(v-b[i])<=tolerance);
const attenuate=(rgb,n)=>rgb.map(v=>v*.8**n);
export function assertTerminalTextPixels(rows,ink,backing,stripes,label) {
  assert.ok(Array.isArray(rows)&&rows.length>0,label+': no native screenshot rows');
  let count=0,min=Infinity,max=0,stripeCount=0;
  for(const row of rows) {
    if(!near(row.left,row.right)) continue;
    for(const pixel of row.pixels) {
      const bg=row.left;
      for(let n=0;n<=stripes;n++) {
        if(backing&&!near(bg,attenuate(backing,n),1.1))continue;
        const target=attenuate(ink,n),vector=target.map((v,i)=>v-bg[i]);
        const scale=vector.reduce((sum,v)=>sum+v*v,0);
        if(scale===0)continue;
        const alpha=vector.reduce((sum,v,i)=>sum+v*(pixel[i]-bg[i]),0)/scale;
        if(alpha<.8||alpha>1.02||!near(pixel,bg.map((v,i)=>v+alpha*vector[i]),2.2))continue;
        const ratio=relativePixelContrast(pixel,bg);
        if(ratio<4.5)continue;
        count++;min=Math.min(min,ratio);max=Math.max(max,ratio);
        if(n>0&&backing&&!near(bg,backing,1.1))stripeCount++;
        break;
      }
    }
  }
  assert.ok(count>=3,label+': no repeated native glyph paint at 4.5:1; '+JSON.stringify({ink,backing,stripes,count,max}));
  if(stripes&&backing) assert.ok(stripeCount>0,label+': no qualifying actual scanline glyph/backing pair');
  return {count,min,max,stripeCount};
}

function terminalSnapshot(selector,backingSelector) {
  const host=document.querySelector(selector),backing=backingSelector?document.querySelector(backingSelector):null;
  if(!(host instanceof HTMLButtonElement))return null;
  const style=getComputedStyle(host),list=host.closest('[role=tablist]'),rect=host.getBoundingClientRect();
  const range=document.createRange();range.selectNodeContents(host);const text=range.getBoundingClientRect();
  const canvas=document.createElement('canvas');canvas.width=canvas.height=1;const ctx=canvas.getContext('2d');
  const rgba=color=>{ctx.clearRect(0,0,1,1);ctx.fillStyle='#010203';ctx.fillStyle=color;ctx.fillRect(0,0,1,1);return Array.from(ctx.getImageData(0,0,1,1).data)};
  const overlays=[host,...(list?[list]:[])].map(node=>{
    const s=getComputedStyle(node,'::after');return {image:s.backgroundImage,opacity:Number(s.opacity),content:s.content};
  });
  const animations=new Set(host.getAnimations());
  for(let node=host.parentElement;node;node=node.parentElement) for(const a of node.getAnimations())animations.add(a);
  const transitioning=[...animations].some(a=>(a.pending||a.playState==='running')&&Number.isFinite(a.effect?.getComputedTiming().endTime));
  return {tag:host.tagName,type:host.type,role:host.getAttribute('role'),selected:host.getAttribute('aria-selected'),
    disabled:host.disabled,hover:host.matches(':hover'),focus:document.activeElement===host,focusVisible:host.matches(':focus-visible'),
    visible:rect.width>0&&rect.height>0&&style.visibility==='visible',color:rgba(style.color),fill:rgba(style.backgroundColor),
    backing:backing?rgba(getComputedStyle(backing).backgroundColor):null,
    mutedToken:rgba(style.getPropertyValue('--tm-phosphor-muted-foreground').trim()),
    primaryToken:rgba(style.getPropertyValue('--tm-phosphor').trim()),bgToken:rgba(style.getPropertyValue('--tm-bg').trim()),
    dimToken:rgba(style.getPropertyValue('--tm-phosphor-dim').trim()),
    overlays,opacity:Number(style.opacity),filter:style.filter,transitioning,fonts:document.fonts.status,
    forced:matchMedia('(forced-colors: active)').matches,dpr:devicePixelRatio,viewport:[innerWidth,innerHeight],
    box:[rect.left,rect.top,rect.right,rect.bottom],textBox:[text.left,text.top,text.right,text.bottom]};
}
async function sampleScreenshot(png,viewport,textBox,box) {
  const bitmap=await createImageBitmap(new Blob([Uint8Array.from(atob(png),c=>c.charCodeAt(0))],{type:'image/png'}));
  try {
    if(bitmap.width!==viewport[0]||bitmap.height!==viewport[1])throw Error('Terminal screenshot viewport mismatch');
    const canvas=document.createElement('canvas');canvas.width=bitmap.width;canvas.height=bitmap.height;
    const ctx=canvas.getContext('2d');ctx.drawImage(bitmap,0,0);
    const [l,t,r,b]=textBox,x0=Math.ceil(l),x1=Math.floor(r),y0=Math.ceil(t),y1=Math.floor(b);
    const left=x0-4,right=x1+4;
    if(left<=box[0]+1||right>=box[2]-1||y0<=box[1]||y1>=box[3]||x0<1||y0<1||right>=bitmap.width||y1>=bitmap.height)
      throw Error('Terminal text/backing sample is clipped '+JSON.stringify({box,textBox,viewport}));
    return Array.from({length:y1-y0},(_,i)=>{
      const y=y0+i,data=ctx.getImageData(left,y,right-left+1,1).data;
      const px=x=>Array.from(data.slice((x-left)*4,(x-left)*4+3));
      return {left:px(left),right:px(right),pixels:Array.from({length:x1-x0},(_,j)=>px(x0+j))};
    });
  } finally {bitmap.close();}
}
function assertNormal(s,kind,stripes,backed,label) {
  assert.ok(s&&s.visible&&!s.disabled&&!s.hover&&!s.forced,label+': missing ordinary enabled native host '+JSON.stringify(s));
  assert.equal(s.type,'button',label);assert.equal(s.opacity,1,label);assert.equal(s.filter,'none',label);
  assert.equal(s.role,kind==='inactive'?'tab':null,label);
  if(kind==='inactive')assert.equal(s.selected,'false',label);
  assert.deepEqual(s.color,s.mutedToken,label+': computed muted ink');
  assert.equal(s.color[3],255,label+': nonopaque ink');
  assert.notDeepEqual(s.color,s.dimToken,label+': decorative dim role used as text');
  assert.deepEqual(s.fill,[0,0,0,0],label+': expected transparent button over actual backing');
  if(backed)assert.deepEqual(s.backing,s.bgToken,label+': actual backing disagrees with provider token');
  const layers=s.overlays.filter(o=>o.image!=='none'&&o.content!=='none'&&o.content!=='normal');
  assert.equal(layers.length,stripes,label+': real CRT layer count');
  for(const layer of layers){
    assert.match(layer.image,/^repeating-linear-gradient\(/,label);
    assert.match(layer.image,/rgba\(0, 0, 0, 0\.2\) 2px, rgba\(0, 0, 0, 0\.2\) 4px\)/,label);
    assert.equal(layer.opacity,1,label);
  }
  if(backed)for(let n=0;n<=stripes;n++) {
    assert.ok(relativePixelContrast(attenuate(s.color.slice(0,3),n).map(Math.round),attenuate(s.backing.slice(0,3),n).map(Math.round))>=4.5,label+': known CRT contrast n='+n);
  }
}
async function observeTerminal({evaluate,send,poll,settle,health=()=>{}},selector,backingSelector,kind,stripes) {
  await send('Input.dispatchMouseEvent',{type:'mouseMoved',x:0,y:0,button:'none',buttons:0});
  await poll('actual Terminal '+selector,()=>evaluate('Boolean(document.querySelector('+JSON.stringify(selector)+'))'),health);
  await evaluate('document.querySelector('+JSON.stringify(selector)+').scrollIntoView({block:"center",inline:"center",behavior:"instant"})');
  const snapshot=()=>evaluate('('+terminalSnapshot.toString()+')('+JSON.stringify(selector)+','+JSON.stringify(backingSelector)+')');
  const s=await poll('settled Terminal native paint '+selector,async()=>{
    await settle();
    const a=await snapshot();if(!a||a.transitioning||a.fonts!=='loaded')return null;
    await settle();const b=await snapshot();return JSON.stringify(a)===JSON.stringify(b)?b:null;
  },health);
  assertNormal(s,kind,stripes,Boolean(backingSelector),selector);
  assert.equal(s.dpr,1,selector);
  const {data}=await send('Page.captureScreenshot',{format:'png',fromSurface:true,captureBeyondViewport:false});
  assert.ok(data,selector+' no screenshot');
  const after=await snapshot();
  assert.deepEqual(after,s,selector+' native paint/geometry moved during screenshot');
  const rows=await evaluate('('+sampleScreenshot.toString()+')('+[data,s.viewport,s.textBox,s.box].map(arg=>JSON.stringify(arg)).join(',')+')');
  return assertTerminalTextPixels(rows,s.color.slice(0,3),s.backing?.slice(0,3)??null,stripes,selector);
}

export async function assertPackedTerminalMutedForeground(api) {
  const {evaluate,send,poll,settle,click,key,health,viewport}=api;
  const previous=await evaluate('({x:scrollX,y:scrollY,width:innerWidth,id:document.activeElement?.id??""})');
  try {
    await viewport(320);
    const measured=[];
    for(const mode of ['on','off']) {
      const base='#terminal-'+mode;
      measured.push(await observeTerminal(api,base+'-ghost',base+'-surface','ghost',mode==='on'?1:0));
      measured.push(await observeTerminal(api,base+'-b',base+'-list','inactive',mode==='on'?2:0));
      const native=await evaluate('(()=>{const base='+JSON.stringify(base)+';const a=document.querySelector(base+"-a"),b=document.querySelector(base+"-b"),d=document.querySelector(base+"-disabled"),list=document.querySelector(base+"-list");const rect=list.getBoundingClientRect(),s=getComputedStyle(a);return {roles:[list.getAttribute("role"),a.getAttribute("role"),b.getAttribute("role"),d.getAttribute("role")],types:[a.type,b.type,d.type],selected:[a.getAttribute("aria-selected"),b.getAttribute("aria-selected")],disabled:d.disabled,ink:s.color,fill:s.backgroundColor,bounds:[rect.left,rect.right,innerWidth]}})()');
      assert.deepEqual(native.roles,['tablist','tab','tab','tab']);
      assert.deepEqual(native.types,['button','button','button']);
      assert.deepEqual(native.selected,['true','false']);assert.equal(native.disabled,true);
      assert.ok(native.bounds[0]>=-1&&native.bounds[1]<=native.bounds[2]+1,'Terminal actual native list outside narrow viewport');
      const selected=await evaluate('('+terminalSnapshot.toString()+')('+JSON.stringify(base+'-a')+','+JSON.stringify(base+'-list')+')');
      assert.deepEqual(selected.color,selected.bgToken);assert.deepEqual(selected.fill,selected.primaryToken);
    }
    const caller=await evaluate(`(()=>({ghost:getComputedStyle(document.getElementById('terminal-caller-ghost')).color,
      list:getComputedStyle(document.getElementById('terminal-caller-list')).color,
      tab:getComputedStyle(document.getElementById('terminal-caller-inactive')).color,
      tag:document.getElementById('terminal-caller-list').tagName,
      listRef:document.getElementById('terminal-caller-list').dataset.ref}))()`);
    assert.deepEqual(caller,{ghost:'rgb(171, 205, 239)',list:'rgb(170, 187, 204)',tab:'rgb(170, 187, 204)',tag:'SECTION',listRef:'SECTION'});
    await send('Emulation.setEmulatedMedia',{features:[{name:'forced-colors',value:'active'},{name:'prefers-reduced-motion',value:'no-preference'}]});
    await settle();
    await click('#terminal-keyboard-origin');
    await key('Tab','Tab',9);
    await poll('Terminal genuine first ghost focus',()=>evaluate('document.activeElement?.id==="terminal-on-ghost"&&document.activeElement.matches(":focus-visible")'),health);
    await key('Tab','Tab',9);
    await poll('Terminal genuine selected tab focus',()=>evaluate('document.activeElement?.id==="terminal-on-a"&&document.activeElement.matches(":focus-visible")'),health);
    await assertForcedFocus(evaluate,{selector:'#terminal-on-a'});
    await key('ArrowRight','ArrowRight',39);
    await poll('Terminal genuine disabled-skip selected next',()=>evaluate('document.activeElement?.id==="terminal-on-b"&&document.activeElement.getAttribute("aria-selected")==="true"&&document.getElementById("terminal-on-disabled").disabled'),health);
    await assertForcedFocus(evaluate,{selector:'#terminal-on-b'});
    await key('ArrowLeft','ArrowLeft',37);
    await poll('Terminal selected restored',()=>evaluate('document.activeElement?.id==="terminal-on-a"&&document.activeElement.getAttribute("aria-selected")==="true"'),health);
    console.log('PASS: actual packed Terminal default ghost and inactive native tab pixel contrast, CRT on/off, caller paint and real forced keyboard selection '+JSON.stringify(measured));
  } finally {
    await send('Emulation.setEmulatedMedia',{features:[{name:'forced-colors',value:'none'},{name:'prefers-reduced-motion',value:'no-preference'}]});
    await viewport(previous.width);
    await evaluate('(()=>{const p='+JSON.stringify(previous)+';if(p.id)document.getElementById(p.id)?.focus({preventScroll:true});window.scrollTo({left:p.x,top:p.y,behavior:"instant"})})()');
    await settle();
  }
}

export async function assertGalleryTerminalMutedForeground(api) {
  const {send,evaluate,poll,settle,click,origin}=api;
  const go=async(path)=>{
    const result=await send('Page.navigate',{url:origin+path});assert.ok(!result.errorText,result.errorText);
    await poll('Terminal gallery '+path,()=>evaluate('location.pathname==='+JSON.stringify(path)+'&&Boolean(document.querySelector(\'[data-showcase-family="terminal-window"]\'))'));
  };
  const family='[data-showcase-family="terminal-window"]';
  await go('/ui/tabs');
  const list=family+' [role=tablist]',inactive=list+' > [role=tab]:nth-child(2)';
  const ordinary=await observeTerminal(api,inactive,list,'inactive',0);
  await click('button[aria-label="Effects"]');
  await poll('actual Terminal CRT effects',()=>evaluate('getComputedStyle(document.querySelector('+JSON.stringify(inactive)+'),"::after").backgroundImage.startsWith("repeating-linear-gradient")'));
  const crt=await observeTerminal(api,inactive,list,'inactive',2);
  await go('/ui/button');
  await evaluate(`(()=>{const control=[...document.querySelectorAll('.arise-docs-showcase-controls label')].find(e=>e.textContent.trim()==='Type')?.control;if(!(control instanceof HTMLSelectElement)||![...control.options].some(o=>o.value==='ghost'))throw Error('Missing actual Button ghost control');control.value='ghost';control.dispatchEvent(new Event('change',{bubbles:true}));})()`);
  const ghost=family+' button[data-type="ghost"]';
  const measured=await observeTerminal(api,ghost,null,'ghost',0);
  console.log('PASS: real Terminal gallery default inactive tab on actual slate surface, CRT layers and transparent ghost actual native pixel contrast '+JSON.stringify([ordinary,crt,measured]));
}
