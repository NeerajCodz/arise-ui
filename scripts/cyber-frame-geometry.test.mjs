import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const css = readFileSync(new URL('../src/ui/styles/clip-paths.css', import.meta.url), 'utf8');
const rules = [...css.matchAll(/([^{}]+)\{([^{}]*)}/g)];
const noComments = (value) => value.replace(/\/\*[^]*?\*\//g, '').trim();
const props = (value) => new Map(noComments(value).split(';').filter((p) => p.trim()).map((p) => {
  const colon = p.indexOf(':');
  return [p.slice(0, colon).trim(), p.slice(colon + 1).trim()];
}));
const findRules = (selector) => rules.filter(([, key]) => selector(noComments(key))).map(([, , value]) => props(value));

function merge(rules) {
  return Object.assign({}, ...rules.map((declarations) => Object.fromEntries(declarations)));
}

function resolve(value, properties, depth = 0) {
  assert.ok(depth < 25, 'unexpected recursive CSS custom property');
  assert.ok(value !== undefined, 'missing geometry property');
  const start = value.indexOf('var(');
  if (start === -1) return value;
  let end = start + 4, nesting = 1;
  for (; nesting && end < value.length; end++) {
    if (value[end] === '(') nesting++;
    if (value[end] === ')') nesting--;
  }
  assert.equal(nesting, 0, value);
  const [key, fallback] = splitOutside(value.slice(start + 4, end - 1), /,/);
  return value.slice(0, start)
    + resolve(properties[key] === 'initial' ? fallback : properties[key] ?? fallback, properties, depth + 1)
    + resolve(value.slice(end), properties, depth + 1);
}

function splitOutside(text, separator) {
  const parts = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === '(') depth++;
    if (ch === ')') depth--;
    if (!depth && separator.test(ch)) {
      if (i > start) parts.push(text.slice(start, i).trim());
      start = i + 1;
    }
  }
  if (start < text.length) parts.push(text.slice(start).trim());
  return parts.filter(Boolean);
}

// Model only the length operations used by the actual stylesheet. This is a
// geometry contract, not a browser CSS parser or a screenshot assertion.
function length(value, axis) {
  if (/^-?\d+(?:\.\d+)?(?:px|%)?$/.test(value)) return parseFloat(value) * (value.endsWith('%') ? axis / 100 : 1);
  const fn = /^(min|max|clamp|calc)\(([^]*)\)$/.exec(value);
  assert.ok(fn, `unexpected geometry math: ${value}`);
  const parts = splitOutside(fn[2], fn[1] === 'calc' ? /\s/ : /,/);
  if (fn[1] === 'calc') {
    assert.equal(parts.length % 2, 1, value);
    let result = length(parts[0], axis);
    for (let i = 1; i < parts.length; i += 2) {
      const right = length(parts[i + 1], axis);
      const op = parts[i];
      if (op === '+') result += right;
      else if (op === '-') result -= right;
      else if (op === '*') result *= right;
      else assert.fail(`unexpected operator: ${op}`);
    }
    return result;
  }
  const n = parts.map((p) => length(p, axis));
  if (fn[1] === 'min') return Math.min(...n);
  if (fn[1] === 'max') return Math.max(...n);
  assert.equal(n.length, 3, value);
  return Math.max(n[0], Math.min(n[1], n[2]));
}

function polygon(value, width, height) {
  return splitOutside(value, /,/).map((pair) => {
    const [x, y] = splitOutside(pair, /\s/);
    return [length(x, width), length(y, height)];
  });
}

function geometry(variant, width, height, extras = {}, focused = false, inherited = {}, forcedSelected = false) {
  const properties = {
    ...inherited,
    ...merge(findRules((selector) => selector.startsWith(':where(') && selector.includes('.cyber-shape-frame') && !selector.includes('::') && !selector.includes(':focus-visible'))),
    ...merge(findRules((selector) => selector.split(',').every((x) => /^\.[\w-]+$/.test(x.trim())) && selector.split(',').map((x) => x.trim()).includes(`.${variant}`))),
    ...(focused ? merge(findRules((selector) => selector.startsWith(':where(') && selector.endsWith(':focus-visible') && selector.includes('.cyber-shape-frame'))) : {}),
    ...(forcedSelected ? merge(findRules((selector) =>
      selector.startsWith('.arise-selectable-cut-panel') &&
      selector.includes(':is(.cyber-shape-frame, .cyber-shape-frame-after)') &&
      (focused || !selector.endsWith(':focus-visible'))
    )) : {}),
    ...extras,
  };
  return ['outer', 'inner'].map((side) => polygon(resolve(properties[`--_cyber-ring-${side}`], properties), width, height));
}

