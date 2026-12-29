import assert from 'node:assert/strict';

const ringColors = ['rgb(255, 0, 255)', 'rgb(0, 255, 0)'];
const marker = 'data-arise-outline-probe';
const paintLimit = 56;
const clearLimit = 24;

function boundary({ left, top, width: w, height: h }, cuts) {
  const [tl, tr, br, bl] = cuts;
  const corners = [[tl, 0], [w - tr, 0], [w, tr], [w, h - br], [w - br, h], [bl, h], [0, h - bl], [0, tl]]
    .map(([x, y]) => [x + left, y + top]);
  return corners.flatMap((a, index) => {
    const b = corners[(index + 1) % corners.length];
    const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (!length) return [];
    const direction = [(b[0] - a[0]) / length, (b[1] - a[1]) / length];
    return [{ a, length, direction, inward: [-direction[1], direction[0]], diagonal: a[0] !== b[0] && a[1] !== b[1] }];
  });
}

// Stroke witness derived from the public design dimensions, not the CSS clip
// path or frame tokens under test. Coordinates are CSS pixels at DPR 1.
export function outlineWitnesses(box, cuts, stroke) {
  assert.equal(cuts.length, 4);
  assert.ok(cuts.every(c => Number.isFinite(c) && c >= 0 && 2 * c <= Math.min(box.width, box.height)));
  assert.ok(Number.isFinite(stroke) && stroke >= 1 && stroke + 3 < Math.min(box.width, box.height) / 2);
  const edges = boundary(box, cuts);
  const probes = [];
  const at = ({ a, direction, inward }, t, depth) => a.map((v, i) => v + t * direction[i] + depth * inward[i]);
  for (const [i, edge] of edges.entries()) {
    const label = (edge.diagonal ? 'diagonal' : 'straight') + ' edge ' + i;
    // Every ~1px of diagonal (not just a midpoint); sample at least one
    // straight point and inspect both sides of every join on long edges.
    const stepCount = edge.diagonal ? Math.ceil(edge.length) : Math.ceil(edge.length / 14);
    const offset = Math.min(.75, edge.length / 3);
    for (let n = 0; n <= stepCount; n++) {
      const t = offset + (edge.length - 2 * offset) * n / stepCount;
      probes.push({ at: at(edge, t, stroke / 2), label, painted: true });
    }
    // A flooded fill or square paint behind the cut cannot pass a ring test.
    for (const depth of [-2.25, stroke + 2.25]) {
      probes.push({ at: at(edge, edge.length / 2, depth), label: label + (depth < 0 ? ' exterior' : ' interior'), painted: false });
    }
    if (!edge.diagonal && edge.length >= 8) {
      probes.push({ at: at(edge, edge.length / 2, 0), label: label + ' thickness',
        painted: true, thickness: stroke, inward: edge.inward });
    }
    const prev = edges[(i + edges.length - 1) % edges.length];
    const bisector = edge.inward.map((v, j) => v + prev.inward[j]);
    const projection = bisector.reduce((sum, v, j) => sum + v * edge.inward[j], 0);
    probes.push({ at: edge.a.map((v, j) => v + .5 * stroke * bisector[j] / projection), label: 'join ' + i, painted: true });
  }
  return probes;
}

export function outlinePoints(probe) {
  const [x, y] = probe.at;
  if (probe.thickness) {
    return Array.from({ length: Math.ceil(probe.thickness) + 6 }, (_, i) =>
      [Math.floor(x) + (i - 3) * probe.inward[0], Math.floor(y) + (i - 3) * probe.inward[1]]);
  }
  if (!probe.painted) return [[Math.floor(x), Math.floor(y)]];
  const points = [];
  for (let j = Math.floor(y) - 1; j <= Math.floor(y) + 1; j++) {
    for (let i = Math.floor(x) - 1; i <= Math.floor(x) + 1; i++) {
      if (Math.hypot(i + .5 - x, j + .5 - y) <= .82) points.push([i, j]);
    }
  }
  return points;
}

