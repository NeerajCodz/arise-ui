import assert from 'node:assert/strict';
import test from 'node:test';
import * as React from 'react';
import { renderToPipeableStream, renderToStaticMarkup } from 'react-dom/server';
import { renderPipeableToString } from '../../../core/__tests__/render-pipeable';
import PublicCard from '../../../handlers/card';
import { Card } from '../card';

const caller = <section aria-label="Caller panel" data-caller-panel="yes"><p>Only caller content</p></section>;

test('Tech Panel native Slot sees exactly one caller host with omitted, false or true decorative lights', () => {
  for(const showLights of [undefined,false,true]) {
    const html=renderToStaticMarkup(<Card asChild visualType="default" showLights={showLights} data-frame-prop="yes">{caller}</Card>);
    assert.match(html,/^<section\b/);
    assert.match(html,/data-type="default"/);
    assert.match(html,/aria-label="Caller panel"/);
    assert.match(html,/data-caller-panel="yes"/);
    assert.match(html,/data-frame-prop="yes"/);
    assert.ok(html.endsWith('<p>Only caller content</p></section>'),html);
    assert.doesNotMatch(html,/aria-hidden="true"|--tp-power-[123]/);
  }
});

test('Tech Panel ordinary Card retains explicitly requested lights and original children', () => {
  for(const showLights of [true,false]) {
    const html=renderToStaticMarkup(<Card asChild={false} visualType="default" showLights={showLights}><p>Panel content</p></Card>);
    assert.match(html,/^<div\b/);
    assert.ok(html.endsWith('<p>Panel content</p></div>'),html);
    if(showLights) {
      assert.match(html,/aria-hidden="true"/);
      for(const i of [1,2,3]) assert.ok(html.includes(`--tp-power-${i}`));
    } else assert.doesNotMatch(html,/aria-hidden="true"|--tp-power-[123]/);
  }
});

test('public dispatcher passes sole Tech Panel Slot host through for both explicit lights settings', {timeout:30_000}, async () => {
  for(const showLights of [false,true]) {
    const opts={asChild:true,showLights};
    const html=await renderPipeableToString(
      <PublicCard type="default" version="tech-panel" {...opts} data-frame-prop="yes">{caller}</PublicCard>,
      renderToPipeableStream,
    );
    assert.match(html,/<section\b[^>]*data-type="default"/);
    assert.match(html,/aria-label="Caller panel"/);
    assert.match(html,/data-frame-prop="yes"/);
    assert.match(html,/<p>Only caller content<\/p><\/section>/);
    assert.doesNotMatch(html,/Failed to load card|aria-hidden="true"|--tp-power-[123]/);
  }
});
