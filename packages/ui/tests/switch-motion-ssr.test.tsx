import './ghost-switch-ssr.test.tsx';
import assert from 'node:assert/strict';
import test from 'node:test';
import React from 'react';
import { renderToPipeableStream } from 'react-dom/server';
import Switch from '../../../src/ui/handlers/switch';
import { Switch as DefaultSwitch } from '../../../src/ui/components/default/switch';
import { VERSIONS } from '../../../packages/core/src/versions';
import { renderPipeableToString } from '../../../src/ui/core/__tests__/render-pipeable';

const render = (node: React.ReactNode) =>
  renderPipeableToString(node, renderToPipeableStream, 30_000, 'actual public Switch motion SSR timed out');
const attr = (tag: string, name: string) => tag.match(new RegExp(`\\s${name}="([^"]*)"`))?.[1];

function caseMarkup(markup: string, name: string) {
  const start = markup.indexOf(`data-switch-case="${name}"`);
  assert.ok(start >= 0, name + ': missing actual case');
  const end = markup.indexOf('data-switch-case="', start + 1);
  return markup.slice(start, end === -1 ? undefined : end);
}

test('all 21 real native Switch families honor explicit motion choice without changing checked state or form data', async () => {
  for (const version of VERSIONS) {
    const markup = await render(<form>{[true, false].map(animated => {
      const name = version + ':' + animated;
      return <div key={name} data-switch-case={name}>
        <Switch version={version} animated={animated} checked={!animated} name={name}
          value="yes" aria-label={'Switch ' + name} effects="on" />
      </div>;
    })}</form>);
    assert.doesNotMatch(markup, /Failed to load switch|<template|arise-handler-loading|\sanimated=/, version);
    for (const animated of [true,false]) {
      const name = version + ':' + animated, part = caseMarkup(markup,name);
      const root = part.match(/<button\b[^>]*>/)?.[0];
      assert.ok(root, name + ': native button');
      assert.deepEqual([attr(root,'role'),attr(root,'type'),attr(root,'aria-checked'),attr(root,'data-state'),
        attr(root,'aria-label'),attr(root,'data-arise-switch-motion')],
        ['switch','button',String(!animated),animated ? 'unchecked' : 'checked','Switch '+name,animated ? 'auto' : 'static'],name);
      assert.match(root, /\btransition-colors\b/);
      const thumbs = [...part.matchAll(/<span\b[^>]*>/g)].filter(match => attr(match[0],'class')?.split(/\s+/).includes('transition-transform'));
      assert.equal(thumbs.length,1,name + ': exactly one existing generated thumb');
      assert.equal(attr(thumbs[0][0],'data-state'),animated ? 'unchecked' : 'checked', name);
      const inputs = [...part.matchAll(/<input\b[^>]*>/g)].filter(match => attr(match[0],'type') === 'checkbox');
      assert.equal(inputs.length,1,name + ': native Radix form input');
      const input = inputs[0][0];
      assert.deepEqual([attr(input,'name'),attr(input,'value')],[name,'yes'],name);
      assert.equal(/\schecked(?:=""|\s|>)/.test(input),!animated,name + ': actual checked form control');
    }
  }
});

const OpaqueButton = React.forwardRef<HTMLButtonElement, React.ComponentPropsWithoutRef<'button'>>((props, ref) =>
  <button {...props} ref={ref}>Opaque caller label</button>);
OpaqueButton.displayName = 'OpaqueButton';

test('caller-owned native or opaque asChild hosts are not marked or given generated thumb content', async () => {
  for (const version of ['angular-corner','honey-comb','pill','quantum-gate']) {
    const markup = await render(<main>
      <Switch version={version} asChild animated={false} checked aria-label="Caller native">
        <button id="native-caller" type="button" style={{ color:'rebeccapurple' }}>Native caller label</button>
      </Switch>
      <Switch version={version} asChild animated={false} checked aria-label="Caller opaque">
        <OpaqueButton id="opaque-caller" type="button" />
      </Switch>
    </main>);
    assert.doesNotMatch(markup,/data-arise-switch-motion|\btransition-transform\b|\sanimated=/,version);
    assert.match(markup, /<button[^>]*id="native-caller"[^>]*>Native caller label<\/button>/,version);
    assert.match(markup, /<button[^>]*id="opaque-caller"[^>]*>Opaque caller label<\/button>/,version);
    for (const name of ['Caller native','Caller opaque']) {
      const root = [...markup.matchAll(/<button\b[^>]*>/g)].find(match=>attr(match[0],'aria-label')===name)?.[0];
      assert.ok(root,name);
      assert.deepEqual([attr(root,'role'),attr(root,'aria-checked'),attr(root,'type')],['switch','true','button'],version);
    }
    assert.match(markup,/color:rebeccapurple/,version);
  }
});

test('default public choice preserves the built-in motion and disabled/required native form behavior', async () => {
  const markup = await render(<form><Switch version="angular-corner" defaultChecked disabled required
    name="inactive" value="yes" aria-label="Inactive switch" /></form>);
  const root = markup.match(/<button\b[^>]*>/)?.[0];
  assert.ok(root);
  assert.deepEqual([attr(root,'data-arise-switch-motion'),attr(root,'aria-checked'),attr(root,'aria-required')],
    ['auto','true','true']);
  assert.match(root,/\sdisabled(?:=""|\s|>)/);
  const input = markup.match(/<input\b[^>]*>/)?.[0];
  assert.ok(input);
  assert.deepEqual([attr(input,'name'),attr(input,'value')],['inactive','yes']);
  assert.match(input,/\sdisabled(?:=""|\s|>)/);
  assert.match(input,/\srequired(?:=""|\s|>)/);
});


test('the actual default-only SDK source follows the same motion choice and leaves the gallery handler marker intact', async () => {
  const markup = await render(<form>
    <DefaultSwitch id="direct-auto" name="auto" defaultChecked value="yes" />
    <DefaultSwitch id="direct-static" name="static" animated={false} checked value="yes" />
    <Switch id="handler-static" version="default" name="handler" animated={false} checked />
  </form>);
  assert.doesNotMatch(markup,/\sanimated=/);
  for (const [id, marker] of [['direct-auto','auto'],['direct-static','static'],['handler-static','static']]) {
    const root = [...markup.matchAll(/<button\b[^>]*>/g)].find(match=>attr(match[0],'id')===id)?.[0];
    assert.ok(root,id);
    assert.deepEqual([attr(root,'role'),attr(root,'type'),attr(root,'aria-checked'),attr(root,'data-arise-switch-motion')],
      ['switch','button','true',marker],id);
  }
});
