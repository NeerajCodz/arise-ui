import assert from 'node:assert/strict';
import { assertBrowserOutline, relativePixelContrast } from './outline-pixel-contract.mjs';

const root = '#signal-channel-lab';
const inputSelector = root + ' input[role="combobox"]';
const recordSelector = root + ' button[type="submit"]';
const resetSelector = root + ' button[type="reset"]';
const clearSelector = root + ' button[aria-label="Clear channel"]';
const channel = { start: 'Aurora Relay', initial: 'aurora-relay', picked: 'Echo Gate', next: 'echo-gate' };

const call = (fn, ...args) => '(' + fn.toString() + ')(' + args.map(arg => JSON.stringify(arg)).join(',') + ')';

function signalProbe(scopeSelector) {
  window.__ariseSignal?.cleanup();
  const scope = document.querySelector(scopeSelector);
  const input = scope?.querySelector('input[role="combobox"]');
  const form = scope?.querySelector('form');
  const field = form?.elements.namedItem('channel');
  const trigger = scope?.querySelector('button[aria-label="Show channels"]');
  if (!input || !trigger || !field) throw Error('missing native Signal Channel controls');
  const events = [];
  let paintHosts;
  const listen = event => {
    if (events.length < 48) events.push([event.type, event.key ?? null, event.isTrusted, event.target === input]);
  };
  for (const type of ['keydown','input','submit','reset']) scope.addEventListener(type, listen, true);
  const rect = node => {
    const {left,top,right,bottom} = node.getBoundingClientRect();
    return [left,top,right,bottom];
  };
  const targetHit = node => {
    const [l,t,r,b] = rect(node);
    const hit = document.elementFromPoint((l+r)/2,(t+b)/2);
    return hit === node || node.contains(hit);
  };
  const pixel = document.createElement('canvas').getContext('2d');
  const rgb = color => {
    pixel.clearRect(0,0,1,1);
    pixel.fillStyle = color;
    pixel.fillRect(0,0,1,1);
    return [...pixel.getImageData(0,0,1,1).data];
  };
  const system = () => {
    // Canvas resolves the same CSS system colors as this viewport.
    const sample = document.createElement('span');
    sample.style.cssText = 'position:fixed;visibility:hidden;forced-color-adjust:none';
    scope.append(sample);
    const values = ['Highlight','HighlightText'].map(color => {
      sample.style.color = color;
      return rgb(getComputedStyle(sample).color);
    });
    sample.remove();
    return values;
  };
  window.__ariseSignal = {
    read() {
      const popup = scope.querySelector('.arise-signal-channel__popup') ?? document.querySelector('.arise-signal-channel__popup');
      const list = document.getElementById(input.getAttribute('aria-controls') || '');
      const active = document.getElementById(input.getAttribute('aria-activedescendant') || '');
      const empty = popup?.querySelector('[data-slot="combobox-empty"][data-empty]');
      const style = getComputedStyle(input);
      const options = list ? [...list.querySelectorAll('[role="option"]')].filter(node => !node.hidden && node.getClientRects().length).map(node =>
        [node.textContent.trim(),node.getAttribute('aria-disabled') === 'true']) : [];
      const forced = matchMedia('(forced-colors: active)').matches;
      return {
        width:innerWidth,height:innerHeight,page:document.documentElement.scrollWidth,forced,
        reduced:matchMedia('(prefers-reduced-motion: reduce)').matches,
        same:scope.querySelector('input[role="combobox"]')===input && form.elements.namedItem('channel')===field,
        native:[input.tagName,input.type,input.getAttribute('role'),input.name,field.tagName,field.name,field.getAttribute('aria-hidden'),field.tabIndex,field.form===form],
        label:[input.labels?.[0]?.textContent.trim(),input.labels?.[0]?.control===input],
        described:!!document.getElementById(input.getAttribute('aria-describedby') || ''),
        value:input.value,field:field.value,data:[...new FormData(form)],triggerTab:trigger.tabIndex,
        expanded:input.getAttribute('aria-expanded'),focus:document.activeElement===input,
        focusVisible:input.matches(':focus-visible'),hit:targetHit(input),inputBox:rect(input),
        outline:[style.outlineStyle,style.outlineWidth,rgb(style.outlineColor)], inputFill:rgb(style.backgroundColor),
        popup:popup && popup.matches(':popover-open') ? [rect(popup),list?.getAttribute('role') ?? null,!!list && popup.contains(list)] : null,
        active:active&&list?.contains(active) ? [active.textContent.trim(),active.getAttribute('aria-disabled')==='true',
          active.hasAttribute('data-highlighted'),targetHit(active),rgb(getComputedStyle(active).backgroundColor),rgb(getComputedStyle(active).color)] : null,
        options,empty:empty?.textContent.trim() ?? null,path:location.pathname,
        receipt:scope.querySelector('output')?.textContent.trim(),events:[...events],system:forced?system():null,
      };
    },
    focusDiagnostic(begin = false) {
      const identify = node => node && [node.tagName,node.id,node.getAttribute('data-slot'),node.getAttribute('role')];
      const style = getComputedStyle(input);
      const list = document.getElementById(input.getAttribute('aria-controls') || '');
      const active = document.getElementById(input.getAttribute('aria-activedescendant') || '');
      const candidate = list?.closest('.arise-signal-channel__popup');
      const popup = candidate?.matches(':popover-open') ? candidate : null;
      if (begin) paintHosts = { active,popup,list };
      const ancestors = [];
      for (let node=input; node; node=node.parentElement) {
        const css=getComputedStyle(node);
        ancestors.push([identify(node),rect(node),css.overflowX,css.overflowY,css.clipPath,css.opacity,css.transform]);
      }
      const text = [];
      if (active) {
        const walker=document.createTreeWalker(active,NodeFilter.SHOW_TEXT);
        for (let node=walker.nextNode();node;node=walker.nextNode()) {
          if (!node.textContent.trim()) continue;
          const range=document.createRange();range.selectNodeContents(node);
          const color=getComputedStyle(node.parentElement).color;
          for (const box of range.getClientRects()) if (box.width>0 && box.height>0)
            text.push({box:[box.left,box.top,box.right,box.bottom],color:[color,rgb(color)],label:node.textContent});
        }
      }
      const border = Object.fromEntries(['top','right','bottom','left'].map(side=>{
        const color=style.getPropertyValue('border-'+side+'-color');
        return [side,[style.getPropertyValue('border-'+side+'-style'),style.getPropertyValue('border-'+side+'-width'),color,rgb(color)]];
      }));
      return {
        same:scope.querySelector('input[role="combobox"]')===input && form.elements.namedItem('channel')===field,
        samePaintHosts:active===paintHosts?.active && popup===paintHosts?.popup && list===paintHosts?.list,
        input:identify(input), focused:document.activeElement===input, focusVisible:input.matches(':focus-visible'),
        forced:matchMedia('(forced-colors: active)').matches, viewport:[innerWidth,innerHeight,devicePixelRatio],
        inputBox:rect(input), expanded:input.getAttribute('aria-expanded'),
        outline:[style.outlineStyle,style.outlineWidth,style.outlineOffset,style.outlineColor,rgb(style.outlineColor)],
        fill:[style.backgroundColor,rgb(style.backgroundColor)], border, forcedColorAdjust:style.forcedColorAdjust,
        popup:popup && {box:rect(popup),fill:[getComputedStyle(popup).backgroundColor,rgb(getComputedStyle(popup).backgroundColor)],
          linked:!!list && popup.contains(list) && list.getAttribute('role')==='listbox'},
        active:active && {node:identify(active),box:rect(active),label:active.textContent.trim(),
          linked:!!list && list.contains(active) && active.hasAttribute('data-highlighted') && active.getAttribute('aria-disabled')!=='true',
          background:[getComputedStyle(active).backgroundColor,rgb(getComputedStyle(active).backgroundColor)],
          color:[getComputedStyle(active).color,rgb(getComputedStyle(active).color)],
          forcedColorAdjust:getComputedStyle(active).forcedColorAdjust,text},
        ancestors,
      };
    },
    diagnosticSwatches() {
      const sample = document.createElement('span');
      sample.style.cssText = 'position:fixed;visibility:hidden;forced-color-adjust:none';
      scope.append(sample);
      try {
        return Object.fromEntries(['Highlight','HighlightText','Canvas','CanvasText'].map(token=>{
          sample.style.color = token;
          const value=getComputedStyle(sample).color;
          return [token,[value,rgb(value)]];
        }));
      } finally { sample.remove(); }
    },
    cleanup() {
      for (const type of ['keydown','input','submit','reset']) scope.removeEventListener(type, listen, true);
      delete window.__ariseSignal;
    },
  };
}

