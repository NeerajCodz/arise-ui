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
