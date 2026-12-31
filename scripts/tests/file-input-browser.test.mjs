import assert from 'node:assert/strict';
import test from 'node:test';
import { assertPickerFocus, assertPickerHosts, assertPickerWidth } from '../file-input-browser.mjs';

const native = {
  hosts: ['DIV', 'BUTTON', 'button', 'DIV', 'list', 'INPUT', 'file'],
  form: ['file-input-request', 'manifest', 1, false],
  picker: [true, '.txt', false, false, false, -1, 'true'],
};
test('File Input browser oracle rejects disguised file controls, uploader and wrong form', () => {
  assert.doesNotThrow(() => assertPickerHosts(native));
  for (const candidate of [
    { ...native, hosts: ['DIV', 'BUTTON', 'submit', 'DIV', 'list', 'INPUT', 'file'] },
    { ...native, hosts: ['DIV', 'BUTTON', 'button', 'DIV', 'list', 'INPUT', 'text'] },
    { ...native, form: ['wrong', 'manifest', 1, false] },
    { ...native, form: ['file-input-request', 'manifest', 2, false] },
    { ...native, picker: [true, '.txt', true, true, true, -1, 'true'] },
  ]) assert.throws(() => assertPickerHosts(candidate));
});

test('File Input browser oracle rejects a clipped narrow removal and hidden forced focus', () => {
  const width = { viewport: 320, client: 320, scroll: 320, bounds: [[9, 118, 109, 45], [9, 302, 293, 56], [232, 293, 61, 44]] };
  assert.doesNotThrow(() => assertPickerWidth(width, 320, true));
  assert.throws(() => assertPickerWidth({ ...width, bounds: [...width.bounds.slice(0, 2), [280, 330, 50, 44]] }, 320, true));
  assert.throws(() => assertPickerWidth({ ...width, bounds: [...width.bounds.slice(0, 2), [250, 288, 38, 44]] }, 320, true));
  const focus = { active: true, visible: true, color: 'rgb(50, 50, 50)', highlight: 'rgb(50, 50, 50)',
    outline: 2, outlineStyle: 'solid', motion: '0s', forced: true, reduced: true };
  assert.doesNotThrow(() => assertPickerFocus(focus, true));
  assert.throws(() => assertPickerFocus({ ...focus, visible: false }, true));
  assert.throws(() => assertPickerFocus({ ...focus, outline: 0 }, true));
  assert.throws(() => assertPickerFocus({ ...focus, color: 'rgb(60, 50, 50)' }, true));
  assert.throws(() => assertPickerFocus({ ...focus, motion: '0.14s' }, true));
});
