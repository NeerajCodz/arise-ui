import assert from 'node:assert/strict';
import { assertBrowserOutline } from './outline-pixel-contract.mjs';

const panel = '#resonance-range-lab';
const glow = panel + ' .arise-resonance-range__glow';
const firstFace = panel + ' [data-slot="slider-thumb"][data-index="0"] .arise-resonance-range__face';

function observeRange(selector) {
  const scope = document.querySelector(selector);
  const slider = scope.querySelector('[role="group"][data-slot="slider"]');
  const inputs = [...slider.querySelectorAll('input[type="range"]')];
  const form = scope.querySelector('form');
  const hidden = slider.querySelector('input[type="hidden"]');
  const control = slider.querySelector('[data-slot="slider-control"]');
  const output = slider.querySelector('output[data-slot="slider-value"]');
  const range = slider.querySelector('[data-slot="slider-track"]');
  const frame = scope.querySelector('.arise-resonance-range__frame');
  const trace = [];
  const names = ['keydown','pointerdown','pointermove','pointerup','submit','reset'];
  const record = event => {
    if (!(event.target instanceof Element) || !scope.contains(event.target)) return;
    trace.push([event.type,event.key ?? null,event.isTrusted,inputs.indexOf(event.target)]);
    if (trace.length > 40) trace.shift();
  };
  for (const name of names) scope.addEventListener(name,record,true);
  const box = node => { const { left, top, right, bottom } = node.getBoundingClientRect(); return [left,top,right,bottom]; };
  const paint = node => getComputedStyle(node,'::before').backgroundColor;
  const linked = id => id && scope.contains(document.getElementById(id));
  const focus = input => input === document.activeElement && input.matches(':focus-visible');
  const snapshot = () => {
    const swatch = document.createElement('span');
    swatch.style.cssText = 'position:absolute;visibility:hidden;forced-color-adjust:none;color:Highlight';
    scope.append(swatch);
    const highlight = getComputedStyle(swatch).color;
    swatch.style.color = 'CanvasText';
    const canvasText = getComputedStyle(swatch).color;
    swatch.remove();
    const rangeBox = box(range);
    return {
      viewport:innerWidth, noOverflow:document.documentElement.scrollWidth<=innerWidth && scope.scrollWidth<=scope.clientWidth+1,
      panel:box(scope), routeSliders:document.querySelectorAll('[data-showcase-family] [role="slider"]').length,
      group:[slider.tagName, linked(slider.getAttribute('aria-labelledby')), linked(slider.getAttribute('aria-describedby'))],
      stable:scope.querySelector('[role="group"][data-slot="slider"]')===slider &&
        slider.querySelectorAll('input[type="range"]').length===2 &&
        inputs.every((input,i)=>input.isConnected&&slider.querySelectorAll('input[type="range"]')[i]===input) &&
        scope.querySelector('form')===form && slider.querySelector('input[type="hidden"]')===hidden,
      inputs:inputs.map(input=>{
        const thumb=input.closest('[data-slot="slider-thumb"]');
        const face=thumb.querySelector('.arise-resonance-range__face');
        const bounds=box(thumb);
        const hit=document.elementFromPoint((bounds[0]+bounds[2])/2,(bounds[1]+bounds[3])/2);
        return { tag:input.tagName, type:input.type, label:input.getAttribute('aria-label'), linked:linked(input.getAttribute('aria-describedby')),
          value:input.valueAsNumber, bounds:[Number(input.min),Number(input.max),Number(input.step)], text:input.getAttribute('aria-valuetext'),
          focus:focus(input), hit:!!hit&&thumb.contains(hit), box:bounds,
          ink:paint(face), stroke:getComputedStyle(face).getPropertyValue('--_cyber-render-width').trim(),
          transition:getComputedStyle(face).transitionDuration };
      }),
      track:rangeBox,
      indicator:box(slider.querySelector('[data-slot="slider-indicator"]')),
      value:[output.tagName,output.htmlFor.value,inputs.map(input=>input.id).join(' '),output.textContent],
      field:[hidden.type,hidden.name,hidden.form===form,Array.from(new FormData(form))],
      receipt:scope.querySelector('#resonance-range-receipt').textContent,
      filter:getComputedStyle(frame).filter, frameInk:paint(frame), highlight, canvasText,
      media:[matchMedia('(forced-colors: active)').matches,matchMedia('(prefers-reduced-motion: reduce)').matches],
      trackHit:(fraction)=>{
        const x=rangeBox[0]+(rangeBox[2]-rangeBox[0])*fraction, y=(rangeBox[1]+rangeBox[3])/2;
        return control.contains(document.elementFromPoint(x,y));
      },
      trace:[...trace],
    };
  };
  window.__ariseResonance = {
    read:()=>{const {trackHit,...state}=snapshot();return {...state,trackHit:trackHit(.15)};},
    stop:()=>{for(const name of names)scope.removeEventListener(name,record,true);},
  };
}

