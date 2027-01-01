import assert from 'node:assert/strict';
import test from 'node:test';
import * as Radix from '@radix-ui/react-context-menu';
import type { ComponentPropsWithoutRef, ReactElement } from 'react';
import { renderToPipeableStream } from 'react-dom/server';
import { compile } from 'tailwindcss';
import {
  ContextMenu, ContextMenuItem, ContextMenuSub, ContextMenuSubContent, ContextMenuSubTrigger,
} from '../../../src/ui/handlers/context-menu';
import { ContextMenuSubContent as AngularSubContent } from '../../../src/ui/components/angular-corner/context-menu';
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

test('Angular submenu stock width follows the native collision room without owning caller sizing', async () => {
  const [, , angular] = await renderMenu('angular-corner');
  const [, , ordinary] = await renderMenu('default');
  const compileClasses = async (classes: string) => {
    const compiler = await compile('@theme { --spacing: .25rem; } @tailwind utilities;');
    return compiler.build([...classes.replaceAll('&amp;', '&').split(/\s+/), 'min-w-0', 'max-w-56', 'whitespace-nowrap']);
  };
  const css = await compileClasses(angular);
  assert.doesNotMatch(angular, /(?:^|\s)min-w-\[8rem\](?:\s|$)/, 'the unconditional width floor cannot defeat the collision room');
  assert.match(css, /:where\(&\)\s*\{\s*--_arise-angular-submenu-room:\s*max\(0px,\s*var\(--radix-context-menu-content-available-width,\s*calc\(100vw - 8px\)\)\);/);
  assert.match(css, /:where\(&\)\s*\{\s*min-width:\s*min\(8rem,\s*var\(--_arise-angular-submenu-room\)\);/);
  assert.match(css, /:where\(&\)\s*\{\s*max-width:\s*var\(--_arise-angular-submenu-room\);/);
  for (const property of ['box-sizing: border-box;', 'white-space: normal;', 'overflow-wrap: anywhere;']) {
    assert.ok(css.includes(':where(&) {\n    ' + property), 'low priority native declaration: ' + property);
  }
  assert.match(css, /\.min-w-0\s*\{\s*min-width:\s*calc\(var\(--spacing\) \* 0\);/);
  assert.match(css, /\.max-w-56\s*\{\s*max-width:/);
  assert.match(css, /\.whitespace-nowrap\s*\{\s*white-space:\s*nowrap/);
  assert.doesNotMatch(await compileClasses(ordinary), /--_arise-angular-submenu-room/);
});

test('Angular submenu gives Radix a stock gutter and preserves explicit native collision props', () => {
  type NativeProps = ComponentPropsWithoutRef<typeof AngularSubContent>;
  // This forwardRef leaf has no hooks; inspect its actual React element before
  // Radix consumes collision options that do not appear in rendered HTML.
  const leaf = AngularSubContent as unknown as { render: (props: NativeProps, ref: null) => ReactElement<NativeProps> };
  const custom = { top: 2, right: 9, bottom: 3, left: 11 };
  const style = { maxWidth: 330, outlineOffset: 7 };
  for (const [props, expected] of [
    [{}, 4],
    [{ collisionPadding: undefined }, 4],
    [{ collisionPadding: 0 }, 0],
    [{ collisionPadding: custom }, custom],
  ] as const) {
    const node = leaf.render({ ...props, className: 'caller-sub-content', style, avoidCollisions: false, sideOffset: 9 }, null);
    assert.equal(node.type, Radix.SubContent);
    assert.equal(node.props.collisionPadding, expected);
    assert.strictEqual(node.props.style, style);
    assert.equal(node.props.avoidCollisions, false);
    assert.equal(node.props.sideOffset, 9);
    assert.match(node.props.className ?? '', /\bcaller-sub-content\b/);
  }
});
