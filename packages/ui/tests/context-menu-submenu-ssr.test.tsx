import assert from 'node:assert/strict';
import test from 'node:test';
import * as Radix from '@radix-ui/react-context-menu';
import { renderToPipeableStream } from 'react-dom/server';
import {
  ContextMenu, ContextMenuItem, ContextMenuSub, ContextMenuSubContent, ContextMenuSubTrigger,
} from '../../../src/ui/handlers/context-menu';
import { renderPipeableToString } from '../../../src/ui/core/__tests__/render-pipeable';
import type { Version } from '../../../src/ui/types/common';

const attr = (tag: string, name: string) => tag.match(new RegExp(`\\s${name}="([^"]*)"`))?.[1];
function host(markup: string, id: string) {
  const tag = [...markup.matchAll(/<[a-z][^<>]*>/gi)].find(([node]) => attr(node, 'id') === id)?.[0];
  assert.ok(tag, `actual rendered host for ${id}`);
  return tag;
}

async function renderMenu(version: Version, leafVersion?: Version, effects?: 'on' | 'off', leafEffects?: 'on' | 'off') {
  const markup = await renderPipeableToString(
    <ContextMenu version={version} variant="default" effects={effects} modal={false}>
      {/* Force mount the real parent Radix content inline for server markup.
          The gallery acceptance owns the real interactive portals. */}
      <Radix.Content forceMount>
        <ContextMenuItem id="ordinary-item">Copy</ContextMenuItem>
        <ContextMenuSub defaultOpen>
          <ContextMenuSubTrigger id="native-sub-trigger" inset className="caller-sub-trigger"
            version={leafVersion} effects={leafEffects} data-probe="caller-trigger">
            More actions
          </ContextMenuSubTrigger>
          <ContextMenuSubContent id="native-sub-content" forceMount className="caller-sub-content"
            version={leafVersion} effects={leafEffects} data-probe="caller-content" style={{ outlineOffset: 7 }}>
            <ContextMenuItem>Archive</ContextMenuItem>
          </ContextMenuSubContent>
        </ContextMenuSub>
      </Radix.Content>
    </ContextMenu>, renderToPipeableStream, 15_000, 'themed Context Menu submenu SSR timed out',
  );
  assert.doesNotMatch(markup, /Failed to load context-menu|arise-handler-loading/);
  const item = host(markup, 'ordinary-item');
  const trigger = host(markup, 'native-sub-trigger');
  const content = host(markup, 'native-sub-content');
  assert.deepEqual([attr(trigger, 'role'), attr(content, 'role')], ['menuitem', 'menu']);
  assert.deepEqual([attr(trigger, 'aria-haspopup'), attr(trigger, 'aria-expanded')], ['menu', 'true']);
  assert.deepEqual([attr(trigger, 'data-probe'), attr(content, 'data-probe')], ['caller-trigger', 'caller-content']);
  assert.match(attr(trigger, 'class') ?? '', /\bpl-8\b.*\bcaller-sub-trigger\b/);
  assert.match(attr(content, 'class') ?? '', /\bcaller-sub-content\b/);
  assert.match(attr(content, 'style') ?? '', /outline-offset:7px/);
  return [attr(item, 'class') ?? '', attr(trigger, 'class') ?? '', attr(content, 'class') ?? ''] as const;
}

test('actual Angular Context Menu submenu inherits the cut surface and trigger ink from the compound root', async () => {
  const [item, trigger, content] = await renderMenu('angular-corner');
  assert.match(item, /var\(--ac-accent\)/, 'ordinary menu items already inherit Angular');
  assert.match(trigger, /var\(--ac-accent\)/, 'unqualified submenu trigger also inherits Angular');
  assert.match(content, /\bcyber-shape-frame\b.*\[--corner:8px\]/, 'unqualified submenu gets the native cut frame');
  assert.doesNotMatch(content, /\brounded-md border\b/);
});

test('explicit Default submenu parts override an Angular root, while an ordinary Default menu keeps its own surface', async () => {
  const [angularItem, trigger, content] = await renderMenu('angular-corner', 'default');
  assert.match(angularItem, /var\(--ac-accent\)/);
  assert.match(trigger, /var\(--df-accent\)/);
  assert.match(content, /\brounded-md border\b/);
  assert.doesNotMatch(content, /\bcyber-shape-frame\b/);
  assert.deepEqual((await renderMenu('default')).slice(1), [trigger, content]);
});

test('themed submenu inherits Effects off and preserves an explicit leaf Effects override', async () => {
  const [, trigger, content] = await renderMenu('tactical-hud', undefined, 'off');
  for (const part of [trigger, content]) {
    assert.match(part, /var\(--th-(?:primary|surface)\)/);
    assert.match(part, /(?:^|\s)!filter-none(?:\s|$)/);
  }
  const [, activeTrigger, activeContent] = await renderMenu('tactical-hud', undefined, 'off', 'on');
  for (const part of [activeTrigger, activeContent]) {
    assert.match(part, /var\(--th-(?:primary|surface)\)/);
    assert.doesNotMatch(part, /(?:^|\s)!filter-none(?:\s|$)/);
  }
});