export function assertOutlinePixels(probes, deltas, label) {
  assert.equal(deltas.length, probes.length, label + ' pixel witness count');
  for (const [i, probe] of probes.entries()) {
    const value = deltas[i];
    if (probe.thickness) {
      assert.ok(Number.isFinite(value) && Math.abs(value / 255 - probe.thickness) <= .55,
        label + ': ' + probe.label + ' expected ' + probe.thickness + 'px, measured ' + (value / 255).toFixed(2) + 'px');
      continue;
    }
    assert.ok(Number.isFinite(value) && value >= 0 && value <= 255, label + ' invalid screenshot delta');
    assert.ok(probe.painted ? value >= paintLimit : value <= clearLimit,
      label + ': ' + probe.label + ' at ' + probe.at.map(v => v.toFixed(2)).join(', ') +
      (probe.painted ? ' has a gap' : ' has unexpected paint') + ' (color delta ' + value + ')');
  }
}

function frameSnapshot(selector, pseudo, scroll) {
  const el = document.querySelector(selector);
  if (!el) throw Error('Missing actual frame: ' + selector);
  if (scroll) el.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' });
  const { left, top, width, height } = el.getBoundingClientRect();
  const style = getComputedStyle(el, pseudo);
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 1;
  const context = canvas.getContext('2d');
  context.fillStyle = style.backgroundColor;
  context.fillRect(0, 0, 1, 1);
  return { box: { left, top, width, height }, viewport: [innerWidth, innerHeight], dpr: devicePixelRatio,
    alpha: context.getImageData(0, 0, 1, 1).data[3], color: style.backgroundColor, content: style.content,
    focus: el === document.activeElement && el.matches(':focus-visible') };
}

async function pixelDeltas(pngs, viewport, samples) {
  const all = samples.flatMap(sample => sample.points);
  const left = Math.min(...all.map(p => p[0])), top = Math.min(...all.map(p => p[1]));
  const w = 1 + Math.max(...all.map(p => p[0])) - left, h = 1 + Math.max(...all.map(p => p[1])) - top;
  const decode = async png => {
    const data = Uint8Array.from(atob(png), byte => byte.charCodeAt(0));
    const image = await createImageBitmap(new Blob([data], { type: 'image/png' }));
    try {
      if (image.width !== viewport[0] || image.height !== viewport[1]) throw Error('Unexpected viewport screenshot size');
      const canvas = document.createElement('canvas');
      canvas.width = w; canvas.height = h;
      const context = canvas.getContext('2d');
      context.drawImage(image, -left, -top);
      return context.getImageData(0, 0, w, h).data;
    } finally { image.close(); }
  };
  const [magenta, green] = await Promise.all(pngs.map(decode));
  return samples.map(({ points, thickness }) => {
    const deltas = points.map(([x, y]) => {
    const i = 4 * ((y - top) * w + x - left);
    // Colored page content unchanged in both captures contributes zero.
    return Math.max(0, Math.round((magenta[i] - green[i] + green[i + 1] - magenta[i + 1] + magenta[i + 2] - green[i + 2]) / 3));
    });
    return thickness ? deltas.reduce((sum, value) => sum + value, 0) : Math.max(...deltas);
  });
}


