import assert from 'node:assert/strict';

// This function executes against actual mounted public Progress instances.
// Keep DOM identities and passive transition events in the test only.
function progressMotionSnapshot(specs, key, observe = false) {
  const rows = specs.map(spec => {
    const container = document.querySelector(spec.selector);
    if (!container) return null;
    const roots = [...(container.matches('[role="progressbar"]') ? [container] : []),
      ...container.querySelectorAll('[role="progressbar"]')];
    const root = roots[0];
    if (!root) return null;
    const layer = root.querySelector(':scope > [aria-hidden=true]') || root;
    const fills = [...layer.querySelectorAll(':scope > [data-arise-progress-fill]')];
    const fill = fills[0];
    if (!fill) return null;
    const caller = spec.callerSelector ? root.querySelector(spec.callerSelector) : undefined;
    return { spec, roots, root, layer, fills, fill, caller };
  });
  if (rows.some(row => !row)) return null;
  if (!window[key]) {
    const abort = new AbortController(), events = [];
    const entries = rows.map(row => ({ root: row.root, layer: row.layer, fill: row.fill, caller: row.caller }));
    window[key] = { abort, events, entries };
    if (observe) for (const { spec, root, fill } of rows) {
      for (const type of ['transitionrun','transitionstart','transitionend','transitioncancel']) {
        fill.addEventListener(type, event => {
          if (event.target !== fill) return;
          events.push({ name: spec.name, type: event.type, property: event.propertyName,
            trusted: event.isTrusted, elapsed: event.elapsedTime,
            now: root.getAttribute('aria-valuenow'), state: fill.dataset.state });
        }, { signal: abort.signal });
      }
    }
  }
  const witness = window[key];
  const probe = document.createElement('span');
  probe.style.forcedColorAdjust = 'none';
  probe.style.color = 'Highlight';
  document.body.append(probe);
  let highlight;
  try { highlight = getComputedStyle(probe).color; }
  finally { probe.remove(); }
  return {
    reduced: matchMedia('(prefers-reduced-motion: reduce)').matches,
    forced: matchMedia('(forced-colors: active)').matches,
    highlight, events: [...witness.events],
    rows: rows.map(({ spec, roots, root, layer, fills, fill, caller }, i) => {
      const prior = witness.entries[i];
      const area = layer.getBoundingClientRect(), bounds = fill.getBoundingClientRect();
      const rs = getComputedStyle(root), ls = getComputedStyle(layer), fs = getComputedStyle(fill);
      // A native range's percentage is relative to the inner track rather
      // than its physical borders; a generated Slot layer owns its own box.
      const left = area.left + (layer === root ? parseFloat(rs.borderLeftWidth) : 0);
      const right = area.right - (layer === root ? parseFloat(rs.borderRightWidth) : 0);
      return {
        name: spec.name, same: root === prior.root && layer === prior.layer &&
          fill === prior.fill && caller === prior.caller,
        rootCount: roots.length, fillCount: fills.length, rootMarker: root.hasAttribute('data-arise-progress-fill'),
        role: root.getAttribute('role'), label: root.getAttribute('aria-label'), tabIndex: root.tabIndex,
        aria: ['valuemin','valuemax','valuenow','valuetext'].map(name => root.getAttribute('aria-' + name)),
        rootState: root.dataset.state, fillState: fill.dataset.state,
        explicitUnknown: root.hasAttribute('data-indeterminate'),
        tag: root.tagName, fillTag: fill.tagName,
        callerIntact: caller ? caller.parentElement === root && caller.getBoundingClientRect().width > 0 &&
          caller.getBoundingClientRect().height > 0 : !spec.caller,
        callerText: caller?.textContent ?? null,
        overflow: rs.overflowX, width: right - left, fillWidth: bounds.width, fillHeight: bounds.height,
        visibleFill: Math.max(0, Math.min(right, bounds.right) - Math.max(left, bounds.left)),
        offset: new DOMMatrixReadOnly(fs.transform === 'none' ? undefined : fs.transform).m41,
        visibility: fs.visibility, transition: fs.transitionProperty, duration: fs.transitionDuration,
        activeTransforms: fill.getAnimations().filter(animation => animation.transitionProperty === 'transform' &&
          (animation.pending || animation.playState === 'running')).length,
        color: fs.backgroundColor, adjust: fs.forcedColorAdjust, trackPaint: rs.backgroundColor,
        pointer: layer === root ? null : ls.pointerEvents,
      };
    }),
  };
}

