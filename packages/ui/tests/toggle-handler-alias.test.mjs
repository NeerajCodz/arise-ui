import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import '../../../scripts/tests/switch-motion.test.mjs';
import '../../../scripts/tests/switch-motion-browser.test.mjs';
const read = name => readFileSync(new URL(`../../../${name}`, import.meta.url), 'utf8');

test('explicit visual aliases take precedence while the historical outline variant survives the handler default', async () => {
  const { resolveToggleHandlerUiType } = await import(new URL('../../../src/ui/components/_shared/toggle-structure.ts', import.meta.url));
  assert.equal(resolveToggleHandlerUiType(undefined, 'outline'), 'outline');
  assert.equal(resolveToggleHandlerUiType(undefined, 'outline', 'multiple'), 'outline');
  assert.equal(resolveToggleHandlerUiType(undefined, 'outline', 'button'), 'outline');
  assert.equal(resolveToggleHandlerUiType('default', 'outline'), 'default');
  assert.equal(resolveToggleHandlerUiType('outline', 'success'), 'outline');
  assert.equal(resolveToggleHandlerUiType(undefined, 'success'), undefined);
  assert.equal(resolveToggleHandlerUiType(undefined, 'outline', 'ghost'), undefined);
});

test('both actual handlers resolve the legacy alias before the generic type default', () => {
  const single = read('src/ui/handlers/toggle.tsx');
  const grouped = read('src/ui/handlers/toggle-group.tsx');
  assert.match(single, /uiType=\{resolveToggleHandlerUiType\(uiType, variant, props\.type\)\}/);
  assert.match(grouped, /const resolvedUiType = resolveToggleHandlerUiType\(uiType, variant, props\.type\) \?\? 'default'/);
  assert.match(grouped, /uiType: resolvedUiType/);
  assert.match(grouped, /uiType=\{resolvedUiType\}/);
  assert.doesNotMatch(grouped, /uiType = "default"/);
});

test('standalone gallery offers supported structures and names its icon-only control', () => {
  const source = read('src/pages/showcases/buttons/ToggleShowcase.tsx');
  assert.match(source, /TOGGLE_TYPES = \['default', 'outline'\]/);
  assert.match(source, /<Toggle[^>]+aria-label="Bold"/);
  assert.match(source, /<Bold aria-hidden="true"/);
});
