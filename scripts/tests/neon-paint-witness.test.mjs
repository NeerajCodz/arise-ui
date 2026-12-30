import assert from 'node:assert/strict';
import test from 'node:test';
import * as witness from '../neon-card-tube-browser.mjs';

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