export function assertProgressMotionRows(snapshot, specs, { value, indeterminate, reduced, forced, baseline }) {
  assert.deepEqual([snapshot.reduced,snapshot.forced], [reduced,forced], 'actual display preferences');
  assert.deepEqual(snapshot.rows.map(row => row.name), specs.map(spec => spec.name), 'actual ordered Progress tracks');
  const unknown = value === null || indeterminate;
  const fraction = unknown ? 0 : value / 20;
  const stationary = unknown || reduced || forced;
  for (const [i, row] of snapshot.rows.entries()) {
    const spec = specs[i], evidence = row.name + ': ' + JSON.stringify(row);
    assert.equal(row.same, true, evidence + ': native root or generated fill replaced');
    assert.deepEqual([row.rootCount,row.fillCount,row.rootMarker], [1,1,false], evidence);
    assert.deepEqual([row.tag,row.fillTag,row.role,row.label,row.tabIndex],
      [spec.inline ? 'SPAN' : 'DIV',spec.inline ? 'SPAN' : 'DIV','progressbar',spec.label,-1], evidence);
    assert.deepEqual(row.aria, ['0','20',unknown ? null : String(value),
      unknown ? null : value + ' of 20 ' + spec.units], evidence + ': actual numeric semantics');
    const state = unknown ? 'indeterminate' : value === 20 ? 'complete' : 'loading';
    assert.deepEqual([row.rootState,row.fillState,row.explicitUnknown], [state,state,indeterminate], evidence);
    assert.ok(row.width > 0 && row.fillHeight > 0 && Math.abs(row.fillWidth - row.width) <= 1, evidence + ': actual range layout');
    if (spec.inline) {
      assert.deepEqual([row.pointer,row.overflow,row.callerIntact,row.callerText],
        ['none','visible',true,spec.caller], evidence + ': caller-owned inline content/style');
    }
    if (baseline) {
      const before = baseline.rows[i];
      assert.ok(Math.abs(row.width - before.width) <= 1 && Math.abs(row.fillHeight - before.fillHeight) <= 1,
        evidence + ': track dimensions changed');
    }
    assert.ok(Math.abs(row.offset - row.fillWidth * (fraction - 1)) <= 1, evidence + ': normalized offset');
    assert.ok(Math.abs(row.visibleFill - row.width * fraction) <= 1, evidence + ': visible fraction');
    assert.equal(row.visibility, unknown ? 'hidden' : 'visible', evidence + ': unknown paint');
    assert.equal(row.activeTransforms, 0, evidence + ': still transitioning');
    if (stationary) {
      assert.equal(row.transition, 'none', evidence + ': immediate update');
    } else {
      assert.deepEqual([row.transition,row.duration], ['transform','0.15s'], evidence + ': normal transform cadence');
    }
    if (forced) {
      assert.equal(row.adjust, 'none', evidence + ': only generated fill opts into system ink');
      assert.equal(row.color, snapshot.highlight, evidence + ': actual system Highlight fill');
      assert.notEqual(row.color, row.trackPaint, evidence + ': forced range lost against track');
    }
  }
}

export function assertDeterminateTransitionTrace(events, specs, value) {
  assert.equal(events.length, specs.length * 3, 'expected only native range transition events');
  for (const spec of specs) {
    const rows = events.filter(event => event.name === spec.name);
    assert.deepEqual(rows.map(event => event.type), ['transitionrun','transitionstart','transitionend'], spec.name);
    for (const [i, event] of rows.entries()) {
      assert.deepEqual([event.property,event.trusted,event.now,event.state],
        ['transform',true,String(value),'loading'], spec.name + ': actual transform transition');
      assert.ok(Math.abs(event.elapsed - (i === 2 ? .15 : 0)) <= .005, spec.name + ': real transition duration');
    }
  }
}

export function assertNoRangeTransition(events) {
  assert.deepEqual(events, [], 'unexpected native transition on an immediate range change');
}

async function cleanupProgressMotion(evaluate, key) {
  await evaluate('(() => { window[' + JSON.stringify(key) + ']?.abort.abort(); delete window[' + JSON.stringify(key) + ']; })()');
}

export async function assertGalleryProgressMotion({ evaluate, poll, setMedia, versions }) {
  const specs = versions.map(name => ({ name, selector: '[data-showcase-family="' + name + '"]',
    label: name.replaceAll('-', ' ') + ' objective progress', units: 'objectives', inline: false }));
  const key = '__ariseGalleryProgressMotionWitness';
  const read = () => evaluate('(' + progressMotionSnapshot.toString() + ')(' + JSON.stringify(specs) + ',' + JSON.stringify(key) + ')');
  const normalOptions = { value: 13, indeterminate: false, reduced: false, forced: false };
  let failure;
  try {
    assert.equal(await evaluate('location.pathname'), '/ui/progress');
    const normal = await poll('actual generated gallery Progress ranges', read);
    assertProgressMotionRows(normal, specs, normalOptions);
    await setMedia(false, true);
    assertProgressMotionRows(await read(), specs, { ...normalOptions, reduced: true, baseline: normal });
    await setMedia(true, false);
    assertProgressMotionRows(await read(), specs, { ...normalOptions, forced: true, baseline: normal });
    await setMedia(false, false);
    assertProgressMotionRows(await read(), specs, { ...normalOptions, baseline: normal });
  } catch (error) {
    failure = error;
    throw error;
  } finally {
    const errors = [];
    try { await setMedia(false, false); } catch (error) { errors.push(error); }
    try { await cleanupProgressMotion(evaluate, key); } catch (error) { errors.push(error); }
    if (errors.length) throw new AggregateError(failure ? [failure,...errors] : errors, 'gallery Progress motion cleanup failed');
  }
}

