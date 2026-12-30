import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import * as witness from '../neon-card-tube-browser.mjs';
import { localVisibleBottomReceipt } from '../viewport-paint-receipt.mjs';

const clone=structuredClone;
function frame(quiet=false) {
  return {
    state:{box:[531,434,787,578],viewport:[1440,900],dpr:1,fill:'rgb(30,41,59)',ink:'rgb(226,232,240)',
      edges:[['2px','solid','rgb(100,116,139)']],type:'outline',variant:'default',
      shadow:quiet?'none':'rgb(100,116,139) 0px 0px 8px',twShadow:quiet?'0 0 #0000':'0 0 8px rgb(100,116,139)',
      layers:quiet?[]:[{inset:false,lengths:[0,0,8,0],rgba:[100,116,139,115]}]},
    context:{scroll:[0,200],ancestors:[{box:[400,400,900,650],paint:{filter:'drop-shadow(rgb(34 211 238 / 0.35) 0px 0px 12px)',opacity:'1'}}],
      content:[{box:[557,458,761,482],text:'Card Title'}]},
    motion:{fonts:'loaded',finite:[],infinite:[],unknown:[]},
    hits:[{point:[535,506],unique:[['DIV card','DIV wrapper']],indexes:[0,0,0,0,0,0,0,0,0]}],
  };
}
function shifted(observation) {
  const f=clone(observation);f.state.box=[531,436,787,580];return f;
}
function samples(deltas=Array(12).fill(0)) {
  return deltas.map(d=>Array.from({length:9},()=>[30+d,48,61,255]).flat());
}
function receipt(type='outline') {
  const d=type==='outline'?[0,0,0,0,10,12,12,16,9,9,7,12]:[5,6,5,6,19,14,20,15,8,8,8,8];
  const a=frame(),b=frame(true);
  const painted=samples(d),quiet=samples();
  return {
    painted:{before:a,after:clone(a),samples:painted},
    peer:{before:b,after:clone(b),samples:quiet},
    restored:{before:clone(a),after:clone(a),samples:clone(painted)},
  };
}

test('Neon stability counts three identical actual frames only when genuine finite motion and font loading stop', () => {
  const a=frame();
  let current=witness.advanceNeonStability(null,a);
  assert.equal(current.streak,1);
  current=witness.advanceNeonStability(current,a);assert.equal(current.streak,2);
  current=witness.advanceNeonStability(current,a);assert.equal(current.streak,3);

  const filter=clone(a);filter.context.ancestors[0].paint.filter='drop-shadow(rgb(34 211 238 / 0.17) 0px 0px 8px)';
  current=witness.advanceNeonStability(current,filter);assert.equal(current.streak,1);
  const running=clone(filter);running.motion.finite=[{kind:'transition',name:'filter',playState:'running',endTime:300}];
  current=witness.advanceNeonStability(current,running);assert.equal(current.streak,0);
  current=witness.advanceNeonStability(current,running);assert.equal(current.streak,0);
  current=witness.advanceNeonStability(current,filter);assert.equal(current.streak,1);

  const fonts=clone(filter);fonts.motion.fonts='loading';
  current=witness.advanceNeonStability(current,fonts);assert.equal(current.streak,0);
  current=witness.advanceNeonStability(current,filter);assert.equal(current.streak,1);
  current=witness.advanceNeonStability(current,shifted(filter));assert.equal(current.streak,1);
  // Infinite motion is not waited on as if it had an end; any observed
  // change it causes still breaks consecutiveness and restored-pixel equality.
  const ambient=clone(filter);ambient.motion.infinite=[{name:'ambient',playState:'running',endTime:'Infinity'}];
  current=witness.advanceNeonStability(null,ambient);assert.equal(current.streak,1);
  const ambientNext=clone(ambient);ambientNext.context.ancestors[0].paint.opacity='.99';
  current=witness.advanceNeonStability(current,ambientNext);assert.equal(current.streak,1);
});

