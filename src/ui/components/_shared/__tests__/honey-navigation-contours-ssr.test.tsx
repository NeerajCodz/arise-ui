import assert from 'node:assert/strict';
import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import test from 'node:test';
import * as Honey from '../../honey-comb/navigation-menu';
import * as Quantum from '../../quantum-gate/navigation-menu';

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