export function assertResonanceReceipt(state, width, low, high) {
  assert.deepEqual(state.group,['DIV',true,true],'independently linked native range group');
  assert.ok(state.stable,'the two original inputs and native form field remain mounted');
  assert.equal(state.viewport,width);
  assert.ok(state.noOverflow&&state.panel[0]>=4&&state.panel[2]<=width-4&&state.routeSliders>0,
    'the stock Slider families and non-overflowing lab coexist');
  assert.deepEqual(state.inputs.map(input=>[input.tag,input.type,input.label,input.linked,input.value,input.bounds,input.text]),[
    ['INPUT','range','Minimum resonance',true,low,[0,high-20,5],low+'%'],
    ['INPUT','range','Maximum resonance',true,high,[low+20,100,5],high+'%'],
  ]);
  for(const input of state.inputs) {
    const [left,top,right,bottom]=input.box;
    assert.ok(right-left>=44&&bottom-top>=44&&left>=state.panel[0]&&right<=state.panel[2]&&input.hit,
      'each 44px native thumb remains inside the panel and hit-testable');
    assert.equal(input.transition,'0s','range motion never lags native value');
  }
  assert.equal(state.value[0],'OUTPUT');
  assert.ok(state.value[1] && state.value[1]===state.value[2],'visual value remains associated with both native inputs');
  assert.equal(state.value[3],low+'% – '+high+'%');
  assert.deepEqual(state.field,['hidden','resonance',true,[['resonance',low+'/'+high]]]);
  const [start,,end]=state.track;
  assert.ok(end>start && Math.abs(state.indicator[0]-(start+(end-start)*low/100))<1 &&
    Math.abs(state.indicator[2]-(start+(end-start)*high/100))<1,'actual indicator ends at the two values');
}

export async function assertResonanceRangeBrowser({send,evaluate,poll,settle,viewport,setMedia,visit,click,tab}) {
  const read=()=>evaluate('window.__ariseResonance.read()');
  const key=async name=>{
    const code={ArrowRight:39,End:35,PageUp:33}[name];
    const params={key:name,code:name,windowsVirtualKeyCode:code,nativeVirtualKeyCode:code};
    for(const type of ['keyDown','keyUp']) await send('Input.dispatchKeyEvent',{type,...params});
  };
  const values=(width,lo,hi)=>poll('Resonance native range '+lo+'/'+hi,async()=>{
    const state=await read(); assertResonanceReceipt(state,width,lo,hi); return state;
  });
  const inView=async()=>{
    await evaluate('document.querySelector('+JSON.stringify(panel)+').scrollIntoView({block:"center",behavior:"instant"})');
    await settle();
  };
  const requireKey=(state,name,index)=>assert.deepEqual(state.trace.filter(row=>row[0]==='keydown').at(-1),
    ['keydown',name,true,index],'trusted '+name+' reached the owner');
  await viewport(1440);
  await setMedia(false,false);
  await visit('/ui/slider','!!document.querySelector("#resonance-range-lab [data-slot=slider-thumb-input]") && !!document.querySelector("[data-showcase-family] [role=slider]")');
  await evaluate('('+observeRange.toString()+')('+JSON.stringify(panel)+')');
  try {
    for(const width of [1440,320]) {
      await viewport(width); await inView();
      assert.equal((await values(width,25,70)).filter,'none');
      if(width===1440) await assertBrowserOutline(send,evaluate,{selector:panel+' .arise-resonance-range__frame',
        cuts:[14,8,14,8],stroke:1,scroll:false});
      await click(glow); await tab();
      let state=await values(width,25,70);
      requireKey(state,'Tab',-1);
      assert.deepEqual(state.inputs.map(input=>[input.focus,input.stroke]),[[true,'3px'],[false,'1px']]);
      assert.match(state.filter,/^drop-shadow\(/);
      await key('ArrowRight'); state=await values(width,30,70); requireKey(state,'ArrowRight',0);
      await key('End'); state=await values(width,50,70); requireKey(state,'End',0);
      await tab(); state=await values(width,50,70); requireKey(state,'Tab',0); assert.equal(state.inputs[1].focus,true);
      await key('PageUp'); state=await values(width,50,90); requireKey(state,'PageUp',1);
      assert.ok(state.trackHit,'actual pointer track target must remain uncovered');
      const [left,top,right,bottom]=state.track, y=(top+bottom)/2;
      const x=fraction=>left+(right-left)*fraction;
      await send('Input.dispatchMouseEvent',{type:'mousePressed',x:x(.15),y,button:'left',buttons:1,clickCount:1});
      await send('Input.dispatchMouseEvent',{type:'mouseMoved',x:x(.35),y,button:'left',buttons:1});
      await send('Input.dispatchMouseEvent',{type:'mouseReleased',x:x(.35),y,button:'left',buttons:0,clickCount:1});
      state=await values(width,35,90);
      for(const event of ['pointerdown','pointermove','pointerup'])
        assert.ok(state.trace.some(row=>row[0]===event&&row[2]),'trusted native track '+event);
      await click(panel+' button[type="submit"]');
      state=await values(width,35,90);
      assert.equal(state.receipt,'35/90');
      assert.ok(state.trace.some(row=>row[0]==='submit'&&row[2]),'a true local form submit');
      await click(panel+' button[type="reset"]');
      state=await values(width,25,70);
      assert.equal(state.receipt,'None');
      assert.ok(state.trace.some(row=>row[0]==='reset'&&row[2]),'a true native form reset');
      if(width===320) {
        await evaluate('document.querySelector('+JSON.stringify(glow)+').focus()');
        await tab();
        await setMedia(false,true); await inView();
        state=await values(width,25,70);
        assert.deepEqual(state.media,[false,true]); assert.equal(state.filter,'none');
        assert.equal(state.inputs[0].focus,true);
        await setMedia(true,false); await inView();
        state=await values(width,25,70);
        assert.deepEqual(state.media,[true,false]); assert.equal(state.filter,'none');
        assert.deepEqual(state.inputs.map(input=>[input.focus,input.ink,input.stroke]),
          [[true,state.highlight,'3px'],[false,state.canvasText,'1px']]);
        assert.equal(state.frameInk,state.canvasText);
        await assertBrowserOutline(send,evaluate,{selector:firstFace,cuts:[6,6,6,6],stroke:3,scroll:false});
        await setMedia(false,false); await inView();
      }
      await click(glow);
    }
  } finally {
    await evaluate('window.__ariseResonance?.stop(); delete window.__ariseResonance');
    await setMedia(false,false);
    await viewport(1440);
  }
}