export function assertSignalChannelFrame(state, { width, forced = false, reduced = false, focused = false, open = false, value, selected, options, active }, forcedPaint) {
  let forcedEvidence;
  assert.ok(state?.same && state.described, 'original native input/field and description stay linked');
  assert.deepEqual(state.native, ['INPUT','text','combobox','','TEXTAREA','channel','true',-1,true], 'only the vendor selected value is a successful native field');
  assert.deepEqual(state.label, ['Signal channel',true], 'real label association');
  assert.deepEqual([state.width,state.forced,state.reduced,state.value,state.field,state.expanded,state.triggerTab,state.path],
    [width,forced,reduced,value,selected,String(open),-1,'/ui/select'], 'actual value/query/disclosure and viewport');
  assert.deepEqual(state.data,[['channel',selected]],'native form serializes selected ID, not editable query');
  assert.ok(state.hit && state.page<=width && fits(state.inputBox,state), 'native control is within viewport, hit and no page overflow');
  assert.ok(state.inputBox[3]-state.inputBox[1]>=44,'visible input has a 44px target');
  if (focused) {
    assert.ok(state.focus && state.focusVisible,'keyboard remains on the visible native input');
    assert.deepEqual(state.outline.slice(0,2),['solid','2px']);
    if (forced) {
      assert.deepEqual(state.outline[2],state.system[0],'actual forced native Highlight focus');
      forcedEvidence=assertForcedSignalPaint(state,forcedPaint,{open,active});
    } else assert.ok(physicalContrast(state.outline[2],state.inputFill)>=3,'actual native focus ink is discernible on input');
  }
  if (!open) {
    assert.equal(state.popup,null,'closed native popup is not in the top layer');
    assert.equal(state.active,null,'closed input does not expose an active option');
    return forcedEvidence;
  }
  assert.ok(Array.isArray(state.popup) && fits(state.popup[0],state),'visible top-layer popup fits its actual viewport');
  assert.deepEqual(state.popup.slice(1),['listbox',true],'actual aria-controls points to the native popup listbox');
  if (options) assert.deepEqual(state.options,options,'vendor filtering preserves the actual disabled option');
  if (active) {
    assert.deepEqual(state.active?.slice(0,4),[active,false,true,true],'native active descendant is eligible, highlighted and hit');
    if (forced) {
      assert.deepEqual(state.active.slice(4),state.system,'native top-layer active item uses Highlight / HighlightText');
      // The forced native option paint and its 4.5:1 text contrast are proven from the same original PNG above.
      assert.ok(focused,'forced active option requires the original focused native input');
    } else assert.ok(physicalContrast(state.active[4],state.active[5])>=4.5,'actual active option ink remains readable');
  }
  return forcedEvidence;
}