test('Neon capture refuses post-screenshot geometry, wrapper filter, content, or hit-stack drift even before thresholding', () => {
  const a=frame(),ok={before:a,after:clone(a),samples:samples()};
  assert.doesNotThrow(()=>witness.assertNeonStableCapture('A',ok));
  assert.throws(()=>witness.assertNeonStableCapture('A',{...ok,after:shifted(a)}),/Neon.*capture.*state/i);
  const filter=clone(a);filter.context.ancestors[0].paint.filter='none';
  assert.throws(()=>witness.assertNeonStableCapture('A',{...ok,after:filter}),/Neon.*capture.*state/i);
  const content=clone(a);content.context.content[0].text='changed';
  assert.throws(()=>witness.assertNeonStableCapture('A',{...ok,after:content}),/Neon.*capture.*state/i);
  const hit=clone(a);hit.hits[0].unique=[['DIV wrapper']];
  assert.throws(()=>witness.assertNeonStableCapture('A',{...ok,after:hit}),/Neon.*hit stack/i);
  const motion=clone(a);motion.motion.finite=[{name:'filter',playState:'running'}];
  assert.throws(()=>witness.assertNeonStableCapture('A',{...ok,before:motion}),/Neon.*finite motion/i);
  const fonts=clone(a);fonts.motion.fonts='loading';
  assert.throws(()=>witness.assertNeonStableCapture('A',{...ok,before:fonts}),/Neon.*fonts/i);
});

test('Neon A/B/A′ receipt permits only shadow removal then exact restoration, rejecting the observed +2px peer drift', () => {
  const good=receipt();
  assert.deepEqual(witness.compareNeonPaintReceipt(good),{inner:[0,0,0,0],near:[10,12,12,16],far:[9,9,7,12]});
  const moved=receipt();
  moved.peer.before=shifted(moved.peer.before);moved.peer.after=clone(moved.peer.before);
  assert.throws(()=>witness.compareNeonPaintReceipt(moved),/Neon.*paint-only peer/i);
  const filter=receipt();filter.peer.before.context.ancestors[0].paint.filter='none';filter.peer.after=clone(filter.peer.before);
  assert.throws(()=>witness.compareNeonPaintReceipt(filter),/Neon.*paint-only peer/i);
  const modifiedFill=receipt();modifiedFill.peer.before.state.fill='rgb(0,0,0)';modifiedFill.peer.after=clone(modifiedFill.peer.before);
  assert.throws(()=>witness.compareNeonPaintReceipt(modifiedFill),/Neon.*paint-only peer/i);
  const altered=receipt();altered.restored.samples[2][5]+=1;
  assert.throws(()=>witness.compareNeonPaintReceipt(altered),/Neon.*restored.*pixels/i);
  const alteredShadow=receipt();alteredShadow.restored.before.state.twShadow='0px';alteredShadow.restored.after=clone(alteredShadow.restored.before);
  assert.throws(()=>witness.compareNeonPaintReceipt(alteredShadow),/Neon.*restored.*state/i);
  const missing=receipt();missing.peer.samples.pop();
  assert.throws(()=>witness.compareNeonPaintReceipt(missing),/Neon.*12.*3.3/i);
});

test('Neon natural-pixel gate keeps every original inward, exterior and attenuation threshold', () => {
  assert.doesNotThrow(()=>witness.assertNeonPixels('outline',{inner:[0,0,0,0],near:[10,12,12,16],far:[9,9,7,12]}));
  // Exact upstream failure: one top-edge 3x3 sample had an 80-channel spike.
  assert.throws(()=>witness.assertNeonPixels('outline',{inner:[0,0,80,0],near:[10,12,12,16],far:[9,9,7,12]}),/outline must have no visible inward glow/);
  assert.throws(()=>witness.assertNeonPixels('outline',{inner:[0,0,0,3],near:[10,12,12,16],far:[9,9,7,12]}),/outline must have no visible inward glow/);
  assert.throws(()=>witness.assertNeonPixels('default',{inner:[5,6,1,6],near:[19,14,20,15],far:[8,8,8,8]}),/inward tube light missing/);
  assert.throws(()=>witness.assertNeonPixels('solid',{inner:[7,9,7,9],near:[34,27,3,28],far:[7,6,7,7]}),/concentrated exterior tube missing/);
  assert.throws(()=>witness.assertNeonPixels('outline',{inner:[0,0,0,0],near:[10,12,12,16],far:[0,0,7,12]}),/diffuse far halo missing/);
  assert.throws(()=>witness.assertNeonPixels('outline',{inner:[0,0,0,0],near:[10,12,12,16],far:[20,20,20,20]}),/attenuate with distance/);
  assert.throws(()=>witness.assertNeonPixels('outline',{inner:[0,0,0],near:[10,12,12,16],far:[9,9,7,12]}),/all four/);
});


