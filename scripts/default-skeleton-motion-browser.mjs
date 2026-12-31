import assert from 'node:assert/strict';

const pulseName = /^(?:pulse|arise-skeleton-default-pulse)$/;
const waveName = 'arise-skeleton-wave';

function readNativeSkeletons(pulseSelector, waveSelector) {
  const animation = (native, target) => ({
    name: native.animationName,
    state: native.playState,
    currentTime: native.currentTime,
    duration: native.effect.getTiming().duration,
    infinite: native.effect.getTiming().iterations === Infinity,
    ownsTarget: native.effect.target === target,
  });
  const sample = selector => {
    const node = document.querySelector(selector);
    if (!node) return null;
    const frame = node.getBoundingClientRect();
    const style = getComputedStyle(node);
    const wave = node.querySelector(':scope > .arise-skeleton__wave');
    return {
      tag: node.tagName,
      type: node.dataset.type,
      busy: node.getAttribute('aria-busy'),
      live: node.getAttribute('aria-live'),
      tabIndex: node.getAttribute('tabindex'),
      leaked: node.hasAttribute('effects') || node.hasAttribute('animated'),
      box: [frame.width, frame.height],
      opacity: Number(style.opacity),
      animations: node.getAnimations().map(native => animation(native, node)),
      wave: wave && {
        aria: wave.getAttribute('aria-hidden'),
        display: getComputedStyle(wave).display,
        transform: getComputedStyle(wave).transform,
        animations: wave.getAnimations().map(native => animation(native, wave)),
      },
    };
  };
  return {
    pulse: sample(pulseSelector),
    wave: sample(waveSelector),
    width: innerWidth,
    client: document.documentElement.clientWidth,
    scroll: document.documentElement.scrollWidth,
    reduced: matchMedia('(prefers-reduced-motion: reduce)').matches,
    forced: matchMedia('(forced-colors: active)').matches,
  };
}

const restoreMedia = '(function(){return {x:scrollX,y:scrollY,width:innerWidth,reduced:matchMedia("(prefers-reduced-motion: reduce)").matches,forced:matchMedia("(forced-colors: active)").matches};})()';
const expression = (p,w) => '('+readNativeSkeletons.toString()+')('+JSON.stringify(p)+','+JSON.stringify(w)+')';
const nameOf = ({name}) => name;
const knownPulse = s => s.pulse?.animations.filter(a=>pulseName.test(a.name)) ?? [];
const knownWave = s => s.wave?.wave?.animations.filter(a=>a.name===waveName) ?? [];
const live = s => knownPulse(s).length===1&&knownWave(s).length===1;
const off = s => !!s.pulse&&!!s.wave&&knownPulse(s).length===0&&knownWave(s).length===0;

export function assertDefaultSkeletonReceipt(state, mode, label, comparable) {
  const {pulse,wave}=state;
  assert.ok(pulse&&wave,label+' actual two native loading nodes');
  for (const [type,n] of [['pulse',pulse],['wave',wave]]) {
    assert.equal(n.tag,'DIV',label+' native DIV');
    assert.equal(n.type,type,label+' unchanged native type');
    assert.equal(n.busy,'true',label+' native aria-busy');
    assert.equal(n.live,'polite',label+' native live state');
    assert.equal(n.tabIndex,null,label+' no fake focusable placeholder');
    assert.equal(n.leaked,false,label+' no public motion prop leak');
    assert.ok(n.box.every(value=>value>0),label+' nonempty actual geometry');
  }
  if(comparable)assert.deepEqual([pulse.box,wave.box],[comparable.pulse.box,comparable.wave.box],label+' identical quiet geometry');
  assert.ok(state.scroll<=state.client&&state.client<=state.width,label+' no real viewport overflow');
  if (mode==='normal') {
    assert.equal(state.reduced||state.forced,false,label+' normal browser media');
    const [livePulse]=knownPulse(state);
    const [liveWave]=knownWave(state);
    assert.equal(knownPulse(state).length,1,label+' one generated native pulse');
    assert.equal(knownWave(state).length,1,label+' one generated native wave');
    for(const [anim,duration] of [[livePulse,2000],[liveWave,1800]]){
      assert.equal(anim.ownsTarget,true,label+' actual target owned by its decoration');
      assert.equal(anim.state,'running',label+' real running CSS animation');
      assert.equal(anim.duration,duration,label+' original motion timing');
      assert.equal(anim.infinite,true,label+' continued while loading');
    }
    assert.equal(wave.wave.aria,'true',label+' only decorative wave');
    assert.equal(wave.animations.filter(a=>pulseName.test(a.name)).length,0,label+' no leaked pulse on wave host');
  } else {
    assert.equal(pulse.animations.length+wave.animations.length+(wave.wave?.animations.length??0),0,label+' actual static owned paint');
    assert.equal(pulse.opacity,1,label+' visible quiet pulse surface');
    if(mode==='opt-out') assert.equal(wave.wave,null,label+' no generated wave child when opted out');
    else {
      assert.equal(state.reduced||state.forced,true,label+' actual active MediaQuery');
      assert.equal(wave.wave?.display,'none',label+' wave decoration suppressed by actual CSS');
    }
  }
  return {width:state.width,pulse:pulse.box,wave:wave.box,pulseAnimations:pulse.animations.map(nameOf),waveAnimations:wave.wave?.animations.map(nameOf)??[]};
}

