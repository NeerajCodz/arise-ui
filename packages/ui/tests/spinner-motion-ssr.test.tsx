import assert from 'node:assert/strict';
import test from 'node:test';
import React from 'react';
import { renderToPipeableStream } from 'react-dom/server';
import Spinner from '../../../src/ui/handlers/spinner';
import { VERSIONS } from '../../../packages/core/src/versions';
import { renderPipeableToString } from '../../../src/ui/core/__tests__/render-pipeable';

const rings = new Set(['angular-corner', 'border', 'circuit-board', 'compact', 'data-panel',
  'default', 'energy-shield', 'glass-morphism', 'holo-frame', 'pill', 'quantum-gate',
  'raised', 'tactical-hud', 'tech-panel']);

const render = (node: React.ReactNode) =>
  renderPipeableToString(node, renderToPipeableStream, 30_000, 'real public Spinner SSR timed out');

function caseMarkup(markup: string, name: string) {
  const start = markup.indexOf(`data-spinner-case="${name}"`);
  assert.ok(start >= 0, name + ': case missing');
  const end = markup.indexOf('data-spinner-case="', start + 1);
  return markup.slice(start, end === -1 ? undefined : end);
}

test('each actual public Spinner family preserves one loading indicator and honors explicit animation choice', async () => {
  for (const version of VERSIONS) {
    // Keep each actual lazy family in its own render. A large streaming list
    // can contain out-of-order hidden Suspense segments even on allReady;
    // do not mistake those fallback containers for the resolved native host.
    const markup = await render(<div>{[true, false].map(animated =>
      <div key={version + animated} data-spinner-case={version + ':' + animated}>
        <Spinner version={version} animated={animated} effects="on" label={'Loading ' + version} />
      </div>
    )}</div>);
    assert.doesNotMatch(markup, /Failed to load spinner|\sanimated=|<template|arise-handler-loading/, version);
    for (const animated of [true, false]) {
      const name = version + ':' + animated;
      const part = caseMarkup(markup, name);
      const host = part.match(/<div\b[^>]*data-arise-spinner-motion="(?:spin|static)"[^>]*>/)?.[0];
      assert.ok(host, name + ': real native spinner host missing');
      assert.ok(host.includes(`data-arise-spinner-motion="${animated ? 'spin' : 'static'}"`), name);
      assert.match(host, /role="status"/);
      assert.match(host, /aria-live="polite"/);
      assert.ok(host.includes(`aria-label="Loading ${version}"`), name + ': status name');
      assert.equal([...part.matchAll(/role="status"/g)].length, 1, name + ': extra status region');
      assert.equal([...part.matchAll(/aria-live="polite"/g)].length, 1, name + ': extra live region');
      assert.equal([...part.matchAll(/class="[^"]*\banimate-spin\b[^"]*"/g)].length, 1, name + ': existing visual rotation host');
      assert.equal([...part.matchAll(/\bdata-arise-spinner-ring(?:=|\s|>)/g)].length, rings.has(version) ? 1 : 0, name + ': actual border ring owner');
      if (rings.has(version) && version !== 'raised') {
        assert.match(part, new RegExp(`Loading ${version}<\\/span>`), name + ': existing visually hidden label retained');
      }
    }
  }
});

test('public Spinner leaves normal loading as the default and keeps native caller semantics authoritative', async () => {
  const markup = await render(<div>
    <div data-spinner-case="default">
      <Spinner version="default" label="Original loading text" />
    </div>
    <div data-spinner-case="caller">
      <Spinner version="default" label="Original loading text" animated={false}
        role="group" aria-live="off" aria-label="Caller name" aria-labelledby="external-name" />
    </div>
    <div data-spinner-case="labelledby">
      <Spinner version="ghost" aria-labelledby="external-name" />
    </div>
  </div>);
  const normal = caseMarkup(markup, 'default');
  assert.match(normal, /data-arise-spinner-motion="spin"/);
  assert.match(normal, /role="status"/);
  assert.match(normal, /aria-label="Original loading text"/);
  assert.match(normal, />Original loading text<\/span>/);
  const caller = caseMarkup(markup, 'caller');
  assert.match(caller, /data-arise-spinner-motion="static"/);
  assert.match(caller, /role="group"/);
  assert.match(caller, /aria-live="off"/);
  assert.match(caller, /aria-label="Caller name"/);
  assert.match(caller, /aria-labelledby="external-name"/);
  assert.match(caller, />Original loading text<\/span>/);
  assert.doesNotMatch(caller, /role="status"|aria-live="polite"/);
  const labelledby = caseMarkup(markup, 'labelledby');
  assert.match(labelledby, /aria-labelledby="external-name"/);
  assert.doesNotMatch(labelledby, /aria-label=/);
});