// Preserved actual failed Chromium capture; only far, below-viewport bottoms
// and their document/ancestor extent and hit-stack repetitions moved by -2px.
const actualOutlineA = JSON.parse(readFileSync(new URL('./fixtures/neon-outline-a-52713093837.json', import.meta.url), 'utf8')).receipt;
const actualCapture = () => clone(actualOutlineA);
const legacyReplay={historicalFixture:true};

test('actual outline A admits only paired offscreen-bottom extent drift, retaining its complete raw receipt', () => {
  const actual=actualCapture(), unchanged=clone(actual);
  assert.deepEqual(actual.before.state.box,actual.after.state.box);
  assert.deepEqual([actual.before.context.scroll[5],actual.after.context.scroll[5]],[2819,2817]);
  assert.doesNotThrow(()=>witness.assertNeonStableCapture('A',actual,legacyReplay));
  assert.deepEqual(actual,unchanged,'normalization must never mutate the evidence');
  assert.throws(()=>witness.assertNeonStableCapture('B',actual),/Neon.*capture.*state/i);
  assert.throws(()=>witness.assertNeonStableCapture("A-prime",actual),/Neon.*capture.*state/i);
});

test('scope rejects visible, clipped, transformed, width, scroll, paint, focus, motion, or unpaired drift in actual A', () => {
  const reject=mutate=>{
    const r=actualCapture();mutate(r);
    assert.throws(()=>witness.assertNeonStableCapture('A',r,legacyReplay),/Neon.*(?:capture|finite motion|fonts)/i);
  };
  reject(r=>{r.after.state.box[0]++;});
  reject(r=>{r.after.context.content[0].box[3]++;});
  reject(r=>{r.after.context.ancestors[4].box[3]--;});
  reject(r=>{r.before.context.ancestors[7].box[3]=901;r.after.context.ancestors[7].box[3]=899;});
  reject(r=>{for(const f of [r.before,r.after])f.context.ancestors[7].paint.overflowY='hidden';});
  reject(r=>{for(const f of [r.before,r.after])f.context.ancestors[7].paint.clipPath='inset(1px)';});
  reject(r=>{for(const f of [r.before,r.after])f.context.ancestors[7].paint.transform='matrix(1,0,0,1,0,1)';});
  reject(r=>{for(const f of [r.before,r.after])f.context.ancestors[7].paint.filter='blur(1px)';});
  reject(r=>{for(const f of [r.before,r.after])f.context.ancestors[7].paint.backdropFilter='blur(1px)';});
  reject(r=>{r.before.context.ancestors[7].label.nodeId=8;r.after.context.ancestors[7].label.nodeId=9;});
  reject(r=>{r.after.context.ancestors[8]=clone(r.before.context.ancestors[8]);});
  reject(r=>{for(const f of [r.before,r.after])f.context.ancestors[7].paint.maskImage='linear-gradient(black, transparent)';});
  reject(r=>{r.after.context.ancestors[7].box[0]++;});
  reject(r=>{r.after.context.ancestors[7].box[1]++;});
  reject(r=>{r.after.context.ancestors[7].box[2]++;});
  reject(r=>{r.after.context.ancestors[7].scroll[2]--;});
  reject(r=>{r.after.context.scroll[4]--;});
  reject(r=>{r.after.context.scroll[1]++;});
  reject(r=>{r.after.context.scroll[0]++;});
  reject(r=>{r.after.context.scroll[5]--;});
  reject(r=>{r.after.context.ancestors[8].box[3]--;});
  reject(r=>{r.after.state.viewport[0]--;});
  reject(r=>{r.after.context.ancestors[11].paint.backgroundImage='none';});
  reject(r=>{r.before.context.focus={active:'Effects',focusVisible:true};r.after.context.focus={active:'other',focusVisible:true};});
  reject(r=>{r.after.hits[0].point[0]++;});
  reject(r=>{r.after.hits[0].unique[0].reverse();});
  reject(r=>{r.after.hits[4].unique[0][3].box[3]--;});
  reject(r=>{r.after.motion.finite=[{name:'filter',playState:'running'}];});
  reject(r=>{r.after.motion.unknown=[{name:'unrecognized-animation'}];});
  reject(r=>{r.after.motion.fonts='loading';});
});

