import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const source = (file) => readFileSync(new URL(`../../${file}`, import.meta.url), 'utf8');

test('perimeter opting out retains themed native paint but does not attach a shape pseudo', async () => {
  const { shapeFrameClass, nativeShapeFrameClass } = await import('../shape-frame.ts');
  const frame = 'cyber-shape-frame-after [--cyber-cut-tl:12px]';
  assert.equal(shapeFrameClass(undefined, frame), frame);
  assert.equal(shapeFrameClass({ color: '#abc' }, frame), frame);
  assert.equal(shapeFrameClass({ '--cyber-border-color': '#abc' }, frame), frame);
  for (const [style, slot] of [[{ clipPath: 'none' }, false], [{ borderWidth: '4px' }, false], [{ borderColor: '#abc' }, false], [{}, true]]) {
    assert.equal(shapeFrameClass(style, frame, slot), nativeShapeFrameClass);
  }
  assert.match(nativeShapeFrameClass, /border-width:var\(--cyber-border-width,0px\)/);
  assert.match(nativeShapeFrameClass, /border-color:var\(--cyber-border-color,transparent\)/);
  assert.doesNotMatch(nativeShapeFrameClass, /cyber-shape-frame/);
});

test('Data Panel ordinary compound header owns only its independent trapezoid paint while explicit caller geometry remains native', () => {
  const text=source('data-panel/card.tsx');
  assert.match(text,/shouldUseShapeFrame\(style\)/);
  assert.match(text,/tab && <span aria-hidden="true" className="arise-data-panel-header-tab__paint"/);
  assert.match(text,/ref=\{ref\}/);assert.match(text,/style=\{style\}/);
  assert.match(text,/props.dangerouslySetInnerHTML \? children : <>/);
  const css=source('data-panel/header-tab.css');
  assert.match(css,/container-type:\s*size/);assert.match(css,/pointer-events:\s*none/);
  assert.match(css,/clip-path:\s*polygon\(evenodd/);
  assert.match(css,/--_dp-tab-edge:\s*CanvasText/);
  assert.match(css,/--_dp-tab-fill:\s*transparent/);
});

test('Slot-capable card carriers consult asChild and pass original style to the base', () => {
  for (const family of ['angular-corner','quantum-gate']) {
    const text = source(`${family}/card.tsx`);
    assert.match(text, /shapeFrameClass\(style, 'cyber-shape-frame-after[^']*', asChild\)/);
    assert.match(text, /asChild=\{asChild\}/);
    assert.match(text, /style=\{style\}/);
    assert.match(text, /type !== 'unstyled' && type !== 'link' && type !== 'flat'/);
  }
});

test('each already migrated panel, item and badge frame respects caller-native shape style', () => {
  for (const file of ['angular-corner/alert.tsx','angular-corner/badge.tsx','angular-corner/item.tsx','quantum-gate/badge.tsx','honey-comb/card.tsx','honey-comb/alert.tsx']) {
    const code = source(file);
    const frames = (code.match(/cyber-shape-frame-after/g) ?? []).length;
    assert.equal((code.match(/shapeFrameClass\(style, ['"]cyber-shape-frame-after/g) ?? []).length, frames, file);
  }
  const badge = source('honey-comb/badge.tsx');
  assert.match(badge, /badgeVariants\(\{ variant \}\)\.replace\(badgeFrame, shapeFrameClass\(style, badgeFrame\)\)/);
  assert.match(badge, /export \{ Badge, badgeVariants \}/);
});

test('Tactical Card ordinary corner/pip layer preserves native host background ownership and legacy caller paths', () => {
  const text=source('tactical-hud/card.tsx');
  assert.match(text,/shouldUseShapeFrame\(style, asChild\)/);
  assert.match(text,/useBrackets && !separateMarks \? \{ \.\.\.bracketsStyle, \.\.\.style \} : style/);
  assert.match(text,/<span\s+aria-hidden="true"\s+className=\{cn\('arise-tactical-card-markings',/);
  assert.match(text,/type === 'default' && pips.map/);
  assert.match(text,/asChild=\{asChild\}/);
  const css=source('tactical-hud/card-brackets.css');
  assert.match(css,/pointer-events:\s*none/);
  assert.match(css,/border-top-width:\s*2px/);
  assert.match(css,/border-color:\s*CanvasText/);
  assert.match(css,/background-color:\s*CanvasText/);
  assert.doesNotMatch(css,/linear-gradient/);
});

test('interactive item native fallback does not suppress keyboard focus', () => {
  const text = source('angular-corner/item.tsx');
  assert.match(text, /!shouldUseShapeFrame\(style\).*focus-visible:outline-2/s);
  assert.match(text, /focus-visible:outline-offset-\[-2px\]/);
  assert.doesNotMatch(text, /focus:outline-none/);
});

test('Holo Frame Card opts in only on ordinary shape-owned bordered carriers with a noninteractive size-contained ring', () => {
  const text = source('holo-frame/card.tsx');
  assert.match(text, /shouldUseShapeFrame\(style, asChild\)/);
  assert.match(text, /arise-holo-card-frame/);
  assert.match(text, /aria-hidden="true" className="arise-holo-card-frame__ring"/);
  assert.match(text, /asChild=\{asChild\}/);
  assert.match(text, /style=\{style\}/);
  const css=source('holo-frame/card-frame.css');
  assert.match(css,/container-type:\s*size/);
  assert.match(css,/clip-path:\s*polygon\(evenodd/);
  assert.match(css,/forced-color-adjust:\s*none/);
});