function contains(points, [x, y]) {
  let odd = false;
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const [a, b] = points[i], [c, d] = points[j];
    if ((b > y) !== (d > y) && (x < (c - a) * (y - b) / (d - b) + a)) odd = !odd;
  }
  return odd;
}

const painted = ([outer, inner], point) => contains(outer, point) && !contains(inner, point);

for (const thickness of [1, 3]) {
  test(`a ${thickness}px corner frame covers its diagonal and keeps a transparent interior`, () => {
    const lines = geometry('cyber-shape-angular-symmetric', 100, 48, { '--cyber-border-width': `${thickness}px` });
    for (const corner of [[6, 6], [94, 6], [94, 42], [6, 42]]) {
      const inward = corner.map((c, i) => c < [50, 24][i] ? c + thickness / 4 : c - thickness / 4);
      assert.ok(painted(lines, inward), `missing diagonal at ${corner}`);
    }
    assert.ok(painted(lines, [50, thickness / 2]));
    assert.ok(!painted(lines, [50, thickness + .2]));
    assert.ok(!painted(lines, [50, 24]));
    assert.ok(!painted(lines, [1, 1]));
  });
}

test('all existing shape names fit narrow frames without crossing their midpoint', () => {
  for (const variant of ['angular-symmetric', 'angular-card', 'angular-small', 'angular-avatar', 'bevel', 'notch', 'circuit', 'holo', 'tag']) {
    const [outer, inner] = geometry(`cyber-shape-${variant}`, 18, 12);
    assert.ok(contains(outer, [9, 6]), variant);
    assert.ok(contains(inner, [9, 6]), variant);
    for (const [x, y] of [...outer, ...inner]) assert.ok(x >= 0 && x <= 18 && y >= 0 && y <= 12, variant);
  }
});

for (const [variant, points] of Object.entries({
  hex: [[.25, .08], [.75, .08], [.96, .5], [.75, .92], [.25, .92], [.04, .5]],
  'hex-flat': [[.25, 0], [.75, 0], [1, .5], [.75, 1], [.25, 1], [0, .5]],
  'hex-pointed': [[.05, .25], [.5, 0], [.95, .25], [.95, .75], [.5, 1], [.05, .75]],
})) {
  test(`${variant} keeps its six points and hollow perimeter at narrow and wide sizes`, () => {
    for (const [width, height] of [[18, 12], [32, 32], [384, 48], [48, 384]]) {
      const [outer, inner] = geometry(`cyber-shape-${variant}`, width, height);
      assert.equal(outer.length, 7, 'six vertices and a closure');
      assert.deepEqual(outer[0], outer[6]);
      for (const [i, [x, y]] of points.entries()) {
        assert.ok(Math.abs(outer[i][0] - x * width) < 1e-8, 'preserve hex x');
        assert.ok(Math.abs(outer[i][1] - y * height) < 1e-8, 'preserve hex y');
      }
      for (const vertex of inner) assert.ok(contains(outer, vertex), 'inner contour remains strictly inside');
      assert.ok(!painted([outer, inner], [width / 2, height / 2]), 'hex center is hollow');
      for (const [i, vertex] of outer.slice(0, 6).entries()) {
        const edge = vertex.map((n, k) => (n + outer[i + 1][k]) / 2);
        const inset = edge.map((n, k) => n * .999 + [.5 * width, .5 * height][k] * .001);
        assert.ok(painted([outer, inner], inset), `continuous hex edge ${i}`);
      }
    }
  });
}

test('focus is visibly wider even when its color equals the resting frame', () => {
  for (const thickness of [0, 2, 3]) {
    const style = {
      '--cyber-border-width': `${thickness}px`,
      '--cyber-border-color': 'currentColor',
      '--cyber-focus-color': 'currentColor',
    };
    const normal = geometry('cyber-shape-angular-symmetric', 100, 48, style);
    const focus = geometry('cyber-shape-angular-symmetric', 100, 48, style, true);
    assert.ok(!painted(normal, [50, thickness + 1.5]), 'outside the resting stroke');
    assert.ok(painted(focus, [50, thickness + 1.5]), 'inside the focus stroke');
    assert.ok(!painted(focus, [50, thickness + 2.5]), 'focus interior remains open');
  }
  const custom = geometry('cyber-shape-angular-symmetric', 100, 48, {
    '--cyber-border-width': '3px',
    '--cyber-focus-width': '6px',
  }, true);
  assert.ok(painted(custom, [50, 5.5]));
  assert.ok(!painted(custom, [50, 6.5]));
});