function actualAWithSyntheticPeers() {
  // Only A is the real old receipt. These peers are deliberate unit controls
  // for the comparator, not a fabricated browser or pixel acceptance result.
  const A=actualCapture(), B=clone(A.after), R=clone(A.after);
  B.state.shadow='none'; B.state.twShadow='0 0 #0000'; B.state.layers=[];
  return {painted:A,peer:{before:B,after:clone(B),samples:samples()},
    restored:{before:R,after:clone(R),samples:clone(A.samples)}};
}

test('A-local exception cannot weaken raw B/A-prime geometry, actual backdrop, hits, or exact restored pixels', () => {
  const local=actualAWithSyntheticPeers();
  assert.doesNotThrow(()=>witness.compareNeonPaintReceipt(local,legacyReplay));
  const gradient=actualAWithSyntheticPeers();gradient.restored.before=clone(gradient.painted.before);
  gradient.restored.after=clone(gradient.restored.before);
  assert.throws(()=>witness.compareNeonPaintReceipt(gradient,legacyReplay),/Neon.*raw.*peer.*restored/i);
  const altered=actualAWithSyntheticPeers();altered.restored.samples[3][32]^=1;
  assert.throws(()=>witness.compareNeonPaintReceipt(altered,legacyReplay),/Neon.*restored.*pixels/i);
  const background=actualAWithSyntheticPeers();background.peer.before.context.ancestors[11].paint.backgroundImage='none';
  background.peer.after=clone(background.peer.before);
  assert.throws(()=>witness.compareNeonPaintReceipt(background,legacyReplay),/Neon.*paint-only peer/i);
});


function compactPair() {
  // Holo's reported compact schema, exercised without modifying its witness.
  let id=0;
  const outer=(tag,box,scroll)=>({tag,nodeId:++id,box,scroll,filter:'none',transform:'none',opacity:'1',overflow:'visible',
    clipPath:'none',maskImage:'none',backdropFilter:'none',perspective:'none',contain:'none',clip:'auto',position:'static',
    translate:'none',rotate:'none',scale:'none',offsetPath:'none',contentVisibility:'visible'});
  const before={viewport:[1440,900],scroll:[0,1093,1425,2819],target:[80,412,336,600],focus:{active:'Effects'},
    ancestors:[
      {...outer('DIV',[48,380,475,632],[0,0,427,252]),overflow:'hidden'},
      outer('DIV',[48,-672,1377,1646],[0,0,1329,2318]),
      outer('DIV',[0,-1093,1425,1726],[0,0,1425,2819]),
      outer('HTML',[0,-1093,1425,1726],[0,1093,1425,2819])
    ]};
  const after=clone(before);after.scroll[3]-=2;
  for(const a of after.ancestors.slice(1)){a.box[3]-=2;a.scroll[3]-=2;}
  return {before,after};
}

test('compact receipt adapter shares only the paired far ancestor bottom exception', () => {
  const {before,after}=compactPair();
  const raw=clone(after);
  assert.deepEqual(localVisibleBottomReceipt(before,after,'flat-scroll'),before);
  assert.deepEqual(after,raw);
  const reject=change=>{const a=clone(before),b=clone(after);change(a,b);
    assert.notDeepEqual(localVisibleBottomReceipt(a,b,'flat-scroll'),a);};
  reject((a,b)=>{b.target[0]++;});
  reject((a,b)=>{b.ancestors[0].box[3]--;});
  reject((a,b)=>{a.ancestors[1].box[3]=901;b.ancestors[1].box[3]=899;});
  reject((a,b)=>{a.ancestors[1].overflow=b.ancestors[1].overflow='hidden';});
  reject((a,b)=>{a.ancestors[1].clipPath=b.ancestors[1].clipPath='inset(1px)';});
  reject((a,b)=>{a.ancestors[1].transform=b.ancestors[1].transform='matrix(1,0,0,1,0,1)';});
  reject((a,b)=>{b.ancestors[1].scroll[3]--;});
  reject((a,b)=>{b.ancestors[1].nodeId++;});
  reject((a,b)=>{b.ancestors[2]=clone(a.ancestors[2]);});
  reject((a,b)=>{a.ancestors[1].filter=b.ancestors[1].filter='blur(1px)';});
  reject((a,b)=>{a.ancestors[1].maskImage=b.ancestors[1].maskImage='linear-gradient(black,transparent)';});
  reject((a,b)=>{delete a.ancestors[1].maskImage;delete b.ancestors[1].maskImage;});
  reject((a,b)=>{delete a.ancestors[1].nodeId;delete b.ancestors[1].nodeId;});
  reject((a,b)=>{delete a.ancestors[1].clipPath;delete b.ancestors[1].clipPath;});
  reject((a,b)=>{b.scroll[3]-=100;});
  reject((a,b)=>{b.scroll[1]++;});
  reject((a,b)=>{b.scroll[2]--;});
  reject((a,b)=>{b.focus.active='other';});
});


