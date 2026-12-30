import assert from 'node:assert/strict';

// Evaluate on the production Input showcase after all canonical families
// mount. Save actual DOM objects so replacing them cannot fake value parity.
function installPreviewWitness() {
  const grid = document.querySelector('[data-showcase-motion-grid]');
  const families = () => [...grid.querySelectorAll(':scope > [data-showcase-family]')];
  const faces = () => families().map(family => family.querySelector('[data-showcase-preview]'));
  const fields = () => faces().map(face => face.querySelector('input'));
  const initialFamilies = families();
  const initialFaces = faces();
  const initialFields = fields();
  const initialValues = initialFields.map(field => field.value);
  const layout = () => families().map(({ offsetLeft, offsetTop, offsetWidth, offsetHeight }) =>
    [offsetLeft, offsetTop, offsetWidth, offsetHeight]);
  const initialLayout = layout();
  const ownAnimations = () => faces().map(face => face.getAnimations().filter(animation => animation.effect?.target === face));
  const captures = [];
  const observer = new MutationObserver(() => {
    const direction = grid.dataset.previewDirection;
    if (!direction) return;
    const rows = ownAnimations();
    const first = rows[0]?.[0];
    if (!first) return;
    captures.push({
      direction,
      rows,
      durations: rows.flat().map(animation => animation.effect.getTiming().duration),
      frames: first.effect.getKeyframes().map(({ opacity, transform }) => {
        const matrix = new DOMMatrixReadOnly(transform === 'none' ? undefined : transform);
        return { opacity: Number(opacity), x: matrix.m41, y: matrix.m42, unit: matrix.m11 === 1 && matrix.m22 === 1 };
      }),
    });
  });
  observer.observe(grid, { attributes: true, attributeFilter: ['data-preview-direction'] });

  function read() {
    const currentFamilies = families(), currentFaces = faces(), currentFields = fields();
    const same = (current, initial) => current.length === initial.length &&
      current.every((entry, i) => entry === initial[i]);
    return {
      families: currentFamilies.map(family => family.dataset.showcaseFamily),
      familyIdentity: same(currentFamilies, initialFamilies),
      faceIdentity: same(currentFaces, initialFaces),
      fieldIdentity: same(currentFields, initialFields),
      values: currentFields.map(field => field.value),
      initialValues,
      unchangedLayout: JSON.stringify(layout()) === JSON.stringify(initialLayout),
      direction: grid.dataset.previewDirection ?? null,
      animations: ownAnimations().map(row => row.length),
      resting: currentFaces.every(face => {
        const style = getComputedStyle(face);
        return style.opacity === '1' && style.transform === 'none';
      }),
      focus: document.activeElement?.dataset.previewMotion ?? null,
      enabled: [...document.querySelectorAll('button[data-preview-motion]')].every(button => !button.disabled),
      preferenceNotice: getComputedStyle(document.querySelector('[data-preview-motion-notice]')).display !== 'none',
      captures: captures.map(({ direction, rows, durations, frames }) => ({
        direction, counts: rows.map(row => row.length), durations, frames,
        idle: rows.flat().every(animation => animation.playState === 'idle'),
      })),
    };
  }
  window.__ariseFamilyPreviewMotion = {
    read,
    dispose() { observer.disconnect(); delete window.__ariseFamilyPreviewMotion; },
  };
}

/**
 * Standalone witness for the existing real-Chromium CDP harness. Call while on
 * /ui/input after all family inputs are rendered; leave normal media and the
 * original playback rate restored. Native clicks and text entry exercise the
 * shipped controls, and the playback-rate hold makes replacement deterministic.
 */
