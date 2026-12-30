import assert from 'node:assert/strict';

// Observation only: install listeners on the real public controls and retain
// their actual nodes. No styles, state, synthetic inputs or timers are injected.
function installObserver(ids) {
  const rows = ids.map(id => {
    const root = document.getElementById(id);
    const thumb = root?.querySelector(':scope > [data-state].transition-transform');
    return root && thumb ? { root, thumb, events: [], clicks: [], keys: [] } : null;
  });
  if (rows.some(row => !row)) return false;
  const listeners = [];
  for (const row of rows) {
    const record = event => {
      if (event.target !== row.thumb || !['translate', 'transform'].includes(event.propertyName)) return;
      row.events.push({ type: event.type, property: event.propertyName, trusted: event.isTrusted, elapsed: event.elapsedTime });
    };
    for (const type of ['transitionrun', 'transitionstart', 'transitionend', 'transitioncancel']) {
      row.thumb.addEventListener(type, record);
      listeners.push(() => row.thumb.removeEventListener(type, record));
    }
    const click = event => row.clicks.push({ trusted: event.isTrusted, detail: event.detail });
    const key = event => row.keys.push({ trusted: event.isTrusted, code: event.code });
    row.root.addEventListener('click', click);
    row.root.addEventListener('keydown', key);
    listeners.push(() => row.root.removeEventListener('click', click), () => row.root.removeEventListener('keydown', key));
  }
  window.__ariseSwitchMotionWitness = { rows, cleanup: () => listeners.forEach(remove => remove()) };
  return true;
}

function snapshot() {
  const witness = window.__ariseSwitchMotionWitness;
  if (!witness) return null;
  const form = document.getElementById('switch-motion-fixture');
  const paint = node => {
    const style = getComputedStyle(node);
    const animations = node.getAnimations();
    return {
      property: style.transitionProperty, duration: style.transitionDuration,
      active: animations.filter(animation => typeof animation.transitionProperty === 'string')
        .map(animation => animation.transitionProperty),
      finite: animations.flatMap(animation => {
        const endTime = animation.effect?.getComputedTiming().endTime;
        return Number.isFinite(endTime) && (animation.pending || !['idle', 'finished'].includes(animation.playState))
          ? [{ name: animation.transitionProperty ?? animation.animationName ?? animation.constructor.name,
            endTime, playState: animation.playState, pending: animation.pending }] : [];
      }),
    };
  };
  return {
    reduced: matchMedia('(prefers-reduced-motion: reduce)').matches,
    forced: matchMedia('(forced-colors: active)').matches,
    form: form ? Object.fromEntries(new FormData(form)) : null,
    rows: witness.rows.map(row => {
      const { root, thumb } = row;
      const r = root.getBoundingClientRect(), t = thumb.getBoundingClientRect();
      const label = document.querySelector('label[for="' + root.id + '"]');
      const output = document.getElementById(root.id.replace('switch-motion-', 'switch-motion-output-'));
      return {
        id: root.id,
        same: document.getElementById(root.id) === root &&
          root.querySelector(':scope > [data-state].transition-transform') === thumb,
        tag: root.tagName, role: root.getAttribute('role'), type: root.type,
        state: root.dataset.state, checked: root.getAttribute('aria-checked'), thumbState: thumb.dataset.state,
        marker: root.dataset.ariseSwitchMotion, leakedAnimated: root.hasAttribute('animated'),
        ref: root.dataset.switchRef, label: label?.textContent, linkedLabel: label?.control === root,
        output: output?.textContent, direction: getComputedStyle(root).direction,
        focused: document.activeElement === root, focusVisible: root.matches(':focus-visible'),
        rootPaint: paint(root), thumbPaint: paint(thumb),
        width: r.width, height: r.height, thumbWidth: t.width, thumbHeight: t.height,
        centerX: t.left + t.width / 2 - r.left,
        events: [...row.events], clicks: [...row.clicks], keys: [...row.keys],
      };
    }),
  };
}

const quiet = paint => paint.property === 'none' && paint.duration === '0s' && paint.active.length === 0;
const close = (a, b) => Math.abs(a - b) <= 1;
const translationProperties = ['translate', 'transform'];

function assertMotionIdle(row) {
  for (const [surface, paint] of [['track', row.rootPaint], ['thumb', row.thumbPaint]]) {
    assert.deepEqual(paint.active, [], row.id + ': active setup ' + surface + ' transitions');
    assert.deepEqual(paint.finite, [], row.id + ': active finite setup ' + surface + ' animations');
  }
}

