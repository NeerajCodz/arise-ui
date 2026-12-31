import assert from 'node:assert/strict';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const root = '#file-input-sample';
const selector = '#file-input-choose';
const before = '#file-input-before';
const form = '#file-input-request';
const remove = root + ' [data-slot=file-input-item-remove]';
const files = {
  known: ['arise-local-manifest.txt', 'manifest', 'text/plain'],
  long: ['arise-local-manifest-' + 'profile'.repeat(20) + '.txt', 'report', 'text/plain'],
  wrong: ['arise-local-invalid.json', '{}', 'application/json'],
  oversize: ['arise-local-oversize.txt', 'x'.repeat(1025), 'text/plain'],
};
const metadata = ([name, content, type]) => [name, Buffer.byteLength(content), type];
const empty = [['', 0, 'application/octet-stream']];

export function assertPickerHosts(actual) {
  assert.deepEqual(actual.hosts, ['DIV', 'BUTTON', 'button', 'DIV', 'list', 'INPUT', 'file'],
    'the actual picker uses fixed native hosts and a real list');
  assert.deepEqual(actual.form, ['file-input-request', 'manifest', 1, false],
    'exactly one native file control owns the detached form');
  assert.deepEqual(actual.picker, [true, '.txt', false, false, false, -1, 'true'],
    'required single file only, no directory/camera, and not a second keyboard stop');
}

export function assertPickerWidth(actual, viewport, selected) {
  assert.equal(actual.viewport, viewport);
  assert.ok(actual.scroll <= actual.client + 1, 'file picker causes no document overflow');
  assert.equal(actual.bounds.length, selected ? 3 : 1);
  for (const [left, right, width, height] of actual.bounds) {
    assert.ok([left, right, width, height].every(Number.isFinite) && left >= -1 && right <= actual.client + 1 &&
      width >= 44 && height >= 44, 'native chooser, item and removal fit without cropping keyboard targets');
  }
}

function pickerSnapshot() {
  const root = document.getElementById('file-input-sample'), owner = document.getElementById('file-input-request');
  const input = root?.querySelector('input[data-slot=file-input-input]');
  const trigger = root?.querySelector('[data-slot=file-input-trigger]');
  const list = root?.querySelector('[data-slot=file-input-list]');
  if (!input || !trigger || !list || !owner) return null;
  const item = list.querySelector('[data-slot=file-input-item]');
  const remove = item?.querySelector('[data-slot=file-input-item-remove]');
  const metadata = file => file instanceof File ? [file.name, file.size, file.type] : null;
  return {
    hosts: [root.tagName, trigger.tagName, trigger.type, list.tagName, list.getAttribute('role'), input.tagName, input.type],
    form: [input.form?.id, input.name, owner.querySelectorAll('input[type=file]').length +
      root.querySelectorAll('input[type=file]').length, owner.contains(input)],
    picker: [input.required, input.accept, input.multiple, input.hasAttribute('webkitdirectory'),
      input.hasAttribute('capture'), input.tabIndex, input.getAttribute('aria-hidden')],
    missing: input.validity.valueMissing, disabled: [input.disabled, trigger.disabled, remove?.disabled ?? null],
    files: [...input.files].map(metadata), submitted: new FormData(owner).getAll('manifest').map(metadata),
    selected: item ? [item.tagName, item.getAttribute('role'), item.tabIndex, item.querySelector('.arise-file-input__name')?.textContent,
      remove?.tagName, remove?.type, remove?.tabIndex, remove?.getAttribute('aria-label')] : null,
    refs: [root, trigger, list, item, remove].filter(Boolean).map(node => node.dataset.fileRef ?? null),
    padding: getComputedStyle(root).paddingInlineStart,
    viewport: innerWidth, scroll: document.documentElement.scrollWidth, client: document.documentElement.clientWidth,
    bounds: [trigger, item, remove].filter(Boolean).map(node => {
      const { left, right, width, height } = node.getBoundingClientRect();
      return [left, right, width, height];
    }),
  };
}

function pickerFocus() {
  const element = document.getElementById('file-input-choose'), style = getComputedStyle(element);
  const sample = document.createElement('span');
  sample.style.color = 'Highlight';
  sample.style.forcedColorAdjust = 'none';
  document.body.append(sample);
  const highlight = getComputedStyle(sample).color;
  sample.remove();
  return { active: element === document.activeElement, visible: element.matches(':focus-visible'),
    outline: Number.parseFloat(style.outlineWidth), outlineStyle: style.outlineStyle,
    color: style.outlineColor, highlight, motion: style.transitionDuration,
    forced: matchMedia('(forced-colors: active)').matches, reduced: matchMedia('(prefers-reduced-motion: reduce)').matches };
}

