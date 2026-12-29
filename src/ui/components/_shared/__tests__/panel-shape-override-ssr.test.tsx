import assert from 'node:assert/strict';
import * as React from 'react';
import { renderToPipeableStream, renderToStaticMarkup } from 'react-dom/server';
import test from 'node:test';
import { Card as AngularCard } from '../../angular-corner/card';
import { Card as QuantumCard } from '../../quantum-gate/card';
import { Card as HoneyCard } from '../../honey-comb/card';
import { Badge as AngularBadge } from '../../angular-corner/badge';
import { Badge as QuantumBadge } from '../../quantum-gate/badge';
import { Badge as HoneyBadge, badgeVariants } from '../../honey-comb/badge';
import { Alert as AngularAlert } from '../../angular-corner/alert';
import { Alert as HoneyAlert } from '../../honey-comb/alert';
import { Item, ItemBadge, ItemAction } from '../../angular-corner/item';
import { Card as PublicCard } from '@arise-ui/ui';
import { renderPipeableToString } from '../../../core/__tests__/render-pipeable.ts';

const frame = /cyber-shape-frame-after/;
const native = /border-width:var\(--cyber-border-width,0px\)/;

test('slot-capable Angular and Quantum cards keep caller Slot image and native border', () => {
  for (const Card of [AngularCard, QuantumCard]) {
    const normal = renderToStaticMarkup(<Card>Panel</Card>);
    assert.match(normal, frame);
    const replaced = renderToStaticMarkup(<Card asChild><img alt="Panel artwork" /></Card>);
    assert.match(replaced, /<img\b/);
    assert.match(replaced, /alt="Panel artwork"/);
    assert.doesNotMatch(replaced, frame);
    assert.match(replaced, native);
    const flat = renderToStaticMarkup(<Card type="flat">Flat</Card>);
    assert.doesNotMatch(flat, frame);
    assert.doesNotMatch(flat, native);
  }
});

test('native custom clip and border styles reach every affected carrier', () => {
  const components: Array<React.ComponentType<any>> = [
    AngularCard, QuantumCard, HoneyCard, AngularBadge, QuantumBadge, HoneyBadge,
    AngularAlert, HoneyAlert, Item, ItemAction, ItemBadge,
  ];
  for (const Component of components) {
    const normal = renderToStaticMarkup(<Component>Surface</Component>);
    assert.match(normal, frame);
    const custom = renderToStaticMarkup(<Component style={{ clipPath: 'none', borderWidth: 4 }}>Surface</Component>);
    assert.doesNotMatch(custom, frame);
    assert.match(custom, native);
    assert.match(custom, /clip-path:none/);
    assert.match(custom, /border-width:4px/);
  }
  assert.match(badgeVariants({ variant: 'outline' }), frame);
});

test('public Card dispatch keeps explicit clip and border style opt-outs', { timeout: 30_000 }, async () => {
  for (const version of ['angular-corner','quantum-gate','honey-comb'] as const) {
    const normal = await renderPipeableToString(<PublicCard version={version}>Panel</PublicCard>, renderToPipeableStream);
    assert.match(normal, frame);
    const custom = await renderPipeableToString(
      <PublicCard version={version} style={{ clipPath: 'none', borderWidth: 4 }}>Panel</PublicCard>,
      renderToPipeableStream,
    );
    assert.doesNotMatch(custom, frame);
    assert.match(custom, native);
    assert.match(custom, /clip-path:none/);
    assert.match(custom, /border-width:4px/);
    assert.doesNotMatch(custom, /Failed to load card/);
  }
});
