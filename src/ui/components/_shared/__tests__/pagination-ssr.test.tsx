import '../../../../../packages/ui/tests/archive-index-lab-ssr.test.tsx';
import './angular-pagination-ssr.test.tsx';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as React from 'react';
import { renderToPipeableStream, renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { Pagination } from '@arise-ui/ui';
import { VERSIONS } from '../../../types/common';
import { renderPipeableToString } from '../../../core/__tests__/render-pipeable.ts';

const versions = ['angular-corner', 'compact', 'data-panel', 'energy-shield', 'holo-frame', 'pill', 'quantum-gate', 'tech-panel'] as const;

function inRouter(children: React.ReactNode) {
  return <MemoryRouter basename="/docs" initialEntries={['/docs/pages/1?page=1']}>{children}</MemoryRouter>;
}

function assertNoUiAliases(markup: string) {
  assert.doesNotMatch(markup, /\s(?:uiType|visualType)=/i, 'UI selection alias escaped to native markup');
}

function assertAnchors(markup: string, prefix: string) {
  assertNoUiAliases(markup);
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
  return renderPipeableToString(node, renderToPipeableStream, 15_000, 'public Pagination SSR timed out');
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


for (const version of VERSIONS) {
  test(`${version} preserves direct Pagination DOM markup and active visual states while removing UI aliases`, async () => {
    const family = await import(`../../${version}/pagination.tsx`);
    const { Pagination: Root, PaginationContent, PaginationItem, PaginationLink, PaginationPrevious,
      PaginationNext, PaginationEllipsis } = family;
    function example(aliases = {}) {
      return <Root {...aliases} data-part="root">
        <PaginationContent {...aliases} data-part="content">
          <PaginationItem {...aliases} data-part="item">
            <PaginationPrevious {...aliases} href="/previous" data-part="previous" />
            <PaginationLink {...aliases} href="/page" isActive data-part="active">Page</PaginationLink>
            <PaginationLink {...aliases} href="/inactive" data-part="inactive">Inactive</PaginationLink>
            <PaginationNext {...aliases} href="/next" data-part="next" />
            <PaginationEllipsis {...aliases} data-part="ellipsis" />
          </PaginationItem>
        </PaginationContent>
      </Root>;
    }
    const aliases = { uiType: 'outline', visualType: 'ghost' };
    for (const router of versions.includes(version as typeof versions[number]) ? [false, true] : [false]) {
      const plain = renderToStaticMarkup(router ? inRouter(example()) : example());
      const withAliases = renderToStaticMarkup(router ? inRouter(example(aliases)) : example(aliases));
      assertNoUiAliases(withAliases);
      // The UI-only aliases are not part of the native family visual contract.
      // Existing generated classes, inline style, aria/data attributes, href
      // and all other markup for active/inactive controls must stay identical.
      assert.equal(withAliases, plain);
      for (const part of ['root', 'content', 'item', 'previous', 'active', 'inactive', 'next', 'ellipsis']) {
        assert.ok(plain.includes(`data-part="${part}"`), `${version}: missing ${part}`);
      }
      assert.match(plain, /aria-current="page"/);
      assert.match(plain, /aria-label="Go to previous page"/);
    }
  });
}

test('all public lazy Pagination families keep UI-only aliases out of native SSR', { timeout: 30000 }, async () => {
  const markup = await renderPublic(<>{VERSIONS.map(version => (
    <Pagination key={version} version={version} data-family={version}>
      <Pagination.Content data-part="content">
        <Pagination.Item data-part="item">
          <Pagination.Previous href="/previous" />
          <Pagination.Link href="/page" isActive>Page</Pagination.Link>
          <Pagination.Next href="/next" />
          <Pagination.Ellipsis />
        </Pagination.Item>
      </Pagination.Content>
    </Pagination>
  ))}</>);
  assertNoUiAliases(markup);
  assert.doesNotMatch(markup, /Failed to load pagination/);
  assert.equal((markup.match(/data-part="content"/g) ?? []).length, VERSIONS.length);
  assert.equal((markup.match(/aria-current="page"/g) ?? []).length, VERSIONS.length);
  for (const version of VERSIONS) assert.ok(markup.includes(`data-family="${version}"`));
});
