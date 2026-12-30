import assert from 'node:assert/strict';
import { assertForcedFocus, relativePixelContrast } from './outline-pixel-contract.mjs';

// Both edges must have actual normal-palette focus paint, not just a token
// or a changed shadow. Compare the same pixel before focus and a neighboring
// pixel after focus; the latter is the actual surrounding gallery backing.
export function assertFocusRingPixels(sides, ink, label) {
  assert.equal(sides.length, 2, label + ' missing focus ring sides');
  return sides.map((samples, side) => {
    assert.equal(samples.length, 3, label + ' missing focus ring samples');
    const evidence = samples.map(({ actual, before, adjacent }) => {
      // Keep the 3:1 requirement on the displayed pixel itself. A 2px
      // rounded box shadow may cover less than all of a pixel even at its
      // centerline. Require the observed sRGB pixel to be a shared-alpha
      // composite of the resolved ring ink over its actual un-focused peer,
      // with at least 80% ink coverage and at most two channel levels of
      // residual (8-bit screenshot rounding). No independent channel
      // tolerance or inferred unpainted color can satisfy the contrast gate.
      relativePixelContrast(actual, ink); // validate both RGB triples
      const contrast = Math.min(relativePixelContrast(actual, before), relativePixelContrast(actual, adjacent));
      const delta = ink.map((channel, i) => channel - before[i]);
      const denominator = delta.reduce((sum, channel) => sum + channel ** 2, 0);
      const projection = denominator ? delta.reduce((sum, channel, i) =>
        sum + channel * (actual[i] - before[i]), 0) / denominator : 0;
      const coverage = Math.min(1, Math.max(0, projection));
      const residual = Math.max(...actual.map((channel, i) =>
        Math.abs(channel - (before[i] + coverage * delta[i]))));
      return { coverage, residual, contrast };
    });
    const contrast = Math.max(0, ...evidence.filter(p => p.coverage >= 0.8 && p.residual <= 2)
      .map(p => p.contrast));
    assert.ok(contrast >= 3, label + ' focus ring side ' + side +
      ' lacks actual provider ink or 3:1 contrast; evidence ' + JSON.stringify({ ink, samples, evidence, contrast }));
    return contrast;
  });
}

function snapshot(selector, variantField, stateField) {
  const target = document.querySelector(selector);
  const card = target?.closest('[data-showcase-family="default"]');
  const frame = card?.querySelector('.arise-docs-version-backdrop');
  if (!target || !frame || document.querySelectorAll(selector).length !== 1) {
    throw Error('Missing unique actual default focus control/backing: ' + selector);
  }
  const style = getComputedStyle(target);
  const token = style.getPropertyValue('--df-ring').trim();
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 1;
  const ctx = canvas.getContext('2d');
  const decodeColor = color => {
    if (!color || !CSS.supports('color', color)) return null;
    ctx.clearRect(0, 0, 1, 1);
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, 1, 1);
    return Array.from(ctx.getImageData(0, 0, 1, 1).data);
  };
  const providerInk = decodeColor(token);
  if (!providerInk) throw Error('Invalid computed focus ring color: ' + token);
  const [r, g, b, a] = providerInk;
  let provider = null;
  // The variant scope must own this token, not a sibling provider's global
  // compatibility effect or a diagnostic CSS replacement.
  for (let el = target.parentElement; el && el !== card; el = el.parentElement) {
    const value = el.style.getPropertyValue('--df-ring').trim();
    if (value) { provider = value; break; }
  }
  const rect = el => {
    const { left, top, right, bottom } = el.getBoundingClientRect();
    return [left, top, right, bottom];
  };
  return {
    variant: document.querySelector(variantField)?.value,
    controlVariant: target.closest('[data-variant]')?.getAttribute('data-variant'),
    state: target.getAttribute(stateField),
    tag: target.tagName,
    role: target.getAttribute('role'),
    provider, token, ink: [r, g, b], alpha: a,
    appliedRingInk: decodeColor(style.getPropertyValue('--tw-ring-color').trim()),
    ringOffset: style.getPropertyValue('--tw-ring-offset-width').trim(),
    focus: target === document.activeElement, visible: target.matches(':focus-visible'),
    shadow: style.boxShadow, forced: matchMedia('(forced-colors: active)').matches,
    viewport: [innerWidth, innerHeight], dpr: devicePixelRatio,
    box: rect(target), frame: rect(frame),
  };
}

export function focusRingSamplePositions({ box, frame, viewport }) {
  const [left, top, right, bottom] = box;
  const cx = Math.floor((left + right) / 2);
  // Default Toggle and Slider thumb explicitly request ring-2 and
  // ring-offset-2. At DPR1 the pixel nearest 3px is centered in the ring,
  // while the pixel nearest 6px lies outside it. Use the vertical centerline
  // so a slider's horizontal track cannot impersonate the adjacent backing.
  const pixelIndex = (edge, distance) => Math.round(edge + distance - 0.5);
  const sides = [[top, -1], [bottom, 1]].map(([edge, direction]) =>
    [-1, 0, 1].map(dx => [cx + dx, pixelIndex(edge, direction * 3), pixelIndex(edge, direction * 6)]));
  for (const [x, ringY, nextY] of sides.flat()) for (const y of [ringY, nextY]) {
    assert.ok(x >= 0 && y >= 0 && x < viewport[0] && y < viewport[1] &&
      x > frame[0] + 12 && x < frame[2] - 12 && y > frame[1] + 12 && y < frame[3] - 12,
      'focus ring sample is not on the visible interior gallery backing');
  }
  return sides;
}