// A failed strict perimeter witness gets small, real layout/paint evidence.
// No threshold, paint geometry or pass/fail condition is changed.
function outlineFailureLayout(selector,pseudo,point) {
  const target=document.querySelector(selector),[x,y]=point;
  if(!target)return {missingTarget:true};
  const inspect=el=>{
    const r=el.getBoundingClientRect(),s=getComputedStyle(el);
    return {tag:el.tagName,id:el.id,className:String(el.className?.baseVal??el.className??'').slice(0,250),
      box:[r.left,r.top,r.right,r.bottom],position:s.position,zIndex:s.zIndex,opacity:s.opacity,
      background:s.backgroundColor,overflow:s.overflow,clip:s.clipPath,transform:s.transform,pointer:s.pointerEvents};
  };
  const s=getComputedStyle(target,pseudo);
  const ancestors=[];for(let el=target;el&&ancestors.length<7;el=el.parentElement)ancestors.push(inspect(el));
  const cell=target.closest('[data-showcase-family]')||target.parentElement;
  const overlap=[...cell.querySelectorAll('*')].filter(el=>{
    const r=el.getBoundingClientRect(),c=getComputedStyle(el);
    return c.display!=='none'&&c.visibility==='visible'&&r.left<=x&&x<=r.right&&r.top<=y&&y<=r.bottom;
  }).slice(0,18).map(inspect);
  return {point,scroll:[scrollX,scrollY],visualViewport:{x:visualViewport?.pageLeft,y:visualViewport?.pageTop,w:visualViewport?.width,h:visualViewport?.height},
    pseudo:{color:s.backgroundColor,width:s.width,height:s.height,top:s.top,left:s.left,position:s.position,zIndex:s.zIndex,clip:s.clipPath,opacity:s.opacity},
    hitStack:document.elementsFromPoint(x,y).slice(0,10).map(inspect),ancestors,overlap};
}

// Inspect visible paint on an existing element. Override only the two color
// inputs used by its existing pseudo (never display, width, cuts, clip, or position).
export async function assertBrowserOutline(send, evaluate, { selector,
  cuts, stroke, pseudo = '::before', focused = false, scroll = true }) {
  assert.ok(pseudo === '::before' || pseudo === '::after');
  const call = (f, ...args) => evaluate('(' + f.toString() + ')(' + args.map(a => JSON.stringify(a)).join(',') + ')');
  const settle = () => evaluate('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))');
  await call(frameSnapshot, selector, pseudo, scroll);
  await settle();
  const before = await call(frameSnapshot, selector, pseudo, false);
  const label = selector + (focused ? ' keyboard focus' : ' rest') + ' @ ' + before.viewport[0] + 'px';
  assert.equal(before.dpr, 1, label);
  assert.equal(before.focus, focused, label + ' keyboard-focus state mismatch');
  assert.ok(before.content !== 'none' && before.content !== 'normal' && before.alpha > 0,
    label + ' has no visible perimeter paint before instrumentation');
  const probes = outlineWitnesses(before.box, cuts, stroke);
  const samples = probes.map(probe => ({ points: outlinePoints(probe), thickness: !!probe.thickness }));
  for (const { points } of samples) {
    assert.ok(points.length > 0 && points.every(([x, y]) => x >= 0 && y >= 0 && x < before.viewport[0] && y < before.viewport[1]),
      label + ' sampled clipped/offscreen frame');
  }
  const pngs = [];
  try {
    for (const color of ringColors) {
      await call((selector, marker, color) => {
        const el = document.querySelector(selector);
        if (!el) throw Error('Frame disappeared before capture');
        el.setAttribute(marker, '');
        let style = document.getElementById(marker);
        if (!style) {
          style = document.createElement('style');
          style.id = marker;
          document.head.append(style);
        }
        style.textContent = '[' + marker + ']{--cyber-border-color:' + color + ' !important;--cyber-focus-color:' + color + ' !important}';
      }, selector, marker, color);
      let current;
      for (let i = 0; i < 30; i++) {
        await settle();
        current = await call(frameSnapshot, selector, pseudo, false);
        if (current.color === color) break;
      }
      assert.equal(current.color, color, label + ' paint probe did not reach existing pseudo');
      assert.deepEqual(current.box, before.box, label + ' moved before screenshot');
      assert.equal(current.focus, focused, label + ' keyboard-focus state changed before screenshot');
      const { data } = await send('Page.captureScreenshot', { format: 'png', fromSurface: true, captureBeyondViewport: false });
      assert.ok(data, label + ' did not return a Chrome screenshot');
      pngs.push(data);
    }
    const deltas=await call(pixelDeltas,pngs,before.viewport,samples);
    try {
      assertOutlinePixels(probes,deltas,label);
    } catch(error) {
      const index=probes.findIndex((probe,i)=>{
        try {assertOutlinePixels([probe],[deltas[i]],label);return false;} catch {return true;}
      });
      if(index>=0){
        try {
          const probe=probes[index];
          const layout=await call(outlineFailureLayout,selector,pseudo,probe.at);
          const rgb=await call(actualPeerPairs,pngs,before.viewport,[outlinePoints(probe)]);
          error.message+='\nPerimeter failure witness: '+JSON.stringify({probe,delta:deltas[index],colors:rgb,layout});
        } catch(traceError) {error.message+='\nPerimeter trace unavailable: '+String(traceError);}
      }
      throw error;
    }
  } finally {
    await call(marker => {
      document.getElementById(marker)?.remove();
      document.querySelector('[' + marker + ']')?.removeAttribute(marker);
    }, marker);
  }
}

