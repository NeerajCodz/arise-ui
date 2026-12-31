import assert from 'node:assert/strict';
import test from 'node:test';
import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { fileInput as lockedFileInput } from '@ui-sdk/core/file-input';
import { attrs, keep, release } from '@ui-sdk/core/renderer';
import * as Public from '@arise-ui/ui';

function slot(html: string, name: string) {
  const tag = html.match(/<\w+\b[^>]*>/g)?.find(part => part.includes('data-slot="' + name + '"'));
  assert.ok(tag, 'missing native ' + name);
  const properties = new Map<string, string>();
  for (const [, raw, value] of tag.matchAll(/\s([^\s=<>]+)="([^"]*)"/g)) {
    const key = raw.toLowerCase();
    assert.ok(!properties.has(key), 'duplicate case-insensitive HTML attribute: ' + key);
    properties.set(key, value);
  }
  return { tag, properties };
}

const textFile = (name: string, body = 'fixture') => new File([body], name, { type: 'text/plain' });

test('the public single-file picker exposes only five fixed native parts', () => {
  const Input = Public.FileInput;
  assert.equal(typeof Input, 'function', 'default native FileInput missing from the public SDK');
  assert.equal(Input.Trigger, Public.FileInputTrigger);
  assert.equal(Input.List, Public.FileInputList);
  assert.equal(Input.Item, Public.FileInputItem);
  assert.equal(Input.Remove, Public.FileInputItemRemove);
  assert.equal('Dropzone' in Input, false);
});

test('actual React SSR supplies one real native file control to the detached form', () => {
  const Input = Public.FileInput;
  for (const disabled of [false, true]) {
    const html = renderToStaticMarkup(<>
      <form id="sample-form" />
      <Input name="sample" form="sample-form" accept={['.TXT', 'text/plain']} required={true} disabled={disabled}>
        <Input.Trigger id="choose" aria-describedby="file-hint" className="caller-button">Choose a file</Input.Trigger>
        <Input.List aria-label="Selected file"><Input.Item><Input.Remove>Remove</Input.Remove></Input.Item></Input.List>
      </Input>
    </>);
    const root = slot(html, 'file-input');
    const input = slot(html, 'file-input-input');
    const button = slot(html, 'file-input-trigger');
    const list = slot(html, 'file-input-list');
    assert.match(root.tag, /^<div\b/);
    assert.match(input.tag, /^<input\b/);
    assert.equal(input.properties.get('type'), 'file');
    assert.equal(input.properties.get('form'), 'sample-form');
    assert.equal(input.properties.get('name'), 'sample');
    assert.equal(input.properties.get('accept'), '.txt,text/plain');
    assert.equal(input.properties.get('aria-hidden'), 'true');
    assert.equal(input.properties.get('tabindex'), '-1');
    assert.equal(input.properties.has('required'), true);
    assert.equal(input.properties.has('disabled'), disabled);
    assert.equal(input.properties.has('multiple'), false);
    assert.match(button.tag, /^<button\b/);
    assert.equal(button.properties.get('type'), 'button');
    assert.equal(button.properties.get('id'), 'choose');
    assert.equal(button.properties.get('aria-describedby'), 'file-hint');
    assert.equal(button.properties.has('disabled'), disabled);
    assert.match(button.properties.get('class') ?? '', /\bcaller-button\b/);
    assert.match(list.tag, /^<div\b/);
    assert.equal(list.properties.get('role'), 'list');
    assert.equal(list.properties.get('aria-label'), 'Selected file');
    assert.equal((html.match(/\sname="sample"/g) ?? []).length, 1);
    assert.equal((html.match(/<input\b/g) ?? []).length, 1);
    assert.doesNotMatch(html, /data-slot="file-input-item"/);
  }
});

