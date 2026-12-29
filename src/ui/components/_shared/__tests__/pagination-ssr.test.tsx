import assert from 'node:assert/strict';
import { PassThrough } from 'node:stream';
import { test } from 'node:test';
import * as React from 'react';
import { renderToPipeableStream, renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { Pagination } from '@arise-ui/ui';

const versions = ['angular-corner', 'compact', 'data-panel', 'energy-shield', 'holo-frame', 'pill', 'quantum-gate', 'tech-panel'] as const;

function inRouter(children: React.ReactNode) {
  return <MemoryRouter basename="/docs" initialEntries={['/docs/pages/1?page=1']}>{children}</MemoryRouter>;
}

function assertAnchors(markup: string, prefix: string) {
  assert.ok(markup.includes(`href="${prefix}/pages/1"`), markup);
  assert.ok(markup.includes(`href="${prefix}/pages/2"`), markup);
  assert.ok(markup.includes(`href="${prefix}/pages/3"`), markup);
  assert.match(markup, /aria-current="page"/);
  assert.match(markup, /aria-label="Go to previous page"/);
  assert.match(markup, /aria-label="Go to next page"/);
  assert.match(markup, /data-testid="current-page"/);
  assert.doesNotMatch(markup, /\s(?:ref=|to="\[object Object\]")/);
}

for (const version of versions) {
  test(`${version} pagination family renders anchors with and without a real Router`, async () => {
    const family = await import(`../../${version}/pagination.tsx`);
    const { PaginationPrevious, PaginationLink, PaginationNext } = family;
    const ref = React.createRef<HTMLAnchorElement>();
    const example = (
      <>
        <PaginationPrevious href="/pages/1" />
        <PaginationLink href="/pages/2" ref={ref} data-testid="current-page" aria-label="Page 2" isActive>2</PaginationLink>
        <PaginationNext href="/pages/3" />
        <PaginationLink href="https://example.test/page" target="_blank" rel="noopener">External</PaginationLink>
        <PaginationLink href="//example.test/page">Protocol relative</PaginationLink>
        <PaginationLink href="mailto:team@example.test">Mail</PaginationLink>
        <PaginationLink href="#page2">Fragment</PaginationLink>
      </>
    );
    for (const router of [false, true]) {
      const markup = renderToStaticMarkup(router ? inRouter(example) : example);
      assertAnchors(markup, router ? '/docs' : '');
      for (const href of ['https://example.test/page', '//example.test/page', 'mailto:team@example.test', '#page2']) {
        assert.ok(markup.includes(`href="${href}"`), markup);
      }
      assert.match(markup, /target="_blank"/);
      assert.match(markup, /rel="noopener"/);
      // React Router's discovery attribute proves the local anchor used its Link, not a fabricated basename.
      assert.equal(markup.includes('data-discover="true"'), router);
    }

    const direct = (
      <PaginationLink to={{ search: '?page=2', hash: '#results' }} href="/ignored" replace state={{ page: 2 }} relative="path">
        Direct legacy destination
      </PaginationLink>
    );
    const plain = renderToStaticMarkup(direct);
    assert.ok(plain.includes('href="?page=2#results"'), plain);
    assert.doesNotMatch(plain, /\s(?:relative|replace|state|to)=/);
    const routed = renderToStaticMarkup(inRouter(direct));
    assert.ok(routed.includes('href="/docs/pages/1?page=2#results"'), routed);
  });
}

// The public compound handler uses lazy dynamic family modules; wait for real SSR
// rather than accepting renderToString's Suspense loading placeholder.
function renderPublic(node: React.ReactNode): Promise<string> {
  return new Promise((resolve, reject) => {
    const output = new PassThrough();
    output.setEncoding('utf8');
    let markup = '';
    let timeout: ReturnType<typeof setTimeout>;
    const stream = renderToPipeableStream(node, {
      onAllReady() { stream.pipe(output); },
      onError(error) { clearTimeout(timeout); reject(error); },
      onShellError(error) { clearTimeout(timeout); reject(error); },
    });
    timeout = setTimeout(() => { stream.abort(); reject(new Error('public Pagination SSR timed out')); }, 15000);
    output.on('data', chunk => { markup += chunk; });
    output.on('end', () => { clearTimeout(timeout); resolve(markup); });
    output.on('error', error => { clearTimeout(timeout); reject(error); });
  });
}

test('public SDK Pagination compound consumer works in both contexts', { timeout: 30000 }, async () => {
  const example = (
    <Pagination version="angular-corner">
      <Pagination.Content>
        <Pagination.Item><Pagination.Previous href="/pages/1" /></Pagination.Item>
        <Pagination.Item><Pagination.Link href="/pages/2" isActive data-testid="current-page">2</Pagination.Link></Pagination.Item>
        <Pagination.Item><Pagination.Next href="/pages/3" /></Pagination.Item>
        <Pagination.Item><Pagination.Link href="#page2">Fragment</Pagination.Link></Pagination.Item>
        <Pagination.Item><Pagination.Link href="https://example.test/page">External</Pagination.Link></Pagination.Item>
      </Pagination.Content>
    </Pagination>
  );
  for (const router of [false, true]) {
    const markup = await renderPublic(router ? inRouter(example) : example);
    assertAnchors(markup, router ? '/docs' : '');
    assert.match(markup, /aria-label="pagination"/);
    assert.match(markup, /href="#page2"/);
    assert.match(markup, /href="https:\/\/example.test\/page"/);
    assert.doesNotMatch(markup, /Failed to load pagination/);
  }
});