function physicalContrast(a,b) {
  assert.equal(a?.[3],255,'actual foreground paint is opaque');
  assert.equal(b?.[3],255,'actual paired background paint is opaque');
  return relativePixelContrast(a.slice(0,3),b.slice(0,3));
}

function fits([l,t,r,b],state) {
  return [l,t,r,b].every(Number.isFinite) && l>=0 && t>=0 && r<=state.width+.5 && b<=state.height+.5 && r>l && b>t;
}


function forceFocusSamplePoints(frame) {
  if(!frame) return [];
  const [width,height,dpr]=frame.viewport;
  const [l,t,r,b]=frame.inputBox;
  if (!frame.same || !frame.focused || !frame.focusVisible || !frame.forced || dpr!==1 ||
      JSON.stringify(frame.outline.slice(0,3))!==JSON.stringify(['solid','2px','-2px']) ||
      !fits(frame.inputBox,{width,height})) return [];
  const cx=Math.floor((l+r)/2),cy=Math.floor((t+b)/2);
  const axis=(side,edge,inward,point)=>{
    const stroke=[];
    for (let p=Math.floor(edge)-2; p<=Math.floor(edge)+2; p++) {
      const depth=(p+.5-edge)*inward;
      if(depth>=.5 && depth<=1.5) stroke.push(point(p));
    }
    const backing=[6,8].map(depth=>point(Math.floor(edge+inward*depth)));
    return {side,stroke,backing};
  };
  return [
    axis('top',t,1,y=>[cx,y]),axis('right',r,-1,x=>[x,cy]),
    axis('bottom',b,-1,y=>[cx,y]),axis('left',l,1,x=>[x,cy]),
  ].filter(({stroke,backing})=>stroke.length>0 &&
    [...stroke,...backing].every(([x,y])=>x>=0&&y>=0&&x<width&&y<height));
}

