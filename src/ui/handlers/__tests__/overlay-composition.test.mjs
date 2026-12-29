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
