import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const component = (path) => read(`../../${path}`);
const css = read('../../../styles/clip-paths.css');
const config = (name) => {
  const json = JSON.parse(read(`../../../config/components/${name}.json`));
  return json.theme ?? json.tokens?.colors ?? json;
};

function rgba(value) {
  if (value.startsWith('#')) return [1, 3, 5].map((i) => parseInt(value.slice(i, i + 2), 16) / 255).concat(1);
  const n = value.match(/[\d.]+/g).map(Number);
  if (value.startsWith('rgba')) return n.slice(0, 3).map((x) => x / 255).concat(n[3]);
  const [h, s, l] = n;
  const c = (1 - Math.abs(2 * l / 100 - 1)) * s / 100;
  const x = c * (1 - Math.abs((h / 60) % 2 - 1));
  const rgb = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] :
    h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
  return rgb.map((k) => k + l / 100 - c / 2).concat(1);
}

// Standard sRGB interpolation with premultiplied alpha, and relative luminance.
// This models committed colors, not pixels or browser zoom/antialias coverage.
function mix(a, b, f) {
  const alpha = a[3] * (1 - f) + b[3] * f;
  return a.slice(0, 3).map((v, i) => (v * a[3] * (1 - f) + b[i] * b[3] * f) / alpha).concat(alpha);
}
function over(a, b) {
  return a.slice(0, 3).map((v, i) => v * a[3] + b[i] * (1 - a[3])).concat(1);
}
function luminance(color) {
  return color.slice(0, 3).reduce((sum, c, i) => sum + [.2126, .7152, .0722][i] *
    (c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4), 0);
}
function contrast(ink, bg) {
  const [lo, hi] = [luminance(over(ink, bg)), luminance(bg)].sort((a, b) => a - b);
  return (hi + .05) / (lo + .05);
}

test('neutral perimeter tokens remain theme-local and reach 3:1 on their actual committed surfaces', () => {
  const rows = [
    ['angular-corner', 'ac', 'surface', 'accent', .45, ['angular-corner/card.tsx','angular-corner/badge.tsx','angular-corner/item.tsx','pill/card.tsx','pill/badge.tsx','pill/item.tsx']],
    ['quantum-gate', 'qg', 'surface', 'iris-2', .50, ['quantum-gate/card.tsx','quantum-gate/badge.tsx']],
    ['honey-comb', 'hc', 'bg', 'accent', .35, ['honey-comb/card.tsx','honey-comb/badge.tsx','honey-comb/alert.tsx']],
  ];
  for (const [family, key, surface, accent, fraction, paths] of rows) {
    const tokens = config(family);
    const bg = rgba(tokens[`--${key}-${surface}`]);
    const old = rgba(tokens[`--${key}-border`]);
    const light = rgba(tokens[`--${key}-${accent}`]);
    assert.ok(contrast(old,bg) < 3, `original ${family} edge`);
    const adjusted = mix(old,light,fraction);
    assert.ok(contrast(adjusted,bg) >= 3, `adjusted ${family} edge`);
    for (const path of paths) assert.ok(component(path).includes(`color-mix(in_srgb,var(--${key}-border)_${Math.round((1-fraction)*100)}%,var(--${key}-${accent}))`),path);
    if (family === 'honey-comb') assert.ok(contrast(adjusted, over(rgba(tokens['--hc-hex-stroke']),bg)) >= 3);
    if (family === 'quantum-gate') assert.ok(contrast(adjusted, mix(bg,light,.15)) >= 3);
  }
});

test('Quantum small badge ink and inverse card ink do not disappear on dark violet panels', () => {
  const q = config('quantum-gate');
  const body = rgba('#0a0e14'); // Actual root app body token
  const violet = rgba(q['--qg-iris-1']);
  const cyan = rgba(q['--qg-iris-2']);
  const white = rgba(q['--qg-fold-light']);
  const fill = mix(body,violet,.2);
  assert.ok(contrast(rgba(q['--qg-bg']),fill) < 2);
  assert.ok(contrast(white,fill) >= 4.5);
  for (const iris of ['--qg-iris-1','--qg-iris-2','--qg-iris-3','--qg-iris-4']) {
    assert.ok(contrast(white,mix(fill,rgba(q[iris]),.4)) >= 4.5,iris);
  }
  const card = component('quantum-gate/card.tsx');
  assert.match(card, /case 'inverse':\s*return[^;]+text-\(--qg-fold-light\)/);
  assert.match(card, /forced-colors:\[color:CanvasText\]/);
  const badge = component('quantum-gate/badge.tsx');
  assert.ok(contrast(violet,body)<4.5);
  assert.ok(contrast(cyan,mix(body,violet,.1))>=4.5);
  for (const type of ['outline','soft','link']) {
    assert.match(badge,new RegExp(`case '${type}':\\s*return[^;]+text-\\(--qg-iris-2\\)`));
  }
});

test('dismiss and native item keyboard focus uses real outlines that survive shadow removal', () => {
  for (const family of ['angular-corner','pill','quantum-gate']) {
    const alert = component(`${family}/alert.tsx`);
    const close = /<AlertCloseBase className="([^"]+)"/.exec(alert)[1];
    assert.match(close,/focus-visible:outline-2/);
    assert.match(close,/focus-visible:outline-solid/);
    assert.match(close,/focus-visible:opacity-100/);
    assert.doesNotMatch(close,/focus:outline-none/);
    if (family !== 'quantum-gate') assert.match(alert,/\[&>svg\]:text-current/);
  }
  assert.doesNotMatch(component('pill/item.tsx'), /focus(?:-visible)?:outline-none/);
  assert.match(component('honey-comb/badge.tsx'), /forced-colors:focus-visible:\[outline-color:Highlight\]/);
});

test('selected panel states remain distinct in forced colors, without affecting other widget families', () => {
  const forced = css.slice(css.indexOf('@media (forced-colors: active)'));
  assert.match(forced,/arise-selectable-cut-panel\[data-selected\]\[aria-selected='true'\]/);
  assert.match(forced,/--_cyber-selected-width: max\(2px, var\(--cyber-border-width, 1px\)\)/);
  assert.match(forced,/--_cyber-render-width: max\(calc\(var\(--_cyber-selected-width\) \+ 2px\), var\(--cyber-focus-width, 2px\)\)/);
  assert.match(forced,/aria-disabled='true'\]\):not\(:focus-visible\)::after/);
  for (const file of ['angular-corner/card.tsx','quantum-gate/card.tsx','pill/card.tsx','angular-corner/item.tsx','pill/item.tsx']) {
    assert.match(component(file),/arise-selectable-cut-panel/,file);
  }
});

test('small danger/contrast badges use dark ink on bright semantic fills', () => {
  for (const [family, key, danger] of [['angular-corner','ac','danger'],['pill','ac','danger'],['quantum-gate','qg','iris-3']]) {
    const tokens = config(family === 'pill' ? 'angular-corner' : family);
    const fill = rgba(tokens[`--${key}-${danger}`]);
    assert.ok(contrast(rgba('#ffffff'),fill) < 4.5);
    assert.ok(contrast(rgba(tokens[`--${key}-bg`]), fill) >= 4.5);
    const badge = component(`${family}/badge.tsx`);
    const contrastCase = /case 'contrast':\s*return '([^']+)'/.exec(badge)[1];
    assert.ok(contrastCase.includes(family === 'quantum-gate' ? 'text-(--qg-bg)' : 'text-[var(--ac-bg)]'),family);
    assert.doesNotMatch(badge,/data-\[variant=destructive\]:data-\[type=solid\]:text-white/);
  }
});