test('nested frames reset inherited shape and focus tokens but honor their own overrides', () => {
  const inherited = {
    '--cyber-cut-tl': '12px',
    '--cyber-cut-tr': '12px',
    '--cyber-cut-br': '12px',
    '--cyber-cut-bl': '12px',
    '--cyber-border-width': '5px',
    '--cyber-focus-width': '8px',
  };
  const normal = geometry('cyber-shape-frame', 80, 40, {}, false, inherited);
  assert.deepEqual(normal[0][0], [0, 0]);
  assert.ok(!painted(normal, [40, 1.5]));
  const focus = geometry('cyber-shape-frame-after', 80, 40, { '--cyber-cut-tl': '4px', '--cyber-border-width': '2px' }, true, inherited);
  assert.deepEqual(focus[0][0], [4, 0]);
  assert.ok(painted(focus, [40, 3.5]));
  assert.ok(!painted(focus, [40, 4.5]));
  const resets = findRules((selector) => selector.startsWith(':where(') && selector.includes('.cyber-shape-frame')).find((rule) => rule.get('position') === 'relative');
  for (const color of ['--cyber-border-color', '--cyber-focus-color']) assert.equal(resets.get(color), 'initial');
});

test('pointed hex accepts a full-bleed variant without inheriting its margin', () => {
  const full = geometry('cyber-shape-hex-pointed', 128, 128, { '--cyber-hex-pointed-inset': '0%' });
  assert.deepEqual(full[0][0], [0, 32]);
  assert.deepEqual(full[0][2], [128, 32]);
  assert.ok(contains(full[1], [64, 64]));
  const defaultShape = geometry('cyber-shape-hex-pointed', 128, 128, {}, false, { '--cyber-hex-pointed-inset': '0%' });
  assert.equal(defaultShape[0][0][0], 6.4);
});

test('flat hex can use the Honey switch shoulder without affecting nested/default hexes', () => {
  const short = geometry('cyber-shape-hex-flat', 44, 24, { '--cyber-hex-flat-shoulder': '0.1' });
  assert.ok(Math.abs(short[0][0][0] - 4.4) < 1e-8);
  assert.ok(Math.abs(short[0][1][0] - 39.6) < 1e-8);
  assert.ok(contains(short[1], [22, 12]), 'switch interior remains hollow');
  for (const [i, vertex] of short[0].slice(0, 6).entries()) {
    const midpoint = vertex.map((n, k) => (n + short[0][i + 1][k]) / 2);
    const inward = midpoint.map((n, k) => n * .99 + [22, 12][k] * .01);
    assert.ok(painted(short, inward), `switch edge ${i}`);
  }
  const nested = geometry('cyber-shape-hex-flat', 44, 24, {}, false, { '--cyber-hex-flat-shoulder': '0.1' });
  assert.equal(nested[0][0][0], 11);
});

test('forced selected panels show a real stroke and still widen on focus', () => {
  for (const [base, selectedWidth] of [[0,2], [3,3]]) {
    const tokens = { '--cyber-border-width': `${base}px` };
    const selected = geometry('cyber-shape-angular-symmetric', 100, 48, tokens, false, {}, true);
    const focusedSelected = geometry('cyber-shape-angular-symmetric', 100, 48, tokens, true, {}, true);
    assert.ok(painted(selected,[50,selectedWidth-.5]));
    assert.ok(!painted(selected,[50,selectedWidth+.5]));
    assert.ok(painted(focusedSelected,[50,selectedWidth+1.5]));
    assert.ok(!painted(focusedSelected,[50,selectedWidth+2.5]));
  }
});

test('both frame pseudo choices paint an even-odd ring without a rectangular border', () => {
  const declarations = findRules((selector) => selector.includes('.cyber-shape-frame') && selector.includes('::before') && selector.includes('::after'));
  const ring = declarations.find((r) => r.get('clip-path')?.startsWith('polygon(evenodd,'));
  assert.ok(ring, 'shared pseudo rule must draw the filled ring');
  assert.equal(ring.get('pointer-events'), 'none');
  assert.ok(ring.has('background-color'));
  assert.ok(!ring.has('border'));
});
