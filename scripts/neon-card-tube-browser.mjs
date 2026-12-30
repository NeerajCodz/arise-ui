import assert from 'node:assert/strict';
import { opaqueColor } from './sdk-consumer-browser-contract.mjs';

const neon='[data-showcase-family="neon"] div[version="neon"][variant]';

function neonSnapshot(selector,effectsButton) {
  const c=document.querySelector(selector), button=document.querySelector(effectsButton);
  if(!c||!button) return null;
  const style=getComputedStyle(c), title=getComputedStyle(c.querySelector('h3')), r=c.getBoundingClientRect();
  const canvas=document.createElement('canvas');canvas.width=canvas.height=1;
  const context=canvas.getContext('2d');
  function rgba(color) {
    context.clearRect(0,0,1,1);context.fillStyle='#010203';context.fillStyle=color;
    context.fillRect(0,0,1,1);return Array.from(context.getImageData(0,0,1,1).data);
  }
  // Split the actual computed shadow list, not comma-separated color arguments.
  const pieces=[];let depth=0,start=0;
  for(let i=0;i<style.boxShadow.length;i++){
    const char=style.boxShadow[i];
    if(char==='(') depth++;else if(char===')') depth--;else if(char===','&&depth===0){pieces.push(style.boxShadow.slice(start,i));start=i+1;}
  }
  pieces.push(style.boxShadow.slice(start));
  const layers=pieces.map(piece=>{
    const color=piece.match(/(?:rgba?|hsla?|color|lab|lch|oklab|oklch)\([^)]*\)/)?.[0];
    if(!color) return null;
    const lengths=[...piece.replace(color,'').matchAll(/(-?[\d.]+)px/g)].map(m=>Number(m[1]));
    return {inset:/\binset\b/.test(piece),lengths,rgba:rgba(color)};
  }).filter(layer=>layer&&layer.rgba[3]>0&&layer.lengths.length>=3);
  return {
    type:c.getAttribute('type'),variant:c.getAttribute('variant'),pressed:button.getAttribute('aria-pressed'),
    forced:matchMedia('(forced-colors: active)').matches,reduced:matchMedia('(prefers-reduced-motion: reduce)').matches,
    shadow:style.boxShadow,twShadow:style.getPropertyValue('--tw-shadow').trim(),layers,
    fill:style.backgroundColor,ink:style.color,titleInk:title.color,fillRgba:rgba(style.backgroundColor),
    titleRgba:rgba(title.color),primary:rgba(style.getPropertyValue('--ne-primary').trim()),
    edges:['Top','Right','Bottom','Left'].map(side=>[style['border'+side+'Width'],style['border'+side+'Style'],style['border'+side+'Color']]),
    corners:['TopLeft','TopRight','BottomRight','BottomLeft'].map(corner=>style['border'+corner+'Radius']),
    clip:style.clipPath,animation:style.animationName,role:c.getAttribute('role'),tabIndex:c.getAttribute('tabindex'),
    backgrounds:[style.backgroundImage,style.backgroundSize,style.backgroundPosition,style.backgroundRepeat],
    size:[r.width,r.height],box:[r.left,r.top,r.right,r.bottom],viewport:[innerWidth,innerHeight],dpr:devicePixelRatio,
  };
}
const profiles={
  default:[[true,6,.20],[false,4,1],[false,12,.45],[false,24,.20]],
  solid:[[true,6,.30],[false,8,1],[false,20,.55],[false,40,.20]],
  outline:[[false,8,.45],[false,20,.18]],
};
function nativeEdge(state) {
  assert.equal(state.clip,'none');assert.deepEqual(state.corners,['0px','0px','0px','0px']);
  assert.ok(state.edges.every(([width,line,color])=>width==='2px'&&line==='solid'&&opaqueColor(color)),
    'Neon native continuous tube border missing: '+JSON.stringify(state.edges));
  assert.equal(state.animation,'none','static tube must not introduce flicker or motion');
  assert.equal(state.role,null);assert.equal(state.tabIndex,null);
}
function assertTube(s,type) {
  nativeEdge(s);const expected=profiles[type];
  assert.equal(s.layers.length,expected.length,'wrong actual Neon layers '+s.shadow);
  for(const [i,[inset,blur,alpha]] of expected.entries()) {
    const l=s.layers[i];assert.equal(l.inset,inset);assert.equal(l.lengths[2],blur);
    assert.deepEqual(l.lengths.slice(0,2),[0,0]);
    assert.equal(l.lengths[3]??0,0);
    assert.ok(Math.abs(l.rgba[3]-Math.round(alpha*255))<=2,'wrong tube attenuation '+JSON.stringify(l));
    assert.ok(l.rgba.slice(0,3).every((channel,j)=>Math.abs(channel-s.primary[j])<=6),
      'Neon tube must resolve to the active family accent '+JSON.stringify([l.rgba,s.primary]));
  }
}
function edgeContrast(s) {
  assert.equal(s.fillRgba[3],255);assert.equal(s.titleRgba[3],255);
  const inset=s.layers.find(l=>l.inset), alpha=(inset?.rgba[3]??0)/255;
  const mixed=s.fillRgba.slice(0,3).map((byte,i)=>byte*(1-alpha)+(inset?.rgba[i]??byte)*alpha);
  const lum=channels=>channels.slice(0,3).reduce((sum,byte,i)=>{
    const x=byte/255;return sum+[.2126,.7152,.0722][i]*(x<=.04045?x/12.92:((x+.055)/1.055)**2.4);
  },0);
  const ls=[lum(mixed),lum(s.titleRgba)],r=(Math.max(...ls)+.05)/(Math.min(...ls)+.05);
  assert.ok(r>=4.5,'Neon actual opaque title contrast at maximum inner tube light: '+r.toFixed(2));return r;
}