async function wait(api, read, label, accept) {
  return api.poll(label, async()=>{ const state=await read(); return accept(state)?state:null; },api.health??(()=>{}));
}
async function progress(api, read, start, label) {
  const a=knownPulse(start)[0].currentTime;
  const b=knownWave(start)[0].currentTime;
  return wait(api,read,label,s=>live(s)&&Number.isFinite(a)&&Number.isFinite(b)
    &&knownPulse(s)[0].currentTime>a&&knownWave(s)[0].currentTime>b&&s.wave.wave.transform!==start.wave.wave.transform);
}

export async function assertPackedDefaultSkeletonOwnership(api) {
  const p='#consumer-skeleton-pulse', w='#consumer-skeleton-wave';
  const read=()=>api.evaluate(expression(p,w));
  const initial=await api.evaluate(restoreMedia);
  const media=async(forced,reduced)=>{
    await api.send('Emulation.setEmulatedMedia',{features:[{name:'forced-colors',value:forced?'active':'none'},{name:'prefers-reduced-motion',value:reduced?'reduce':'no-preference'}]});
    await api.settle();
  };
  const control=async id=>{await api.click(id);await api.settle();};
  const hot=[];
  try {
    await media(false,false);
    for(const width of [1440,320]){
      await api.viewport(width);
      const first=await wait(api,read,'packed native Default Skeleton begins '+width,live);
      const next=await progress(api,read,first,'packed actual pulse and wave native timelines '+width);
      hot.push(assertDefaultSkeletonReceipt(next,'normal','packed normal '+width));
      await api.evaluate('window.__ariseSkeletonOwnership={p:document.querySelector('+JSON.stringify(p)+'),w:document.querySelector('+JSON.stringify(w)+')};'+
        'window.__ariseSkeletonOwnership.anim=window.__ariseSkeletonOwnership.p.getAnimations()[0];true');
      await control('#consumer-skeleton-rerender');
      assert.equal(await api.evaluate('window.__ariseSkeletonOwnership.p.getAnimations()[0]===window.__ariseSkeletonOwnership.anim'),true,
        'ordinary rerender does not replay the owned pulse');
      for(const [name,id] of [['animated=false','#consumer-skeleton-animated'],['effects=off','#consumer-skeleton-effects']]){
        await control(id);
        assertDefaultSkeletonReceipt(await wait(api,read,'packed '+name+' '+width,off),'opt-out','packed '+name+' '+width,next);
        await control(id);
        assertDefaultSkeletonReceipt(await wait(api,read,'packed restores normal '+name,live),'normal','packed explicit restore '+width,next);
      }
      for(const [forced,reduced] of [[true,false],[false,true]]){
        await media(forced,reduced);
        const s=await wait(api,read,'packed preference quiet '+width,s=>off(s)&&s.forced===forced&&s.reduced===reduced);
        assertDefaultSkeletonReceipt(s,'media','packed preference '+width,next);
        await media(false,false);
        assertDefaultSkeletonReceipt(await wait(api,read,'packed restores preferences',live),'normal','packed preference restore '+width,next);
      }
      assert.deepEqual(await api.evaluate('(() => { const p=document.querySelector('+JSON.stringify(p)+'),w=document.querySelector('+JSON.stringify(w)+'),raw=document.querySelector("[data-skeleton-raw]");return [p===window.__ariseSkeletonOwnership.p,w===window.__ariseSkeletonOwnership.w,p.dataset.skeletonRef,w.dataset.skeletonRef,raw?.textContent,!document.querySelector("#consumer-skeleton-raw .arise-skeleton__wave"),document.querySelector("#consumer-skeleton-caller").getAnimations().some(a=>a.animationName==="bounce")];})()'),
        [true,true,'DIV','DIV','Native raw body',true,true], 'actual native caller/geometry/ref and custom class ownership remain');
    }
    await control('#consumer-skeleton-loaded');
    assert.equal(await api.evaluate('!document.querySelector("#consumer-skeleton-completion") && document.querySelector("#consumer-skeleton-complete-child")?.tagName==="BUTTON"'),true,
      'loaded content returns the original native child without busy wrapper');
    await control('#consumer-skeleton-complete-child');
    assert.equal(await api.evaluate('document.querySelector("#consumer-skeleton-complete-child")?.textContent'),'Loaded: 1','trusted native completed child remains interactive');
    await control('#consumer-skeleton-loaded');
    console.log('PASS: actual installed Default Skeleton owns one native pulse/wave, explicit opt-outs/preferences stay static, caller/raw/loaded and refs retained '+JSON.stringify(hot));
  } finally {
    await api.evaluate('delete window.__ariseSkeletonOwnership');
    await media(initial.forced,initial.reduced);
    await api.viewport(initial.width);
    await api.evaluate('window.scrollTo({left:'+initial.x+',top:'+initial.y+',behavior:"instant"})');
  }
}

