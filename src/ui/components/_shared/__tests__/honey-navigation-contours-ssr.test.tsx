import './honey-dropdown-item-focus-ssr.test.tsx';
import '../../../../../packages/ui/tests/holo-navigation-trigger-ssr.test.tsx';
import assert from 'node:assert/strict';
import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import test from 'node:test';
import * as Honey from '../../honey-comb/navigation-menu';
import * as Quantum from '../../quantum-gate/navigation-menu';
import * as Angular from '../../angular-corner/navigation-menu';
import * as Pill from '../../pill/navigation-menu';

test('Honey non-replaced native trigger receives the frame while custom shapes do not', () => {
  const render = (style?: React.CSSProperties) => renderToStaticMarkup(
    <Honey.NavigationMenu>
      <Honey.NavigationMenuList>
        <Honey.NavigationMenuItem>
          <Honey.NavigationMenuTrigger style={style} data-probe="native">Open</Honey.NavigationMenuTrigger>
        </Honey.NavigationMenuItem>
      </Honey.NavigationMenuList>
    </Honey.NavigationMenu>
  );
  const normal = render();
  assert.match(normal, /<button\b/);
  assert.match(normal, /cyber-shape-frame/);
  assert.match(normal, /--cyber-focus-width:2px/);
  const custom = render({ clipPath: 'none' });
  assert.match(custom, /clip-path:none/);
  assert.doesNotMatch(custom, /cyber-shape-frame/);
});

test('asChild stays a single native interactive child and does not draw a pseudo perimeter', () => {
  for (const family of [Honey, Quantum]) {
    const markup = renderToStaticMarkup(
      <family.NavigationMenu>
        <family.NavigationMenuList>
          <family.NavigationMenuItem>
            <family.NavigationMenuTrigger asChild>
              <button data-probe="slot" type="button">Open</button>
            </family.NavigationMenuTrigger>
          </family.NavigationMenuItem>
        </family.NavigationMenuList>
      </family.NavigationMenu>
    );
    assert.equal((markup.match(/data-probe="slot"/g) ?? []).length, 1);
    assert.match(markup, /<button\b/);
    assert.doesNotMatch(markup, /cyber-shape-frame/);
    assert.doesNotMatch(markup, /<svg\b/);
  }
});

test('Honey content rendered without a viewport owns the panel frame', () => {
  const markup = renderToStaticMarkup(
    <Honey.NavigationMenu defaultValue="demo">
      <Honey.NavigationMenuList>
        <Honey.NavigationMenuItem value="demo">
          <Honey.NavigationMenuTrigger>Open</Honey.NavigationMenuTrigger>
          <Honey.NavigationMenuContent forceMount data-probe="content">Panel</Honey.NavigationMenuContent>
        </Honey.NavigationMenuItem>
      </Honey.NavigationMenuList>
    </Honey.NavigationMenu>
  );
  assert.match(markup, /data-probe="content"/);
  assert.match(markup, /--cyber-cut-tl:10px/);
  assert.match(markup, /--cyber-cut-br:10px/);
});

test('Angular and Pill root and trigger Slots keep one actual child', () => {
  for (const family of [Angular, Pill]) {
    const markup = renderToStaticMarkup(<family.NavigationMenu asChild>
      <nav data-probe="root"><family.NavigationMenuList><family.NavigationMenuItem>
        <family.NavigationMenuTrigger asChild><button data-probe="slot" type="button">Open</button></family.NavigationMenuTrigger>
      </family.NavigationMenuItem></family.NavigationMenuList></nav>
    </family.NavigationMenu>);
    assert.equal((markup.match(/data-probe="root"/g) ?? []).length, 1);
    assert.equal((markup.match(/data-probe="slot"/g) ?? []).length, 1);
    assert.doesNotMatch(markup, /<svg\b|cyber-shape-frame/);
  }
});
test('Angular joined viewport, Pill rounded viewport and explicit native overrides', () => {
  const render = (family: typeof Angular | typeof Pill, style?: React.CSSProperties) => renderToStaticMarkup(
    <family.NavigationMenu asChild><nav>
      <family.NavigationMenuViewport forceMount style={style} data-probe="viewport" />
    </nav></family.NavigationMenu>
  );
  const angular=render(Angular),pill=render(Pill);
  assert.match(angular,/data-probe="viewport"/);assert.match(angular,/cyber-shape-frame/);
  assert.match(pill,/data-probe="viewport"/);assert.match(pill,/rounded-2xl/);assert.doesNotMatch(pill,/cyber-shape-frame|clip-path:/);
  for(const family of [Angular,Pill]) {
    const native=render(family,{clipPath:'none',border:'3px solid red'});
    assert.match(native,/clip-path:none/);assert.match(native,/border:3px solid red/);assert.doesNotMatch(native,/cyber-shape-frame/);
  }
});