export async function assertNeonCardTube({send,evaluate,setMedia,click,poll,settle,typeField,variantField,effectsButton}) {
  const read=()=>evaluate('('+neonSnapshot.toString()+')('+JSON.stringify(neon)+','+JSON.stringify(effectsButton)+')');
  const select=async(selector,value)=>evaluate(`(() => {
    const input=document.querySelector(${JSON.stringify(selector)}),value=${JSON.stringify(value)};
    if(!input||![...input.options].some(o=>o.value===value)) throw Error('Missing Neon gallery option '+value);
    if(input.value!==value){input.value=value;input.dispatchEvent(new Event('change',{bubbles:true}));}
  })()`);
  const choose=async(type,variant)=>{
    await select(typeField,type);await select(variantField,variant);
    await poll('Neon real gallery '+type+'/'+variant,async()=>{const s=await read();return s?.type===type&&s.variant===variant;});
    await settle();
  };
  const effects=async(value)=>{
    if((await read()).pressed!==value) await click(effectsButton);
    await poll('Neon effects '+value,async()=>(await read())?.pressed===value);await settle();
  };
  async function restoreAttrs(attrs) {
    await evaluate(`(() => {const c=document.querySelector(${JSON.stringify(neon)}),attrs=${JSON.stringify(attrs)};
      for(const [key,value] of Object.entries(attrs)){if(value===null)c.removeAttribute(key);else c.setAttribute(key,value);}
    })()`);await settle();
  }
  const getAttrs=()=>evaluate(`(() => {const c=document.querySelector(${JSON.stringify(neon)});
    return {'style':c.getAttribute('style'),'class':c.getAttribute('class')};})()`);

  // Keep all gallery paint, including its wrapper glow, intact in the peer.
  // Hide only the actual native Card's --tw-shadow for a physical pixel witness.
  async function pixels() {
    await evaluate('document.querySelector('+JSON.stringify(neon)+').scrollIntoView({block:"center",behavior:"instant"})');
    await settle();
    const s=await read();assert.equal(s.dpr,1);
    const [l,t,r,b]=s.box,x=(l+r)/2,y=(t+b)/2;
    const near=[ [l-4,y],[r+4,y],[x,t-4],[x,b+4] ];
    const far=[ [l-12,y],[r+12,y],[x,t-12],[x,b+12] ];
    const inner=[ [l+4,y],[r-4,y],[x,t+4],[x,b-4] ];
    const points=[...inner,...near,...far];
    assert.ok(points.every(([px,py])=>px>=2&&py>=2&&px<s.viewport[0]-2&&py<s.viewport[1]-2));
    const shot=async()=>{const {data}=await send('Page.captureScreenshot',{format:'png',fromSurface:true,captureBeyondViewport:false});assert.ok(data);return data;};
    const painted=await shot(),attrs=await getAttrs();
    try {
      await evaluate(`(() => {const c=document.querySelector(${JSON.stringify(neon)});
        c.style.setProperty('--tw-shadow','0 0 #0000');})()`);await settle();
      const peer=await read();assert.equal(peer.layers.length,0);
      assert.deepEqual(peer.box,s.box);assert.deepEqual(peer.edges,s.edges);assert.equal(peer.fill,s.fill);
      const quiet=await shot();
      const ds=await evaluate(`(async () => {
        const points=${JSON.stringify(points)},viewport=${JSON.stringify(s.viewport)};
        async function sample(data) {
          const bitmap=await createImageBitmap(new Blob([Uint8Array.from(atob(data),c=>c.charCodeAt(0))],{type:'image/png'}));
          try {
            if(bitmap.width!==viewport[0]||bitmap.height!==viewport[1])throw Error('Neon screenshot viewport mismatch');
            const canvas=document.createElement('canvas');canvas.width=bitmap.width;canvas.height=bitmap.height;
            const context=canvas.getContext('2d');context.drawImage(bitmap,0,0);
            return points.map(([x,y])=>Array.from(context.getImageData(Math.floor(x)-1,Math.floor(y)-1,3,3).data));
          } finally {bitmap.close();}
        }
        const [a,b]=await Promise.all([sample(${JSON.stringify(painted)}),sample(${JSON.stringify(quiet)})]);
        return a.map((values,i)=>Math.max(...values.map((v,j)=>j%4===3?0:Math.abs(v-b[i][j]))));
      })()`);
      return {inner:ds.slice(0,4),near:ds.slice(4,8),far:ds.slice(8,12)};
    } finally {await restoreAttrs(attrs);}
  }
  function assertPixels(type,p) {
    if(type==='outline') assert.ok(p.inner.every(v=>v<=2),'outline must have no visible inward glow: '+JSON.stringify(p));
    else assert.ok(p.inner.every(v=>v>=2),'Neon inward tube light missing: '+JSON.stringify(p));
    assert.ok(p.near.every(v=>v>=4),'Neon concentrated exterior tube missing: '+JSON.stringify(p));
    assert.ok(p.far.filter(v=>v>=1).length>=3,'Neon diffuse far halo missing: '+JSON.stringify(p));
    const sum=values=>values.reduce((a,b)=>a+b,0);
    assert.ok(sum(p.near)>sum(p.far),'Neon exterior light must attenuate with distance: '+JSON.stringify(p));
  }
  const initial=await read();assert.ok(initial,'missing actual Neon Card');assert.equal(initial.forced,false);assert.equal(initial.reduced,false);
  const observations={},contrasts={};
  try {
    for(const type of ['default','solid','outline']) {
      await choose(type,'default');await effects('false');
      const plain=await read();nativeEdge(plain);assert.equal(plain.layers.length,0);
      await effects('true');const active=await read();assertTube(active,type);
      for(const key of ['edges','fill','ink','titleInk','backgrounds','size','role','tabIndex'])assert.deepEqual(active[key],plain[key],'Neon tube must not change native '+key);
      contrasts[type]=edgeContrast(active);
      observations[type]=await pixels();assertPixels(type,observations[type]);
      await effects('false');const restored=await read();nativeEdge(restored);assert.equal(restored.layers.length,0);
      for(const key of ['edges','fill','ink','titleInk','backgrounds','size'])assert.deepEqual(restored[key],plain[key],'Neon off state changed '+key);
    }

    // Test the real worst-case known opaque provider pair as well as default.
    await choose('solid','warning');await effects('true');const warning=await read();
    assertTube(warning,'solid');contrasts.warning=edgeContrast(warning);
    await choose('solid','default');
    const basis=await read(),attrs=await getAttrs();assertTube(basis,'solid');
    try {
      await evaluate('document.querySelector('+JSON.stringify(neon)+').classList.add("shadow-none")');await settle();
      const none=await read();assert.equal(none.layers.length,0,'compiled caller shadow-none must win');
      nativeEdge(none);assert.deepEqual(none.edges,basis.edges);assert.deepEqual(none.backgrounds,basis.backgrounds);
      await restoreAttrs(attrs);
      await evaluate(`(() => {const c=document.querySelector(${JSON.stringify(neon)});
        c.style.boxShadow='0 1px 2px rgb(12,34,56)';c.style.backgroundImage='linear-gradient(red,blue)';
        c.style.backgroundSize='15px 17px';c.style.backgroundPosition='2px 3px';c.style.backgroundRepeat='repeat-y';})()`);
      await settle();const caller=await read();nativeEdge(caller);
      assert.equal(caller.layers.length,1);assert.deepEqual(caller.layers[0].lengths,[0,1,2,0]);
      assert.deepEqual(caller.layers[0].rgba,[12,34,56,255]);assert.deepEqual(caller.edges,basis.edges);
      assert.match(caller.backgrounds[0],/^linear-gradient\(/);
      assert.deepEqual(caller.backgrounds.slice(1),['15px 17px','2px 3px','repeat-y']);
    } finally {await restoreAttrs(attrs);}
    assertTube(await read(),'solid');

    // An actual trusted event still reaches the caller's original content.
    const heading=neon+' h3';
    await evaluate(`(() => {const c=document.querySelector(${JSON.stringify(heading)});
      c.addEventListener('click',e=>{if(e.isTrusted&&c.contains(e.target))c.setAttribute('data-arise-neon-hit','');},{once:true});})()`);
    try {await click(heading);assert.equal(await evaluate('document.querySelector('+JSON.stringify(heading)+').hasAttribute("data-arise-neon-hit")'),true);}
    finally {await evaluate('document.querySelector('+JSON.stringify(heading)+').removeAttribute("data-arise-neon-hit")');}

    await setMedia(false,true);const reduced=await read();assert.equal(reduced.reduced,true);assertTube(reduced,'solid');
    await setMedia(true,true);const forced=await read();assert.equal(forced.forced,true);assert.equal(forced.pressed,'true');
    nativeEdge(forced);assert.equal(forced.layers.length,0,'forced-colors must opt out of the optional tube paint');
    await setMedia(false,false);assertTube(await read(),'solid');
    console.log('PASS: actual Neon Card concentrated tube, attenuated halo and native border '+JSON.stringify(observations)+
      '; opaque maximum inner-light contrast '+JSON.stringify(contrasts)+'; caller shadow/background, trusted click, static reduced motion and forced-colors opt-out');
  } finally {
    await setMedia(initial.forced,initial.reduced);
    await effects(initial.pressed);await choose(initial.type,initial.variant);
  }
  const restored=await read();assert.deepEqual([restored.type,restored.variant,restored.pressed,restored.forced,restored.reduced],
    [initial.type,initial.variant,initial.pressed,initial.forced,initial.reduced]);
}
