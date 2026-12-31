import assert from 'node:assert/strict';
import test from 'node:test';
import { assertQuantityHosts, assertQuantityFocus, assertQuantityWidth } from '../number-input-browser.mjs';

const host = {
  rootTag: 'DIV', groupTag: 'DIV', groupRole: 'group', controlTag: 'INPUT', controlType: 'text',
  controlName: '', controlId: 'native-control-id', slot: 'number-input-control', name: 'Shard allocation',
  owner: 'number-input-request', hiddenOwner: 'number-input-request', hiddenType: 'hidden', hiddenCount: 1,
  steps: [
    { tag: 'BUTTON', type: 'button', tabIndex: -1, controls: 'native-control-id' },
    { tag: 'BUTTON', type: 'button', tabIndex: -1, controls: 'native-control-id' },
  ],
};
test('quantity browser boundary refuses detached required inputs, duplicate form owners and inconsistent native step targets', () => {
  assert.doesNotThrow(() => assertQuantityHosts(host, 'Shard allocation', 'number-input-request'));
  for (const changes of [
    { owner: '' }, { hiddenOwner: 'elsewhere' }, { hiddenCount: 2 }, { controlName: 'quantity' },
    { controlType: 'number' }, { controlTag: 'DIV' }, { name: undefined },
    { steps: [host.steps[0], { ...host.steps[1], type: 'submit' }] },
    { steps: [host.steps[0], { ...host.steps[1], controls: 'another' }] },
  ]) assert.throws(() => assertQuantityHosts({ ...host, ...changes }, 'Shard allocation', 'number-input-request'));
});
test('quantity browser oracle refuses forged focus, wrong forced color and horizontal overflow', () => {
  const focus = { active: true, visible: true, outline: 2, outlineStyle: 'solid', forced: true,
    reduced: true, transition: '0s', rgb: 'rgb(255, 255, 255)', highlight: 'rgb(255, 255, 255)' };
  assert.doesNotThrow(() => assertQuantityFocus(focus, true));
  for (const changes of [{ active: false }, { visible: false }, { outline: 0 }, { forced: false },
    { transition: '0.14s' }, { rgb: 'rgb(0, 0, 0)' }]) assert.throws(() => assertQuantityFocus({ ...focus, ...changes }, true));
  const widths = { client: 305, scroll: 305, viewport: 320, targets: [[24, 68, 44], [69, 222, 153], [223, 267, 44]] };
  assert.doesNotThrow(() => assertQuantityWidth(widths, 320));
  assert.throws(() => assertQuantityWidth({ ...widths, scroll: 411 }, 320));
  assert.throws(() => assertQuantityWidth({ ...widths, targets: [[24, 53, 29], ...widths.targets.slice(1)] }, 320));
});