export async function assertShowcasePreviewMotion({ evaluate, send, click, poll, settle, setMedia, expectedFamilies }) {
  const path = await evaluate('location.pathname');
  assert.equal(path, '/ui/input');
  await setMedia(false, false);
  await poll('all real family inputs for animation preview', () => evaluate(
    'document.querySelectorAll("[data-showcase-family] [data-showcase-preview] input").length === ' + expectedFamilies.length));

  for (const [family, value] of [['angular-corner', 'Arise keeps input'], ['pill', 'Separate family state']]) {
    await click('[data-showcase-family="' + family + '"] input');
    await send('Input.insertText', { text: value });
    await poll('actual value in ' + family, () => evaluate(
      'document.querySelector("[data-showcase-family=' + family + '] input").value === ' + JSON.stringify(value)));
  }
  await evaluate('(' + installPreviewWitness.toString() + ')()');
  const read = () => evaluate('window.__ariseFamilyPreviewMotion.read()');
  const inButton = 'button[data-preview-motion="in"]';
  const outButton = 'button[data-preview-motion="out"]';

  function identity(state, label, checkLayout = true) {
    assert.deepEqual(state.families, expectedFamilies, label + ': family order');
    assert.equal(state.familyIdentity, true, label + ': family remounted');
    assert.equal(state.faceIdentity, true, label + ': preview face remounted');
    assert.equal(state.fieldIdentity, true, label + ': native input remounted');
    assert.deepEqual(state.values, state.initialValues, label + ': native user input changed');
    assert.equal(state.enabled, true, label + ': preview controls trapped focus');
    if (checkLayout) assert.equal(state.unchangedLayout, true, label + ': grid reflowed');
  }
  function captured(state, direction, count) {
    assert.equal(state.captures.length, count);
    const capture = state.captures.at(-1);
    assert.equal(capture.direction, direction);
    assert.deepEqual(capture.counts, expectedFamilies.map(() => 1), 'each actual face must have one animation');
    assert.equal(capture.durations.every(duration => duration > 0 && duration <= 260), true);
    assert.equal(capture.frames.every(frame => frame.x === 0 && frame.unit && frame.opacity >= .85), true);
    assert.equal(capture.frames.at(-1).opacity, 1);
    assert.equal(capture.frames.at(-1).y, 0);
    const displaced = direction === 'in' ? capture.frames[0] : capture.frames[1];
    assert.ok(direction === 'in' ? displaced.y > 0 && displaced.y <= 8 : displaced.y < 0 && displaced.y >= -8);
  }
  const waitCapture = count => poll('real preview capture ' + count, async () => {
    const state = await read();
    return state.captures.length >= count ? state : null;
  });
  const waitRest = () => poll('preview cleanup', async () => {
    const state = await read();
    return state.direction === null && state.animations.every(count => count === 0) && state.resting ? state : null;
  });

  await send('Animation.enable');
  const { playbackRate } = await send('Animation.getPlaybackRate');
  try {
    // Slow the actual document timeline, not the UI or its state. This keeps
    // an entrance genuinely active when the next native click replaces it.
    await send('Animation.setPlaybackRate', { playbackRate: .01 });
    await click(inButton);
    let state = await waitCapture(1);
    captured(state, 'in', 1);
    identity(state, 'entrance');
    assert.equal(state.focus, 'in');
    assert.equal(state.preferenceNotice, false);
    assert.equal(state.captures[0].idle, false);

    await click(outButton);
    state = await waitCapture(2);
    captured(state, 'out', 2);
    identity(state, 'replacement');
    assert.equal(state.focus, 'out');
    assert.equal(state.captures[0].idle, true, 'replaced native animations were not cancelled');
    assert.equal(state.captures[1].idle, false);

    await setMedia(false, true);
    state = await waitRest();
    identity(state, 'live reduced-motion cancellation', false);
    assert.equal(state.preferenceNotice, true);
    assert.equal(state.captures[1].idle, true);
    assert.equal(state.focus, 'out');
    const count = state.captures.length;
    await click(inButton);
    await settle();
    state = await waitRest();
    identity(state, 'reduced-motion preview', false);
    assert.equal(state.captures.length, count);
    assert.equal(state.focus, 'in');
    await setMedia(false, false);
    await settle();
    assert.equal((await waitRest()).captures.length, count, 'media restoration replayed a preview');

    // Forced colors excludes optional motion independently of reduced-motion.
    await setMedia(true, false);
    await click(outButton);
    state = await waitRest();
    identity(state, 'forced-colors preview', false);
    assert.equal(state.preferenceNotice, true);
    assert.equal(state.captures.length, count);
    assert.equal(state.focus, 'out');
    await setMedia(false, false);
    await settle();
    assert.equal((await waitRest()).captures.length, count, 'forced-colors restoration replayed a preview');

    // Real keyboard activation retains focus while rearming on this same page.
    await evaluate('document.querySelector(' + JSON.stringify(inButton) + ').focus()');
    const enter = { key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13, nativeVirtualKeyCode: 13 };
    await send('Input.dispatchKeyEvent', { ...enter, type: 'keyDown' });
    await send('Input.dispatchKeyEvent', { ...enter, type: 'keyUp' });
    state = await waitCapture(count + 1);
    captured(state, 'in', count + 1);
    await send('Animation.setPlaybackRate', { playbackRate });
    state = await waitRest();
    identity(state, 'completed fresh entrance');
    assert.equal(state.preferenceNotice, false);
    assert.equal(state.focus, 'in');
    assert.equal(state.captures.length, count + 1);
    assert.equal(state.captures.at(-1).idle, true);
  } finally {
    await send('Animation.setPlaybackRate', { playbackRate });
    await send('Animation.disable');
    await setMedia(false, false);
    await evaluate('window.__ariseFamilyPreviewMotion?.dispose()');
  }
}
