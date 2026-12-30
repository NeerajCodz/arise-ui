import assert from 'node:assert/strict';
import test from 'node:test';
import React from 'react';
import { renderToString } from 'react-dom/server';
import { Button } from '../../../src/ui/handlers/button';
import { createHandler } from '../../../src/ui/core/create-handler';
import { UniversalHandler as FactoryHandler } from '../../../src/ui/core/handler-factory';
import { UniversalHandler as LegacyHandler } from '../../../src/ui/core/universal-handler';
import { Typography } from '../../../src/ui/handlers/typography';

test('actual public lazy Button emits the finite-motion placeholder while unresolved', () => {
  const html = renderToString(<Button version="large">Real content</Button>);
  assert.match(html, /<div class="arise-handler-loading bg-muted\/20 rounded h-10 w-24"><\/div>/);
  assert.doesNotMatch(html, /<button|animate-pulse/);
});

test('actual factory and legacy pending fallbacks preserve their existing dimensions', () => {
  const small = renderToString(<FactoryHandler component="button" version="compact" size="sm" />);
  const large = renderToString(<FactoryHandler component="button" version="large" size="lg" />);
  assert.match(small, /class="arise-handler-loading bg-muted\/20 rounded" style="width:100%;height:2rem"/);
  assert.match(large, /class="arise-handler-loading bg-muted\/20 rounded" style="width:100%;height:3rem"/);
  const legacy = renderToString(<LegacyHandler component="button" version="default" />);
  assert.match(legacy, /class="arise-handler-loading bg-muted rounded" style="height:40px;width:100%" data-component="button"/);
  assert.doesNotMatch(small+large+legacy, /animate-pulse/);
});

test('real caller-provided loading and coordinated null fallbacks are untouched', () => {
  const WithLoading = createHandler({
    componentName: 'button', exportName: 'Button',
    loadingComponent: () => <span data-custom-loading>Caller loading</span>,
  });
  const custom = renderToString(<WithLoading version="border" />);
  assert.match(custom, /<span data-custom-loading="true">Caller loading<\/span>/);
  assert.doesNotMatch(custom, /class="[^"]*\barise-handler-loading\b/);

  const factory = renderToString(<FactoryHandler component="button" version="raised" skeleton={<span data-custom-skeleton>Caller skeleton</span>} />);
  assert.match(factory, /<span data-custom-skeleton="true">Caller skeleton<\/span>/);
  assert.doesNotMatch(factory, /class="[^"]*\barise-handler-loading\b/);

  const Context = React.createContext(false);
  const Coordinated = createHandler({
    componentName: 'button', exportName: 'Button', parentSuspenseContext: Context,
  });
  const coordinated = renderToString(<Context.Provider value={true}><React.Suspense fallback={null}><Coordinated version="padding" /></React.Suspense></Context.Provider>);
  assert.doesNotMatch(coordinated, /class="[^"]*\barise-handler-loading\b|<span[^>]*>Caller loading<\/span>/);
});

test('actual pending typography keeps readable static text', () => {
  const html = renderToString(<Typography.P version="large">Actual typography</Typography.P>);
  assert.equal(html, '<div class="rounded bg-muted/20 px-3 py-2 text-xs">Loading typography…</div>');
});
