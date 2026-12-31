import test from 'node:test';
import assert from 'node:assert/strict';
import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createNumberInputController, numberInput as lockedNumberInput } from '@ui-sdk/core/number-input';
import { attrs, keep, release } from '@ui-sdk/core/renderer';
import * as Public from '@arise-ui/ui';
import { isNumberInputReading, reconcileNumberInputReading } from '../../../src/ui/components/default/number-input-range';

function findSlot(markup: string, slot: string) {
  const tag = markup.match(/<\w+\b[^>]*>/g)?.find(part => part.includes('data-slot="' + slot + '"'));
  assert.ok(tag, 'missing native ' + slot);
  return tag;
}

function attributes(tag: string) {
  const attrs = new Map<string, string>();
  for (const [, key, value] of tag.matchAll(/\s([^\s=<>]+)="([^"]*)"/g)) {
    const htmlKey = key.toLowerCase();
    assert.ok(!attrs.has(htmlKey), 'duplicate HTML attribute on fixed host: ' + htmlKey);
    attrs.set(htmlKey, value);
  }
  return attrs;
}

function Parts({ control, increment }: { control?: object; increment?: object } = {}) {
  const Input = Public.NumberInput;
  return <Input.Group aria-label="Quantity controls">
    <Input.Decrement aria-label="Decrease quantity">−</Input.Decrement>
    <Input.Control aria-label="Resource quantity" {...control} />
    <Input.Increment aria-label="Increase quantity" {...increment}>+</Input.Increment>
  </Input.Group>;
}

test('the public facade exposes five real Number Input parts', () => {
  assert.equal(typeof Public.NumberInput, 'function', 'default native NumberInput missing from public facade');
  assert.equal(Public.NumberInput.Control, Public.NumberInputControl);
  assert.equal(Public.NumberInput.Group, Public.NumberInputGroup);
  assert.equal(Public.NumberInput.Decrement, Public.NumberInputDecrement);
  assert.equal(Public.NumberInput.Increment, Public.NumberInputIncrement);
});

test('localized text and a single raw submission share the canonical form owner', () => {
  const html = renderToStaticMarkup(<>
    <form id="allocation" />
    <Public.NumberInput className="caller-frame" form="allocation" name="quantity"
      defaultValue={1234.5} min={0} max={2000} step={0.25} locale="de-DE"
      format={{ minimumFractionDigits: 2 }} required>
      <Parts />
    </Public.NumberInput>
  </>);
  const root = findSlot(html, 'number-input');
  const controlTag = findSlot(html, 'number-input-control');
  const control = attributes(controlTag);
  const hidden = attributes(findSlot(html, 'number-input-hidden-input'));
  assert.match(root, /^<div\b/);
  assert.match(root, /caller-frame/);
  assert.match(controlTag, /^<input\b/);
  assert.equal(control.get('type'), 'text');
  assert.equal(control.get('aria-label'), 'Resource quantity');
  assert.equal(control.get('inputmode'), 'decimal');
  assert.equal(control.get('value'), '1.234,50');
  assert.equal(control.get('required'), '');
  assert.equal(control.get('form'), 'allocation', 'visible required control must validate the same form');
  assert.equal(control.has('name'), false);
  assert.equal(hidden.get('form'), 'allocation');
  assert.equal(hidden.get('name'), 'quantity');
  assert.equal(hidden.get('type'), 'hidden');
  assert.equal(hidden.get('value'), '1234.5');
  assert.equal((html.match(/\sname="quantity"/g) ?? []).length, 1);
  for (const kind of ['decrement', 'increment']) {
    const button = findSlot(html, 'number-input-' + kind);
    const props = attributes(button);
    assert.match(button, /^<button\b/);
    assert.equal(props.get('type'), 'button');
    assert.equal(props.get('tabindex'), '-1');
    assert.equal(props.get('aria-controls'), control.get('id'));
  }
});

test('bounds, required empty, native disabled and read-only use distinct form states', () => {
  const Input = Public.NumberInput;
  for (const [props, expected] of [
    [{ defaultValue: null, required: true }, { visible: '', raw: '', required: true, readOnly: false, disabled: false }],
    [{ value: 4, readOnly: true }, { visible: '4', raw: '4', required: false, readOnly: true, disabled: false }],
    [{ value: 4, disabled: true }, { visible: '4', raw: '4', required: false, readOnly: false, disabled: true }],
  ] as const) {
    const html = renderToStaticMarkup(<Input name="quantity" {...props}><Parts /></Input>);
    const visible = attributes(findSlot(html, 'number-input-control'));
    const hidden = attributes(findSlot(html, 'number-input-hidden-input'));
    assert.equal(visible.get('value'), expected.visible);
    assert.equal(hidden.get('value'), expected.raw);
    assert.equal(visible.has('required'), expected.required);
    assert.equal(visible.has('readonly'), expected.readOnly);
    assert.equal(visible.has('disabled'), expected.disabled);
    assert.equal(hidden.has('disabled'), expected.disabled);
    if ('readOnly' in props) {
      assert.equal(attributes(findSlot(html, 'number-input-increment')).get('aria-disabled'), 'true');
    }
  }
  const html = renderToStaticMarkup(<Input defaultValue={8} min={0} max={8}><Parts /></Input>);
  assert.equal(attributes(findSlot(html, 'number-input-increment')).has('disabled'), true);
  assert.equal(attributes(findSlot(html, 'number-input-decrement')).has('disabled'), false);
});

