import assert from 'node:assert/strict';
import { opaqueColor } from './sdk-consumer-browser-contract.mjs';

const matrix='[data-showcase-family="matrix-grid"] div[version="matrix-grid"][variant]';

function matrixSnapshot(selector,effectsButton) {
  const c=document.querySelector(selector), b=document.querySelector(effectsButton);
  if(!c||!b) return null;
  const style=getComputedStyle(c), paint=getComputedStyle(c,'::before'), r=c.getBoundingClientRect();
  const props=['surface','text','grid','grid-bright'];
  return {
    type:c.getAttribute('type'), variant:c.getAttribute('variant'), pressed:b.getAttribute('aria-pressed'),
    forced:matchMedia('(forced-colors: active)').matches,reduced:matchMedia('(prefers-reduced-motion: reduce)').matches,
    tokens:props.map(name=>style.getPropertyValue('--mg-'+name).trim()),
    expected:['surface','ink','grid','grid-bright'].map(name=>style.getPropertyValue('--arise-matrix-lattice-'+name).trim()),
    image:paint.backgroundImage,size:paint.backgroundSize,opacity:Number(paint.opacity),display:paint.display,
    pointer:paint.pointerEvents,position:paint.position,z:paint.zIndex,isolation:style.isolation,clip:style.clipPath,
    edges:['Top','Right','Bottom','Left'].map(side=>[style['border'+side+'Width'],style['border'+side+'Style'],style['border'+side+'Color']]),
    hostBackground:[style.backgroundImage,style.backgroundSize,style.backgroundPosition,style.backgroundRepeat],
    box:[r.left,r.top,r.right,r.bottom], dpr:devicePixelRatio, viewport:[innerWidth,innerHeight],
  };
}

