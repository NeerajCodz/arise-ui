import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const honey = readFileSync(new URL('../../honey-comb/navigation-menu.tsx', import.meta.url), 'utf8');
const quantum = readFileSync(new URL('../../quantum-gate/navigation-menu.tsx', import.meta.url), 'utf8');
const block = (source, name, after) => source.slice(source.indexOf(`const ${name} =`), source.indexOf(`const ${after} =`));

test('Honey standalone menu panels and real viewports own continuous perimeters', () => {
  const content = block(honey, 'NavigationMenuContent', 'NavigationMenuLink');
  const viewport = block(honey, 'NavigationMenuViewport', 'NavigationMenuIndicator');
  for (const part of [content, viewport]) {
    assert.match(part, /cyber-shape-frame/);
    assert.match(part, /--cyber-cut-tl:10px/);
    assert.match(part, /--cyber-cut-br:10px/);
    assert.match(part, /--cyber-border-color:var\(--hc-border\)/);
    assert.match(part, /shouldUseShapeFrame\(style, asChild\)/);
    assert.match(part, /style=\{style\}/);
  }
  assert.match(content, /\[\.arise-honey-nav-viewport_&\]:\[--cyber-border-width:0px\]/);
  assert.match(content, /\bp-3\b/);
  assert.match(viewport, /arise-honey-nav-viewport/);
});

test('Honey clipped trigger keeps its quiet fill and draws an inner keyboard focus stroke', () => {
  const trigger = block(honey, 'NavigationMenuTrigger', 'NavigationMenuContent');
  assert.match(trigger, /--cyber-border-width:0px/);
  assert.match(trigger, /--cyber-focus-width:2px/);
  assert.match(trigger, /--cyber-cut-tl:5px/);
  assert.match(trigger, /shouldUseShapeFrame\(style, asChild\)/);
  assert.match(trigger, /focus-visible:outline-2/);
  assert.doesNotMatch(trigger, /style=\{\{\s*clipPath:/);
});

test('Quantum existing rectangular navigation triggers keep native keyboard outline independent of effects', () => {
  assert.match(quantum, /focus-visible:outline-2/);
  assert.match(quantum, /focus-visible:outline-offset-2/);
  assert.doesNotMatch(quantum, /focus:outline-none/);
  assert.doesNotMatch(quantum, /cyber-shape-frame/);
});

test('Slot trigger does not append the default arrow as a second child', () => {
  for (const code of [honey, quantum]) {
    const trigger = block(code, 'NavigationMenuTrigger', 'NavigationMenuContent');
    assert.match(trigger, /asChild=\{asChild\}/);
    assert.match(trigger, /\{asChild \? children : \(/);
  }
});
