import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const source = readFileSync(new URL('../../honey-comb/menubar.tsx', import.meta.url), 'utf8');
const handler = readFileSync(new URL('../../../handlers/menubar.tsx', import.meta.url), 'utf8');
const component = (name) => source.slice(source.indexOf(`const ${name} =`), source.indexOf(`${name}.displayName`));

test('three Honey Menubar surface hosts use continuous guarded octagonal contours rather than clipping native borders', () => {
  for (const [name, bevel] of [['Menubar',10],['MenubarContent',6],['MenubarSubContent',6]]) {
    const text = component(name);
    assert.match(text, /overlayFrame\(props, className,/);
    for (const corner of ['tl','tr','br','bl']) assert.match(text, new RegExp(`--cyber-cut-${corner}:${bevel}px`),name);
    assert.doesNotMatch(text, /border border-\[var\(--hc-border\)\]|clip-path:polygon/);
    assert.match(text, /\{\.\.\.props\}/);
  }
  assert.match(component('MenubarContent'), /<MenubarPrimitive\.Portal>/);
  assert.match(component('MenubarContent'), /alignOffset=\{alignOffset\}/);
  assert.match(component('MenubarContent'), /sideOffset=\{sideOffset\}/);
});

test('Honey Menubar keyboard and open state retain clipped inset focus and proper Slot ownership', () => {
  assert.match(source,/focus:\[outline:2px_solid_var\(--hc-text/);
  assert.match(source,/focus:\[outline-offset:-2px\]/);
  assert.match(source,/forced-colors:focus:\[outline-color:Highlight\]/);
  for (const name of ['MenubarTrigger','MenubarItem','MenubarCheckboxItem','MenubarRadioItem','MenubarSubTrigger']) {
    assert.match(component(name),/menubarItemFocus/,name);
  }
  for (const name of ['MenubarCheckboxItem','MenubarRadioItem','MenubarSubTrigger']) {
    assert.match(component(name),/props\.asChild \? children : <>/,name);
  }
  assert.match(source,/data-state=open\]:not\(:focus\)/);
  for (const name of ['MenubarTrigger','MenubarSubTrigger']) assert.match(component(name),/menubarOpen/,name);
  assert.match(component('MenubarCheckboxItem'),/checked=\{checked\}/);
  assert.match(component('MenubarCheckboxItem'),/MenubarPrimitive\.ItemIndicator/);
  assert.match(component('MenubarRadioItem'),/MenubarPrimitive\.ItemIndicator/);
  assert.match(component('MenubarSubTrigger'),/ChevronRight/);
});

test('dynamic gallery Menubar sends its selected version, variant and effects to nested styled subparts', () => {
  for(const name of ['MenubarSub','MenubarRadioGroup','MenubarSubContent','MenubarSubTrigger']) {
    const start=handler.indexOf(`const ${name} = React.forwardRef`);
    assert.ok(start>=0,name);
    const text=handler.slice(start,handler.indexOf(`${name}.displayName`,start));
    assert.match(text,/React\.useContext\(MenubarContext\)/,name);
    assert.match(text,/version=\{version \?\? context\.version\}/,name);
    assert.match(text,/variant=\{variant \?\? context\.variant\}/,name);
    assert.match(text,/effects=\{effects \?\? context\.effects\}/,name);
    assert.match(text,/ref=\{ref\}/,name);
  }
});