export async function assertGalleryDefaultSkeletonOwnership(api) {
  const p='[data-skeleton-motion-demo="pulse"]', w='[data-skeleton-motion-demo="wave"]';
  const button='.arise-docs-showcase-controls button[aria-label="Effects"]';
  const read=()=>api.evaluate(expression(p,w));
  const initial=await api.evaluate(restoreMedia);
  await api.visit('/ui/skeleton','!!document.querySelector('+JSON.stringify(p)+')&&!!document.querySelector('+JSON.stringify(w)+')');
  const effects=async()=>api.evaluate('document.querySelector('+JSON.stringify(button)+')?.getAttribute("aria-pressed")');
  const original=await effects();
  assert.ok(original==='false'||original==='true','native Effects control mounted');
  const show=async on=>{
    if((await effects()==='true')!==on){
      await api.click(button);
      await api.poll('native Skeleton Effects state',async()=>(await effects()==='true')===on);
    }
    await api.settle();
  };
  const receipts=[];
  try{
    await api.setMedia(false,false);await show(true);
    for(const width of [1440,320]){
      await api.viewport(width);
      const first=await wait(api,read,'actual gallery Skeleton live '+width,live);
      const normal=await progress(api,read,first,'actual gallery timelines '+width);
      receipts.push(assertDefaultSkeletonReceipt(normal,'normal','gallery normal '+width));
      await api.evaluate('window.__ariseSkeletonOwnership=[document.querySelector('+JSON.stringify(p)+'),document.querySelector('+JSON.stringify(w)+')];true');
      await show(false);
      assertDefaultSkeletonReceipt(await wait(api,read,'actual gallery Effects-off quiet '+width,off),'opt-out','gallery Effects-off '+width,normal);
      await show(true);
      await wait(api,read,'actual gallery Effects restores normal '+width,live);
      await api.setMedia(true,false);
      assertDefaultSkeletonReceipt(await wait(api,read,'actual gallery forced-only quiet '+width,s=>off(s)&&s.forced&&!s.reduced),'media','gallery forced only '+width,normal);
      await api.setMedia(false,true);
      assertDefaultSkeletonReceipt(await wait(api,read,'actual gallery reduced-only quiet '+width,s=>off(s)&&!s.forced&&s.reduced),'media','gallery reduced only '+width,normal);
      assert.equal(await api.evaluate('window.__ariseSkeletonOwnership[0]===document.querySelector('+JSON.stringify(p)+')&&window.__ariseSkeletonOwnership[1]===document.querySelector('+JSON.stringify(w)+')'),true,'same native gallery roots across effects and media');
      await api.setMedia(false,false);
    }
    console.log('PASS: actual System Default Skeleton native sizing/quiet ownership, explicit Effects and preferences '+JSON.stringify(receipts));
  } finally {
    await api.evaluate('delete window.__ariseSkeletonOwnership');
    await api.setMedia(initial.forced,initial.reduced);
    await api.viewport(initial.width);
    await show(original==='true');
    await api.evaluate('window.scrollTo({left:'+initial.x+',top:'+initial.y+',behavior:"instant"})');
  }
}
