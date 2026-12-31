import assert from 'node:assert/strict';

const probeKey = '__ariseTechPanelPowerEntry';
const dotSelector = ':scope > [data-tech-panel-power-row] > [aria-hidden="true"] > span';
const expected = [0, 80, 160].map(delay => ({ duration: 120, delay, fill: 'backwards', easing: 'linear', frames: ['0', '1'] }));

function installProbe(key, selector, dots) {
  window[key]?.dispose();
  const host = document.querySelector(selector);
  if (!host) throw Error('missing native Tech Card for activation');
  const input = host.querySelector('input');
  const heading = host.querySelector('h3');
  let raf;
  const frames = [];
  const read = () => {
    const card = document.querySelector(selector);
    const markers = card ? [...card.querySelectorAll(dots)] : [];
    return {
      sameHost: card === host && host.isConnected,
      sameBody: (input ? card?.querySelector('input') === input : card?.querySelector('h3') === heading),
      inputFocus: !!input && document.activeElement === input,
      inputValue: input?.value,
      reduced: matchMedia('(prefers-reduced-motion: reduce)').matches,
      forced: matchMedia('(forced-colors: active)').matches,
      markers: markers.map(dot => ({
        opacity: Number(getComputedStyle(dot).opacity),
        animations: dot.getAnimations().map(animation => {
          const animationEffect = animation.effect;
          const { duration, delay, fill, easing } = animationEffect.getTiming();
          return {
            own: animationEffect.target === dot,
            running: animation.pending || animation.playState === 'running',
            duration, delay, fill, easing,
            frames: animationEffect.getKeyframes().map(frame => String(frame.opacity)),
          };
        }),
      })),
    };
  };
  let focus = null;
  const onFocus = (event) => {
    if (event.target !== input) return;
    const snapshot = read();
    focus = {
      trusted: event.isTrusted,
      active: snapshot.inputFocus,
      running: snapshot.markers.flatMap(x => x.animations).filter(x => x.running).length,
    };
  };
  // Capture before the native owner bubble listener cancels its own leases.
  input?.addEventListener('focusin', onFocus, true);
  const deadline = performance.now() + 3500;
  const collect = () => {
    const receipt = read();
    if (receipt.markers.length) frames.push(receipt);
    if (frames.length < 96 && performance.now() < deadline) raf = requestAnimationFrame(collect);
  };
  raf = requestAnimationFrame(collect);
  window[key] = {
    snapshot() { return { current: read(), frames, focus }; },
    dispose() {
      cancelAnimationFrame(raf);
      input?.removeEventListener('focusin', onFocus, true);
    },
  };
}

const start = (api, selector) => api.evaluate('('+installProbe.toString()+')('+[probeKey, selector, dotSelector].map(x => JSON.stringify(x)).join(',')+')');
const read = api => api.evaluate('window['+JSON.stringify(probeKey)+'].snapshot()');
const stop = api => api.evaluate('(() => { const key='+JSON.stringify(probeKey)+';window[key]?.dispose();delete window[key]; })()');
const wait = (api, label, predicate) => api.poll(label, async()=>{const x=await read(api);return predicate(x)?x:null;}, api.health??(()=>{}));
const owned = receipt => receipt.markers.flatMap(dot => dot.animations);
const hasEntry = result => result.frames.some(frame => frame.markers.length===3 && frame.markers.every(dot=>dot.animations.length===1));
const finished = result => result.current.markers.length===3 && result.current.markers.every(dot=>dot.opacity===1&&dot.animations.length===0);

export function assertTechNativeEntryReceipt(result, label) {
  const frame=result.frames.find(x=>x.markers.length===3 && x.markers.every(dot=>dot.animations.length===1));
  assert.ok(frame,label+' all three actual native animation instances');
  assert.ok(frame.sameHost&&frame.sameBody,label+' same native Card/body during entry');
  const actual=frame.markers.map(dot=>{
    const {own,running,...timing}=dot.animations[0];
    assert.equal(own,true,label+' actual native dot owns animation');
    assert.equal(running,true,label+' observed active animation');
    return timing;
  });
  assert.deepEqual(actual,expected,label+' exact finite native delay and easing');
  assert.ok(result.frames.some(x=>{
    const [a,b,c]=x.markers.map(dot=>dot.opacity);
    return a>b&&b>=c && a>0&&c<1;
  }),label+' real visual opacity stagger, not only declared timing');
  assert.ok(finished(result)&&result.current.sameHost&&result.current.sameBody,label+' no retained motion or changed host after activation');
  return { timing:actual, opacities:result.current.markers.map(x=>x.opacity) };
}
export function assertStaticReceipt(result,label) {
  assert.ok(finished(result)&&result.current.sameHost&&result.current.sameBody,label+' unaltered native static Card');
  assert.ok(result.frames.length>0,label+' captured real static frames');
  assert.ok(result.frames.every(x=>owned(x).length===0 && x.markers.every(dot=>dot.opacity===1)),label+' no entry or replay');
}

