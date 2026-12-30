import assert from 'node:assert/strict';
import test from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { DigitalClock as DefaultClock } from '../../../src/ui/components/default/digital-clock';
import { DigitalClock as BorderClock } from '../../../src/ui/components/border/digital-clock';
import { DigitalClock as LargeClock } from '../../../src/ui/components/large/digital-clock';
import { DigitalClock as MatrixClock } from '../../../src/ui/components/matrix-grid/digital-clock';
import { DigitalClock as RaisedClock } from '../../../src/ui/components/raised/digital-clock';
import { DigitalClock as TerminalClock } from '../../../src/ui/components/terminal-window/digital-clock';

const pulse = /<span\b[^>]*data-arise-clock-separator="pulse"[^>]*>:<\/span>/g;
const staticSeparator = /<span\b[^>]*data-arise-clock-separator="static"[^>]*>:<\/span>/g;
const stripTags = (html: string) => html.replace(/<[^>]+>/g, '');

test('opt-in Default and Base separators animate only literal colons without changing localized time text', () => {
  for (const Clock of [DefaultClock, BorderClock]) {
    for (const format of ['12h', '24h'] as const) {
      for (const showSeconds of [false, true]) {
        const props = { format, showSeconds, timezone: 'Asia/Kolkata', showDate: false } as const;
        const html = renderToStaticMarkup(<Clock {...props} blinkingSeparator />);
        const time = html.match(/<time([^>]*)>(.*?)<\/time>/);
        assert.ok(time, 'native time element missing');
        const stamp = time[1].match(/dateTime="([^"]+)"/)?.[1];
        assert.ok(stamp && Number.isFinite(Date.parse(stamp)), 'real datetime missing');
        assert.match(time[1], /aria-live="polite"/);
        assert.match(time[1], /aria-atomic="true"/);
        assert.match(time[1], /data-clock-time="true"/);
        const expected = new Intl.DateTimeFormat(undefined, {
          hour: '2-digit', minute: '2-digit',
          ...(showSeconds ? { second: '2-digit' } : {}),
          hour12: format === '12h', timeZone: props.timezone,
        }).format(new Date(stamp));
        assert.equal(stripTags(time[2]), expected, 'exact Intl time including localized spacing/digits');
        assert.equal([...time[2].matchAll(pulse)].length, [...expected].filter(c => c === ':').length);
        assert.equal([...html.matchAll(/data-arise-clock-separator=/g)].length, [...expected].filter(c => c === ':').length);
        assert.doesNotMatch(html, /\banimate-pulse\b|data-clock-date/, 'no whole-time pulse or date change');
      }
    }
  }
});

test('Default clock remains plain text without opt-in, preserving the existing date and time semantics', () => {
  const html = renderToStaticMarkup(<DefaultClock className="caller-clock" />);
  assert.match(html, /caller-clock/);
  assert.match(html, /<time[^>]+>[^<]+<\/time>/);
  assert.match(html, /data-clock-date="true" aria-hidden="true"/);
  assert.doesNotMatch(html, /data-arise-clock-separator|animate-pulse|data-blinking/);
});

test('actual Large, Matrix Grid and Raised retain readable digit groups and only pulse their literal separators', () => {
  for (const Clock of [LargeClock, MatrixClock, RaisedClock]) {
    for (const showSeconds of [true, false]) {
      const html = renderToStaticMarkup(<Clock showSeconds={showSeconds} className="caller-clock" />);
      assert.match(html, /caller-clock/);
      assert.match(stripTags(html), showSeconds ? /^\d{2}:\d{2}:\d{2}$/ : /^\d{2}:\d{2}$/);
      assert.equal([...html.matchAll(pulse)].length, showSeconds ? 2 : 1);
      assert.equal([...html.matchAll(/data-arise-clock-separator=/g)].length, showSeconds ? 2 : 1);
      assert.doesNotMatch(html, /\banimate-pulse\b/);
      assert.equal([...html.matchAll(/<span\b[^>]*>(\d{2})<\/span>/g)].length, showSeconds ? 3 : 2);
    }
  }
});

test('Terminal effects opt-out keeps the supplied snapshot and both colons static', () => {
  const stamp = new Date(2026, 11, 30, 12, 34, 56);
  for (const effects of ['on', 'off'] as const) {
    const html = renderToStaticMarkup(<TerminalClock time={stamp} effects={effects} />);
    assert.equal(stripTags(html), '12:34:56');
    assert.equal([...html.matchAll(pulse)].length, effects === 'on' ? 2 : 0);
    assert.equal([...html.matchAll(staticSeparator)].length, effects === 'off' ? 2 : 0);
    assert.equal([...html.matchAll(/data-arise-clock-separator=/g)].length, 2);
    assert.doesNotMatch(html, /\banimate-pulse\b/);
  }
});
