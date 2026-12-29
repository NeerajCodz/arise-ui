import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { VERSIONS } from '../../../../packages/core/src/index.ts';
const read = p => readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8');
const block = (source, start, end) => source.slice(source.indexOf(start), source.indexOf(end));

test('Select public compound handler passes children once to the family-owned primitives', () => {
  const s = read('handlers/select.tsx');
  for (const [start, end, handler] of [['const SelectTrigger =','SelectTrigger.displayName','SelectTriggerHandler'],['const SelectContent =','SelectContent.displayName','SelectContentHandler'],['const SelectItem =','SelectItem.displayName','SelectItemHandler']]) {
    const b = block(s,start,end);
    assert.match(b,new RegExp(`<${handler}\\b[\\s\\S]*?>\\s*\\{children\\}\\s*</${handler}>`));
    assert.doesNotMatch(b,/<SelectPrimitive\.(?:Icon|Portal|Viewport|ItemText|ItemIndicator)\b|<SelectScroll(?:Up|Down)Button\b/);
  }
});
test('Dialog public content forwards caller children once and lets family own its portal/overlay/close', () => {
  const b = block(read('handlers/dialog.tsx'),'const DialogContent =','DialogContent.displayName');
  assert.match(b,/<DialogContentHandler\b[\s\S]*?>\s*\{children\}\s*<\/DialogContentHandler>/);
  assert.doesNotMatch(b,/<DialogPortal\b|<DialogOverlay\b|<DialogPrimitive\.Close\b/);
});
test('all canonical Select families provide real option text rather than dropping children', () => {
  for (const version of VERSIONS) {
    const s = read(`components/${version}/select.tsx`);
    const b = block(s,'const SelectItem =','SelectItem.displayName');
    assert.match(b,/<(?:SelectPrimitive\.ItemText|SelectItemTextBase)\b[^>]*>\s*\{children\}\s*<\/(?:SelectPrimitive\.ItemText|SelectItemTextBase)>/,version);
  }
});

test('Angular overlay hosts use the shared perimeter and Pill keeps its native curves', () => {
  const profiles = {
    'alert-dialog': [1, 'rounded-2xl'], dialog: [1, 'rounded-2xl'], drawer: [1, 'rounded-t-3xl'],
    popover: [1, 'rounded-xl'], tooltip: [1, 'rounded-full'], 'hover-card': [1, 'rounded-xl'],
    toast: [1, 'rounded-2xl'], 'dropdown-menu': [2, 'rounded-xl'], 'context-menu': [2, 'rounded-xl'],
    select: [2, 'rounded-full'], command: [1, 'rounded-xl'],
  };
  for (const [part, [count, radius]] of Object.entries(profiles)) {
    const angular = read('components/angular-corner/' + part + '.tsx');
    const pill = read('components/pill/' + part + '.tsx');
    assert.equal((angular.match(/\bangularFrame,/g) ?? []).length, count, part);
    assert.doesNotMatch(angular, /clipPath:/, part);
    assert.doesNotMatch(pill, /clipPath:|\[clip-path:|cyber-shape-frame/, part);
    assert.ok(pill.includes(radius), part);
  }
  for (const [side, corners] of [['top','b'], ['bottom','t'], ['left','r'], ['right','l']]) {
    assert.match(read('components/pill/sheet.tsx'), new RegExp(side + ":\\s*'[^'\\n]+rounded-" + corners + "-2xl"), side);
  }
});
test('Angular and Pill choices retain mixed states, directional motion, and distinguish soft selected fill', () => {
  for (const family of ['angular-corner', 'pill']) {
    const checkbox = read('components/' + family + '/checkbox.tsx');
    const radio = read('components/' + family + '/radio-group.tsx');
    const sw = read('components/' + family + '/switch.tsx');
    const state = '[&:is([data-state=checked],[data-state=indeterminate])]:';
    assert.equal(checkbox.split(state + 'bg-[var(--ac-accent)]/20').length - 1, 2);
    assert.match(checkbox, /group-data-\[state=indeterminate\]\/choice-indicator:block/);
    assert.match(sw, /rtl:data-\[state=checked\]/);
    assert.match(sw, /motion-reduce:transition-none/);
    for (const code of [checkbox, radio, sw]) {
      if (family === 'angular-corner') assert.match(code, /angularFocus/);
      else {
        assert.match(code, /focus-visible:outline-offset-2/);
        assert.doesNotMatch(code, /clipPath:|\[clip-path:/);
      }
    }
  }
  assert.doesNotMatch(read('components/angular-corner/checkbox.tsx'), /\[--cyber-focus-color:[^\n]*?\]\/20/);
  assert.match(read('components/pill/sonner.tsx'), /'--border-radius': '1rem', \.\.\.style/);
});
