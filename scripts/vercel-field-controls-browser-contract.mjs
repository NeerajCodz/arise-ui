import assert from 'node:assert/strict';
import { assertBrowserOutline, assertForcedFocus } from './outline-pixel-contract.mjs';

const anchor = '#field-controls-lab';
const indicatorSelector = anchor + ' .arise-field-control__indicator';
const choiceSelector = anchor + ' button[role=radio]';

function readFieldControl() {
  const lab = document.querySelector('#field-controls-lab');
  const group = lab?.querySelector('[role=radiogroup]');
  const indicator = group?.querySelector('.arise-field-control__indicator');
  if (!group || !indicator) return null;
  const bounds = (el) => {
    const { left, right, top, bottom, height } = el.getBoundingClientRect();
    return { left, right, top, bottom, height };
  };
  const style = getComputedStyle(indicator);
  const choices = [...group.querySelectorAll('button[role=radio]')].map((button) => {
    const computed = getComputedStyle(button);
    return {
      ...bounds(button),
      label: button.textContent.trim(),
      checked: button.getAttribute('aria-checked') === 'true',
      tabIndex: button.tabIndex,
      focus: document.activeElement === button,
      focusVisible: button.matches(':focus-visible'),
      outlineWidth: parseFloat(computed.outlineWidth),
      outlineStyle: computed.outlineStyle,
      selectedBorder: computed.borderTopColor,
      textDecoration: computed.textDecorationLine,
    };
  });
  return {
    label: group.getAttribute('aria-label'),
    mode: lab.querySelector('[data-field-mode]')?.dataset.fieldMode,
    reading: lab.querySelector('.arise-field-lab__reading')?.textContent,
    viewport: innerWidth,
    clientWidth: document.documentElement.clientWidth,
    scrollWidth: document.documentElement.scrollWidth,
    indicator: {
      ...bounds(indicator), visible: indicator.hasAttribute('data-visible'),
      display: style.display, duration: style.transitionDuration.split(',').map(parseFloat),
    },
    forced: matchMedia('(forced-colors: active)').matches,
    reduced: matchMedia('(prefers-reduced-motion: reduce)').matches,
    choices,
    keys: window.__ariseFieldWitness?.keys ?? [],
    moves: window.__ariseFieldWitness?.moves ?? 0,
  };
}

function assertSelection(state, label, { keyboard = true, paint = true } = {}) {
  assert.ok(state, 'missing actual Vercel control');
  assert.equal(state.label, 'Field mode');
  assert.deepEqual(state.choices.map(({ label }) => label), ['Survey', 'Trace', 'Standby']);
  assert.deepEqual(state.choices.filter(({ checked }) => checked).map(({ label }) => label), [label]);
  assert.deepEqual(state.choices.filter(({ tabIndex }) => tabIndex === 0).map(({ label }) => label), [label]);
  assert.equal(state.mode, label.toLowerCase());
  const descriptions = {
    Survey: 'Wide scan',
    Trace: 'Narrow scan',
    Standby: 'Hold the current reading',
  };
  assert.ok(state.reading?.startsWith(descriptions[label]));
  const checked = state.choices.find((item) => item.checked);
  if (keyboard) {
    assert.equal(checked.focus, true, 'keyboard focus must follow selection');
    assert.equal(checked.focusVisible, true);
    assert.equal(checked.outlineStyle, 'solid');
    assert.ok(checked.outlineWidth >= 2, 'visible focus outline was lost');
  }
  if (paint) {
    assert.equal(state.indicator.visible, true);
    for (const edge of ['left', 'right', 'top', 'bottom']) {
      assert.ok(Math.abs(state.indicator[edge] - checked[edge]) < 1.5,
        'indicator did not line up with selected item: ' + edge);
    }
  }
  assert.ok(state.scrollWidth <= state.clientWidth + 1, 'document horizontal overflow');
  for (const item of state.choices) {
    assert.ok(item.left >= -1 && item.right <= Math.min(state.clientWidth, state.viewport) + 1 && item.height >= 44,
      'radio escaped viewport or is too small');
  }
}

