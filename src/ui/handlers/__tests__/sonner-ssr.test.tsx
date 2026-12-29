import assert from 'node:assert/strict';
import test from 'node:test';
import { renderToPipeableStream } from 'react-dom/server';
import { Sonner, SONNER_SOURCE_VERSIONS } from '@arise-ui/ui';
import { renderPipeableToString } from '../../core/__tests__/render-pipeable.ts';

// Idle Toaster SSR only: a notification section exists, not a client toast,
// listener-count, or visual-style verification.
test('public Sonner lazy SSR resolves each canonical family to one notification region', async () => {
  const markup = await renderPipeableToString(
    <div>{SONNER_SOURCE_VERSIONS.map(version =>
      <div key={version} data-case={version}><Sonner version={version} /></div>
    )}</div>,
    renderToPipeableStream,
    15_000,
    'public Sonner SSR timed out',
  );
  assert.doesNotMatch(markup, /Failed to load sonner/);
  for (const version of SONNER_SOURCE_VERSIONS) {
    const caseStart = markup.indexOf(`data-case="${version}"`);
    assert.ok(caseStart >= 0, version);
    const nextCase = markup.indexOf('data-case="', caseStart + 1);
    const part = markup.slice(caseStart, nextCase === -1 ? undefined : nextCase);
    assert.equal([...part.matchAll(/<section\b[^>]*aria-live="polite"[^>]*>/g)].length, 1, version);
  }
});
