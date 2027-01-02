import assert from 'node:assert/strict';
import test from 'node:test';
import * as React from 'react';
import './alert-slot-dependency.test.mjs';
import './alert-dialog-adapter-ssr.test.tsx';
import '../../../../../packages/ui/tests/border-menubar-choice-ssr.test.tsx';
import { renderToStaticMarkup, renderToPipeableStream } from 'react-dom/server';
import {
  Menubar, MenubarMenu, MenubarTrigger, MenubarContent,
} from '../../honey-comb/menubar';
import * as DynamicMenubar from '../../../handlers/menubar';
import { renderPipeableToString } from '../../../core/__tests__/render-pipeable.ts';

const trigger = <MenubarMenu><MenubarTrigger>File</MenubarTrigger><MenubarContent>Menu</MenubarContent></MenubarMenu>;

test('direct Honey Menubar renders its normal frame, but caller shape and Slot stay native', () => {
  const normal = renderToStaticMarkup(<Menubar>{trigger}</Menubar>);
  assert.match(normal, /role="menubar"/);
  assert.match(normal, /cyber-shape-frame/);
  assert.match(normal, /--cyber-cut-tl:10px/);
  const native = renderToStaticMarkup(<Menubar style={{clipPath:'none',borderWidth:3}}>{trigger}</Menubar>);
  assert.doesNotMatch(native, /cyber-shape-frame/);
  assert.match(native, /clip-path:none;border-width:3px/);
  const slot = renderToStaticMarkup(<Menubar asChild><section data-testid="custom-menu">{trigger}</section></Menubar>);
  assert.match(slot, /<section[^>]*data-testid="custom-menu"[^>]*>/);
  assert.match(slot, /role="menubar"/);
  assert.doesNotMatch(slot, /cyber-shape-frame/);
});

test('actual dynamic docs Menubar route selects Honey rather than the static default SDK entry', {timeout: 30000}, async () => {
  const markup = await renderPipeableToString(
    <DynamicMenubar.Menubar version="honey-comb">
      <DynamicMenubar.MenubarMenu>
        <DynamicMenubar.MenubarTrigger>File</DynamicMenubar.MenubarTrigger>
        <DynamicMenubar.MenubarContent>Menu</DynamicMenubar.MenubarContent>
      </DynamicMenubar.MenubarMenu>
    </DynamicMenubar.Menubar>, renderToPipeableStream);
  assert.match(markup,/role="menubar"/);
  assert.match(markup,/cyber-shape-frame/);
  assert.match(markup,/--cyber-cut-tl:10px/);
  assert.match(markup, /File/);
  assert.doesNotMatch(markup, /Failed to load/);
});