export async function assertPackedProgressMotion({ send, evaluate, click, poll, settle, health }) {
  const specs = [
    { name: 'default', selector: '#progress-motion-default', label: 'Packed motion default', units: 'samples', inline: false },
    { name: 'inline', selector: '#progress-motion-inline', label: 'Packed motion inline', units: 'samples', inline: true,
      caller: 'Caller inline motion', callerSelector: '#progress-motion-inline-label' },
  ];
  const key = '__arisePackedProgressMotionWitness';
  const read = () => evaluate('(' + progressMotionSnapshot.toString() + ')(' + JSON.stringify(specs) + ',' + JSON.stringify(key) + ',true)');
  const clearTrace = () => evaluate('window[' + JSON.stringify(key) + '].events.length = 0');
  const setMedia = async (forced, reduced) => {
    await send('Emulation.setEmulatedMedia', { features: [
      { name: 'forced-colors', value: forced ? 'active' : 'none' },
      { name: 'prefers-reduced-motion', value: reduced ? 'reduce' : 'no-preference' },
    ] });
    await settle();
  };
  function reached(state, value, indeterminate) {
    const now = indeterminate || value === null ? null : String(value);
    return state?.rows.every(row => row.aria[2] === now && row.explicitUnknown === indeterminate);
  }
  function atRest(state, value) {
    return state.rows.every(row => row.activeTransforms === 0 &&
      Math.abs(row.offset - row.fillWidth * (value / 20 - 1)) <= 1);
  }
  const waitValue = (value, indeterminate) => poll('actual packed Progress state ' + value + ' unknown=' + indeterminate, async () => {
    const state = await read();
    return reached(state,value,indeterminate) ? state : null;
  }, health);
  const restoreKnown = () => click('#progress-motion-restore');
  let failure, normal;
  try {
    await setMedia(false, false);
    normal = await waitValue(13,false);
    assertProgressMotionRows(normal, specs, { value:13, indeterminate:false, reduced:false, forced:false });
    await clearTrace();
    await click('#progress-motion-fraction');
    const settled = await poll('real packed Progress transform transition end', async () => {
      const state = await read();
      return reached(state,7.5,false) && atRest(state,7.5) &&
        state.events.filter(event => event.type === 'transitionend').length >= specs.length ? state : null;
    }, health);
    assertProgressMotionRows(settled, specs, { value:7.5, indeterminate:false, reduced:false, forced:false, baseline:normal });
    assertDeterminateTransitionTrace(settled.events,specs,7.5);

    const immediate = async ({ selector, value, indeterminate, reduced, forced }) => {
      await clearTrace();
      await click(selector);
      // Wait only for the semantic state change, never for paint to settle.
      const state = await waitValue(value,indeterminate);
      assertProgressMotionRows(state,specs,{value,indeterminate,reduced,forced,baseline:normal});
      // Observe actual transitionrun/start if a browser scheduled one for the
      // next rendering frame. Stillness must hold without a sleeping timer.
      await settle();
      const after = await read();
      assertProgressMotionRows(after,specs,{value,indeterminate,reduced,forced,baseline:normal});
      assertNoRangeTransition(after.events);
    };
    await immediate({selector:'#progress-motion-unknown',value:7.5,indeterminate:true,reduced:false,forced:false});
    await restoreKnown();
    const restored = await poll('real known Progress restored', async () => {
      const state = await read();
      return reached(state,13,false) && atRest(state,13) ? state : null;
    }, health);
    assertProgressMotionRows(restored,specs,{value:13,indeterminate:false,reduced:false,forced:false,baseline:normal});
    // Drain the prior actual transitionend rendering frame before measuring
    // the next immediate known-to-null change.
    await settle();
    await immediate({selector:'#progress-motion-null',value:null,indeterminate:false,reduced:false,forced:false});
    for (const {reduced,forced} of [{reduced:true,forced:false},{reduced:false,forced:true}]) {
      await setMedia(forced,reduced);
      await immediate({selector:'#progress-motion-restore',value:13,indeterminate:false,reduced,forced});
      await immediate({selector:'#progress-motion-fraction',value:7.5,indeterminate:false,reduced,forced});
      await immediate({selector:'#progress-motion-unknown',value:7.5,indeterminate:true,reduced,forced});
    }
  } catch (error) {
    failure = error;
    throw error;
  } finally {
    const errors = [];
    try {
      await setMedia(false,false);
      if (normal) {
        await restoreKnown();
        await poll('restore packed Progress fixture',async()=>{const s=await read();return reached(s,13,false)&&atRest(s,13)?s:null;},health);
      }
    } catch (error) { errors.push(error); }
    try { await cleanupProgressMotion(evaluate,key); } catch (error) { errors.push(error); }
    if (errors.length) throw new AggregateError(failure ? [failure,...errors] : errors, 'packed Progress motion cleanup failed');
  }
}