async function decodeSamples(pngs, viewport, sides) {
  const rows = sides.flat().flatMap(([x, y, near]) => [[x, y], [x, near]]);
  const left = Math.min(...rows.map(row => row[0])), top = Math.min(...rows.map(row => row[1]));
  const width = Math.max(...rows.map(row => row[0])) - left + 1;
  const height = Math.max(...rows.map(row => row[1])) - top + 1;
  async function decode(png) {
    const image = await createImageBitmap(new Blob([Uint8Array.from(atob(png), c => c.charCodeAt(0))], { type: 'image/png' }));
    try {
      if (image.width !== viewport[0] || image.height !== viewport[1]) throw Error('Unexpected focus screenshot dimensions');
      const canvas = document.createElement('canvas');
      canvas.width = width; canvas.height = height;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(image, -left, -top);
      return ctx.getImageData(0, 0, width, height).data;
    } finally { image.close(); }
  }
  const [before, focused] = await Promise.all(pngs.map(decode));
  const color = (pixels, x, y) => Array.from(pixels.slice(4 * ((y - top) * width + x - left), 4 * ((y - top) * width + x - left) + 3));
  return sides.map(side => side.map(([x, y, near]) => ({
    actual: color(focused, x, y), before: color(before, x, y), adjacent: color(focused, x, near),
  })));
}

export async function runFocusRingCanary({ visit, send, evaluate, poll, settle, tab, setMedia }) {
  const field = '.arise-docs-showcase-controls select:has(option[value="neutral"])';
  const call = (fn, ...args) => evaluate('(' + fn.toString() + ')(' + args.map(arg => JSON.stringify(arg)).join(',') + ')');
  const capture = async () => {
    const { data } = await send('Page.captureScreenshot', { format: 'png', fromSurface: true, captureBeyondViewport: false });
    assert.ok(data, 'focus ring missing real Chrome screenshot');
    return data;
  };
  const cases = [
    { route: '/ui/toggle', control: 'button[aria-label="Bold"]', stateField: 'aria-pressed', state: 'false', variant: 'neutral', tag: 'BUTTON' },
    { route: '/ui/slider', control: '[role="slider"]', stateField: 'aria-valuenow', state: '50', variant: 'secondary', role: 'slider' },
  ];
  await setMedia(false, true);
  for (const testCase of cases) {
    const { route, control, stateField, state, variant } = testCase;
    const selector = '[data-showcase-family="default"] ' + control;
    const prior = '[data-showcase-family="data-panel"] ' + control;
    await visit(route, '!!document.querySelector(' + JSON.stringify(selector) + ') && !!document.querySelector(' + JSON.stringify(prior) + ')');
    await call((field, variant) => {
      const el = document.querySelector(field);
      if (!el || ![...el.options].some(option => option.value === variant)) throw Error('Missing controlled variant ' + variant);
      if (el.value !== variant) { el.value = variant; el.dispatchEvent(new Event('change', { bubbles: true })); }
    }, field, variant);
    const read = () => call(snapshot, selector, field, stateField);
    await poll('mounted focus variant ' + route, async () => {
      const current = await read();
      return current.variant === variant && current.controlVariant === variant && current.provider === current.token;
    });
    await call((selector, prior) => {
      const target = document.querySelector(selector), previous = document.querySelector(prior);
      target.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' });
      previous.focus({ preventScroll: true });
      if (document.activeElement !== previous) throw Error('Failed to focus actual preceding family control');
    }, selector, prior);
    await settle();
    const before = await read();
    assert.equal(before.focus, false, route + ' was already focused');
    assert.equal(before.state, state, route + ' initial state');
    assert.equal(before.forced, false, route + ' normal palette');
    assert.equal(before.dpr, 1, route + ' device pixel ratio');
    if (testCase.tag) assert.equal(before.tag, testCase.tag);
    if (testCase.role) assert.equal(before.role, testCase.role);
    const peer = await capture();
    // Genuine Tab, not synthetic dispatchEvent or focus() on the target.
    await tab();
    await settle();
    const focused = await read();
    assert.equal(focused.focus, true, route + ' missing real active element');
    assert.equal(focused.visible, true, route + ' missing focus-visible');
    assert.equal(focused.state, state, route + ' Tab unexpectedly changed control state');
    assert.equal(focused.variant, variant);
    assert.equal(focused.controlVariant, variant);
    assert.equal(focused.provider, before.provider);
    assert.equal(focused.token, before.token);
    assert.equal(focused.token, focused.provider);
    assert.equal(focused.alpha, 255, route + ' focus ring is translucent');
    // The actual locked Tailwind ring utilities set --tw-ring-color from
    // --df-ring on :focus-visible. Check the applied property, not just the
    // outer provider token; another decorative paint cannot replace it.
    assert.deepEqual(focused.appliedRingInk, [...focused.ink, 255], route + ' active ring ink does not resolve to the provider token');
    assert.equal(focused.ringOffset, '2px', route + ' actual ring offset differs from the sampled geometry');
    assert.equal(focused.forced, false);
    assert.deepEqual(focused.viewport, before.viewport);
    assert.deepEqual(focused.box, before.box, route + ' focus changed geometry');
    assert.deepEqual(focused.frame, before.frame, route + ' focus moved backing');
    assert.notEqual(focused.shadow, 'none', route + ' missing actual ring shadow');
    const painted = await capture();
    const sides = await call(decodeSamples, [peer, painted], focused.viewport, focusRingSamplePositions(focused));
    const ratios = assertFocusRingPixels(sides, focused.ink, route + ' ' + variant);
    await setMedia(true, true);
    await assertForcedFocus(evaluate, { selector });
    await setMedia(false, true);
    console.log('PASS: mounted default ' + route + ' ' + variant +
      ' natural keyboard ring ink/adjacent paint contrast ' + ratios.map(n => n.toFixed(2)).join(', ') +
      ' and forced-colors Highlight');
  }
}