function assertRtlSetupReceipt(ltr, previous, current) {
  for (const [row, direction] of [[ltr, 'ltr'], [previous, 'rtl'], [current, 'rtl']]) {
    assertSwitchSample(row, { checked:false, immediate:false, direction });
    assert.equal(row.id, current.id, 'persistent Angular RTL control identity');
    assertMotionIdle(row);
    assert.ok(close(ltr.width, row.width) && close(ltr.height, row.height) &&
      close(ltr.thumbWidth, row.thumbWidth) && close(ltr.thumbHeight, row.thumbHeight), row.id + ': setup changed dimensions');
    assert.deepEqual(row.clicks, ltr.clicks, row.id + ': setup unexpectedly activated the control');
    assert.deepEqual(row.keys, ltr.keys, row.id + ': setup unexpectedly used a key');
    if (direction === 'rtl') {
      assert.ok(close(row.centerX, ltr.width - ltr.centerX), row.id + ': unsettled mirrored unchecked endpoint');
      assert.deepEqual(row.events.slice(0, ltr.events.length), ltr.events, row.id + ': setup lost prior transition history');
    }
  }
  assert.deepEqual(current.events, previous.events, current.id + ': setup transition history changed after settled observation');
}

export function assertSwitchSample(row, { checked, immediate, marker = 'auto', direction = 'ltr', packed = false, rtlSetup }) {
  const label = row.id;
  assert.deepEqual(
    [row.same, row.tag, row.role, row.type, row.marker, row.leakedAnimated, row.linkedLabel, row.direction],
    [true, 'BUTTON', 'switch', 'button', marker, false, true, direction], label + ': native public control');
  assert.ok(row.label?.trim(), label + ': linked accessible label');
  assert.deepEqual([row.checked, row.state, row.thumbState],
    [String(checked), checked ? 'checked' : 'unchecked', checked ? 'checked' : 'unchecked'], label + ': authoritative native state');
  if (packed) assert.equal(row.ref, 'BUTTON', label + ': actual native ref');
  assert.ok(row.width > 0 && row.height > 0 && row.thumbWidth > 0 && row.thumbHeight > 0, label + ': visible geometry');
  assert.ok(row.centerX > 0 && row.centerX < row.width, label + ': thumb center inside track');
  if (immediate) {
    assert.ok(quiet(row.rootPaint), label + ': track must be static: ' + JSON.stringify(row.rootPaint));
    assert.ok(quiet(row.thumbPaint), label + ': thumb must be static: ' + JSON.stringify(row.thumbPaint));
  } else {
    assert.ok(row.rootPaint.property.split(',').map(part => part.trim()).includes('background-color'),
      label + ': original track colors transition');
    assert.ok(row.thumbPaint.property.split(',').some(part => translationProperties.includes(part.trim())),
      label + ': original thumb translation transition');
    assert.equal(row.rootPaint.duration, '0.15s', label + ': track cadence');
    assert.equal(row.thumbPaint.duration, '0.15s', label + ': thumb cadence');
  }
  if (rtlSetup) assertRtlSetupReceipt(rtlSetup.ltr, rtlSetup.previous, row);
}

export function assertSwitchChange(before, after, { immediate, keyboard = false, direction = 'ltr' }) {
  const label = after.id, checked = after.checked === 'true';
  assert.notEqual(after.checked, before.checked, label + ': actual native toggle');
  assert.equal(after.focused, true, label + ': retained native focus');
  assert.equal(after.clicks.length, before.clicks.length + 1, label + ': one native activation');
  const click = after.clicks.at(-1);
  assert.equal(click.trusted, true, label + ': trusted native activation');
  if (keyboard) {
    assert.equal(click.detail, 0, label + ': keyboard-generated click');
    assert.deepEqual(after.keys.slice(before.keys.length), [{ trusted: true, code: 'Space' }], label + ': trusted Space');
    assert.equal(after.focusVisible, true, label + ': native keyboard focus-visible');
  }
  const delta = after.centerX - before.centerX;
  assert.ok((checked === (direction === 'ltr') ? delta : -delta) > 4, label + ': thumb moved to correct side');
  assert.ok(close(before.width, after.width) && close(before.height, after.height) &&
    close(before.thumbWidth, after.thumbWidth) && close(before.thumbHeight, after.thumbHeight), label + ': state changed dimensions');
  const events = after.events.slice(before.events.length);
  if (immediate) {
    assert.deepEqual(events, [], label + ': prohibited animated translation');
    assert.ok(quiet(after.rootPaint) && quiet(after.thumbPaint), label + ': no delayed paint after activation');
  } else {
    assert.deepEqual(events.map(event => event.type), ['transitionrun', 'transitionstart', 'transitionend'],
      label + ': genuine thumb transition ' + JSON.stringify(events));
    assert.ok(events.every(event => event.trusted && translationProperties.includes(event.property)), label + ': trusted translation events');
    assert.ok(Math.abs(events.at(-1).elapsed - .15) < .015, label + ': original actual duration');
    assert.deepEqual(after.thumbPaint.active, [], label + ': transition settled at native state');
  }
}