export async function assertBrowserFont(evaluate, selector, kind) {
  const state = await evaluate('(()=>{const el=document.querySelector(' + JSON.stringify(selector) + ');if(!el)throw Error("Missing rendered font witness");const s=getComputedStyle(el);return {family:s.fontFamily,mono:s.getPropertyValue("--font-mono"),body:getComputedStyle(document.body).fontFamily}})()');
  const normalize = value => value.replace(/["']/g, '').replace(/\s*,\s*/g, ',').trim();
  if (kind === 'mono') {
    assert.match(state.family, /(?:^|,)\s*monospace$/i, selector);
    assert.equal(normalize(state.family), normalize(state.mono), selector);
  } else {
    assert.equal(kind, 'body');
    assert.match(state.family, /(?:^|,)\s*sans-serif$/i, selector);
    assert.equal(normalize(state.family), normalize(state.body), selector);
  }
}

// Natural-palette evidence: actual paint versus the same shape and layout
// with only that indicator's paint removed. No bright diagnostic dye.
export function relativePixelContrast(a, b) {
  const lum = rgb => rgb.reduce((sum, x, i) => {
    const v = x / 255;
    return sum + [.2126, .7152, .0722][i] * (v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4);
  }, 0);
  for (const rgb of [a, b]) assert.ok(Array.isArray(rgb) && rgb.length === 3 && rgb.every(v => Number.isInteger(v) && v >= 0 && v <= 255), 'invalid RGB evidence');
  const x = lum(a), y = lum(b);
  return (Math.max(x, y) + .05) / (Math.min(x, y) + .05);
}

export function assertNaturalEdgeContrast(edges, label) {
  assert.equal(edges.length, 4, label + ' missing edge samples');
  return edges.map((pairs, i) => {
    assert.ok(Array.isArray(pairs) && pairs.length >= 3, label + ' missing edge ' + i + ' samples');
    const ratio = Math.max(...pairs.map(pair => relativePixelContrast(pair[0], pair[1])));
    assert.ok(ratio >= 3, label + ' edge ' + i + ' actual paint/peer contrast ' + ratio.toFixed(2) + ':1 is below 3:1');
    return ratio;
  });
}

function actualPaintSnapshot(selector, pseudo, paint, scroll, expectedSystem) {
  const el = document.querySelector(selector);
  if (!el) throw Error('Missing actual paint witness: ' + selector);
  if (scroll) el.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' });
  const { left, top, width, height } = el.getBoundingClientRect();
  const style = getComputedStyle(el, pseudo || null);
  const color = style.getPropertyValue(paint === 'border-color' ? 'border-top-color' : paint);
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 1;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, 1, 1);
  const [r,g,b,alpha] = ctx.getImageData(0,0,1,1).data;
  const length = paint === 'outline-color' ? style.outlineWidth : paint === 'border-color' ? style.borderTopWidth : style.getPropertyValue('--_cyber-render-width').trim();
  const probe = document.createElement('span');
  probe.style.cssText='position:absolute;visibility:hidden;pointer-events:none;forced-color-adjust:none';
  probe.style.width = length;
  probe.style.color = expectedSystem || 'CanvasText';
  document.body.append(probe);
  let stroke = NaN, systemColor;
  try {
    const resolved = getComputedStyle(probe);
    if (probe.style.width) stroke = parseFloat(resolved.width);
    systemColor = resolved.color;
  } finally { probe.remove(); }
  return {box:{left,top,width,height}, viewport:[innerWidth,innerHeight], dpr:devicePixelRatio,
    forced:matchMedia('(forced-colors: active)').matches, focus:el===document.activeElement&&el.matches(':focus-visible'),
    color, rgba:[r,g,b,alpha], stroke, systemColor, clip:style.clipPath, content:style.content,
    outlineStyle:style.outlineStyle, outlineOffset:parseFloat(style.outlineOffset)};
}

async function actualPeerPairs(pngs, viewport, edges) {
  const decode = async png => {
    const image = await createImageBitmap(new Blob([Uint8Array.from(atob(png), c=>c.charCodeAt(0))], {type:'image/png'}));
    try {
      if(image.width!==viewport[0]||image.height!==viewport[1]) throw Error('Unexpected screenshot dimensions');
      const canvas=document.createElement('canvas');canvas.width=image.width;canvas.height=image.height;
      const ctx=canvas.getContext('2d',{willReadFrequently:true});
      ctx.drawImage(image,0,0);
      return ctx.getImageData(0,0,canvas.width,canvas.height).data;
    } finally { image.close(); }
  };
  const [actual,peer]=await Promise.all(pngs.map(decode));
  return edges.map(points=>points.map(([x,y])=>{
    const i=4*(y*viewport[0]+x);
    return [Array.from(actual.slice(i,i+3)),Array.from(peer.slice(i,i+3))];
  }));
}

function actualContrastPoints({left,top,width,height}, outside=0) {
  const cx=Math.floor(left+width/2),cy=Math.floor(top+height/2);
  const x1=Math.floor(left-outside), x2=Math.floor(left+width+outside);
  const y1=Math.floor(top-outside), y2=Math.floor(top+height+outside);
  return [
    [-1,0,1,2,3].map(n=>[cx,y1+n]),
    [-3,-2,-1,0,1].map(n=>[x2+n,cy]),
    [-3,-2,-1,0,1].map(n=>[cx,y2+n]),
    [-1,0,1,2,3].map(n=>[x1+n,cy]),
  ];
}

export async function assertActualNormalPaint(send,evaluate,{selector,pseudo='::before',paint='background-color',focused=false,scroll=true,minWidth=1}) {
  assert.ok(['','::before','::after'].includes(pseudo));
  assert.ok(['background-color','outline-color','border-color'].includes(paint));
  assert.equal(paint==='background-color',pseudo!=='','target color must identify a single indicator');
  const call=(fn,...args)=>evaluate('('+fn.toString()+')('+args.map(a=>JSON.stringify(a)).join(',')+')');
  const settle=()=>evaluate('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))');
  const snapshot=(scroll=false)=>call(actualPaintSnapshot,selector,pseudo,paint,scroll,null);
  await snapshot(scroll);await settle();
  const before=await snapshot();
  const label=selector+' '+paint+(focused?' focus':' rest');
  assert.equal(before.dpr,1,label);
  assert.equal(before.forced,false,label+' must use natural palette');
  assert.equal(before.focus,focused,label+' keyboard focus state');
  assert.ok(before.rgba[3]>0&&before.stroke>=minWidth,label+' missing original paint or width');
  if(paint==='outline-color') assert.ok(before.outlineStyle==='solid'&&before.outlineOffset>=0,label+' missing native outline');
  const outside=paint==='outline-color'?before.outlineOffset+before.stroke:0;
  const edges=actualContrastPoints(before.box,outside);
  assert.ok(edges.flat().every(([x,y])=>x>=0&&y>=0&&x<before.viewport[0]&&y<before.viewport[1]),label+' offscreen edge sample');
  const capture=async()=>{
    const {data}=await send('Page.captureScreenshot',{format:'png',fromSurface:true,captureBeyondViewport:false});
    assert.ok(data,label+' missing actual Chrome PNG');return data;
  };
  const marker='data-arise-normal-paint-probe';
  const actual=await capture();
  try {
    await call((selector,pseudo,paint,marker)=>{
      const el=document.querySelector(selector);
      if(!el||document.getElementById(marker)||document.querySelector('['+marker+']')) throw Error('paint probe collision');
      el.setAttribute(marker,'');
      const style=document.createElement('style');style.id=marker;
      style.textContent='['+marker+']'+pseudo+'{'+paint+':transparent !important}';
      document.head.append(style);
    },selector,pseudo,paint,marker);
    let peer;
    for(let i=0;i<30;i++){
      await settle();peer=await snapshot();
      if(peer.rgba[3]===0)break;
    }
    assert.equal(peer.rgba[3],0,label+' peer did not remove the intended paint');
    assert.deepEqual(peer.box,before.box,label+' peer changed geometry');
    assert.deepEqual(peer.viewport,before.viewport,label+' peer changed viewport');
    assert.equal(peer.stroke,before.stroke,label+' peer changed indicator width');
    assert.equal(peer.focus,before.focus,label+' peer changed focus state');
    assert.equal(peer.forced,false,label+' peer changed palette mode');
    const without=await capture();
    return assertNaturalEdgeContrast(await call(actualPeerPairs,[actual,without],before.viewport,edges),label);
  } finally {
    await call(marker=>{
      document.getElementById(marker)?.remove();
      document.querySelector('['+marker+']')?.removeAttribute(marker);
    },marker);
    await settle();
  }
}

// Forced-colors mode intentionally remaps CSS paint instead of accepting the
// normal-palette probe. Validate real keyboard target, resolved system color,
// painted contour/native outline and sufficient width without changing it.
export async function assertForcedFocus(evaluate,{selector,pseudo='',minWidth=2,focused=true}) {
  assert.ok(['','::before','::after'].includes(pseudo));
  const paint=pseudo?'background-color':'outline-color';
  const state=await evaluate('('+actualPaintSnapshot.toString()+')('+[selector,pseudo,paint,false,focused?'Highlight':'CanvasText'].map(x=>JSON.stringify(x)).join(',')+')');
  assert.equal(state.forced,true,selector+' forced-colors mode');
  assert.equal(state.focus,focused,selector+' actual keyboard-focus state');
  assert.equal(state.color,state.systemColor,selector+' forced system-color paint');
  assert.ok(state.rgba[3]>0&&state.stroke>=minWidth,selector+' missing or thin forced focus');
  if(pseudo) assert.ok(state.content==='""'&&state.clip.startsWith('polygon('),selector+' forced focus perimeter is missing');
  else assert.ok(state.outlineStyle==='solid'&&state.outlineOffset>=0,selector+' forced native outline is missing');
}

// Legacy source geometry supplies the expected CENTER of the one-pixel SVG
// stroke. Unlike an inset CSS ring, this supports genuine concave notches and
// asymmetric, non-45-degree segments without changing the SVG's geometry.
export function svgStrokeWitnesses(points) {
  assert.ok(Array.isArray(points)&&points.length>=3&&points.every(p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite)));
  return points.flatMap((a,i)=>{
    const b=points[(i+1)%points.length],dx=b[0]-a[0],dy=b[1]-a[1],length=Math.hypot(dx,dy);
    assert.ok(length>0,'duplicate legacy SVG vertex');
    const direction=[dx/length,dy/length],normal=[-direction[1],direction[0]];
    const at=(t,d=0)=>a.map((v,k)=>v+t*direction[k]+d*normal[k]);
    const diagonal=dx!==0&&dy!==0,label='SVG '+(diagonal?'diagonal':'straight')+' edge '+i;
    const count=Math.ceil(length/(diagonal?1:14)),offset=Math.min(.75,length/3);
    const on=Array.from({length:count+1},(_,j)=>({at:at(offset+(length-2*offset)*j/count),label,painted:true}));
    // The closed path must join at each actual expected vertex, including a
    // concave notch. Clear probes rule out a stroke covering its neighbors.
    return [...on,{at:a,label:'SVG join '+i,painted:true},...[-2.25,2.25].map(d=>({at:at(length/2,d),label:label+' adjacent',painted:false}))];
  });
}