// The active option is inside the native popup, so its surrounding padding is an
// independent Canvas backing. Keep samples away from the row text and icons.
function forceActiveSamplePoints(frame) {
  if (!frame.active || !frame.popup) return null;
  const [l,t,r,b]=frame.active.box,[pl,pt,pr,pb]=frame.popup.box;
  const [width,height]=frame.viewport;
  if (![frame.active.box,frame.popup.box].every(box=>fits(box,{width,height})) ||
      l-pl<3 || pr-r<3 || t<pt || b>pb || r-l<12 || b-t<12) return null;
  const cx=Math.floor((l+r)/2),cy=Math.floor((t+b)/2);
  return {
    row:[[Math.floor(l+3),cy],[Math.floor(r-3),cy],[cx,Math.floor(t+3)],[cx,Math.floor(b-3)]],
    backing:[[Math.floor((pl+l)/2),cy],[Math.floor((pr+r)/2),cy]],
  };
}

async function decodeForceFocusSamples(png,width,height,probes,activeProbes,frame,selector) {
  const bytes=Uint8Array.from(atob(png),c=>c.charCodeAt(0));
  const image=await createImageBitmap(new Blob([bytes],{type:'image/png'}));
  try {
    if(image.width!==width || image.height!==height) throw Error('unexpected native Signal focus PNG dimensions');
    const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
    const ctx=canvas.getContext('2d');ctx.drawImage(image,0,0);
    const rgba=ctx.getImageData(0,0,width,height).data;
    const input=document.querySelector(selector);
    const active=frame.active && document.getElementById(frame.active.node[1]);
    const popup=active?.closest('.arise-signal-channel__popup');
    const sample=([x,y],owner)=>{
      if (x<0 || y<0 || x>=width || y>=height) throw Error('offscreen native Signal sample');
      const i=4*(y*width+x);
      const hit=document.elementFromPoint(x+.5,y+.5);
      const onInput=!!input && (hit===input || input.contains(hit));
      const onActive=!!active && (hit===active || active.contains(hit));
      const onBacking=!!popup && (hit===popup || popup.contains(hit)) && !hit?.closest('[role="option"]');
      return {point:[x,y],rgba:Array.from(rgba.slice(i,i+4)),hit:owner==='input'?onInput:owner==='active'?onActive:onBacking};
    };
    const edges=probes.map(({side,stroke,backing})=>({side,stroke:stroke.map(p=>sample(p,'input')),backing:backing.map(p=>sample(p,'input'))}));
    let option=null;
    if (activeProbes) {
      const glyphs=frame.active.text.map(({box})=>{
        const [l,t,r,b]=box,buckets=new Map();
        let count=0,foreign=0;
        for (let y=Math.ceil(t-.5);y<b-.5;y++) for (let x=Math.ceil(l-.5);x<r-.5;x++) {
          const p=sample([x,y],'active');count++;
          if(!p.hit){foreign++;continue;}
          const key=p.rgba.join(','),old=buckets.get(key);
          if(old)old.count++;else buckets.set(key,{...p,count:1});
        }
        return {box,count,foreign,pixels:[...buckets.values()]};
      });
      option={row:activeProbes.row.map(p=>sample(p,'active')),backing:activeProbes.backing.map(p=>sample(p,'popup')),glyphs};
    }
    return {dimensions:[image.width,image.height],edges,option};
  } finally { image.close(); }
}

