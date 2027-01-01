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
    focusDiagnostic() {
      const identify = node => node && [node.tagName,node.id,node.getAttribute('data-slot'),node.getAttribute('role')];
      const style = getComputedStyle(input);
      const active = document.getElementById(input.getAttribute('aria-activedescendant') || '');
      const ancestors = [];
      for (let node=input; node; node=node.parentElement) {
        const css=getComputedStyle(node);
        ancestors.push([identify(node),rect(node),css.overflowX,css.overflowY,css.clipPath,css.opacity,css.transform]);
      }
      return {
        same:scope.querySelector('input[role="combobox"]')===input && form.elements.namedItem('channel')===field,
        input:identify(input), focused:document.activeElement===input, focusVisible:input.matches(':focus-visible'),
        forced:matchMedia('(forced-colors: active)').matches, viewport:[innerWidth,innerHeight,devicePixelRatio],
        inputBox:rect(input), expanded:input.getAttribute('aria-expanded'),
        outline:[style.outlineStyle,style.outlineWidth,style.outlineOffset,style.outlineColor,rgb(style.outlineColor)],
        fill:[style.backgroundColor,rgb(style.backgroundColor)], forcedColorAdjust:style.forcedColorAdjust,
        active:active && {node:identify(active), box:rect(active), background:getComputedStyle(active).backgroundColor,
          color:getComputedStyle(active).color, forcedColorAdjust:getComputedStyle(active).forcedColorAdjust},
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

export function assertSignalChannelFrame(state, { width, forced = false, reduced = false, focused = false, open = false, value, selected, options, active }) {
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
    assert.ok(physicalContrast(state.outline[2],state.inputFill)>=3,'actual native focus ink is discernible on input');
    if (forced) assert.deepEqual(state.outline[2],state.system[0],'actual forced native Highlight focus');
  }
  if (!open) {
    assert.equal(state.popup,null,'closed native popup is not in the top layer');
    assert.equal(state.active,null,'closed input does not expose an active option');
    return;
  }
  assert.ok(Array.isArray(state.popup) && fits(state.popup[0],state),'visible top-layer popup fits its actual viewport');
  assert.deepEqual(state.popup.slice(1),['listbox',true],'actual aria-controls points to the native popup listbox');
  if (options) assert.deepEqual(state.options,options,'vendor filtering preserves the actual disabled option');
  if (active) {
    assert.deepEqual(state.active?.slice(0,4),[active,false,true,true],'native active descendant is eligible, highlighted and hit');
    assert.ok(physicalContrast(state.active[4],state.active[5])>=4.5,'actual active option ink remains readable');
    if (forced) assert.deepEqual(state.active.slice(4),state.system,'native top-layer active item uses Highlight / HighlightText');
  }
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

async function decodeForceFocusSamples(png,width,height,probes,selector) {
  const bytes=Uint8Array.from(atob(png),c=>c.charCodeAt(0));
  const image=await createImageBitmap(new Blob([bytes],{type:'image/png'}));
  try {
    if(image.width!==width || image.height!==height) throw Error('unexpected native Signal focus PNG dimensions');
    if(!probes.length) return {dimensions:[image.width,image.height],edges:[]};
    const points=probes.flatMap(({stroke,backing})=>[...stroke,...backing]);
    const l=Math.min(...points.map(p=>p[0])),t=Math.min(...points.map(p=>p[1]));
    const w=Math.max(...points.map(p=>p[0]))-l+1,h=Math.max(...points.map(p=>p[1]))-t+1;
    const canvas=document.createElement('canvas');
    canvas.width=w;canvas.height=h;
    const ctx=canvas.getContext('2d');
    ctx.drawImage(image,-l,-t);
    const rgba=ctx.getImageData(0,0,w,h).data;
    const input=document.querySelector(selector);
    const sample=([x,y])=>{
      const i=4*((y-t)*w+x-l);
      const hit=document.elementFromPoint(x+.5,y+.5);
      return {point:[x,y],rgba:Array.from(rgba.slice(i,i+4)),onInput:!!input && (hit===input || input.contains(hit))};
    };
    return {dimensions:[image.width,image.height],edges:probes.map(({side,stroke,backing})=>
      ({side,stroke:stroke.map(sample),backing:backing.map(sample)}))};
  } finally { image.close(); }
}

async function reportForcedFocusFailure(api,state,error) {
  const alpha=state?.outline?.[2]?.[3];
  if(error?.code!=='ERR_ASSERTION'||error.message.split('\n',1)[0]!=='actual foreground paint is opaque'||
    error.expected!==255||!Number.isInteger(alpha)||alpha===255||error.actual!==alpha) return;
  const read=()=>api.evaluate('window.__ariseSignal?.focusDiagnostic()');
  const diagnostic={original:{actual:error.actual,expected:error.expected},
    cssom:{outline:state.outline,fill:state.inputFill,active:state.active?.slice(4),system:state.system}};
  try {
    diagnostic.before=await read();
    const {data}=await api.send('Page.captureScreenshot',{format:'png',fromSurface:true,captureBeyondViewport:false});
    diagnostic.after=await read();
    diagnostic.sameFrame=JSON.stringify(diagnostic.before)===JSON.stringify(diagnostic.after) &&
      diagnostic.before?.same && diagnostic.before?.focused && diagnostic.before?.focusVisible &&
      diagnostic.before?.forced && diagnostic.before?.expanded==='true' &&
      JSON.stringify(diagnostic.before?.inputBox)===JSON.stringify(state.inputBox) &&
      JSON.stringify(diagnostic.before?.outline[4])===JSON.stringify(state.outline[2]) &&
      JSON.stringify(diagnostic.before?.fill[1])===JSON.stringify(state.inputFill);
    diagnostic.swatches=await api.evaluate('window.__ariseSignal?.diagnosticSwatches()');
    const equals=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
    diagnostic.systemRole={focus:equals(state.outline[2],diagnostic.swatches.Highlight[1]),
      activeBackground:equals(state.active?.[4],diagnostic.swatches.Highlight[1]),
      activeText:equals(state.active?.[5],diagnostic.swatches.HighlightText[1])};
    const points=forceFocusSamplePoints(diagnostic.before);
    const [width,height]=diagnostic.before.viewport;
    const png=await api.evaluate(call(decodeForceFocusSamples,data,width,height,points,inputSelector));
    diagnostic.png={dimensions:png.dimensions,edges:png.edges.map(edge=>({...edge,
      comparisons:edge.stroke.flatMap(stroke=>edge.backing.map(backing=>{
        if(!diagnostic.sameFrame || !stroke.onInput || !backing.onInput ||
          stroke.rgba[3]!==255 || backing.rgba[3]!==255) return null;
        const recorded=backing.rgba.slice(0,3), ink=state.outline[2];
        const expected=recorded.map((channel,i)=>Math.round((ink[i]*alpha+channel*(255-alpha))/255));
        return {actualContrast:relativePixelContrast(stroke.rgba.slice(0,3),recorded),expectedComposite:expected,
          compositeDelta:Math.max(...recorded.map((_,i)=>Math.abs(stroke.rgba[i]-expected[i]))),
          backingMatchesFill:equals(backing.rgba,state.inputFill)};
      }))
    }))};
  } catch (cause) {
    diagnostic.diagnosticError=String(cause);
  }
  console.error('[signal-channel forced focus diagnostic] '+JSON.stringify(diagnostic));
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
        try {
          assertSignalChannelFrame(forcedOpen,{...initial,focused:true,forced:true,open:true,active:forcedOpen.active[0]});
        } catch (error) {
          await reportForcedFocusFailure(api,forcedOpen,error).catch(()=>{});
          throw error;
        }
        await key('Escape',27);
        assertSignalChannelFrame(await readUntil('forced native Escape closes the linked popup',state=>state.expanded==='false'),{...initial,focused:true,forced:true});
      }
      await api.evaluate('window.__ariseSignal?.cleanup()');
    }
  } finally {
    await api.evaluate('window.__ariseSignal?.cleanup()');
    await api.setMedia(false,false);
    await api.viewport(1440);
  }
}
