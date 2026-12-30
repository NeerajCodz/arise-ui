import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const qg = (part) => readFileSync(new URL(
  `../../../src/ui/components/quantum-gate/${part}`, import.meta.url
), 'utf8');

test('QuantumGate keeps the before-effect separate from its folded after-perimeter', () => {
  const button = qg('button.tsx');
  assert.match(button, /arise-quantum-button cyber-shape-frame-after/);
  assert.match(button, /before:bg-\[conic-gradient/);
  assert.match(button, /<ButtonBase\s+ref=\{ref\}/);
  assert.doesNotMatch(button, /clipPath|QG_CLIP_PATH|focus-visible:outline-none/);
});

test('QuantumGate preserves a native in-shape field contour when optional effects are off', () => {
  const input = qg('input.tsx');
  assert.match(input, /arise-angular-field--bevel arise-angular-field--quantum/);
  assert.match(input, /quantumGateEffectsClass\(effects, \{ preserveBackground: true \}\)/);
  assert.match(input, /<InputBase\s+ref=\{ref\}/);
  assert.doesNotMatch(input, /clipPath|QG_INPUT_CLIP|ring-transparent/);
  assert.match(qg('_effects.ts'), /preserveBackground \? '' : '!bg-none '/);
});
