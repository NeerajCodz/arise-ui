import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const read = name => readFileSync(new URL(`../../../${name}`, import.meta.url), 'utf8');
const source = read('src/ui/components/quantum-gate/button.tsx');
const palette = JSON.parse(read('src/ui/config/components/quantum-gate.json')).theme;

function rgb(key) {
  const [h, saturation, light] = palette[key].replaceAll('%', '').split(/\s+/).map(Number);
  const s = saturation / 100, l = light / 100;
  const a = s * Math.min(l, 1 - l);
  return [0, 8, 4].map(n => {
    const k = (n + h / 30) % 12;
    return l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1));
  });
}

function luminance([r, g, b]) {
  const f = c => c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4;
  return .2126 * f(r) + .7152 * f(g) + .0722 * f(b);
}

function contrast(a, b) {
  const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (high + .05) / (low + .05);
}

test('QuantumGate inverse and link labels use readable existing inks with effects absent', () => {
  const inverse = source.match(/inverse: '[^']+'/)[0];
  const link = source.match(/link: '[^']+'/)[0];
  assert.match(inverse, /text-\(--qg-fold-light\)/);
  assert.match(link, /text-\(--qg-iris-2\)/);
  const base = rgb('--qg-bg'), iris = rgb('--qg-iris-1');
  for (const opacity of [.3, .4]) {
    const composite = base.map((x, i) => x * (1 - opacity) + iris[i] * opacity);
    assert.ok(contrast(rgb('--qg-fold-light'), composite) >= 4.5);
  }
  assert.ok(contrast(rgb('--qg-iris-2'), base) >= 4.5);
});
