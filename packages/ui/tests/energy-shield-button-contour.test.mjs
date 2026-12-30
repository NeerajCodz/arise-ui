import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

test('Energy Shield keeps the pointed perimeter and optional glow separate', () => {
  const source = readFileSync(new URL(
    '../../../src/ui/components/energy-shield/button.tsx', import.meta.url
  ), 'utf8');
  assert.match(source, /arise-energy-button cyber-shape-frame cyber-shape-hex-pointed/);
  assert.match(source, /getPlasmaEffects\(visualType, effects\)/);
  assert.match(source, /<ButtonBase\s+ref=\{ref\}/);
  assert.match(source, /link: '[^']*focus-visible:outline-2[^']*'/);
  assert.doesNotMatch(source, /clipPath|ES_CLIP_PATH|focus-visible:outline-none|hover:border-/);
});