function svgStrokeSnapshot(selector,scroll) {
  const frame=document.querySelector(selector),polygon=frame?.querySelector('svg > polygon');
  if(!polygon) throw Error('Missing actual legacy polygon '+selector);
  if(scroll) frame.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'});
  const {left,top,width,height}=frame.getBoundingClientRect(),style=getComputedStyle(polygon);
  const c=document.createElement('canvas');c.width=c.height=1;const ctx=c.getContext('2d');
  ctx.fillStyle=style.stroke;ctx.fillRect(0,0,1,1);
  return {box:{left,top,width,height},viewport:[innerWidth,innerHeight],dpr:devicePixelRatio,
    stroke:style.stroke,alpha:ctx.getImageData(0,0,1,1).data[3],width:parseFloat(style.strokeWidth),
    points:polygon.getAttribute('points'),forced:matchMedia('(forced-colors: active)').matches};
}

export async function assertBrowserSvgStroke(send,evaluate,{selector,expectedPoints}) {
  const call=(fn,...args)=>evaluate('('+fn.toString()+')('+args.map(a=>JSON.stringify(a)).join(',')+')');
  const settle=()=>evaluate('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))');
  await call(svgStrokeSnapshot,selector,true);await settle();
  const before=await call(svgStrokeSnapshot,selector,false);
  const label=selector+' actual SVG stroke @ '+before.viewport[0]+'px';
  assert.equal(before.dpr,1,label);assert.equal(before.forced,false,label);
  assert.ok(before.alpha>0&&before.width===1,label+' missing original SVG stroke');
  const parse=value=>String(value??'').trim().split(/\s+/).map(pair=>pair.split(',').map(Number));
  const expected=parse(expectedPoints(before.box.width,before.box.height)),actual=parse(before.points);
  assert.equal(actual.length,expected.length,label+' wrong vertex count');
  expected.forEach((p,i)=>assert.ok(actual[i]?.length===2&&actual[i].every((x,j)=>Number.isFinite(x)&&Math.abs(x-p[j])<.02),label+' stale geometry'));
  const {left,top}=before.box;
  const probes=svgStrokeWitnesses(expected.map(([x,y])=>[x+left,y+top]));
  const samples=probes.map(probe=>({points:outlinePoints(probe),thickness:false}));
  assert.ok(samples.every(s=>s.points.length&&s.points.every(([x,y])=>x>=0&&y>=0&&x<before.viewport[0]&&y<before.viewport[1])),label+' clipped samples');
  const id='data-arise-svg-stroke-probe',pngs=[];
  try {
    for(const color of ringColors) {
      await call((selector,id,color)=>{
        const polygon=document.querySelector(selector)?.querySelector('svg > polygon');
        if(!polygon) throw Error('SVG disappeared before capture');
        polygon.setAttribute(id,'');let style=document.getElementById(id);
        if(!style){style=document.createElement('style');style.id=id;document.head.append(style);}
        style.textContent='['+id+']{stroke:'+color+' !important}';
      },selector,id,color);
      await settle();
      const state=await call(svgStrokeSnapshot,selector,false);
      assert.equal(state.stroke,color,label+' dye did not reach existing stroke');
      assert.equal(state.width,before.width,label+' stroke width changed');
      assert.equal(state.points,before.points,label+' SVG geometry changed');
      assert.deepEqual(state.box,before.box,label+' viewport geometry changed');
      const {data}=await send('Page.captureScreenshot',{format:'png',fromSurface:true,captureBeyondViewport:false});
      assert.ok(data,label+' missing Chrome PNG');pngs.push(data);
    }
    assertOutlinePixels(probes,await call(pixelDeltas,pngs,before.viewport,samples),label);
  } finally {
    await call(id=>{document.getElementById(id)?.remove();document.querySelector('['+id+']')?.removeAttribute(id);},id);
  }
}
