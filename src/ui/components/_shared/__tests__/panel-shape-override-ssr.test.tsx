import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as React from 'react';
import { renderToPipeableStream, renderToStaticMarkup } from 'react-dom/server';
import test from 'node:test';
import { Card as AngularCard } from '../../angular-corner/card';
import { Card as QuantumCard } from '../../quantum-gate/card';
import { Card as HoneyCard } from '../../honey-comb/card';
import '../../tactical-hud/__tests__/card-brackets.test.tsx';
import '../../tactical-hud/__tests__/card-inverse-ink.test.tsx';
import { Card as CircuitBoardCard } from '../../circuit-board/card';
import '../../holo-frame/__tests__/card-frame.test.tsx';
import { Badge as AngularBadge } from '../../angular-corner/badge';
import '../../data-panel/__tests__/header-tab.test.tsx';
import { Badge as QuantumBadge } from '../../quantum-gate/badge';
import '../../compact/__tests__/card-solid-ink.test.tsx';
import '../../ghost/__tests__/card-focus.test.tsx';
import { Badge as HoneyBadge, badgeVariants } from '../../honey-comb/badge';
import { Alert as AngularAlert } from '../../angular-corner/alert';
import '../../glass-morphism/__tests__/card-default.test.tsx';
import '../../tech-panel/__tests__/card-lights.test.tsx';
import '../../tech-panel/__tests__/power-light-motion.test';
import { Alert as HoneyAlert } from '../../honey-comb/alert';
import '../../terminal-window/__tests__/card-type.test.tsx';
import { Item, ItemBadge, ItemAction } from '../../angular-corner/item';
import { Card as PublicCard, VersionProvider } from '@arise-ui/ui';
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

test('ordinary Circuit Board hosts retain caller inline and utility backgrounds, effects on and off', () => {
  const callerUtility = 'bg-[linear-gradient(45deg,transparent_25%,rgba(0,255,85,0.05)_50%,transparent_75%)]';
  const callerImage = 'linear-gradient(55deg, red, blue)';
  for (const effects of ['on', 'off'] as const) {
    const html = renderToStaticMarkup(
      <CircuitBoardCard effects={effects} className={callerUtility} style={{ backgroundImage: callerImage }}>
        {contents}
      </CircuitBoardCard>,
    );
    assert.ok(html.includes(callerUtility), html);
    assert.ok(html.includes(`style="background-image:${callerImage}"`), html);
    assert.doesNotMatch(html, /background-(?:size|position|repeat):/);
    assert.ok(html.endsWith('<button type="button">Inspect traces</button></div>'), html);
    if (effects === 'on') assert.match(html, traces);
    else assert.doesNotMatch(html, traces);
  }
});

test('PCB trace background longhands belong exclusively to pointerless decorative paint', () => {
  const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8');
  const css = read('../../circuit-board/card-frame.css');
  const host = css.match(/\.arise-circuit-card-traces\s*\{([^{}]+)\}/)?.[1];
  assert.ok(host);
  assert.doesNotMatch(host, /\bbackground(?:-[\w-]+)?:/, 'caller host must own all background longhands');
  assert.match(host, /isolation:\s*isolate/);
  const paint = css.match(/\.arise-circuit-card-traces::before\s*\{([^{}]+)\}/)?.[1];
  assert.ok(paint);
  assert.match(paint, /var\(--cb-node\)/);
  assert.match(paint, /var\(--cb-trace-lit\)/);
  assert.match(paint, /background-image:/);
  assert.match(paint, /background-repeat:\s*no-repeat/);
  assert.match(paint, /position:\s*absolute/);
  assert.match(paint, /pointer-events:\s*none/);
  assert.match(paint, /z-index:\s*-1/);
  assert.match(css, /@media\s*\(forced-colors:\s*active\)[\s\S]*?\.arise-circuit-card-traces::before\s*\{\s*display:\s*none;\s*background-image:\s*none;\s*\}/);
  assert.doesNotMatch(css, /forced-color-adjust/);
  assert.match(read('../../../../index.css'), /@import "\.\/ui\/components\/circuit-board\/card-frame\.css";/);
  assert.match(read('../../../../../packages/ui/src/sdk-entry.ts'), /src\/index\.css/);
});

// Every advertised family must actually replace its root with the caller host.
test('public Card asChild keeps one caller section in all 15 native Slot families', { timeout: 30_000 }, async () => {
  const families = [
    'angular-corner', 'border', 'circuit-board', 'compact', 'data-panel',
    'default', 'energy-shield', 'holo-frame', 'large', 'pill', 'quantum-gate',
    'raised', 'tactical-hud', 'tech-panel', 'terminal-window',
  ] as const;
  for (const version of families) {
    const html = await renderPipeableToString(
      <PublicCard version={version} asChild data-card-slot-root="yes" className="card-slot-root">
        <section aria-label={version} data-card-slot-child="yes" className="card-slot-child"><span>Caller content</span></section>
      </PublicCard>, renderToPipeableStream,
    );
    assert.match(html, /^<!--\$--><section\b/, version);
    assert.match(html, /data-card-slot-root="yes"/, version);
    assert.match(html, /data-card-slot-child="yes"/, version);
    assert.ok(html.includes(`aria-label="${version}"`), version);
    assert.match(html, /\bcard-slot-root\b/, version);
    assert.match(html, /\bcard-slot-child\b/, version);
    assert.match(html, /<span>Caller content<\/span><\/section><!--\/\$-->$/, version);
    assert.doesNotMatch(html, /Failed to load card/, version);
  }
});

test('omitted public Card version is native default even under a non-Slot Matrix provider', { timeout: 30_000 }, async () => {
  const html = await renderPipeableToString(
    <VersionProvider defaultVersion="matrix-grid">
      <PublicCard asChild data-card-slot-root="yes">
        <section data-card-slot-child="yes"><span>Default caller content</span></section>
      </PublicCard>
    </VersionProvider>, renderToPipeableStream,
  );
  assert.match(html, /^<!--\$--><section\b/);
  assert.match(html, /data-card-slot-root="yes"/);
  assert.match(html, /data-card-slot-child="yes"/);
  assert.match(html, /version="default"/);
  assert.match(html, /\brounded-lg\b/);
  assert.match(html, /<span>Default caller content<\/span><\/section><!--\/\$-->$/);
  assert.doesNotMatch(html, /Failed to load card/);
});