export async function assertVercelFieldControls({ send, evaluate, visit, viewport, setMedia, tab, click, poll }) {
  const read = () => evaluate('(' + readFieldControl.toString() + ')()');
  const select = (label, options) => poll('actual Vercel radio selection ' + label, async () => {
    assertSelection(await read(), label, options);
    return true;
  });
  const pressArrowRight = async () => {
    const key = { key: 'ArrowRight', code: 'ArrowRight', windowsVirtualKeyCode: 39, nativeVirtualKeyCode: 39 };
    await send('Input.dispatchKeyEvent', { type: 'keyDown', ...key });
    await send('Input.dispatchKeyEvent', { type: 'keyUp', ...key });
  };

  try {
    await viewport(1440);
    await setMedia(false, false);
    await visit('/ui/toggle-group', `!!document.querySelector(${JSON.stringify(indicatorSelector + '[data-visible]')})`);
    await click('a[href="#field-controls-lab"]');
    await poll('jump link reaches Field Controls Lab', () => evaluate('location.hash === "#field-controls-lab"'));
    await evaluate(`(() => {
      const root = document.querySelector(${JSON.stringify(anchor)});
      const indicator = root.querySelector('.arise-field-control__indicator');
      root.focus({ preventScroll: true });
      const witness = window.__ariseFieldWitness = { keys: [], moves: 0 };
      root.addEventListener('keydown', (event) => {
        if (event.key === 'ArrowRight') witness.keys.push(event.isTrusted);
      }, true);
      indicator.addEventListener('transitionrun', (event) => {
        if (event.target === indicator && event.propertyName === 'left') witness.moves++;
      });
    })()`);

    await tab();
    await select('Survey');
    await pressArrowRight();
    await select('Trace');
    const moved = await read();
    assert.deepEqual(moved.keys, [true], 'selection requires a genuine keyboard event');
    assert.ok(moved.moves > 0 && moved.indicator.duration.some((value) => value > 0),
      'a normal-motion selection did not animate the actual indicator');
    await assertBrowserOutline(send, evaluate, { selector: indicatorSelector, cuts: [8, 0, 8, 0], stroke: 1 });

    await setMedia(false, true);
    const beforeReduced = await read();
    await pressArrowRight();
    await select('Standby');
    const reduced = await read();
    assert.equal(reduced.reduced, true);
    assert.ok(reduced.indicator.duration.every((value) => value === 0));
    assert.equal(reduced.moves, beforeReduced.moves, 'reduced motion still ran an indicator transition');

    await viewport(320);
    await setMedia(true, true);
    await poll('actual forced-colors field controls', async () => {
      const state = await read();
      assertSelection(state, 'Standby', { paint: false });
      assert.equal(state.forced, true);
      assert.equal(state.indicator.display, 'none');
      return true;
    });
    await assertForcedFocus(evaluate, { selector: choiceSelector + '[aria-checked="true"]', minWidth: 2 });
    const systemHighlight = await evaluate(`(() => {
      const probe = document.createElement('span');
      probe.hidden = true;
      probe.style.color = 'Highlight';
      probe.style.forcedColorAdjust = 'none';
      document.body.append(probe);
      try { return getComputedStyle(probe).color; } finally { probe.remove(); }
    })()`);
    const forced = await read();
    const selected = forced.choices.find((item) => item.checked);
    assert.equal(selected.selectedBorder, systemHighlight, 'selected mode must use a system-colored edge');
    assert.match(selected.textDecoration, /underline/, 'selected mode must retain a non-color cue');
    assert.deepEqual(forced.keys, [true, true]);
    console.log('PASS: Vercel UI SDK field-mode pointer jump, genuine Tab and arrows, one radio, moving cut-corner paint, reduced motion, and 320px forced-color focus');
  } finally {
    await setMedia(false, false);
    await viewport(1440);
  }
}