const sourceOver=(ink,backing)=>ink.slice(0,3).map((channel,i)=>
  Math.round((channel*ink[3]+backing[i]*(255-ink[3]))/255)).concat(255);
const finiteRGBA=(color)=>Array.isArray(color)&&color.length===4&&
  color.every(value=>Number.isInteger(value)&&value>=0&&value<=255);
const includesBox=(inner,outer)=>inner[0]>=outer[0]&&inner[1]>=outer[1]&&inner[2]<=outer[2]&&inner[3]<=outer[3];

function assertPaintSamples(samples,points,label) {
  assert.deepEqual(samples?.map(sample=>sample.point),points,label+' exact legal sample coordinates');
  for (const sample of samples) assert.ok(sample.hit && finiteRGBA(sample.rgba) && sample.rgba[3]===255,label+' opaque original-host pixel');
}

function assertForcedSignalPaint(state,receipt,{open,active}) {
  assert.ok(receipt?.before && receipt.after && receipt.final && receipt.png && receipt.swatches,
    'forced native focus requires original physical paint receipt');
  const frame=receipt.before,{swatches,png}=receipt;
  assert.deepEqual(receipt.after,frame,'native Signal frame changed during PNG capture');
  assert.deepEqual(receipt.final,frame,'native Signal frame changed while reading PNG');
  assert.ok(frame.same && frame.samePaintHosts && frame.focused && frame.focusVisible && frame.forced,
    'forced PNG must belong to the same focused native input and field');
  assert.deepEqual(frame.input.slice(0,1),['INPUT']);
  assert.deepEqual(frame.input.slice(2),['combobox-input','combobox']);
  assert.deepEqual(frame.viewport,[state.width,state.height,1]);
  assert.deepEqual(png.dimensions,frame.viewport.slice(0,2));
  assert.deepEqual(frame.inputBox,state.inputBox);
  assert.equal(frame.expanded,String(open));
  assert.deepEqual(frame.outline.slice(0,3),['solid','2px','-2px']);
  assert.deepEqual(frame.outline[3],swatches.Highlight[0],'actual native CSSOM Highlight role');
  assert.deepEqual(frame.outline[4],swatches.Highlight[1]);
  assert.deepEqual(frame.outline[4],state.outline[2]);
  assert.deepEqual(state.system,[swatches.Highlight[1],swatches.HighlightText[1]]);
  const highlight=swatches.Highlight[1],canvas=swatches.Canvas[1],canvasText=swatches.CanvasText[1],textInk=swatches.HighlightText[1];
  assert.ok([highlight,canvas,canvasText,textInk].every(finiteRGBA) && highlight[3]>0 &&
    [canvas,canvasText,textInk].every(color=>color[3]===255),'native system roles remain visible and paired backings/ink opaque');
  assert.deepEqual(frame.fill,swatches.Canvas,'native input has actual Canvas fill');
  assert.deepEqual(frame.fill[1],state.inputFill);
  assert.equal(frame.forcedColorAdjust,'auto','native input retains browser forced-color adjustment');
  const probes=forceFocusSamplePoints(frame);
  assert.deepEqual(probes.map(edge=>edge.side),['top','right','bottom','left'],'all actual native focus edges have legal samples');
  assert.deepEqual(png.edges.map(edge=>edge.side),probes.map(edge=>edge.side));
  const focusEvidence=[];
  for (const [i,edge] of png.edges.entries()) {
    const probe=probes[i];
    const [axis,boundary,inward]=({top:[1,frame.inputBox[1],1],right:[0,frame.inputBox[2],-1],
      bottom:[1,frame.inputBox[3],-1],left:[0,frame.inputBox[0],1]})[edge.side];
    assert.deepEqual(frame.border[edge.side],['solid','1px',...swatches.CanvasText],'actual native border is opaque CanvasText');
    assertPaintSamples(edge.stroke,probe.stroke,edge.side+' focus');
    assertPaintSamples(edge.backing,probe.backing,edge.side+' input backing');
    for (const fill of edge.backing) assert.deepEqual(fill.rgba,canvas,edge.side+' independently measured Canvas input fill');
    let minimum=Infinity;
    for (const stroke of edge.stroke) {
      const depth=(stroke.point[axis]+.5-boundary)*inward;
      const backing=depth<1?canvasText:edge.backing[0].rgba;
      assert.deepEqual(stroke.rgba,sourceOver(highlight,backing),edge.side+' original Highlight source-over measured fill/native border');
      for (const fill of edge.backing) {
        const ratio=relativePixelContrast(stroke.rgba.slice(0,3),fill.rgba.slice(0,3));
        assert.ok(ratio>=3,edge.side+' actual native focus outline contrast is at least 3:1');
        minimum=Math.min(minimum,ratio);
      }
    }
    focusEvidence.push({side:edge.side,minimum});
  }
  if (!open) {
    assert.equal(frame.popup,null,'closed forced native popup is absent');
    assert.equal(frame.active,null,'closed forced native input has no active descendant');
    assert.equal(png.option,null,'closed forced focus has no active option paint');
    return {focus:focusEvidence};
  }
  assert.ok(active && frame.active?.linked && frame.popup?.linked && frame.active.label===active,
    'forced paint belongs to the linked highlighted enabled native option');
  assert.deepEqual(frame.active.node.slice(2),['combobox-item','option']);
  assert.deepEqual(frame.active.background,swatches.Highlight);
  assert.deepEqual(frame.active.color,swatches.HighlightText);
  assert.deepEqual(frame.active.background[1],state.active[4]);
  assert.deepEqual(frame.active.color[1],state.active[5]);
  assert.deepEqual(frame.popup.box,state.popup[0]);
  assert.deepEqual(frame.popup.fill,swatches.Canvas);
  assert.equal(frame.active.forcedColorAdjust,'none','active option retains exact paired system roles');
  const optionProbes=forceActiveSamplePoints(frame);
  assert.ok(optionProbes && png.option,'actual option and independent popup backing have legal samples');
  assertPaintSamples(png.option.row,optionProbes.row,'active option fill');
  assertPaintSamples(png.option.backing,optionProbes.backing,'independent popup backing');
  for (const sample of png.option.backing) assert.deepEqual(sample.rgba,canvas,'actual popup Canvas backing');
  const expectedFill=sourceOver(highlight,png.option.backing[0].rgba);
  for (const sample of png.option.row) assert.deepEqual(sample.rgba,expectedFill,'actual Highlight over same popup Canvas');
  const fill=png.option.row[0].rgba.slice(0,3),ink=textInk.slice(0,3);
  assert.ok(relativePixelContrast(ink,fill)>=4.5,'opaque HighlightText paired against actual composited option fill');
  assert.ok(frame.active.text.length>0 && frame.active.text.every(part=>includesBox(part.box,frame.active.box)),
    'actual native option text ranges are visible inside the row');
  assert.deepEqual(png.option.glyphs.map(g=>g.box),frame.active.text.map(part=>part.box));
  const vector=ink.map((v,i)=>v-fill[i]),norm=vector.reduce((sum,v)=>sum+v*v,0);
  const textEvidence=[];
  for (const [i,glyph] of png.option.glyphs.entries()) {
    let legible=0,best=null;
    assert.deepEqual(frame.active.text[i].color,swatches.HighlightText,'actual native text owner uses HighlightText');
    const [left,top,right,bottom]=glyph.box;
    const area=(Math.ceil(right-.5)-Math.ceil(left-.5))*(Math.ceil(bottom-.5)-Math.ceil(top-.5));
    assert.ok(glyph.count===area && area>0 && glyph.foreign===0,'actual complete text range is on the original native row');
    assert.equal(glyph.pixels.reduce((sum,pixel)=>sum+pixel.count,0),glyph.count,'text pixel census is complete');
    for (const pixel of glyph.pixels) {
      assert.ok(pixel.hit && finiteRGBA(pixel.rgba) && pixel.rgba[3]===255 && Number.isInteger(pixel.count) && pixel.count>0,
        'opaque actual option glyph sample');
      const [x,y]=pixel.point,[l,t,r,b]=glyph.box;
      assert.ok(x+.5>=l && x+.5<r && y+.5>=t && y+.5<b,'actual glyph point lies inside native text range');
      const rgb=pixel.rgba.slice(0,3);
      const coverage=rgb.reduce((sum,v,j)=>sum+(v-fill[j])*vector[j],0)/norm;
      // Antialiased text is allowed only along the real opaque-ink/paint
      // segment, with integer quantization (one RGB code value), not arbitrary pixels.
      const ratio=relativePixelContrast(rgb,fill);
      if (coverage>0 && coverage<=1 &&
          rgb.every((v,j)=>Math.abs(v-Math.round(fill[j]+coverage*vector[j]))<=1) && ratio>=4.5) {
        legible+=pixel.count;
        if (!best || ratio>best.ratio) best={point:pixel.point,rgba:pixel.rgba,ratio};
      }
    }
    assert.ok(legible>=2,'each actual native text range has pixels on composited Highlight reaching 4.5:1');
    textEvidence.push({box:glyph.box,legible,best});
  }
  return {focus:focusEvidence,active:{fill,ink,pairedContrast:relativePixelContrast(ink,fill),text:textEvidence}};
}