function nativeEdge(s) {
  assert.equal(s.clip,'none');
  assert.ok(s.edges.every(([width,line,color])=>width==='1px'&&line==='solid'&&opaqueColor(color)),
    'Matrix Card native border missing: '+JSON.stringify(s.edges));
}
function normalPaint(s,intensity) {
  nativeEdge(s);
  assert.equal(s.opacity,intensity,'Matrix palette query must resolve its actual host: '+JSON.stringify([s.tokens,s.expected]));
  // One specified background-size repeats for both layers; Chrome can
  // serialize that one value or the repeated per-layer list.
  const sizes=s.size.split(',').map(x=>x.trim());
  assert.ok((sizes.length===1||sizes.length===2)&&sizes.every(size=>size==='80px 80px'),s.size);
  assert.equal((s.image.match(/linear-gradient\(/g)||[]).length,2);
  assert.match(s.image,/20px/);assert.match(s.image,/60px/);assert.match(s.image,/80px/);
  assert.equal(s.pointer,'none');assert.equal(s.position,'absolute');assert.equal(s.z,'-1');
  assert.equal(s.isolation,'isolate','the existing Card content must paint above its grid');
  assert.notEqual(s.display,'none');
}

export async function assertMatrixCardLattice({send,evaluate,setMedia,click,poll,settle,typeField,variantField,effectsButton}) {
  const read=()=>evaluate('('+matrixSnapshot.toString()+')('+JSON.stringify(matrix)+','+JSON.stringify(effectsButton)+')');
  const select=async(selector,value)=>evaluate(`(() => {
    const select=document.querySelector(${JSON.stringify(selector)}), value=${JSON.stringify(value)};
    if(!select||![...select.options].some(o=>o.value===value)) throw Error('Missing Matrix gallery option '+value);
    if(select.value!==value){select.value=value;select.dispatchEvent(new Event('change',{bubbles:true}));}
  })()`);
  const choose=async(type,variant)=>{
    await select(typeField,type); await select(variantField,variant);
    await poll('Matrix Card real gallery selection '+type+'/'+variant,async()=>{
      const s=await read();return s?.type===type&&s.variant===variant;
    });
    await settle();
  };
  const effects=async(value)=>{
    const state=await read();
    if(state.pressed!==value) await click(effectsButton);
    await poll('Matrix Card effects '+value,async()=>(await read())?.pressed===value);
    await settle();
  };

  // Use the actual natural card and the same host/geometry with only its
  // pseudo paint hidden. No diagnostic ink, synthetic component or host fill.
  async function deltas() {
    await evaluate('document.querySelector('+JSON.stringify(matrix)+').scrollIntoView({block:"center",behavior:"instant"})');
    await settle();
    const s=await read();assert.equal(s.dpr,1);
    const [left,top,right,bottom]=s.box,x=left+parseFloat(s.edges[3][0]),y=top+parseFloat(s.edges[0][0]);
    assert.ok(right-left>=166&&bottom-top>=86,'Matrix native card is too small for 20/80px witness');
    const probes=[
      ...[20,40,60,100].map(v=>({name:'minor-x-'+v,x:x+v+.5,y:y+8.5,axis:'x'})),
      ...[80,160].map(v=>({name:'major-x-'+v,x:x+v+.5,y:y+8.5,axis:'x'})),
      ...[20,40,60].map(v=>({name:'minor-y-'+v,x:x+8.5,y:y+v+.5,axis:'y'})),
      {name:'major-y-80',x:x+8.5,y:y+80.5,axis:'y'},
      {name:'clear',x:x+8.5,y:y+8.5,axis:'x'},
    ];
    assert.ok(probes.every(p=>p.x>=2&&p.y>=2&&p.x<s.viewport[0]-2&&p.y<s.viewport[1]-2));
    const shot=async()=>{const {data}=await send('Page.captureScreenshot',{format:'png',fromSurface:true,captureBeyondViewport:false});assert.ok(data);return data;};
    const painted=await shot(), marker='arise-matrix-lattice-paint-probe';
    try {
      await evaluate(`(() => {
        if(document.getElementById(${JSON.stringify(marker)})) throw Error('Matrix paint probe already exists');
        const style=document.createElement('style');style.id=${JSON.stringify(marker)};
        style.textContent=${JSON.stringify(matrix+'::before{visibility:hidden!important}')};document.head.append(style);
      })()`);
      await settle();
      const plain=await shot();
      const measured=await evaluate(`(async () => {
        const points=${JSON.stringify(probes)},viewport=${JSON.stringify(s.viewport)};
        async function sample(data) {
          const bitmap=await createImageBitmap(new Blob([Uint8Array.from(atob(data),c=>c.charCodeAt(0))],{type:'image/png'}));
          try {
            if(bitmap.width!==viewport[0]||bitmap.height!==viewport[1]) throw Error('Matrix screenshot viewport mismatch');
            const canvas=document.createElement('canvas');canvas.width=bitmap.width;canvas.height=bitmap.height;
            const ctx=canvas.getContext('2d');ctx.drawImage(bitmap,0,0);
            return points.map(p=>Array.from(ctx.getImageData(
              Math.floor(p.x)-(p.axis==='x'?1:0),Math.floor(p.y)-(p.axis==='y'?1:0),
              p.axis==='x'?3:1,p.axis==='y'?3:1).data));
          } finally {bitmap.close();}
        }
        const [on,off]=await Promise.all([sample(${JSON.stringify(painted)}),sample(${JSON.stringify(plain)})]);
        return Object.fromEntries(points.map((p,i)=>[p.name,Math.max(...on[i].map((value,j)=>j%4===3?0:Math.abs(value-off[i][j])))]));
      })()`);
      assert.deepEqual((await read()).box,s.box,'Matrix peer changed native geometry');
      return measured;
    } finally {
      await evaluate('document.getElementById('+JSON.stringify(marker)+')?.remove()');await settle();
    }
  }
  function assertHierarchy(pixels) {
    assert.ok(pixels.clear<=1,'Matrix clear cell is painted: '+JSON.stringify(pixels));
    for(const axis of ['x','y']) {
      const values=Object.entries(pixels);
      const minor=values.filter(([key])=>key.startsWith('minor-'+axis)).map(([,v])=>v);
      const major=values.filter(([key])=>key.startsWith('major-'+axis)).map(([,v])=>v);
      assert.ok(minor.every(v=>v>=1)&&major.every(v=>v>=3&&v>=Math.max(...minor)+1),
        'Matrix 20px minor / 80px major hierarchy not visibly painted on '+axis+': '+JSON.stringify(pixels));
    }
  }
  async function hostStyleProbe(body) {
    const original=await evaluate('document.querySelector('+JSON.stringify(matrix)+').getAttribute("style")');
    try {await body();}
    finally {
      await evaluate(`(() => {const c=document.querySelector(${JSON.stringify(matrix)}),style=${JSON.stringify(original)};
        if(style===null)c.removeAttribute('style');else c.setAttribute('style',style);})()`);
      await settle();
    }
  }
  const initial=await read();
  assert.ok(initial,'missing actual Matrix Card');assert.equal(initial.forced,false);assert.equal(initial.reduced,false);
  try {
    await choose('default','default');await effects('false');
    let state=await read();normalPaint(state,.2);assert.deepEqual(state.tokens,state.expected);
    assert.ok(state.tokens.every(Boolean),'Matrix provider tokens must exist');
    const quietPixels=await deltas();assertHierarchy(quietPixels);
    const originalBackground=state.hostBackground,originalEdges=state.edges;

    // The actual caller's Card host retains all background longhands while
    // optional token-mismatch falls back to conservative texture.
    await hostStyleProbe(async()=>{
      await evaluate(`(() => {const c=document.querySelector(${JSON.stringify(matrix)});
        c.style.setProperty('--mg-surface','#06b6d4');c.style.backgroundImage='linear-gradient(red,blue)';
        c.style.backgroundSize='17px 19px';c.style.backgroundPosition='1px 3px';c.style.backgroundRepeat='repeat-x';})()`);
      await poll('Matrix actual host token mismatch is conservative',async()=>(await read())?.opacity===.08);
      const caller=await read();normalPaint(caller,.08);assert.notEqual(caller.tokens[0],caller.expected[0]);
      assert.match(caller.hostBackground[0],/^linear-gradient\(/);
      assert.deepEqual(caller.hostBackground.slice(1),['17px 19px','1px 3px','repeat-x']);
      assert.deepEqual(caller.edges,originalEdges);
    });
    normalPaint(await read(),.2);assert.deepEqual((await read()).hostBackground,originalBackground);

    // Verify both local and inherited roles, not merely the declared variant.
    const inherited=await evaluate(`(() => {
      const c=document.querySelector(${JSON.stringify(matrix)});
      let provider=c.parentElement;
      while(provider&&!provider.style.getPropertyValue('--mg-text')) provider=provider.parentElement;
      if(!provider) throw Error('Missing real Matrix provider');
      provider.setAttribute('data-arise-matrix-inherited-probe','');
      const old=provider.getAttribute('style');provider.style.setProperty('--mg-text','#000000');return old;
    })()`);
    try {
      await poll('Matrix inherited ink mismatch is conservative',async()=>(await read())?.opacity===.08);
      const mismatch=await read();normalPaint(mismatch,.08);assert.notEqual(mismatch.tokens[1],mismatch.expected[1]);
    } finally {
      await evaluate(`(() => {const p=document.querySelector('[data-arise-matrix-inherited-probe]'),style=${JSON.stringify(inherited)};
        if(style===null)p.removeAttribute('style');else p.setAttribute('style',style);p.removeAttribute('data-arise-matrix-inherited-probe');})()`);
      await settle();
    }
    await poll('Matrix matching provider restored',async()=>(await read())?.opacity===.2);
    await choose('default','primary');state=await read();normalPaint(state,.08);assert.ok(state.expected.every(value=>value===''));
    await choose('default','default');normalPaint(await read(),.2);

    // The original child is above the natural grid. A temporary opaque
    // background on that same child must hide the grid, not receive its ink.
    const child=matrix+' > div', childStyle=await evaluate('document.querySelector('+JSON.stringify(child)+').getAttribute("style")');
    try {
      await evaluate('document.querySelector('+JSON.stringify(child)+').style.backgroundColor="rgb(12, 34, 56)"');
      await settle();
      const covered=await deltas();
      assert.ok(Object.values(covered).every(v=>v<=1),'Matrix texture painted over caller content: '+JSON.stringify(covered));
    } finally {
      await evaluate(`(() => {const c=document.querySelector(${JSON.stringify(child)}),style=${JSON.stringify(childStyle)};
        if(style===null)c.removeAttribute('style');else c.setAttribute('style',style);})()`);await settle();
    }
    const heading=matrix+' h3';
    await evaluate(`(() => {const h=document.querySelector(${JSON.stringify(heading)});
      h.addEventListener('click',e=>{if(e.isTrusted&&h.contains(e.target))h.setAttribute('data-arise-matrix-hit','');},{once:true});})()`);
    try {
      await click(heading);
      assert.equal(await evaluate('document.querySelector('+JSON.stringify(heading)+').hasAttribute("data-arise-matrix-hit")'),true);
    } finally {
      await evaluate('document.querySelector('+JSON.stringify(heading)+').removeAttribute("data-arise-matrix-hit")');
    }

    await effects('true');state=await read();normalPaint(state,.2);
    assert.deepEqual(state.hostBackground,originalBackground);assert.deepEqual(state.edges,originalEdges);
    const activePixels=await deltas();assertHierarchy(activePixels);
    await setMedia(true,false);
    const forced=await read();assert.equal(forced.forced,true);assert.equal(forced.pressed,'true');
    assert.equal(forced.display,'none','forced-colors must suppress only the Matrix lattice');nativeEdge(forced);
    await setMedia(false,false);normalPaint(await read(),.2);

    console.log('PASS: actual Matrix Card 20/80px lattice natural pixels '+JSON.stringify({off:quietPixels,on:activePixels})+
      ', same-host/inherited token agreement, guarded caller backgrounds, child paint and trusted click, continuous native border and forced opt-out');
  } finally {
    await setMedia(initial.forced,initial.reduced);
    await effects(initial.pressed);
    await choose(initial.type,initial.variant);
  }
  const restored=await read();
  assert.deepEqual([restored.type,restored.variant,restored.pressed,restored.forced,restored.reduced],
    [initial.type,initial.variant,initial.pressed,initial.forced,initial.reduced]);
}
