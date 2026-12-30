import assert from 'node:assert/strict';
import test from 'node:test';
import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import * as Dialog from '@radix-ui/react-dialog';
import * as Alert from '../../_base/alert-dialog-primitives';

function assertLabelReferences(markup: string, tag: string, role: string) {
  const opening = markup.match(new RegExp('<' + tag + '\\b[^>]*role="' + role + '"[^>]*>'))?.[0];
  assert.ok(opening, 'missing actual ' + tag + ' with ' + role);
  const titleId = opening.match(/aria-labelledby="([^"]+)"/)?.[1];
  const descriptionId = opening.match(/aria-describedby="([^"]+)"/)?.[1];
  assert.ok(titleId && descriptionId && titleId !== descriptionId);
  assert.ok(markup.includes('id="' + titleId + '"'));
  assert.ok(markup.includes('id="' + descriptionId + '"'));
  return { opening, titleId, descriptionId };
}

test('Arise scoped AlertDialog regular content retains its actual modal and labels', () => {
  const markup = renderToStaticMarkup(
    <Alert.Root open>
      <Alert.Content>
        <Alert.Title>Regular alert</Alert.Title>
        <Alert.Description>Regular description</Alert.Description>
        <Alert.Action>Action</Alert.Action>
        <Alert.Cancel>Cancel</Alert.Cancel>
      </Alert.Content>
    </Alert.Root>
  );
  const { opening } = assertLabelReferences(markup, 'div', 'alertdialog');
  assert.match(opening, /data-state="open"/);
  assert.match(markup, /<button[^>]*type="button"[^>]*>Action<\/button>/);
  assert.match(markup, /<button[^>]*type="button"[^>]*>Cancel<\/button>/);
});

test('Arise scoped AlertDialog asChild succeeds in the same installed tree and preserves native caller host', () => {
  const markup = renderToStaticMarkup(
    <Alert.Root open>
      <Alert.Content asChild>
        <section data-testid="arise-alert-slot">
          <Alert.Title>Caller alert</Alert.Title>
          <Alert.Description>Caller description</Alert.Description>
          <Alert.Action asChild><button id="caller-confirm">Action</button></Alert.Action>
          <Alert.Cancel asChild><button id="caller-cancel">Cancel</button></Alert.Cancel>
        </section>
      </Alert.Content>
    </Alert.Root>
  );
  const { opening } = assertLabelReferences(markup, 'section', 'alertdialog');
  assert.match(opening, /data-testid="arise-alert-slot"/);
  assert.match(opening, /data-state="open"/);
  assert.equal((markup.match(/role="alertdialog"/g) ?? []).length, 1);
  assert.match(markup, /<button[^>]*id="caller-confirm"[^>]*>Action<\/button>/);
  assert.match(markup, /<button[^>]*id="caller-cancel"[^>]*>Cancel<\/button>/);
});

test('Arise AlertDialog and ordinary Dialog coexist with distinct modal label scopes', () => {
  const markup = renderToStaticMarkup(
    <Alert.Root open>
      <Alert.Content asChild>
        <section>
          <Alert.Title>Outer alert</Alert.Title>
          <Alert.Description>Outer description</Alert.Description>
          <Dialog.Root open>
            <Dialog.Content>
              <Dialog.Title>Inner dialog</Dialog.Title>
              <Dialog.Description>Inner description</Dialog.Description>
              <Alert.Cancel id="outer-cancel">Cancel outer alert</Alert.Cancel>
              <Dialog.Close id="inner-close">Close inner dialog</Dialog.Close>
            </Dialog.Content>
          </Dialog.Root>
        </section>
      </Alert.Content>
    </Alert.Root>
  );
  const outer = assertLabelReferences(markup, 'section', 'alertdialog');
  const inner = assertLabelReferences(markup, 'div', 'dialog');
  assert.equal(new Set([outer.titleId, outer.descriptionId, inner.titleId, inner.descriptionId]).size, 4);
  assert.match(markup, /id="outer-cancel"/);
  assert.match(markup, /id="inner-close"/);
});