test('unchecked props cannot fork native semantics, preload files, change picker modes or submit', () => {
  const Input = Public.FileInput;
  const root = { NAME: 'fork', FORM: 'wrong', STYLE: { color: 'red' }, 'DATA-SLOT': 'wrong-slot',
    value: [textFile('invented.txt')], defaultValue: [textFile('other.txt')], multiple: true, directory: true,
    WEBKITDIRECTORY: '', capture: 'environment', render: <article />, role: 'button', tabIndex: 0,
    'data-caller': 'root', style: { opacity: 0.75 }, className: 'caller-root' };
  const button = { type: 'submit', TYPE: 'reset', ROLE: 'link', disabled: false, form: 'wrong', name: 'fork',
    formAction: '/unexpected-target', formNoValidate: true, formMethod: 'post', TABINDEX: 3,
    'ARIA-LABEL': 'forked label', 'aria-label': 'Choose local file', 'data-caller': 'button' };
  const list = { ROLE: 'alert', 'DATA-SLOT': 'wrong-list', 'data-caller': 'list', children: undefined };
  for (const order of [root, Object.fromEntries(Object.entries(root).reverse())]) {
    const html = renderToStaticMarkup(<Input form="correct" name="sample" disabled {...order as unknown as Public.FileInputProps}>
      <Input.Trigger {...button as unknown as Public.FileInputTriggerProps}>Choose</Input.Trigger>
      <Input.List {...list} />
    </Input>);
    const nativeRoot = slot(html, 'file-input').properties;
    const nativeInput = slot(html, 'file-input-input').properties;
    const nativeButton = slot(html, 'file-input-trigger').properties;
    const nativeList = slot(html, 'file-input-list').properties;
    assert.equal(nativeRoot.get('data-caller'), 'root');
    assert.equal(nativeRoot.has('role'), false);
    assert.equal(nativeRoot.has('tabindex'), false);
    assert.match(nativeRoot.get('class') ?? '', /\bcaller-root\b/);
    assert.equal(nativeRoot.get('style'), 'opacity:0.75');
    assert.equal(nativeInput.get('form'), 'correct');
    assert.equal(nativeInput.get('name'), 'sample');
    for (const name of ['multiple', 'capture', 'webkitdirectory', 'value']) assert.equal(nativeInput.has(name), false);
    assert.equal(nativeButton.get('type'), 'button');
    assert.equal(nativeButton.has('disabled'), true);
    assert.equal(nativeButton.get('aria-label'), 'Choose local file');
    assert.equal(nativeButton.get('data-caller'), 'button');
    for (const name of ['name', 'form', 'formaction', 'formmethod', 'formnovalidate', 'role', 'tabindex']) {
      assert.equal(nativeButton.has(name), false, name);
    }
    assert.equal(nativeList.get('role'), 'list');
    assert.equal(nativeList.get('data-caller'), 'list');
    assert.doesNotMatch(html, /unexpected-target|wrong-slot|wrong-list|invented\.txt|other\.txt/);
  }
});

test('invalid byte rules fail instead of silently admitting files', () => {
  const Input = Public.FileInput;
  for (const props of [{ minSize: -1 }, { maxSize: NaN }, { maxSize: Infinity }, { maxSize: 1.5 }, { minSize: 4, maxSize: 2 }]) {
    assert.throws(() => renderToStaticMarkup(<Input {...props} />), /ordered.*byte/i);
  }
  assert.doesNotThrow(() => renderToStaticMarkup(<Input minSize={0} maxSize={0} />));
});

test('the locked vendor core handles single accepted replacement, new rules, rejection, removal and native reset policy', () => {
  const good = textFile('sample.TXT'), newer = textFile('newer.txt');
  const proposed: [string, string[]][] = [];
  const rejected: [string, string[]][] = [];
  let cancel = false;
  const options: Parameters<typeof lockedFileInput>[0] = {
    id: 'arise-picker', name: 'sample', form: 'detached', accept: '.txt', minSize: 2, maxSize: 7, required: true,
    onValueChange: (files, details) => {
      proposed.push([details.reason, files.map(file => file.name)]);
      if (cancel) details.cancel();
    },
    onReject: records => { rejected.push(...records.map(({ file, reasons }): [string, string[]] => [file.name, reasons])); },
  };
  const input = lockedFileInput(options);
  keep(input);
  try {
    assert.equal(input.api.addFiles([textFile('unexpected.json')], { reason: 'picker' }), false);
    assert.equal(input.api.addFiles([textFile('too-small.txt', '')], { reason: 'picker' }), false);
    assert.equal(input.api.addFiles([textFile('too-large.txt', 'oversized')], { reason: 'picker' }), false);
    assert.deepEqual(rejected, [
      ['unexpected.json', ['file-type']], ['too-small.txt', ['file-too-small']], ['too-large.txt', ['file-too-large']],
    ]);
    assert.deepEqual(input.get().value, []);
    assert.equal(input.api.addFiles([good], { reason: 'picker' }), true);
    cancel = true;
    assert.equal(input.api.addFiles([newer], { reason: 'picker' }), false);
    assert.deepEqual(input.get().value, [good]);
    cancel = false;
    assert.equal(input.api.addFiles([newer], { reason: 'picker' }), true);
    assert.deepEqual(input.get().value, [newer]);
    input.setOptions({ ...options, accept: '.json', maxSize: 2, name: 'renamed' });
    assert.equal(attrs(input.part('input')).accept, '.json');
    assert.equal(attrs(input.part('input')).name, 'renamed');
    assert.deepEqual(input.get().value, [newer], 'rule changes apply to the next attempted selection');
    assert.equal(input.api.addFiles([good], { reason: 'picker' }), false);
    assert.deepEqual(input.get().value, [newer]);
    assert.equal(input.api.removeFile(newer, { reason: 'remove-press' }), true);
    assert.deepEqual(input.get().value, []);
    input.setOptions(options);
    input.api.addFiles([good], { reason: 'picker' });
    input.api.internal.reset();
    assert.deepEqual(input.get().value, []);
    assert.deepEqual(proposed, [
      ['picker', ['sample.TXT']], ['picker', ['newer.txt']], ['picker', ['newer.txt']],
      ['remove-press', []], ['picker', ['sample.TXT']], ['reset', []],
    ]);
  } finally {
    release(input);
  }
});