export async function assertPackedTechPowerEntry(api) {
  const card='#tech-power-entry-card',trigger='#tech-power-entry-toggle',reset='#tech-power-entry-reset',effect='#tech-power-entry-effects';
  const chooseMedia=(reduced,forced)=>api.send('Emulation.setEmulatedMedia',{features:[
    {name:'prefers-reduced-motion',value:reduced?'reduce':'no-preference'},
    {name:'forced-colors',value:forced?'active':'none'},
  ]});
  const initial=await api.evaluate('({x:scrollX,y:scrollY,reduced:matchMedia("(prefers-reduced-motion: reduce)").matches,forced:matchMedia("(forced-colors: active)").matches})');
  const sampleStatic=async label=>{
    await api.settle();await api.settle();
    const x=await wait(api,label,result=>result.frames.length>0&&finished(result));
    assertStaticReceipt(x,label);return x;
  };
  try {
    await chooseMedia(false,false);
    await start(api,card);await api.click(trigger);
    await wait(api,'real Tech native activation started',hasEntry);
    const first=await wait(api,'real Tech native activation ends',finished);
    const timing=assertTechNativeEntryReceipt(first,'packed Tech entry');
    await api.click(trigger);await start(api,card);await api.click(trigger);
    await sampleStatic('same Card row remove/re-add cannot replay');

    await api.click(reset);await start(api,card);await api.click(trigger);
    await wait(api,'real Tech entry before keyboard interruption',x=>hasEntry(x)&&owned(x.current).some(a=>a.running));
    await api.key('Tab','Tab',9);
    const focused=await wait(api,'trusted Tab interrupts actual Tech power lights',x=>x.focus&&finished(x));
    assert.equal(focused.focus.trusted,true,'actual native focusin');
    assert.equal(focused.focus.active,true,'trusted keyboard focus target');
    assert.ok(focused.focus.running>0,'captured at least one in-flight owned animation before interruption');
    assert.equal(focused.current.inputFocus,true);
    assert.equal(focused.current.inputValue,'caller');
    assert.ok(focused.current.sameHost&&focused.current.sameBody,'trusted interruption never replaces the caller');

    await api.click(reset);await start(api,card);await api.click(trigger);
    await wait(api,'real Tech entry before preference interruption',x=>hasEntry(x)&&owned(x.current).some(a=>a.running));
    await chooseMedia(true,true);
    const media=await wait(api,'live reduced/forced Tech entry cancellation',x=>x.current.reduced&&x.current.forced&&finished(x));
    assert.ok(media.current.sameHost&&media.current.sameBody,'live accessibility preference never replaces the caller');
    assert.ok(media.frames.some(x=>owned(x).some(a=>a.running)),'actual animation active before preference transition');
    await start(api,card);await chooseMedia(false,false);
    await sampleStatic('restoring preference does not re-arm entry');

    await api.click(reset);await api.click(effect);await start(api,card);await api.click(trigger);
    await sampleStatic('FX-off first activation is immediately static');
    await api.click(effect);await sampleStatic('restoring FX on consumed owner cannot replay');
    console.log('PASS: actual packed Tech Panel finite one-shot 0/80/160ms native opacity activation, trusted Tab and live reduced/forced interruption, immediate FX-off, no caller replacement/replay '+JSON.stringify({ ...timing, focus:focused.focus, final:media.current.markers.map(x=>x.opacity) }));
  } finally {
    await stop(api);
    await api.click(reset);
    await chooseMedia(initial.reduced,initial.forced);
    await api.evaluate('window.scrollTo({left:'+initial.x+',top:'+initial.y+',behavior:"instant"})');
  }
}

export async function assertGalleryTechPowerEntry(api) {
  const card='[data-showcase-family="tech-panel"] [data-type][data-size]';
  const initial=await api.evaluate('(() => { const field=document.querySelector('+JSON.stringify(api.typeField)+'),fx=document.querySelector('+JSON.stringify(api.effectsButton)+');return {type:field?.value,fx:fx?.getAttribute("aria-pressed"),x:scrollX,y:scrollY,reduced:matchMedia("(prefers-reduced-motion: reduce)").matches,forced:matchMedia("(forced-colors: active)").matches}; })()');
  assert.deepEqual(initial.reduced||initial.forced,false,'normal actual gallery media');
  assert.equal(initial.type,'outline','entry witness must precede first solid gallery paint');
  const choose=type=>api.evaluate('(() => { const field=document.querySelector('+JSON.stringify(api.typeField)+');field.value='+JSON.stringify(type)+';field.dispatchEvent(new Event("change",{bubbles:true})); })()');
  await start(api,card);
  try {
    if(initial.fx==='false')await api.click(api.effectsButton);
    await choose('solid');
    await wait(api,'actual gallery Tech owner starts native activation',hasEntry);
    const receipt=await wait(api,'actual gallery Tech owner reaches static',finished);
    const proof=assertTechNativeEntryReceipt(receipt,'gallery Tech entry');
    console.log('PASS: actual System Tech Panel native in-flow activation, same Card and heading, final no retained motion '+JSON.stringify(proof));
  } finally {
    await stop(api);
    await choose(initial.type);
    if(initial.fx==='false')await api.click(api.effectsButton);
    await api.poll('restored exact Tech showcase controls',async()=>api.evaluate('(() => { const field=document.querySelector('+JSON.stringify(api.typeField)+'),fx=document.querySelector('+JSON.stringify(api.effectsButton)+');return field?.value==='+JSON.stringify(initial.type)+'&&fx?.getAttribute("aria-pressed")==='+JSON.stringify(initial.fx)+'; })()'));
    await api.settle();
    await api.evaluate('window.scrollTo({left:'+initial.x+',top:'+initial.y+',behavior:"instant"})');
  }
}
