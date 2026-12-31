import assert from 'node:assert/strict';

export function assertQuantityHosts(actual, name, form) {
  assert.deepEqual(
    [actual.rootTag, actual.groupTag, actual.groupRole, actual.controlTag, actual.controlType, actual.slot],
    ['DIV', 'DIV', 'group', 'INPUT', 'text', 'number-input-control'],
    'real native Number Input hosts and group',
  );
  assert.equal(actual.name, name, 'native Quantity name');
  assert.ok(actual.controlId, 'generated visible input ID');
  assert.deepEqual([actual.controlName, actual.owner, actual.hiddenOwner, actual.hiddenType, actual.hiddenCount],
    ['', form, form, 'hidden', 1], 'one raw value and one shared native form owner');
  assert.deepEqual(actual.steps, Array.from({ length: 2 }, () => ({
    tag: 'BUTTON', type: 'button', tabIndex: -1, controls: actual.controlId,
  })), 'real steps point to the control without native submit/tab side effects');
}

export function assertQuantityWidth(actual, width) {
  assert.equal(actual.viewport, width);
  assert.ok(actual.scroll <= actual.client + 1, 'Number Input produces no horizontal document overflow');
  assert.equal(actual.targets.length, 3);
  for (const [left, right, size] of actual.targets) {
    assert.ok([left, right, size].every(Number.isFinite) && left >= -1 && right <= actual.client + 1 && size >= 44,
      'native Number Input target fits viewport and is at least 44px');
  }
}

export function assertQuantityFocus(actual, forced) {
  assert.ok(actual.active && actual.visible && actual.outline >= 2 && actual.outlineStyle === 'solid',
    'real native keyboard focus must be visibly indicated');
  if (forced) {
    assert.ok(actual.forced && actual.reduced, 'actual forced and reduced media');
    assert.equal(actual.transition, '0s', 'no decorative transition in reduced motion');
    assert.equal(actual.rgb, actual.highlight, 'forced focus must use the actual system Highlight color');
  }
}

function quantitySnapshot(id) {
  const root = document.getElementById(id);
  const group = root?.querySelector('[data-slot="number-input-group"]');
  const input = root?.querySelector('[data-slot="number-input-control"]');
  const h = [...(root?.querySelectorAll('[data-slot="number-input-hidden-input"]') ?? [])];
  if (!input || !group || h.length === 0) return null;
  const names = (input.getAttribute('aria-labelledby') ?? '').trim().split(/\s+/)
    .filter(Boolean).map(id => document.getElementById(id)?.textContent?.trim() ?? '');
  const steps = [...group.querySelectorAll('button')];
  return {
    rootTag: root.tagName, groupTag: group.tagName, groupRole: group.getAttribute('role'),
    controlTag: input.tagName, controlType: input.type, controlId: input.id, slot: input.getAttribute('data-slot'),
    controlName: input.name, hiddenCount: h.length, hiddenType: h[0].type,
    name: names.join(' ') || input.getAttribute('aria-label'), owner: input.form?.id, hiddenOwner: h[0].form?.id,
    steps: steps.map(step => ({ tag: step.tagName, type: step.type, tabIndex: step.tabIndex, controls: step.getAttribute('aria-controls') })),
    raw: h[0].value, visible: input.value, submitted: h[0].form && new FormData(h[0].form).getAll(h[0].name),
    readonly: input.readOnly, disabled: input.disabled, required: input.required, missing: input.validity.valueMissing,
    blocked: steps.map(step => [step.disabled, step.getAttribute('aria-disabled')]),
  };
}

function quantityFocus(selector) {
  const control = document.querySelector(selector);
  const style = getComputedStyle(control);
  const probe = document.createElement('span');
  probe.style.color = 'Highlight';
  probe.style.forcedColorAdjust = 'none';
  document.body.append(probe);
  const highlight = getComputedStyle(probe).color;
  probe.remove();
  return { active: document.activeElement === control, visible: control.matches(':focus-visible'),
    outline: parseFloat(style.outlineWidth), outlineStyle: style.outlineStyle, rgb: style.outlineColor, highlight,
    forced: matchMedia('(forced-colors: active)').matches, reduced: matchMedia('(prefers-reduced-motion: reduce)').matches,
    transition: style.transitionDuration };
}

