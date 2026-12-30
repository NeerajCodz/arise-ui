import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as React from 'react';
import { renderToPipeableStream, renderToStaticMarkup } from 'react-dom/server';
import test from 'node:test';
import { Card as AngularCard } from '../../angular-corner/card';
import { Card as QuantumCard } from '../../quantum-gate/card';
import { Card as HoneyCard } from '../../honey-comb/card';
import { Card as CircuitBoardCard } from '../../circuit-board/card';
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

test('Honey card actual public default/solid/outline types differ and style still wins', { timeout: 30_000 }, async () => {
  const rows=[['default',/bg-\[color-mix\(in_srgb,var\(--hc-bg\)_15%,#030608\)\]/],['solid',/bg-\[color-mix\(in_srgb,var\(--hc-accent\)_20%,#030608\)\]/],['outline',/bg-transparent/]] as const;
  for(const [type,paint] of rows) {
    const direct=renderToStaticMarkup(<HoneyCard type={type}>Panel</HoneyCard>);
    const publicMarkup=await renderPipeableToString(<PublicCard version="honey-comb" type={type}>Panel</PublicCard>,renderToPipeableStream);
    for(const html of [direct,publicMarkup]) {
      assert.match(html,new RegExp(`data-type="${type}"`));
      assert.match(html,paint);
      assert.match(html,frame);
      assert.doesNotMatch(html,/Failed to load card/);
      if(type==='outline') assert.doesNotMatch(html,/background-image:/);
      else assert.match(html,/background-image:/);
    }
  }
  const custom=renderToStaticMarkup(<HoneyCard type="outline" style={{clipPath:'none',borderWidth:4,backgroundImage:'none'}}>Panel</HoneyCard>);
  assert.doesNotMatch(custom,frame);
  assert.match(custom,native);
  assert.match(custom,/clip-path:none/);
  assert.match(custom,/border-width:4px/);
  assert.match(custom,/background-image:none/);
});
test('Honey alerts and badges retain native roles and recognized semantic paint',()=>{
  for(const [tone,color] of [['info','accent'],['success','success'],['warning','warning']] as const) {
    const html=renderToStaticMarkup(<HoneyAlert variant={tone}>Notice</HoneyAlert>);
    assert.match(html,/role="alert"/);
    assert.ok(html.includes(`--color-${color}`));
    assert.match(html,frame);
  }
  const danger=renderToStaticMarkup(<HoneyAlert variant="destructive">Notice</HoneyAlert>);
  assert.match(danger,/--color-destructive\)_55%,white/);
  assert.match(renderToStaticMarkup(<HoneyBadge variant="default">Badge</HoneyBadge>),/--hc-accent\)_40%,var\(--hc-accent-bright\)/);
  assert.match(renderToStaticMarkup(<HoneyBadge variant="destructive">Badge</HoneyBadge>),/text-black/);
});

const traces = /\barise-circuit-card-traces\b/;
const contents = <button type="button">Inspect traces</button>;

test('Circuit Board accent paint keeps a continuous native frame and the original child', () => {
  for (const type of ['default', 'outline', 'elevated'] as const) {
    const html = renderToStaticMarkup(<CircuitBoardCard type={type}>{contents}</CircuitBoardCard>);
    assert.match(html, traces);
    assert.match(html, /\bborder(?:-2)?\b/);
    assert.match(html, new RegExp(`data-type="${type}"`));
    assert.ok(html.endsWith('<button type="button">Inspect traces</button></div>'), html);
  }
});

test('Circuit Board effect-off, plain variants and caller Slot hosts stay undecorated', () => {
  for (const type of ['flat', 'ghost', 'inverse', 'solid', 'unstyled'] as const) {
    assert.doesNotMatch(renderToStaticMarkup(<CircuitBoardCard type={type}>{contents}</CircuitBoardCard>), traces);
  }
  const off = renderToStaticMarkup(<CircuitBoardCard effects="off" type="outline">{contents}</CircuitBoardCard>);
  assert.doesNotMatch(off, traces);
  assert.doesNotMatch(off, /\beffects=/);
  assert.match(off, /\bborder-2\b/);
  const slot = renderToStaticMarkup(
    <CircuitBoardCard asChild className="custom-shell" style={{ backgroundImage: 'none' }}>
      <section aria-label="Caller shell">{contents}</section>
    </CircuitBoardCard>,
  );
  assert.match(slot, /^<section\b/);
  assert.match(slot, /aria-label="Caller shell"/);
  assert.match(slot, /\bcustom-shell\b/);
  assert.match(slot, /style="background-image:none"/);
  assert.doesNotMatch(slot, traces);
});

test('public Card dispatch renders PCB paint and honors the effects switch', { timeout: 30_000 }, async () => {
  for (const effects of ['on', 'off'] as const) {
    const html = await renderPipeableToString(
      <PublicCard version="circuit-board" type="default" effects={effects}>{contents}</PublicCard>,
      renderToPipeableStream,
    );
    assert.match(html, /<button type="button">Inspect traces<\/button>/);
    assert.doesNotMatch(html, /Failed to load card|\beffects=/);
    if (effects === 'on') assert.match(html, traces);
    else assert.doesNotMatch(html, traces);
  }
});

test('PCB trace style uses local background paint and removes only decoration in forced colors', () => {
  const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8');
  const css = read('../../circuit-board/card-frame.css');
  const normal = css.match(/\.arise-circuit-card-traces\s*\{([^{}]+)\}/)?.[1];
  assert.ok(normal);
  assert.match(normal, /var\(--cb-node\)/);
  assert.match(normal, /var\(--cb-trace-lit\)/);
  assert.match(normal, /background-image:/);
  assert.match(normal, /background-repeat:\s*no-repeat/);
  assert.ok([...normal.matchAll(/^\s*([\w-]+):/gm)].every(([, name]) =>
    name.startsWith('--arise-circuit-') || name.startsWith('background-')),
  'theme paint must not change geometry, focus, clipping or hit-testing');
  assert.match(css, /@media\s*\(forced-colors:\s*active\)[\s\S]*?\.arise-circuit-card-traces\s*\{\s*background-image:\s*none;\s*\}/);
  assert.doesNotMatch(css, /forced-color-adjust/);
  assert.match(read('../../../../index.css'), /@import "\.\/ui\/components\/circuit-board\/card-frame\.css";/);
  assert.match(read('../../../../../packages/ui/src/sdk-entry.ts'), /src\/index\.css/);
});