const longhandNone={translate:'none',rotate:'none',scale:'none',offsetPath:'none',contentVisibility:'visible'};
const activeLonghands={translate:'1px',rotate:'1deg',scale:'1.01',offsetPath:'path("M 0 0 L 1 1")',contentVisibility:'auto'};

// A modern-shape UNIT fixture, derived from the captured geometry (not a
// new browser receipt): give actual-schema identity and longhand fields to
// all ancestor descriptors and the corresponding repeated hit descriptors.
function modernA() {
  const r=actualCapture();
  for(const f of [r.before,r.after]){
    const slots=f.context.ancestors.map((a,index)=>({index,label:clone(a.label),box:clone(a.box)}));
    for(const [i,a] of f.context.ancestors.entries()){
      a.label.nodeId=i+1;
      Object.assign(a.paint,{clip:'auto',maskImage:'none',perspective:'none',contain:'none',...longhandNone});
    }
    for(const h of f.hits)for(const stack of h.unique)for(const item of stack){
      const slot=slots.find(x=>JSON.stringify(x.label)===JSON.stringify(item.label)&&JSON.stringify(x.box)===JSON.stringify(item.box));
      if(slot)item.label.nodeId=slot.index+1;
    }
    f.context.focus={active:{nodeId:99,tag:'BUTTON',ariaLabel:'Effects'},activeInCard:false,activeVisible:false,
      hostFocused:false,hostVisible:false,within:false};
  }
  return r;
}

test('modern nested viewport receipt requires complete measured guards and explicit old-fixture opt-in only', () => {
  const modern=modernA();
  assert.doesNotThrow(()=>witness.assertNeonStableCapture('A',modern));
  assert.throws(()=>witness.assertNeonStableCapture('A',modern,legacyReplay),/Neon.*capture.*state/i);
  assert.throws(()=>witness.assertNeonStableCapture('A',actualCapture()),/Neon.*capture.*state/i);
});

for(const [key,active] of Object.entries(activeLonghands)){
  test('modern nested receipt rejects active or missing '+key+' before projecting A', () => {
    for(const value of [active,...(key==='contentVisibility'?['hidden']:[]),undefined]){
      const r=modernA();
      for(const f of [r.before,r.after]){
        const p=f.context.ancestors[7].paint;
        if(value===undefined)delete p[key];else p[key]=value;
      }
      assert.throws(()=>witness.assertNeonStableCapture('A',r),/Neon.*capture.*state/i);
    }
    // Legacy opt-in never permits a measured active longhand.
    const old=actualCapture();
    for(const f of [old.before,old.after])f.context.ancestors[7].paint[key]=active;
    assert.throws(()=>witness.assertNeonStableCapture('A',old,legacyReplay),/Neon.*capture.*state/i);
  });
  test('compact receipt rejects active or missing '+key+' before projecting A', () => {
    for(const value of [active,...(key==='contentVisibility'?['hidden']:[]),undefined]){
      const {before,after}=compactPair();
      if(value===undefined){delete before.ancestors[1][key];delete after.ancestors[1][key];}
      else before.ancestors[1][key]=after.ancestors[1][key]=value;
      assert.notDeepEqual(localVisibleBottomReceipt(before,after,'flat-scroll'),before);
    }
  });
}

test('live Neon frame records the actual computed longhands without historical replay', () => {
  const source=readFileSync(new URL('../neon-card-tube-browser.mjs', import.meta.url),'utf8');
  for(const key of Object.keys(longhandNone))assert.match(source,new RegExp(key+':style\\.'+key+'\\b'));
  assert.match(source,/assertNeonStableCapture\(label,receipt\)/);
  assert.match(source,/compareNeonPaintReceipt\(receipt\)/);
});