function quantityWidth() {
  const root = document.getElementById('number-input-en');
  return { client: document.documentElement.clientWidth, scroll: document.documentElement.scrollWidth,
    viewport: innerWidth, targets: [...root.querySelectorAll('[data-slot="number-input-group"] > button, [data-slot="number-input-control"]')]
      .map(element => { const { left, right, width } = element.getBoundingClientRect(); return [left, right, width]; }) };
}

export async function assertNumberInputBrowser({ send, evaluate, click, settle, viewport, poll, health }) {
  const pre = '#number-input-before';
  const control = id => '#' + id + ' [data-slot=number-input-control]';
  const en = 'number-input-en', de = 'number-input-de';
  const plus = '#' + en + ' [data-slot=number-input-increment]';
  const submitReceipt = () => evaluate('document.getElementById("number-input-submit-receipt")?.textContent');
  const state = id => evaluate('(' + quantitySnapshot.toString() + ')(' + JSON.stringify(id) + ')');
  const readFocus = () => evaluate('(' + quantityFocus.toString() + ')(' + JSON.stringify(control(en)) + ')');
  const width = () => evaluate('(' + quantityWidth.toString() + ')()');
  const expect = (id, raw, shown) => poll(id + ' native value ' + shown, async () => {
    const actual = await state(id);
    if (actual?.visible !== shown || actual.raw !== raw) return false;
    assert.deepEqual(actual.submitted, [raw], 'raw value is submitted exactly once');
    return actual;
  }, health);
  const key = async (key, code, native, modifiers = 0) => {
    const packet = { key, code, windowsVirtualKeyCode: native, nativeVirtualKeyCode: native, modifiers };
    await send('Input.dispatchKeyEvent', { type: 'keyDown', ...packet });
    await send('Input.dispatchKeyEvent', { type: 'keyUp', ...packet });
  };
  const media = async (forced, reduced) => {
    await send('Emulation.setEmulatedMedia', { features: [
      { name: 'forced-colors', value: forced ? 'active' : 'none' },
      { name: 'prefers-reduced-motion', value: reduced ? 'reduce' : 'no-preference' },
    ] });
    await settle();
  };
  const focusWithTab = async forced => {
    const witness = await evaluate('(()=>{const from=document.querySelector('+JSON.stringify(pre)+
      '),to=document.querySelector('+JSON.stringify(control(en))+');const events=[];const record=e=>events.push([e.isTrusted,e.target===to,e.relatedTarget===from]);'+
      'to.addEventListener("focusin",record);window.__ariseQuantityFocus={events,stop:()=>to.removeEventListener("focusin",record)};from.focus();return document.activeElement===from;})()');
    assert.equal(witness, true, 'real Tab starts on the native preceding Button');
    try {
      await key('Tab', 'Tab', 9);
      const real = await readFocus();
      assertQuantityFocus(real, forced);
      assert.deepEqual(await evaluate('window.__ariseQuantityFocus.events'), [[true, true, true]],
        'one trusted direct native Tab to the editable control, not a step button');
    } finally {
      await evaluate('window.__ariseQuantityFocus.stop();delete window.__ariseQuantityFocus');
    }
  };
  const selectText = async () => {
    const mac = await evaluate('navigator.platform.startsWith("Mac")');
    await key('a', 'KeyA', 65, mac ? 4 : 2);
    assert.equal(await evaluate('(()=>{const e=document.activeElement;return e instanceof HTMLInputElement&&e.selectionStart===0&&e.selectionEnd===e.value.length;})()'),true,
      'trusted Select All targeted the actual formatted native text');
  };

  try {
    await viewport(1440);
    await media(false, false);
    await poll('fixed Number Input refs mounted', () => evaluate('document.getElementById("number-input-ref-tags")?.textContent==="DIV/INPUT/BUTTON/BUTTON"'), health);
    assertQuantityWidth(await width(), 1440);
    assertQuantityHosts(await expect(en, '1.25', '1.25'), 'Shard allocation', 'number-input-request');
    assertQuantityHosts(await expect(de, '1234.5', '1.234,50'), 'Sensor threshold (German format)', 'number-input-calibration');
    await focusWithTab(false);
    await key('ArrowUp', 'ArrowUp', 38);
    await expect(en, '1.5', '1.50');
    await key('ArrowDown', 'ArrowDown', 40);
    await expect(en, '1.25', '1.25');
    await click(plus);
    await expect(en, '1.5', '1.50');
    await click(plus);
    await expect(en, '1.75', '1.75');
    await click(plus);
    const atMax = await expect(en, '2', '2.00');
    assert.deepEqual(atMax.blocked.map(([disabled]) => disabled), [false, true],
      'the actual maximum natively disables only increment');
    assert.notEqual(atMax.blocked[1][1], 'false', 'native disabled can omit redundant ARIA, not contradict it');
    assert.equal(await submitReceipt(), '', 'native step did not submit');
    await click('#number-input-request button[type=submit]');
    await poll('actual submit receipt', async () => (await submitReceipt()) === '2', health);
    await click('#number-input-request button[type=reset]');
    await expect(en, '1.25', '1.25');

    await click(control(en));
    await selectText();
    await key('Backspace', 'Backspace', 8);
    assert.equal((await expect(en, '', '')).missing, true);
    assert.equal(await evaluate('document.getElementById("number-input-request").checkValidity()'), false,
      'visible required field invalidates its real detached form');
    await click('#number-input-request button[type=submit]');
    assert.equal(await submitReceipt(), '', 'the actual browser blocked the invalid submission');
    await click('#number-input-request button[type=reset]');
    await expect(en, '1.25', '1.25');

    await click(control(de));
    const inTrace = '(()=>{const el=document.querySelector('+JSON.stringify(control(de))+');const inputs=[];const on=e=>inputs.push([e.isTrusted,e.target===el]);el.addEventListener("input",on);window.__ariseNumberEntry={inputs,stop:()=>el.removeEventListener("input",on)};return document.activeElement===el;})()';
    assert.equal(await evaluate(inTrace), true);
    try {
      await selectText();
      await send('Input.insertText', { text: '1,75' });
      await key('Tab', 'Tab', 9);
      await expect(de, '1.75', '1,75');
      const events = await evaluate('window.__ariseNumberEntry.inputs');
      assert.ok(events.length > 0 && events.every(([trusted, target]) => trusted && target),
        'actual trusted locale input event');
    } finally {
      await evaluate('window.__ariseNumberEntry.stop();delete window.__ariseNumberEntry');
    }
    await click('#number-input-calibration button[type=reset]');
    await expect(de, '1234.5', '1.234,50');

    await click(control('number-input-readonly'));
    await key('ArrowUp', 'ArrowUp', 38);
    await send('Input.insertText', { text: '9' });
    const readonly = await expect('number-input-readonly', '7', '7');
    assert.ok(readonly.readonly && !readonly.disabled);
    assert.deepEqual(readonly.blocked, [[false, 'true'], [false, 'true']]);
    const disabled = await state('number-input-disabled');
    assert.ok(disabled.disabled);
    assert.deepEqual(disabled.submitted, []);
    assert.deepEqual(disabled.blocked.map(([native]) => native), [true, true]);
    assert.ok(disabled.blocked.every(([, aria]) => aria !== 'false'));
    assert.equal(await evaluate('(()=>{const e=document.querySelector('+JSON.stringify(control('number-input-disabled'))+');e.focus();return document.activeElement===e;})()'), false);
    await viewport(320);
    assertQuantityWidth(await width(), 320);
    await media(true, true);
    await focusWithTab(true);
    await click(plus);
    await expect(en, '1.5', '1.50');
    assertQuantityWidth(await width(), 320);
    await click('#number-input-request button[type=reset]');
    await expect(en, '1.25', '1.25');
    console.log('PASS: actual Number Input native focus/step/reset, locale text and one raw detached form value, required and locked states, 1440px/320px and forced/reduced');
  } finally {
    await media(false, false);
    await viewport(1440);
  }
}

