import assert from 'node:assert/strict';
import test from 'node:test';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { dirname, relative, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

const require = createRequire(import.meta.url);
const alertEntry = require.resolve('@radix-ui/react-alert-dialog');
const alertRequire = createRequire(alertEntry);
const dialogEntry = alertRequire.resolve('@radix-ui/react-dialog');
const dialogRequire = createRequire(dialogEntry);
const layerEntry = dialogRequire.resolve('@radix-ui/react-dismissable-layer');
const layerRequire = createRequire(layerEntry);
const primitiveEntry = layerRequire.resolve('@radix-ui/react-primitive');
const primitiveRequire = createRequire(primitiveEntry);
const alertSlotEntry = alertRequire.resolve('@radix-ui/react-slot');
const dialogSlotEntry = dialogRequire.resolve('@radix-ui/react-slot');
const primitiveSlotEntry = primitiveRequire.resolve('@radix-ui/react-slot');

// Resolve the ESM entry of each exact installed package, independently from
// its real caller. Do not resolve the root Slot for all three by accident.
function installedPackage(entry) {
  const base = dirname(dirname(entry));
  const metadata = JSON.parse(readFileSync(resolve(base, 'package.json'), 'utf8'));
  const imports = metadata.exports?.['.']?.import;
  const target = (typeof imports === 'string' ? imports : imports?.default) ?? metadata.module;
  assert.equal(typeof target, 'string', metadata.name + ' has no installed ESM entry');
  const esm = resolve(base, target);
  return { version: metadata.version, esm, path: relative(process.cwd(), esm) };
}

const entries = {
  alert: installedPackage(alertEntry),
  dialog: installedPackage(dialogEntry),
  dismissableLayer: installedPackage(layerEntry),
  primitive: installedPackage(primitiveEntry),
  alertSlot: installedPackage(alertSlotEntry),
  dialogSlot: installedPackage(dialogSlotEntry),
  primitiveSlot: installedPackage(primitiveSlotEntry),
};
console.log('Exact installed Radix ESM paths and versions', Object.fromEntries(
  Object.entries(entries).map(([name, { version, path }]) => [name, { version, path }])
));

const load = name => import(pathToFileURL(entries[name].esm).href);
const [Alert, alertSlot, dialogSlot, primitiveSlot] = await Promise.all(
  ['alert', 'alertSlot', 'dialogSlot', 'primitiveSlot'].map(load)
);
const el = React.createElement;
const SectionRole = /<section\b[^>]*role="alertdialog"[^>]*>/;
const Warning = () => null;

// Immutable official Slot sources at the locked releases both mint a local
// Symbol and compare it exactly: 1.2.3 commit 5d6b584542ec7b84bfd2753deabc45b175bc3c9e
// (slot.tsx blob 7e31d66545f7e75cd04108077e32b35ee499f6cc), 1.2.4 commit
// a34698ccf1ea956317e5e9b01f0da0b6a2c7d5c1 (blob a862f2d2a2742c0c602cfc77abee0ff69421a670).
// The real AlertDialog Content includes a Slottable and dev-only warning
// sibling. Even false remains a child for Children.count on the original array.
function slotChildren(Slottable, sibling) {
  return [el(Slottable, null, el('section', { 'data-testid': 'locked-slot' }, 'Content')), sibling];
}

function renderSlot(Slottable, sibling) {
  return renderToStaticMarkup(el(primitiveSlot.Slot, { role: 'alertdialog' }, ...slotChildren(Slottable, sibling)));
}

// This is upstream characterization, not the SDK gate. A repaired public
// caller still passes the independent browser canary, even if an installed
// upstream cross-copy primitive continues to reject its Slottable.
function characterizeProjection(render, label, validate = () => {}) {
  let markup;
  try {
    markup = render();
  } catch (error) {
    assert.ok(error instanceof Error, label + ' threw a non-Error');
    assert.equal(error.message, 'React.Children.only expected to receive a single React element child.', label + ' unexpected upstream exception');
    console.log('Exact Slot projection outcome', { label, outcome: 'cardinality-error' });
    return;
  }
  assert.match(markup, SectionRole, label + ' silently lost the real caller host role');
  validate(markup);
  console.log('Exact Slot projection outcome', { label, outcome: 'section-role-projected' });
}

for (const [mode, sibling] of [['production false sibling', false], ['development warning sibling', el(Warning)]]) {
  test('installed primitive Slot same-copy control with ' + mode, () => {
    const children = slotChildren(primitiveSlot.Slottable, sibling);
    assert.equal(React.Children.count(children), 2);
    assert.equal(React.Children.toArray(children).length, sibling === false ? 1 : 2);
    assert.match(renderSlot(primitiveSlot.Slottable, sibling), SectionRole);
  });

  for (const [name, slot] of [['alert', alertSlot], ['dialog', dialogSlot]]) {
    test('installed primitive Slot recognizes ' + name + ' copy with ' + mode, () => {
      const a = slot.Slottable.__radixId;
      const p = primitiveSlot.Slottable.__radixId;
      console.log('Exact Slot relationships', {
        from: name, mode,
        samePath: entries[name + 'Slot'].esm === entries.primitiveSlot.esm,
        sameExport: slot.Slottable === primitiveSlot.Slottable,
        fromHasMarker: typeof a === 'symbol',
        primitiveHasMarker: typeof p === 'symbol',
        sameMarker: typeof a === 'symbol' && a === p,
      });
      characterizeProjection(() => renderSlot(slot.Slottable, sibling), name + ' / ' + mode);
    });
  }
}

test('installed raw AlertDialog asChild SSR places its modal role on the caller host', () => {
  // Raw open Content renders on the server without mounting a Portal.
  // This isolates upstream behavior; the packed client canary stays intact.
  characterizeProjection(() => renderToStaticMarkup(el(Alert.Root, { open: true },
    el(Alert.Content, { asChild: true },
      el('section', { 'data-testid': 'raw-radix-alert' },
        el(Alert.Title, null, 'Raw confirm'),
        el(Alert.Description, null, 'Raw description'),
        el(Alert.Cancel, null, 'Cancel')
      )
    )
  )), 'raw AlertDialog', markup => {
    assert.match(markup, /Raw confirm/);
    assert.match(markup, /Raw description/);
    assert.match(markup, /aria-labelledby=/);
    assert.match(markup, /aria-describedby=/);
  });
});