function mode(media, reduced, forced) {
  assert.deepEqual([media.reduced, media.forced], [reduced, forced], 'actual emulated preferences');
}

async function exercise({ read, activate, poll, settle, id, immediate, marker, direction, packed, keyboard, health, endpoint, reduced, forced, rtlSetup }) {
  const sample = async () => {
    const media = await read();
    mode(media, reduced, forced);
    return media;
  };
  const beforeState = await sample();
  const before = beforeState.rows.find(row => row.id === id);
  assertSwitchSample(before, { checked: before.checked === 'true', immediate, marker, direction, packed, rtlSetup });
  const checked = before.checked === 'false';
  await activate('#' + id);
  // A native state commit is observed, not synthesized. For the non-motion
  // state, sample after two render frames and require that no transition ran.
  if (immediate) await settle();
  const afterState = immediate ? await sample() : await poll('actual Switch translate transition ' + id, async () => {
    const state = await sample();
    const row = state.rows.find(row => row.id === id);
    return row?.checked === String(checked) && row.events.slice(before.events.length).some(event => event.type === 'transitionend') ? state : null;
  }, health);
  const after = afterState.rows.find(row => row.id === id);
  assertSwitchSample(after, { checked, immediate, marker, direction, packed });
  assertSwitchChange(before, after, { immediate, keyboard, direction });
  if (packed) {
    assert.equal(after.output, String(checked) + ':' + (Number(before.output.split(':')[1]) + 1), id + ': controlled callback state');
    const name = id.replace('switch-motion-', '');
    assert.equal(afterState.form[name], checked ? 'yes' : undefined, id + ': actual native FormData');
  }
  if (endpoint !== undefined) assert.ok(close(endpoint, after.centerX), id + ': immediate result differs from observed endpoint');
  return after.centerX;
}

function observer(evaluate, ids) {
  return {
    install: () => evaluate('(' + installObserver.toString() + ')(' + JSON.stringify(ids) + ')'),
    read: () => evaluate('(' + snapshot.toString() + ')()'),
    cleanup: () => evaluate('(()=>{window.__ariseSwitchMotionWitness?.cleanup();delete window.__ariseSwitchMotionWitness;})()'),
  };
}

export async function assertGallerySwitchMotion({ evaluate, click, poll, settle, setMedia, visit, families }) {
  const ids = families.map(family => 'switch-' + family);
  const watch = observer(evaluate, ids);
  const selected = ['default', 'border', 'angular-corner', 'quantum-gate'].map(family => 'switch-' + family);
  try {
    await setMedia(false, false);
    await visit('/ui/switch', 'document.querySelectorAll("main [data-showcase-family] button[role=switch]").length === ' + ids.length);
    assert.equal(await watch.install(), true, 'all actual built-in Switch roots and thumbs');
    const normal = await watch.read();
    mode(normal, false, false);
    assert.deepEqual(normal.rows.map(row => row.id), ids);
    for (const row of normal.rows) assertSwitchSample(row, { checked: false, immediate: false });
    const endpoints = new Map(normal.rows.map(row => [row.id, [row.centerX]]));
    for (const id of selected) {
      const on = await exercise({ read:watch.read, activate:click, poll, settle, id, immediate:false, reduced:false, forced:false });
      endpoints.get(id).push(on);
    }
    let checked = true;
    for (const [forced, reduced] of [[false,true],[true,false],[false,false]]) {
      await setMedia(forced, reduced);
      const state = await watch.read();
      mode(state, reduced, forced);
      for (const row of state.rows) assertSwitchSample(row, { checked:selected.includes(row.id) ? checked : false,
        immediate:forced || reduced });
      checked = !checked;
      for (const id of selected) await exercise({ read:watch.read, activate:click, poll, settle, id,
        immediate:forced || reduced, reduced, forced, endpoint:endpoints.get(id)[Number(checked)] });
    }
    // Angular already has mirrored RTL geometry. Change only its actual host
    // direction context, as a consumer would, and restore it even on failure.
    // The SDK is Default-only; do not represent this gallery witness as SDK RTL.
    const angularTile = '[data-showcase-family="angular-corner"]';
    const original = await evaluate('document.querySelector(' + JSON.stringify(angularTile) + ').getAttribute("dir")');
    try {
      const id = 'switch-angular-corner';
      const readAngular = async () => {
        const state = await watch.read();
        mode(state, false, false);
        const row = state.rows.find(row => row.id === id);
        assert.ok(row, 'actual persistent Angular Switch');
        return row;
      };
      const ltr = await poll('settled Angular LTR before direction setup', async () => {
        await settle();
        const row = await readAngular();
        assertSwitchSample(row, {checked:false,immediate:false});
        assertMotionIdle(row);
        return row;
      });
      await evaluate('document.querySelector(' + JSON.stringify(angularTile) + ').setAttribute("dir","rtl")');
      // Direction alone changes the existing unchecked translation. Observe
      // its real finite setup transitions, mirrored endpoint and stable event
      // history over successive frames before measuring an actual activation.
      const initial = await poll('settled Angular RTL direction setup', async () => {
        await settle();
        const previous = await readAngular();
        await settle();
        const row = await readAngular();
        assertSwitchSample(row, {checked:false,immediate:false,direction:'rtl',rtlSetup:{ltr,previous}});
        return row;
      });
      console.log('PASS: actual Angular RTL setup settled at mirrored unchecked endpoint ' + JSON.stringify({
        width:ltr.width,ltr:ltr.centerX,rtl:initial.centerX,setupEvents:initial.events.slice(ltr.events.length),
        track:initial.rootPaint,thumb:initial.thumbPaint,
      }));
      await exercise({read:watch.read,activate:click,poll,settle,id,immediate:false,reduced:false,forced:false,direction:'rtl',
        rtlSetup:{ltr,previous:initial}});
      await setMedia(false,true);
      await exercise({read:watch.read,activate:click,poll,settle,id,immediate:true,reduced:true,forced:false,
        direction:'rtl',endpoint:initial.centerX});
    } finally {
      await evaluate('(()=>{const tile=document.querySelector(' + JSON.stringify(angularTile) + ');' +
        (original === null ? 'tile.removeAttribute("dir")' : 'tile.setAttribute("dir",' + JSON.stringify(original) + ')') + '})()');
    }
  } finally {
    try { await watch.cleanup(); } finally { await setMedia(false, false); }
  }
}

