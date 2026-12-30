import assert from 'node:assert/strict';
import test from 'node:test';
import React from 'react';
import { renderToPipeableStream } from 'react-dom/server';
import Collapsible from '../../../src/ui/handlers/collapsible';
import { VERSIONS } from '../../../packages/core/src/versions';
import { renderPipeableToString } from '../../../src/ui/core/__tests__/render-pipeable';

const render = (node: React.ReactNode) =>
  renderPipeableToString(node, renderToPipeableStream, 30_000, 'actual public Collapsible motion SSR timed out');
const attr = (tag: string, name: string) => tag.match(new RegExp(`\\s${name}="([^"]*)"`))?.[1];
const tagged = (markup: string, value: string) => {
  const tag = [...markup.matchAll(/<[a-z][\w-]*\b[^>]*>/gi)].find(match => attr(match[0], 'data-motion-case') === value)?.[0];
  assert.ok(tag, 'missing actual host ' + value);
  return tag;
};

test('all 21 real public Collapsible families retain native open/closed disclosure semantics and mark just generated native content', async () => {
  const marks: Array<string | undefined> = [];
  for (const version of VERSIONS) {
    const markup = await render(<main>{[true, false].map(open => (
      <Collapsible key={String(open)} version={version} open={open}>
        <Collapsible.Trigger data-motion-case={'trigger-' + open}>Toggle {version}</Collapsible.Trigger>
        <Collapsible.Content data-motion-case={'content-' + open} className="p-4">
          <input data-motion-case={'child-' + open} aria-label="Native disclosure child" defaultValue="preserved" />
        </Collapsible.Content>
      </Collapsible>
    ))}</main>);
    assert.doesNotMatch(markup, /Failed to load collapsible|<template|arise-handler-loading/, version);
    for (const open of [true,false]) {
      const trigger = tagged(markup,'trigger-' + open), content = tagged(markup,'content-' + open);
      assert.match(trigger,/^<button\b/);
      assert.match(content,/^<div\b/);
      assert.deepEqual([attr(trigger,'type'),attr(trigger,'aria-expanded'),attr(trigger,'data-state'),attr(content,'data-state')],
        ['button',String(open),open ? 'open':'closed',open ? 'open':'closed'],version);
      assert.ok(attr(trigger,'aria-controls'),version + ': actual aria-controls');
      assert.equal(attr(trigger,'aria-controls'),attr(content,'id'),version + ': native id relationship');
      assert.equal(/\shidden(?:=""|\s|>)/.test(content),!open,version + ': native hidden state');
      assert.equal(markup.includes('data-motion-case="child-' + open + '"'),open,version + ': closed children not in DOM');
      assert.equal(attr(trigger,'data-arise-collapsible-motion'),undefined,version + ': no trigger motion marker');
      marks.push(attr(content,'data-arise-collapsible-motion'));
    }
  }
  assert.deepEqual(marks,Array(VERSIONS.length*2).fill('entry'),'only generated native content is eligible');
});

const Opaque = React.forwardRef<HTMLElement, React.ComponentPropsWithoutRef<'article'>>((props,ref) =>
  <article {...props} ref={ref}>Opaque caller content</article>);
Opaque.displayName = 'Opaque';

test('actual native/opaque caller-owned asChild and forceMount content remain unmarked, and caller content is preserved', async () => {
  const markup = await render(<main>
    <Collapsible defaultOpen><Collapsible.Trigger>Native caller</Collapsible.Trigger>
      <Collapsible.Content asChild><section data-motion-case="caller-section" style={{color:'rebeccapurple'}}>Native caller content</section></Collapsible.Content>
    </Collapsible>
    <Collapsible version="angular-corner" defaultOpen><Collapsible.Trigger>Opaque caller</Collapsible.Trigger>
      <Collapsible.Content asChild><Opaque data-motion-case="caller-opaque" /></Collapsible.Content>
    </Collapsible>
    <Collapsible open={false}><Collapsible.Trigger>Force mount caller</Collapsible.Trigger>
      <Collapsible.Content forceMount data-motion-case="force-mounted"><button type="button">Force mounted caller child</button></Collapsible.Content>
    </Collapsible>
  </main>);
  assert.match(tagged(markup,'caller-section'),/^<section\b/);
  assert.match(tagged(markup,'caller-opaque'),/^<article\b/);
  assert.equal(attr(tagged(markup,'force-mounted'),'data-state'),'closed');
  assert.equal(/\shidden(?:=""|\s|>)/.test(tagged(markup,'force-mounted')),false,'forceMount owns closed rendering');
  assert.doesNotMatch(markup,/data-arise-collapsible-motion/);
  assert.match(markup,/Native caller content/);assert.match(markup,/Opaque caller content/);
  assert.match(markup,/Force mounted caller child/);assert.match(markup,/color:rebeccapurple/);
});

test('ordinary native content preserves caller class/style and disabled native Trigger semantics', async () => {
  const markup=await render(<Collapsible disabled defaultOpen>
    <Collapsible.Trigger data-motion-case="disabled-trigger">Unavailable</Collapsible.Trigger>
    <Collapsible.Content data-motion-case="styled" className="animate-none p-3" style={{minHeight:17,animation:'none',color:'rebeccapurple'}}>
      Existing caller styled content
    </Collapsible.Content>
  </Collapsible>);
  const trigger=tagged(markup,'disabled-trigger'),content=tagged(markup,'styled');
  assert.match(trigger,/\sdisabled(?:=""|\s|>)/);
  assert.equal(attr(trigger,'aria-expanded'),'true');
  assert.equal(attr(content,'class'),'animate-none p-3');
  assert.match(content,/min-height:17px;animation:none;color:rebeccapurple/);
  assert.match(markup,/Existing caller styled content/);
  assert.equal(attr(content,'data-arise-collapsible-motion'),'entry');
});