async function captureForcedSignalPaint(api,state,expected) {
  const diagnostic={};
  try {
    diagnostic.before=await api.evaluate('window.__ariseSignal?.focusDiagnostic(true)');
    const {data}=await api.send('Page.captureScreenshot',{format:'png',fromSurface:true,captureBeyondViewport:false});
    diagnostic.after=await api.evaluate('window.__ariseSignal?.focusDiagnostic()');
    diagnostic.swatches=await api.evaluate('window.__ariseSignal?.diagnosticSwatches()');
    const points=forceFocusSamplePoints(diagnostic.before);
    const activePoints=forceActiveSamplePoints(diagnostic.before);
    const [width,height]=diagnostic.before.viewport;
    diagnostic.png=await api.evaluate(call(decodeForceFocusSamples,data,width,height,points,activePoints,diagnostic.before,inputSelector));
    diagnostic.final=await api.evaluate('window.__ariseSignal?.focusDiagnostic()');
    const evidence=assertSignalChannelFrame(state,expected,diagnostic);
    console.log('PASS: Signal forced native '+(expected.open?'open focus and active item':'closed Escape focus')+' original physical paint',JSON.stringify({
      box:diagnostic.before.inputBox,role:diagnostic.swatches.Highlight,evidence,edges:diagnostic.png.edges,option:diagnostic.png.option && {
        row:diagnostic.png.option.row,backing:diagnostic.png.option.backing,textRanges:diagnostic.png.option.glyphs.length},
    }));
  } catch (error) {
    console.error('[signal-channel forced paint diagnostic] '+JSON.stringify(diagnostic));
    throw error;
  }
}

