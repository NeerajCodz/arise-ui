import assert from 'node:assert/strict';

const ringColors = ['rgb(255, 0, 255)', 'rgb(0, 255, 0)'];
const marker = 'data-arise-outline-probe';
const paintLimit = 56;
const clearLimit = 24;

function boundary({ left, top, width: w, height: h }, cuts) {
  const [tl, tr, br, bl] = cuts;
  const corners = [[tl, 0], [w - tr, 0], [w, tr], [w, h - br], [w - br, h], [bl, h], [0, h - bl], [0, tl]]
    .map(([x, y]) => [x + left, y + top]);
  return corners.flatMap((a, index) => {
    const b = corners[(index + 1) % corners.length];
    const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (!length) return [];
    const direction = [(b[0] - a[0]) / length, (b[1] - a[1]) / length];
    return [{ a, length, direction, inward: [-direction[1], direction[0]], diagonal: a[0] !== b[0] && a[1] !== b[1] }];
  });
}

// Stroke witness derived from the public design dimensions, not the CSS clip
// path or frame tokens under test. Coordinates are CSS pixels at DPR 1.
export function outlineWitnesses(box, cuts, stroke) {
  assert.equal(cuts.length, 4);
  assert.ok(cuts.every(c => Number.isFinite(c) && c >= 0 && 2 * c <= Math.min(box.width, box.height)));
  assert.ok(Number.isFinite(stroke) && stroke >= 1 && stroke + 3 < Math.min(box.width, box.height) / 2);
  const edges = boundary(box, cuts);
  const probes = [];
  const at = ({ a, direction, inward }, t, depth) => a.map((v, i) => v + t * direction[i] + depth * inward[i]);
  for (const [i, edge] of edges.entries()) {
    const label = (edge.diagonal ? 'diagonal' : 'straight') + ' edge ' + i;
    // Every ~1px of diagonal (not just a midpoint); sample at least one
    // straight point and inspect both sides of every join on long edges.
    const stepCount = edge.diagonal ? Math.ceil(edge.length) : Math.ceil(edge.length / 14);
    const offset = Math.min(.75, edge.length / 3);
    for (let n = 0; n <= stepCount; n++) {
      const t = offset + (edge.length - 2 * offset) * n / stepCount;
      probes.push({ at: at(edge, t, stroke / 2), label, painted: true });
    }
    // A flooded fill or square paint behind the cut cannot pass a ring test.
    for (const depth of [-2.25, stroke + 2.25]) {
      probes.push({ at: at(edge, edge.length / 2, depth), label: label + (depth < 0 ? ' exterior' : ' interior'), painted: false });
    }
    if (!edge.diagonal && edge.length >= 8) {
      probes.push({ at: at(edge, edge.length / 2, 0), label: label + ' thickness',
        painted: true, thickness: stroke, inward: edge.inward });
    }
    const prev = edges[(i + edges.length - 1) % edges.length];
    const bisector = edge.inward.map((v, j) => v + prev.inward[j]);
    const projection = bisector.reduce((sum, v, j) => sum + v * edge.inward[j], 0);
    probes.push({ at: edge.a.map((v, j) => v + .5 * stroke * bisector[j] / projection), label: 'join ' + i, painted: true });
  }
  return probes;
}

export function outlinePoints(probe) {
  const [x, y] = probe.at;
  if (probe.thickness) {
    return Array.from({ length: Math.ceil(probe.thickness) + 6 }, (_, i) =>
      [Math.floor(x) + (i - 3) * probe.inward[0], Math.floor(y) + (i - 3) * probe.inward[1]]);
  }
  if (!probe.painted) return [[Math.floor(x), Math.floor(y)]];
  const points = [];
  for (let j = Math.floor(y) - 1; j <= Math.floor(y) + 1; j++) {
    for (let i = Math.floor(x) - 1; i <= Math.floor(x) + 1; i++) {
      if (Math.hypot(i + .5 - x, j + .5 - y) <= .82) points.push([i, j]);
    }
  }
  return points;
}

export function assertOutlinePixels(probes, deltas, label) {
  assert.equal(deltas.length, probes.length, label + ' pixel witness count');
  for (const [i, probe] of probes.entries()) {
    const value = deltas[i];
    if (probe.thickness) {
      assert.ok(Number.isFinite(value) && Math.abs(value / 255 - probe.thickness) <= .55,
        label + ': ' + probe.label + ' expected ' + probe.thickness + 'px, measured ' + (value / 255).toFixed(2) + 'px');
      continue;
    }
    assert.ok(Number.isFinite(value) && value >= 0 && value <= 255, label + ' invalid screenshot delta');
    assert.ok(probe.painted ? value >= paintLimit : value <= clearLimit,
      label + ': ' + probe.label + ' at ' + probe.at.map(v => v.toFixed(2)).join(', ') +
      (probe.painted ? ' has a gap' : ' has unexpected paint') + ' (color delta ' + value + ')');
  }
}

function frameSnapshot(selector, pseudo, scroll) {
  const el = document.querySelector(selector);
  if (!el) throw Error('Missing actual frame: ' + selector);
  if (scroll) el.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' });
  const { left, top, width, height } = el.getBoundingClientRect();
  const style = getComputedStyle(el, pseudo);
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 1;
  const context = canvas.getContext('2d');
  context.fillStyle = style.backgroundColor;
  context.fillRect(0, 0, 1, 1);
  return { box: { left, top, width, height }, viewport: [innerWidth, innerHeight], dpr: devicePixelRatio,
    alpha: context.getImageData(0, 0, 1, 1).data[3], color: style.backgroundColor, content: style.content,
    focus: el === document.activeElement && el.matches(':focus-visible') };
}

