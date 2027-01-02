import assert from 'node:assert/strict';
import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import test from 'node:test';
import { Avatar as AngularAvatar } from '../../angular-corner/avatar';
import { Avatar as HoneyAvatar, AvatarFallback as HoneyFallback } from '../../honey-comb/avatar';
import { Avatar as PillAvatar } from '../../pill/avatar';
import { AnalogClock } from '../../honey-comb/analog-clock';
import { DigitalClock } from '../../honey-comb/digital-clock';
// Keep real public Spinner loading/motion SSR in the existing contour SSR CI lane.
import '../../../../../packages/ui/tests/spinner-motion-ssr.test.tsx';
import '../../../../../packages/ui/tests/terminal-avatar-fallback-ssr.test.tsx';

test('native keyboard-key semantics survive all perimeter variants and explicit style opt-outs', async () => {
  for (const version of ['angular-corner', 'data-panel', 'energy-shield', 'holo-frame', 'quantum-gate', 'tactical-hud', 'pill']) {
    const { Kbd } = await import(`../../${version}/kbd.tsx`);
    const markup = renderToStaticMarkup(<Kbd data-testid={version}>Ctrl</Kbd>);
    assert.match(markup, /^<kbd\b/);
    assert.match(markup, />Ctrl<\/kbd>$/);
    assert.match(markup, version === 'pill' ? /rounded-full/ : /cyber-shape-frame/);
    const custom = renderToStaticMarkup(<Kbd style={{ borderWidth: 4 }}>Ctrl</Kbd>);
    assert.doesNotMatch(custom, /cyber-shape-frame/);
    assert.match(custom, /border-width:4px/);
  }
});

test('avatars paint on normal roots, preserve sizes and Slot image opt-out', () => {
  const angular = renderToStaticMarkup(<AngularAvatar size="xs" />);
  assert.match(angular, /cyber-shape-frame/);
  assert.match(angular, /\[--corner:4px\]/);
  const custom = renderToStaticMarkup(<AngularAvatar asChild><img alt="Portrait" /></AngularAvatar>);
  assert.match(custom, /<img\b/);
  assert.doesNotMatch(custom, /cyber-shape-frame/);
  assert.match(custom, /alt="Portrait"/);
  const circle = renderToStaticMarkup(<PillAvatar shape="circle" />);
  const square = renderToStaticMarkup(<PillAvatar shape="square" />);
  assert.match(circle, /rounded-full/);
  assert.match(square, /rounded-lg/);
  assert.doesNotMatch(square, /cyber-shape-frame/);
  const honey = renderToStaticMarkup(<HoneyAvatar><HoneyFallback>AB</HoneyFallback></HoneyAvatar>);
  assert.match(honey, /cyber-shape-frame cyber-shape-hex-flat/);
  assert.doesNotMatch(honey, /rounded-full/);
});

test('HoneyComb clock wrappers retain distinct contours and user-supplied native borders', () => {
  const value = new Date('2026-01-01T12:30:00Z');
  const analog = renderToStaticMarkup(<AnalogClock value={value} />);
  const digital = renderToStaticMarkup(<DigitalClock value={value} />);
  assert.match(analog, /cyber-shape-hex-pointed/);
  assert.match(digital, /--cyber-cut-tl:8px/);
  assert.doesNotMatch(renderToStaticMarkup(<AnalogClock value={value} style={{ borderWidth: 4 }} />), /cyber-shape-frame/);
  assert.doesNotMatch(renderToStaticMarkup(<DigitalClock value={value} style={{ clipPath: 'none' }} />), /cyber-shape-frame/);
});