export function assertPickerFocus(actual, forced) {
  assert.ok(actual.active && actual.visible && actual.outline >= 2 && actual.outlineStyle === 'solid',
    'real keyboard focus is visible on the native picker button');
  if (forced) {
    assert.ok(actual.forced && actual.reduced);
    assert.equal(actual.color, actual.highlight);
    assert.equal(actual.motion, '0s');
  }
}

export async function assertFileInputBrowser({ send, evaluate, click, viewport, poll, settle, health, choosers }, packed = false) {
  const observed = () => evaluate('(' + pickerSnapshot.toString() + ')()');
  const content = id => evaluate('document.getElementById(' + JSON.stringify(id) + ')?.textContent');
  const key = async (key, code, native) => {
    const event = { key, code, nativeVirtualKeyCode: native, windowsVirtualKeyCode: native };
    const text = key === 'Enter' ? '\r' : undefined;
    await send('Input.dispatchKeyEvent', { type: 'keyDown', ...event, ...(text === undefined ? {} : { text, unmodifiedText: text }) });
    await send('Input.dispatchKeyEvent', { type: 'keyUp', ...event });
  };
  const media = async forced => {
    await send('Emulation.setEmulatedMedia', { features: [
      { name: 'forced-colors', value: forced ? 'active' : 'none' },
      { name: 'prefers-reduced-motion', value: forced ? 'reduce' : 'no-preference' },
    ] });
    await settle();
  };
  async function focus(force) {
    assert.equal(await evaluate('(()=>{const start=document.querySelector('+JSON.stringify(before)+
      ');start.focus();return document.activeElement===start;})()'), true);
    await key('Tab', 'Tab', 9);
    assertPickerFocus(await evaluate('(' + pickerFocus.toString() + ')()'), force);
  }
  async function state(expected, reason, disabled = false) {
    return poll(reason, async () => {
      const actual = await observed();
      if (!actual || actual.files[0]?.[0] !== expected?.[0] || !!actual.selected !== !!expected) return false;
      assert.deepEqual(actual.files, expected ? [expected] : []);
      assert.deepEqual(actual.submitted, disabled ? [] : expected ? [expected] : empty);
      assert.equal(actual.missing, !expected && !disabled);
      if (expected) {
        assert.deepEqual(actual.selected, ['DIV', 'listitem', disabled ? -1 : 0, expected[0], 'BUTTON', 'button', -1,
          'Remove ' + expected[0]]);
      }
      return actual;
    }, health);
  }

  const fixture = await mkdtemp(join(tmpdir(), 'arise-file-input-'));
  let intercepted = false;
  let inputNode;
  try {
    // Known, isolated, test-only bytes. Never read or use any user-side file path.
    for (const [name, data] of Object.values(files)) {
      await writeFile(join(fixture, name), data, { flag: 'wx', mode: 0o600 });
    }
    await send('DOM.enable');
    await send('Page.setInterceptFileChooserDialog', { enabled: true });
    intercepted = true;
    async function pick(file, activate) {
      const cue = choosers.length;
      await activate();
      const opened = await poll('native local file picker opened by trusted input', () => choosers[cue], health);
      assert.equal(opened.mode, 'selectSingle');
      assert.ok(opened.backendNodeId, 'chooser returned its actual native file control');
      const { node } = await send('DOM.describeNode', { backendNodeId: opened.backendNodeId });
      assert.equal(node.nodeName, 'INPUT');
      const attrs = Object.fromEntries(node.attributes.flatMap((key, index, all) => index % 2 === 0 ? [[key, all[index + 1]]] : []));
      assert.equal(attrs['data-slot'], 'file-input-input');
      assert.equal(attrs.name, 'manifest');
      assert.equal(attrs.form, 'file-input-request');
      inputNode ??= opened.backendNodeId;
      assert.equal(opened.backendNodeId, inputNode, 'selection preserves the same connected native file control');
      await send('DOM.setFileInputFiles', { files: [join(fixture, file[0])], backendNodeId: inputNode });
    }
    await viewport(1440);
    await media(false);
    const unselected = await state(undefined, 'initial required picker has no selection');
    assertPickerHosts(unselected);
    assertPickerWidth(unselected, 1440, false);
    if (packed) {
      assert.deepEqual(unselected.refs,['DIV','BUTTON','DIV']);
      assert.equal(unselected.padding, '9px', 'caller native style preserved');
      await click(form + ' button[type=submit]');
      assert.equal(await content('file-input-submits'), '0', 'native required picker blocks the detached submission');
    }

    const manual = () => click(selector);
    await focus(false);
    await pick(files.known, () => key('Enter', 'Enter', 13));
    const first = await state(metadata(files.known), 'trusted native picker carries one raw File');
    await click(form + ' button[type=submit]');
    const expectedReceipt = packed ? JSON.stringify(metadata(files.known)) : files.known[0] + ' · 8 bytes';
    await poll('only local selected metadata reached the guarded demo form', async () =>
      await content('file-input-receipt') === expectedReceipt, health);

    if (packed) {
      assert.deepEqual(first.refs,['DIV','BUTTON','DIV','DIV','BUTTON']);
      assert.equal(await content('file-input-submits'), '1', 'picker itself did not submit');
      for (const [file, rejection] of [[files.wrong, ['file-type']], [files.oversize, ['file-too-large']]]) {
        await pick(file, manual);
        await poll('rejection did not enter native FormData', async () => await content('file-input-reject') ===
          JSON.stringify(['picker', rejection, files.known[0]]), health);
        await state(metadata(files.known), 'rejected selection retains prior accepted File');
      }

      await click('#file-input-cancel');
      await pick(files.long, manual);
      await poll('cancelable picker proposal was observed', async () =>
        JSON.parse(await content('file-input-proposals')).some(([kind, name, result]) =>
          kind === 'picker' && name === files.long[0] && result === 'canceled'), health);
      await state(metadata(files.known), 'canceled selection keeps the prior raw File');

      await click('#file-input-toggle-disabled');
      const disabled = await state(metadata(files.known), 'disabled picker retains local list but cannot submit', true);
      assert.deepEqual(disabled.disabled, [true, true, true]);
      const previous = choosers.length;
      await click(selector);
      await click(remove);
      assert.equal(choosers.length, previous, 'disabled native picker cannot open');
      await state(metadata(files.known), 'disabled remove cannot change the raw File', true);
      await click('#file-input-toggle-disabled');
      assert.deepEqual((await state(metadata(files.known), 'original selection is available on re-enable')).disabled,
        [false, false, false]);
    }

    await viewport(320);
    await media(true);
    await focus(true);
    await pick(files.long, () => key('Enter', 'Enter', 13));
    const narrow = await state(metadata(files.long), 'narrow forced-color picker replaces with one long-name File');
    assertPickerWidth(narrow, 320, true);
    if (packed) {
      await focus(true);
      await key('Tab', 'Tab', 9);
      assert.equal(await evaluate('document.activeElement.matches("#file-input-sample [data-slot=file-input-item]")'), true);
      await key('Delete', 'Delete', 46);
      await state(undefined, 'trusted native Delete removes the selected File');
      assert.equal(await evaluate('document.activeElement.id'), 'file-input-choose', 'keyboard removal returns focus to chooser');
      await pick(files.known, manual);
      await state(metadata(files.known), 'picker is usable again after keyboard removal');
    }

    await click(remove);
    await state(undefined, 'native remove button empties the FileList and restores required validity');
    await pick(files.known, manual);
    await state(metadata(files.known), 'picker is usable after removal');
    const changesBeforeReset = packed ? await content('file-input-proposals') : null;
    await click(form + ' button[type=reset]');
    await state(undefined, 'native detached reset restores empty selection and browser validity');
    if (packed) {
      assert.equal(await content('file-input-proposals'), changesBeforeReset, 'native reset is not a cancelable picker proposal');
      assert.equal(await content('file-input-submits'), '1', 'neither picker buttons nor reset submitted the form');
    }
    assert.equal(await content('file-input-receipt'), '');
    console.log('PASS: native local File Input picker, real detached raw File FormData, removal/reset and 320 forced/reduced' +
      (packed ? ', rejection/veto/disabled/refs' : ''));
  } finally {
    try {
      if (intercepted) await send('Page.setInterceptFileChooserDialog', { enabled: false });
      await media(false);
      await viewport(1440);
    } finally {
      await rm(fixture, { recursive: true, force: true });
    }
  }
}
