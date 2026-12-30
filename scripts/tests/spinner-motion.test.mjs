import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const read = path => readFileSync(new URL('../../' + path, import.meta.url), 'utf8');

test('public spinner consumes the existing animate choice and marks the actual underlying spin host without wrapper', () => {
  const source = read('src/ui/handlers/spinner.tsx');
  assert.match(source, /animated\s*=\s*true/);
  assert.match(source, /data-arise-spinner-motion=\{animated \? 'spin' : 'static'\}/);
  assert.match(source, /<SpinnerHandler/);
  assert.doesNotMatch(source, /animated=\{animated\}/);
  assert.match(read('src/ui/components/_base/spinner.tsx'), /data-arise-spinner-ring/);
  assert.match(read('src/ui/components/raised/spinner.tsx'), /data-arise-spinner-ring/);
});

test('only explicit public spinner spin hosts are paused, and forced colors retain a static system-color indicator', () => {
  const css = read('src/ui/styles/spinner-motion.css').replace(/\/\*[\s\S]*?\*\//g, '');
  assert.match(css, /\[data-arise-spinner-motion="static"\]\.animate-spin,\s*\[data-arise-spinner-motion="static"\] > \.animate-spin\s*\{\s*animation:\s*none;/s);
  assert.match(css, /@media \(prefers-reduced-motion: reduce\), \(forced-colors: active\)\s*\{\s*\[data-arise-spinner-motion\]\.animate-spin,\s*\[data-arise-spinner-motion\] > \.animate-spin\s*\{\s*animation:\s*none;/s);
  assert.match(css, /@media \(forced-colors: active\)\s*\{\s*\[data-arise-spinner-ring\]\s*\{[^}]*forced-color-adjust:\s*none;[^}]*border-color:\s*transparent;[^}]*border-top-color:\s*CanvasText;[^}]*border-right-color:\s*CanvasText;/s);
  assert.match(css, /\[data-arise-spinner-motion\] > svg\.animate-spin,\s*\[data-arise-spinner-motion\]\.animate-spin > svg\s*\{[^}]*color:\s*CanvasText;[^}]*opacity:\s*1;/s);
  assert.doesNotMatch(css, /!important|\btransform\b|width:|height:|visibility:|display:/);
  assert.equal(read('src/index.css').split('@import "./ui/styles/spinner-motion.css";').length, 2);
});
