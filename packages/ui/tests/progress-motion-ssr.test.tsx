import assert from 'node:assert/strict';
import test from 'node:test';
import React from 'react';
import { renderToPipeableStream } from 'react-dom/server';
import { Progress } from '../../../src/ui/handlers/progress';
import { VERSIONS } from '../../../packages/core/src/versions';
import { renderPipeableToString } from '../../../src/ui/core/__tests__/render-pipeable';

const render = (node: React.ReactNode) =>
  renderPipeableToString(node, renderToPipeableStream, 30_000, 'actual public Progress motion SSR timed out');
const attr = (tag: string, name: string) => tag.match(new RegExp(`\\s${name}="([^"]*)"`))?.[1];

function rootAndFill(markup: string, label: string) {
  const roots = [...markup.matchAll(/<div\b[^>]*>/g)].filter(match => attr(match[0], 'aria-label') === label);
  assert.equal(roots.length, 1, label + ': actual progress track');
  const [{ 0: root, index }] = roots;
  const fill = markup.slice(index + root.length).match(/^<div\b[^>]*>/)?.[0];
  assert.ok(fill, label + ': generated direct range');
  assert.doesNotMatch(root, /data-arise-progress-fill|translateX/);
  assert.match(fill, /data-arise-progress-fill="true"/);
  return { root, fill };
}

test('every actual public family marks only its generated range, retaining normalized fraction and immediate empty unknown state', async () => {
  const cases = [
    { name: 'fraction', value: 12.5, max: 50, now: '12.5', state: 'loading', offset: -75 },
    { name: 'null', value: null, max: 80, now: undefined, state: 'indeterminate', offset: -100 },
    { name: 'explicit-unknown', value: 34, max: 80, indeterminate: true, now: undefined, state: 'indeterminate', offset: -100 },
    { name: 'invalid', value: -1, max: 20, now: undefined, state: 'indeterminate', offset: -100 },
  ] as const;
  // Per-family streaming avoids interpreting a placeholder in an out-of-order
  // large Suspense stream as a resolved native range.
  for (const version of VERSIONS) {
    const markup = await render(<main>{cases.map(sample =>
      <Progress key={sample.name} version={version} value={sample.value} max={sample.max}
        indeterminate={'indeterminate' in sample ? sample.indeterminate : undefined}
        aria-label={version + '-' + sample.name} />)}</main>);
    assert.doesNotMatch(markup, /Failed to load progress|<template|arise-handler-loading/, version);
    assert.equal([...markup.matchAll(/data-arise-progress-fill="true"/g)].length, cases.length, version);
    for (const sample of cases) {
      const label = version + '-' + sample.name;
      const { root, fill } = rootAndFill(markup, label);
      assert.deepEqual([attr(root, 'role'), attr(root, 'aria-valuemin'), attr(root, 'aria-valuemax'),
        attr(root, 'aria-valuenow'), attr(root, 'aria-valuetext'), attr(root, 'data-state'), attr(fill, 'data-state'),
        attr(fill, 'style')],
        ['progressbar', '0', String(sample.max), sample.now, sample.now === undefined ? undefined : '25%',
          sample.state, sample.state, `transform:translateX(${sample.offset}%)`], label);
    }
  }
});

function OpaqueHost(props: React.ComponentPropsWithoutRef<'section'>) {
  return <section {...props}><em>Caller owns this range</em></section>;
}

test('intrinsic Slot gets exactly one marked inline fill; opaque, raw and void hosts retain their own semantic-only content', async () => {
  const slot = await render(<Progress version="matrix-grid" asChild value={12.5} max={50} aria-label="inline slot">
    <span id="inline-motion-host" className="block" style={{ height: 28 }}><em>Caller inline</em></span>
  </Progress>);
  const root = slot.match(/<span[^>]*id="inline-motion-host"[^>]*>/)?.[0];
  assert.ok(root);
  assert.match(root, /role="progressbar"/);
  assert.doesNotMatch(root, /data-arise-progress-fill|translateX/);
  assert.match(slot, /<span[^>]*aria-hidden="true"[^>]*>/);
  const fill = slot.match(/<span[^>]*data-arise-progress-fill="true"[^>]*>/)?.[0];
  assert.ok(fill, 'actual inline generated fill');
  assert.match(fill, /style="transform:translateX\(-75%\)"/);
  assert.match(slot, /<em>Caller inline<\/em>/);
  assert.equal([...slot.matchAll(/data-arise-progress-fill="true"/g)].length, 1);
  assert.doesNotMatch(slot, /<div\b/);

  const opaque = await render(<main>
    <Progress version="default" asChild value={13} max={20}><OpaqueHost id="opaque-motion-host" /></Progress>
    <Progress version="border" asChild value={13} max={20}><span id="raw-motion-host" dangerouslySetInnerHTML={{ __html: '<em>Raw caller</em>' }} /></Progress>
    <Progress version="matrix-grid" asChild value={null} max={20}><img id="void-motion-host" alt="Caller artwork" /></Progress>
  </main>);
  for (const id of ['opaque-motion-host', 'raw-motion-host', 'void-motion-host']) {
    const host = opaque.match(new RegExp(`<(?:section|span|img)[^>]*id="${id}"[^>]*>`))?.[0];
    assert.ok(host, id);
    assert.match(host, /role="progressbar"/);
  }
  assert.match(opaque, /<em>Caller owns this range<\/em>/);
  assert.match(opaque, /<em>Raw caller<\/em>/);
  assert.doesNotMatch(opaque, /data-arise-progress-fill|translateX|aria-hidden="true"/);
});