async function pixelDeltas(pngs, viewport, samples) {
  const all = samples.flatMap(sample => sample.points);
  const left = Math.min(...all.map(p => p[0])), top = Math.min(...all.map(p => p[1]));
  const w = 1 + Math.max(...all.map(p => p[0])) - left, h = 1 + Math.max(...all.map(p => p[1])) - top;
  const decode = async png => {
    const data = Uint8Array.from(atob(png), byte => byte.charCodeAt(0));
    const image = await createImageBitmap(new Blob([data], { type: 'image/png' }));
    try {
      if (image.width !== viewport[0] || image.height !== viewport[1]) throw Error('Unexpected viewport screenshot size');
      const canvas = document.createElement('canvas');
      canvas.width = w; canvas.height = h;
      const context = canvas.getContext('2d');
      context.drawImage(image, -left, -top);
      return context.getImageData(0, 0, w, h).data;
    } finally { image.close(); }
  };
  const [magenta, green] = await Promise.all(pngs.map(decode));
  return samples.map(({ points, thickness }) => {
    const deltas = points.map(([x, y]) => {
    const i = 4 * ((y - top) * w + x - left);
    // Colored page content unchanged in both captures contributes zero.
    return Math.max(0, Math.round((magenta[i] - green[i] + green[i + 1] - magenta[i + 1] + magenta[i + 2] - green[i + 2]) / 3));
    });
    return thickness ? deltas.reduce((sum, value) => sum + value, 0) : Math.max(...deltas);
  });
}

// Inspect visible paint on an existing element. Override only the two color
// inputs used by its existing pseudo (never display, width, cuts, clip, or position).
export async function assertBrowserOutline(send, evaluate, { selector,
  cuts, stroke, pseudo = '::before', focused = false, scroll = true }) {
  assert.ok(pseudo === '::before' || pseudo === '::after');
  const call = (f, ...args) => evaluate('(' + f.toString() + ')(' + args.map(a => JSON.stringify(a)).join(',') + ')');
  const settle = () => evaluate('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))');
  await call(frameSnapshot, selector, pseudo, scroll);
  await settle();
  const before = await call(frameSnapshot, selector, pseudo, false);
  const label = selector + (focused ? ' keyboard focus' : ' rest') + ' @ ' + before.viewport[0] + 'px';
  assert.equal(before.dpr, 1, label);
  assert.equal(before.focus, focused, label + ' keyboard-focus state mismatch');
  assert.ok(before.content !== 'none' && before.content !== 'normal' && before.alpha > 0,
    label + ' has no visible perimeter paint before instrumentation');
  const probes = outlineWitnesses(before.box, cuts, stroke);
  const samples = probes.map(probe => ({ points: outlinePoints(probe), thickness: !!probe.thickness }));
  for (const { points } of samples) {
    assert.ok(points.length > 0 && points.every(([x, y]) => x >= 0 && y >= 0 && x < before.viewport[0] && y < before.viewport[1]),
      label + ' sampled clipped/offscreen frame');
  }
  const pngs = [];
  try {
    for (const color of ringColors) {
      await call((selector, marker, color) => {
        const el = document.querySelector(selector);
        if (!el) throw Error('Frame disappeared before capture');
        el.setAttribute(marker, '');
        let style = document.getElementById(marker);
        if (!style) {
          style = document.createElement('style');
          style.id = marker;
          document.head.append(style);
        }
        style.textContent = '[' + marker + ']{--cyber-border-color:' + color + ' !important;--cyber-focus-color:' + color + ' !important}';
      }, selector, marker, color);
      let current;
      for (let i = 0; i < 30; i++) {
        await settle();
        current = await call(frameSnapshot, selector, pseudo, false);
        if (current.color === color) break;
      }
      assert.equal(current.color, color, label + ' paint probe did not reach existing pseudo');
      assert.deepEqual(current.box, before.box, label + ' moved before screenshot');
      assert.equal(current.focus, focused, label + ' keyboard-focus state changed before screenshot');
      const { data } = await send('Page.captureScreenshot', { format: 'png', fromSurface: true, captureBeyondViewport: false });
      assert.ok(data, label + ' did not return a Chrome screenshot');
      pngs.push(data);
    }
    assertOutlinePixels(probes, await call(pixelDeltas, pngs, before.viewport, samples), label);
  } finally {
    await call(marker => {
      document.getElementById(marker)?.remove();
      document.querySelector('[' + marker + ']')?.removeAttribute(marker);
    }, marker);
  }
}

export async function assertBrowserFont(evaluate, selector, kind) {
  const state = await evaluate('(()=>{const el=document.querySelector(' + JSON.stringify(selector) + ');if(!el)throw Error("Missing rendered font witness");const s=getComputedStyle(el);return {family:s.fontFamily,mono:s.getPropertyValue("--font-mono"),body:getComputedStyle(document.body).fontFamily}})()');
  const normalize = value => value.replace(/["']/g, '').replace(/\s*,\s*/g, ',').trim();
  if (kind === 'mono') {
    assert.match(state.family, /(?:^|,)\s*monospace$/i, selector);
    assert.equal(normalize(state.family), normalize(state.mono), selector);
  } else {
    assert.equal(kind, 'body');
    assert.match(state.family, /(?:^|,)\s*sans-serif$/i, selector);
    assert.equal(normalize(state.family), normalize(state.body), selector);
  }
}
