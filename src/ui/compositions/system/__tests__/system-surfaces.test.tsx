import test from 'node:test';
import assert from 'node:assert/strict';
import { renderToStaticMarkup } from 'react-dom/server';
import { SystemNotification, SystemPanel } from '../system-surfaces';
import { getClipPath } from '../../../utils/clip-paths';

test('SystemPanel is a named section with unclipped content and optional slots', () => {
  const markup = renderToStaticMarkup(
    <SystemPanel title="Diagnostics" description="Current state" eyebrow="Monitor" status="Ready" footer={<button>Refresh</button>} effects="off">
      <input aria-label="Filter diagnostics" />
    </SystemPanel>
  );
  const labelledBy = markup.match(/<section[^>]*aria-labelledby="([^"]+)"/)?.[1];
  assert.ok(labelledBy);
  assert.ok(markup.includes('id="' + labelledBy + '"'));
  assert.match(markup, /Diagnostics/);
  assert.match(markup, /Current state/);
  assert.match(markup, /Monitor/);
  assert.match(markup, /Ready/);
  assert.match(markup, /<button>Refresh<\/button>/);
  assert.match(markup, /<input[^>]*aria-label="Filter diagnostics"/);
  assert.match(markup, /data-effects="off"/);
  assert.ok(markup.includes(getClipPath('angular-corner', 'card')));
  assert.match(markup, /aria-hidden="true"[^>]*class="arise-system-frame"|class="arise-system-frame"[^>]*aria-hidden="true"/);
});

test('SystemNotification uses a polite atomic status by default, and keeps dismissal outside it', () => {
  const markup = renderToStaticMarkup(
    <SystemNotification title="Update complete" tone="success" onDismiss={() => {}}>
      Settings saved.
    </SystemNotification>
  );
  assert.match(markup, /data-tone="success"/);
  assert.match(markup, /role="status"/);
  assert.match(markup, /aria-atomic="true"/);
  assert.match(markup, /<div[^>]*role="status"[^>]*>.*Settings saved\.<\/div><\/div><\/div><button[^>]*aria-label="Dismiss notification"/);
  assert.doesNotMatch(markup, /role="alert"/);
  assert.match(markup, /<button[^>]*type="button"/);
});

test('SystemNotification can request assertive or no live announcement explicitly', () => {
  const urgent = renderToStaticMarkup(<SystemNotification tone="destructive" title="Unable to save">Try again.</SystemNotification>);
  assert.match(urgent, /role="alert"/);
  assert.match(urgent, /aria-atomic="true"/);
  assert.doesNotMatch(urgent, /aria-label="Dismiss notification"/);

  const silent = renderToStaticMarkup(<SystemNotification tone="warning" announce="off" title="Sample notification">Preview only.</SystemNotification>);
  assert.match(silent, /role="group"/);
  assert.doesNotMatch(silent, /role="alert"|role="status"|aria-atomic="true"/);
});

test('repeated panel and notification instances receive independent accessible labels', () => {
  const markup = renderToStaticMarkup(<>
    <SystemPanel title="One">First</SystemPanel>
    <SystemPanel title="Two">Second</SystemPanel>
    <SystemNotification announce="off" title="Three">Third</SystemNotification>
  </>);
  const ids = [...markup.matchAll(/aria-labelledby="([^"]+)"/g)].map(([,id]) => id);
  assert.equal(ids.length, 3);
  assert.equal(new Set(ids).size, 3);
  for (const id of ids) assert.ok(markup.includes('id="' + id + '"'));
});

test('SystemPanel description supports a block without invalid paragraph nesting', () => {
  const markup = renderToStaticMarkup(
    <SystemPanel title="Diagnostics" description={<div><p>Current state</p><ul><li>Ready</li></ul></div>} />
  );
  const descriptionId = markup.match(/<section[^>]*aria-describedby="([^"]+)"/)?.[1];
  assert.ok(descriptionId);
  assert.ok(markup.includes('<div id="' + descriptionId + '"'));
  assert.match(markup, /<div><p>Current state<\/p><ul><li>Ready<\/li><\/ul><\/div>/);
  assert.doesNotMatch(markup, /<p[^>]*><div>/);
});