export async function assertSignalChannelBrowser(api) {
  const snapshot = () => api.evaluate('window.__ariseSignal?.read()');
  const key = async (name, code) => {
    const packet = {key:name,code:name,windowsVirtualKeyCode:code,nativeVirtualKeyCode:code};
    const text = name==='Enter'?{text:'\r',unmodifiedText:'\r'}:{};
    await api.send('Input.dispatchKeyEvent',{type:'keyDown',...packet,...text});
    await api.send('Input.dispatchKeyEvent',{type:'keyUp',...packet});
  };
  const readUntil = (label, predicate) => api.poll(label,async () => {
    const state = await snapshot();
    return state && predicate(state) ? state : false;
  },api.health);
  const writeQuery = async query => {
    await api.evaluate(call(selector=>document.querySelector(selector).select(),inputSelector));
    await api.send('Input.insertText',{text:query});
    return readUntil('actual native combobox filters typed text',state => state.value===query && state.popup);
  };
  try {
    for (const width of [1440,320]) {
      const reduced = width===320;
      await api.viewport(width);
      await api.setMedia(false,reduced);
      if (!reduced) await api.visit('/ui/select','!!document.querySelector('+JSON.stringify(inputSelector)+')');
      await api.evaluate(call(signalProbe,root));
      await assertBrowserOutline(api.send,api.evaluate,{selector:root+' .arise-signal-channel__frame',cuts:[16,6,16,6],stroke:1});
      await api.evaluate(call(selector => {
        const input=document.querySelector(selector);
        input.scrollIntoView({block:'center',behavior:'instant'});
        const order=[...document.querySelectorAll('button,input,select,textarea,a[href],[tabindex]')]
          .filter(node=>node.tabIndex>=0 && !node.disabled && node.getClientRects().length && !node.closest('[hidden],[inert]'));
        const prior=order[order.indexOf(input)-1];
        if(!prior)throw Error('missing actual preceding native focus target');
        prior.focus({preventScroll:true});
      },inputSelector));
      await api.tab();
      const initial = {width,reduced,focused:true,value:channel.start,selected:channel.initial};
      assertSignalChannelFrame(await snapshot(),initial);
      await key('ArrowDown',40);
      await readUntil('native combobox opens its linked popup',state=>state.popup && state.focus);
      await writeQuery('echo');
      const matches = [['Echo Relay',true],['Echo Gate',false]];
      const arrow = await readUntil('both local echo matches become visible',state=>state.options.length===2);
      assert.deepEqual(arrow.options,matches);
      await key('ArrowDown',40);
      const highlighted=await readUntil('actual native active descendant skips offline channel',state=>state.active?.[0]===channel.picked);
      assertSignalChannelFrame(highlighted,{...initial,open:true,value:'echo',options:matches,active:channel.picked});
      await key('Enter',13);
      const selected = { ...initial,value:channel.picked,selected:channel.next };
      const chosen=await readUntil('trusted Enter chooses enabled channel without submitting form',
        state=>state.value===channel.picked && state.expanded==='false');
      assertSignalChannelFrame(chosen,selected);
      assert.equal(chosen.receipt,'None','native combobox selection does not submit');
      assert.ok(chosen.events.some(([type,name,trusted,onInput])=>type==='keydown'&&name==='Enter'&&trusted&&onInput));
      assert.ok(chosen.events.some(([type,,trusted,onInput])=>type==='input'&&trusted&&onInput),'actual native input event');
      await writeQuery('missing');
      const empty=await readUntil('actual no-match announcement',state=>state.empty==='No channels match.');
      assertSignalChannelFrame(empty,{...selected,open:true,value:'missing',options:[]});
      await key('Escape',27);
      assertSignalChannelFrame(await readUntil('native Escape restores selected label',state=>state.value===channel.picked&&state.expanded==='false'),selected);
      await api.click(recordSelector);
      const receipt=await readUntil('actual native submit records only the selected ID',state=>state.receipt===channel.next);
      assert.ok(receipt.events.some(([type,,trusted])=>type==='submit'&&trusted));
      await api.click(clearSelector);
      const cleared=await readUntil('native Clear restores focus to the original empty input',
        state=>state.value===''&&state.field===''&&state.focus);
      assert.ok(cleared.same && cleared.path==='/ui/select');
      assert.deepEqual(cleared.data,[['channel','']]);
      await api.click(resetSelector);
      const reset=await readUntil('actual native form reset restores default selection',
        state=>state.field===channel.initial && state.value===channel.start && state.receipt==='None');
      assertSignalChannelFrame(reset,{...initial,focused:false});
      assert.ok(reset.events.some(([type,,trusted])=>type==='reset'&&trusted));
      if (reduced) {
        await api.setMedia(true,true);
        await api.evaluate(call(selector=>document.querySelector(selector).focus({preventScroll:true}),inputSelector));
        await key('ArrowDown',40);
        const forcedOpen=await readUntil('actual forced native popup highlights enabled channel',state=>state.popup&&state.active);
        await captureForcedSignalPaint(api,forcedOpen,{...initial,focused:true,forced:true,open:true,active:forcedOpen.active[0]});
        await key('Escape',27);
        const forcedClosed=await readUntil('forced native Escape closes the linked popup',state=>state.expanded==='false');
        await captureForcedSignalPaint(api,forcedClosed,{...initial,focused:true,forced:true});
      }
      await api.evaluate('window.__ariseSignal?.cleanup()');
    }
  } finally {
    await api.evaluate('window.__ariseSignal?.cleanup()');
    await api.setMedia(false,false);
    await api.viewport(1440);
  }
}