export async function assertPackedSwitchMotion({ send, evaluate, click, key, poll, settle, health }) {
  const names = ['normal', 'static'];
  const ids = names.map(name => 'switch-motion-' + name);
  const watch = observer(evaluate, ids);
  const media = async (forced, reduced) => {
    await send('Emulation.setEmulatedMedia', { features: [
      { name:'forced-colors',value:forced ? 'active' : 'none' },
      { name:'prefers-reduced-motion',value:reduced ? 'reduce' : 'no-preference' },
    ] });
    await settle();
  };
  try {
    await media(false, false);
    await poll('actual packed native Switch controls', watch.install, health);
    const normal = await watch.read();
    mode(normal, false, false);
    assert.deepEqual(normal.form, {}, 'initial unchecked actual FormData');
    assert.deepEqual(normal.rows.map(row => row.id), ids);
    const endpoints = new Map(normal.rows.map(row => [row.id, [row.centerX]]));
    const options = id => ({ packed:true, marker:id.endsWith('-static') ? 'static' : 'auto',
      direction:'ltr' });
    for (const row of normal.rows) {
      const detail = options(row.id);
      assertSwitchSample(row, { checked:false, immediate:detail.marker === 'static', ...detail });
      assert.equal(row.output, 'false:0', row.id + ': initial controlled state');
    }
    await click('#switch-motion-before');
    await key('Tab', 'Tab', 9);
    const focused = (await watch.read()).rows[0];
    assert.equal(focused.focused && focused.focusVisible, true, 'trusted Tab reached native Switch');
    const space = async () => {
      const params = { key:' ', code:'Space', windowsVirtualKeyCode:32, nativeVirtualKeyCode:32 };
      await send('Input.dispatchKeyEvent', { type:'keyDown', ...params, text:' ', unmodifiedText:' ' });
      await send('Input.dispatchKeyEvent', { type:'keyUp', ...params });
    };
    for (const id of ids) {
      const detail = options(id), keyboard = id === ids[0];
      const on = await exercise({ read:watch.read, activate:keyboard ? space : click, poll, settle, health, id,
        immediate:detail.marker === 'static', keyboard, reduced:false, forced:false, ...detail });
      endpoints.get(id).push(on);
    }
    let checked = true;
    for (const [forced, reduced] of [[false,true],[true,false],[false,false]]) {
      await media(forced, reduced);
      const state = await watch.read();
      mode(state, reduced, forced);
      for (const row of state.rows) {
        const detail = options(row.id);
        assertSwitchSample(row, { checked, immediate:forced || reduced || detail.marker === 'static', ...detail });
      }
      checked = !checked;
      for (const id of ids) {
        const detail = options(id);
        await exercise({ read:watch.read, activate:click, poll, settle, health, id,
          immediate:forced || reduced || detail.marker === 'static', reduced, forced,
          endpoint:endpoints.get(id)[Number(checked)], ...detail });
      }
      assert.deepEqual((await watch.read()).form, checked ? {normal:'yes',static:'yes'} : {}, 'native controlled FormData');
    }
  } finally {
    try { await watch.cleanup(); } finally { await media(false, false); }
  }
}