test('unchecked caller casing/IDs cannot fork the visible control, its form or native buttons', () => {
  const Input = Public.NumberInput;
  const probe = { ID: 'spoof', id: 'also-spoof', NAME: 'duplicate', name: 'duplicate', TYPE: 'number',
    FORM: 'wrong', VALUE: 'invented', ROLE: 'slider', CLASS: 'raw-class', Style: { color: 'red' },
    'ARIA-LABEL': 'spoofed name', 'aria-label': 'Localized quantity', 'data-caller': 'input',
    className: 'caller-control', style: { opacity: 0.75 } };
  const button = { ROLE: 'link', TYPE: 'submit', TABINDEX: 0, 'ARIA-CONTROLS': 'bogus',
    'aria-label': 'Increase', 'data-caller': 'button', className: 'caller-button', style: { opacity: 0.7 } };
  for (const orders of [probe, Object.fromEntries(Object.entries(probe).reverse())]) {
    const html = renderToStaticMarkup(<Input form="chosen" name="quantity" defaultValue={2}>
      <Parts control={orders} increment={button} />
    </Input>);
    const visible = attributes(findSlot(html, 'number-input-control'));
    const plus = attributes(findSlot(html, 'number-input-increment'));
    const minus = attributes(findSlot(html, 'number-input-decrement'));
    assert.ok(visible.get('id') && !visible.get('id')?.includes('spoof'));
    assert.equal(visible.get('type'), 'text');
    assert.equal(visible.get('form'), 'chosen');
    assert.equal(visible.has('name'), false);
    assert.equal(visible.has('role'), false);
    assert.equal(visible.get('value'), '2');
    assert.equal(visible.get('aria-label'), 'Localized quantity');
    assert.equal(visible.get('data-caller'), 'input');
    assert.match(visible.get('class') ?? '', /\bcaller-control\b/);
    assert.match(visible.get('style') ?? '', /opacity:0\.75/);
    assert.equal(plus.get('type'), 'button');
    assert.equal(plus.has('role'), false);
    assert.equal(plus.get('tabindex'), '-1');
    assert.equal(plus.get('aria-controls'), visible.get('id'));
    assert.equal(minus.get('aria-controls'), visible.get('id'));
    assert.equal(plus.get('data-caller'), 'button');
    assert.match(plus.get('class') ?? '', /\bcaller-button\b/);
    assert.match(plus.get('style') ?? '', /opacity:0\.7/);
  }
});

test('nonfinite, out-of-range and inverted explicit quantities cannot reach native submission', () => {
  const Input = Public.NumberInput;
  for (const props of [
    { value: NaN }, { value: Infinity }, { defaultValue: -Infinity }, { min: Infinity },
    { max: NaN }, { min: 8, max: 2 }, { value: 9, max: 8 }, { defaultValue: 0, min: 1 },
    { step: 0 }, { step: -1 }, { step: Infinity }, { min: -Number.MAX_VALUE, max: Number.MAX_VALUE },
  ]) {
    assert.throws(() => renderToStaticMarkup(<Input name="quantity" {...props}><Parts /></Input>), RangeError);
  }
});

const arrowUp = () => Object.assign(new Event('keydown', { cancelable: true }), {
  key: 'ArrowUp', ctrlKey: false, metaKey: false, altKey: false, shiftKey: false,
}) as KeyboardEvent;

test('locked native ownership normalizes an uncontrolled value after its bounds narrow', () => {
  const controller = createNumberInputController();
  let max = 10;
  const options = {
    id: 'bounded-quantity', name: 'quantity', defaultValue: 2, min: 0, max, step: 1,
    format: { maximumFractionDigits: 2 }, controller,
    onValueChange: (reading: number | null, details: { cancel(): void }) => {
      if (!isNumberInputReading(reading, { min: 0, max })) details.cancel();
    },
  };
  const primitive = lockedNumberInput(options);
  keep(primitive);
  const raw = () => attrs(primitive.part('hidden-input')).value;
  try {
    for (let i = 0; i < 6; i++) primitive.api.internal.keydown(arrowUp());
    assert.equal(raw(), '8');
    primitive.setOptions({ ...options, max: max = 4 });
    assert.equal(raw(), '8', 'locked vendor retains stale raw state before the facade reconciles');
    reconcileNumberInputReading(controller, { min: 0, max });
    assert.equal(raw(), '4');
    assert.equal(primitive.get().text, '4');
    primitive.api.internal.reset();
    assert.equal(raw(), '2');

    // This is a finite step, but grid arithmetic no longer represents a finite
    // step count. Keep the native empty state rather than submit stale data.
    primitive.setOptions({ ...options, max: max = 10 });
    for (let i = 0; i < 6; i++) primitive.api.internal.keydown(arrowUp());
    assert.equal(raw(), '8');
    primitive.setOptions({ ...options, max: max = 4, step: 1e-310 });
    reconcileNumberInputReading(controller, { min: 0, max });
    assert.equal(raw(), '');
    assert.equal(primitive.get().text, '');
  } finally {
    release(primitive);
    primitive.destroy();
  }
});

test('locked native step overflow can be vetoed before its hidden raw value changes', () => {
  const options = { id: 'overflow-quantity', name: 'quantity', defaultValue: 1e308, step: 1e308 };
  const unguarded = lockedNumberInput(options);
  const guarded = lockedNumberInput({
    ...options,
    onValueChange: (reading, details) => {
      if (!isNumberInputReading(reading, {})) details.cancel();
    },
  });
  try {
    unguarded.api.internal.keydown(arrowUp());
    assert.equal(attrs(unguarded.part('hidden-input')).value, 'Infinity');
    guarded.api.internal.keydown(arrowUp());
    assert.equal(attrs(guarded.part('hidden-input')).value, '1e+308');
    assert.equal(guarded.get().value, 1e308);
  } finally {
    unguarded.destroy();
    guarded.destroy();
  }
});