/** Extra installed-SDK fixture: dynamic options must not leave a stale raw form value. */
export async function assertNumberInputDynamicBoundsBrowser({ send, evaluate, click, settle, poll, health }) {
  const bounded = 'number-input-bounded', overflow = 'number-input-overflow', controlled = 'number-input-controlled';
  const field = id => '#' + id + ' [data-slot=number-input-control]';
  const state = id => evaluate('(' + quantitySnapshot.toString() + ')(' + JSON.stringify(id) + ')');
  const key = async () => {
    const packet = {key:'ArrowUp',code:'ArrowUp',windowsVirtualKeyCode:38,nativeVirtualKeyCode:38};
    await send('Input.dispatchKeyEvent',{type:'keyDown',...packet});
    await send('Input.dispatchKeyEvent',{type:'keyUp',...packet});
  };
  const expect = (id, raw, shown) => poll(id + ' bounded native value ' + raw, async () => {
    const got = await state(id);
    if (got?.raw !== raw || (shown !== undefined && got.visible !== shown)) return false;
    assert.deepEqual(got.submitted, [raw], 'one real native raw value');
    return got;
  }, health);
  const events = () => evaluate('["changes","commits"].map(key=>JSON.parse(document.getElementById("number-input-bound-"+key).textContent))');
  const arm = await evaluate('(()=>{const root=document.getElementById("number-input-bounded"),form=document.getElementById("number-input-bound-form");'+
    'const visible=root?.querySelector("[data-slot=number-input-control]"),raw=root?.querySelector("input[type=hidden]");'+
    'if(root?.dataset.boundRef!=="DIV"||visible?.dataset.boundRef!=="INPUT"||!raw||visible.form!==form||raw.form!==form)return false;'+
    'const keys=[];const track=e=>keys.push([e.isTrusted,e.target===visible,e.key]);visible.addEventListener("keydown",track);'+
    'window.__ariseBounds={root,form,visible,raw,keys,stop:()=>visible.removeEventListener("keydown",track)};return true;})()');
  assert.equal(arm, true, 'real detached form, native host and caller refs');
  try {
    assertQuantityHosts(await expect(bounded, '2', '2'), 'Bounded quantity', 'number-input-bound-form');
    await click('#number-input-cancel-next');
    await click(field(bounded));
    await key();
    await expect(bounded, '2', '2');
    assert.deepEqual(await events(), [[[3,'step-key',true]],[]], 'caller cancellation keeps the native reading');
    for (let i=0;i<6;i++) await key();
    await expect(bounded, '8', '8');
    const beforeNarrow = await events();
    assert.deepEqual(beforeNarrow, [
      [[3,'step-key',true], ...[3,4,5,6,7,8].map(n=>[n,'step-key',false])],
      [3,4,5,6,7,8].map(n=>[n,'step-key']),
    ], 'six genuine ArrowUp change+commit details');
    assert.deepEqual(await evaluate('window.__ariseBounds.keys'),
      Array.from({length:7},()=>[true,true,'ArrowUp']), 'actual trusted native arrows');
    await click('#number-input-tighten');
    const capped=await expect(bounded,'4','4');
    assert.equal(capped.blocked[1][0], true, 'actual narrowed bound disables the native increment');
    assert.equal(await evaluate('(()=>{const {root,form,visible,raw}=window.__ariseBounds;return root===document.getElementById("number-input-bounded")&&'+
      'visible===root.querySelector("[data-slot=number-input-control]")&&raw===root.querySelector("input[type=hidden]")&&visible.form===form&&raw.form===form&&'+
      'root.dataset.boundRef==="DIV"&&visible.dataset.boundRef==="INPUT";})()'),true,
      'normalizing changed limits preserves the same native host, refs and raw field');
    assert.deepEqual(await events(),beforeNarrow,'internal option reconciliation is not caller edit or commit');
    await click('#number-input-bound-form button[type=submit]');
    assert.equal(await evaluate('document.getElementById("number-input-bound-receipt").textContent'),'4','trusted submit sends the reconciled finite quantity');
    await click('#number-input-bound-form button[type=reset]');
    await expect(bounded,'2','2');
    assert.deepEqual(await events(),[[...beforeNarrow[0],[2,'reset',false]],beforeNarrow[1]],'native reset keeps the original valid default and callback reason');

    const beforeOverflow=await expect(overflow,'1e+308');
    assert.equal(beforeOverflow.blocked[1][0],false,'overflow probe reaches a real unbounded step');
    await click(field(overflow));
    assert.equal(await evaluate('document.activeElement?.matches("#number-input-overflow [data-slot=number-input-control]")'),true);
    await key();
    await settle();
    await expect(overflow,'1e+308',beforeOverflow.visible);
    assert.equal(await evaluate('document.querySelector("#number-input-overflow [data-slot=number-input-control]").dataset.proposedChanges'),'0',
      'nonfinite native proposal does not reach caller callback or raw form state');

    await expect(controlled,'1','1');
    await click(field(controlled));
    await key();
    await expect(controlled,'2','2');
    console.log('PASS: actual Number Input native live bound reconciliation, same refs and raw form, controlled owner, overflow veto, user cancellation and reset');
  } finally {
    await evaluate('window.__ariseBounds.stop();delete window.__ariseBounds');
  }
}
