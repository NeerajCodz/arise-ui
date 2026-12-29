import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const navigation = await import('../pagination-navigation.ts').catch(error => {
  if (error.code === 'ERR_MODULE_NOT_FOUND' && error.url?.endsWith('/pagination-navigation.ts')) return undefined;
  throw error;
});

test('public href becomes a React Router destination only when a router exists', () => {
  assert.ok(navigation, 'missing pure pagination navigation contract');
  const { resolvePaginationTarget } = navigation;
  assert.deepEqual(resolvePaginationTarget(true, '/pages/2'), { kind: 'router', to: '/pages/2' });
  assert.deepEqual(resolvePaginationTarget(false, '/pages/2'), { kind: 'anchor', href: '/pages/2' });
  for (const href of ['?page=2', '../page']) {
    assert.deepEqual(resolvePaginationTarget(true, href), { kind: 'router', to: href });
    assert.deepEqual(resolvePaginationTarget(false, href), { kind: 'anchor', href });
  }
  for (const context of [false, true]) {
    assert.deepEqual(resolvePaginationTarget(context), { kind: 'anchor', href: undefined });
    assert.deepEqual(resolvePaginationTarget(context, null, null), { kind: 'anchor', href: undefined });
  }
  assert.deepEqual(resolvePaginationTarget(true, '/pages/2', null), { kind: 'router', to: '/pages/2' });
  for (const href of ['#page2', '', 'https://example.test/page', '//example.test/page', 'mailto:team@example.test', 'tel:+15550101', ' https://example.test/page', 'ht\ntps://example.test/page', '  #page2', '\\example.test\\page']) {
    for (const context of [false, true]) assert.deepEqual(resolvePaginationTarget(context, href), { kind: 'anchor', href });
  }
});

test('explicit direct-family to retains priority and route object identity in Router', () => {
  assert.ok(navigation, 'missing pure pagination navigation contract');
  const { resolvePaginationTarget } = navigation;
  const to = { pathname: '../page', search: '?page=2', hash: '#target' };
  const target = resolvePaginationTarget(true, '/ignored', to);
  assert.equal(target.kind, 'router');
  assert.equal(target.to, to);
  assert.deepEqual(resolvePaginationTarget(false, '/ignored', to), { kind: 'anchor', href: '../page?page=2#target' });
  assert.deepEqual(resolvePaginationTarget(false, '/ignored', '/chosen'), { kind: 'anchor', href: '/chosen' });
  // A direct to remains the original Router Link contract, including absolute URLs.
  assert.deepEqual(resolvePaginationTarget(true, undefined, 'https://example.test/page'), { kind: 'router', to: 'https://example.test/page' });
});

test('a routerless partial To object stays relative to the actual document', () => {
  assert.ok(navigation, 'missing pure pagination navigation contract');
  const { resolvePaginationTarget } = navigation;
  for (const [to, href] of [
    [{ search: 'page=2' }, '?page=2'],
    [{ hash: 'section' }, '#section'],
    [{ pathname: '/page', search: '?', hash: '#' }, '/page'],
    [{ pathname: './page', search: '?page=2', hash: 'section' }, './page?page=2#section'],
    [{}, ''],
  ]) assert.deepEqual(resolvePaginationTarget(false, undefined, to), { kind: 'anchor', href });
});

test('router-only options never leak onto a native anchor, but anchor properties retain identity', () => {
  assert.ok(navigation, 'missing pure pagination navigation contract');
  const { nativePaginationAnchorProps } = navigation;
  const onClick = () => {};
  const style = { color: 'blue' };
  const anchor = { className: 'page', 'aria-current': 'page', target: '_blank', rel: 'noopener', onClick, style };
  const input = { ...anchor, discover: 'none', prefetch: 'intent', relative: 'path', reloadDocument: true,
    replace: true, unstable_mask: '/masked', state: { key: 'value' }, preventScrollReset: true,
    viewTransition: true, unstable_defaultShouldRevalidate: true };
  assert.deepEqual(nativePaginationAnchorProps(input), anchor);
  assert.equal(input.state.key, 'value');
  assert.equal(nativePaginationAnchorProps(input).onClick, onClick);
  assert.equal(nativePaginationAnchorProps(input).style, style);
});

test('every original Link-based Pagination family routes through the one context-aware anchor', () => {
  const versions = ['angular-corner', 'compact', 'data-panel', 'energy-shield', 'holo-frame', 'pill', 'quantum-gate', 'tech-panel'];
  for (const version of versions) {
    const code = readFileSync(new URL(`../../${version}/pagination.tsx`, import.meta.url), 'utf8');
    assert.match(code, /import \{ PaginationAnchor \} from ['"]\.\.\/_shared\/pagination-anchor['"]/);
    assert.match(code, /<PaginationAnchor\b/);
    assert.doesNotMatch(code, /from ['"]react-router-dom['"]/);
  }
});

test('Pagination DOM filtering removes only UI selection aliases and preserves ordinary prop identity', () => {
  const { paginationDomProps } = navigation;
  assert.equal(typeof paginationDomProps, 'function');
  const style = { color: 'cyan' };
  const onClick = () => {};
  const to = { pathname: '/next' };
  const customSymbol = Symbol('custom');
  const native = { [customSymbol]: 'keep', className: 'page', style, onClick, to, type: 'text/html', href: '/next', variant: 'info',
    size: 'md', version: 'neon', effects: 'off', 'aria-current': 'page', 'data-visual-type': 'outline' };
  const source = Object.freeze({ ...native, uiType: 'outline', visualType: 'ghost' });
  const result = paginationDomProps(source);
  assert.deepEqual(result, native);
  assert.notEqual(result, source);
  for (const key of ['style', 'onClick', 'to']) assert.equal(result[key], native[key]);
  assert.deepEqual(paginationDomProps({ uiType: undefined, visualType: null }), {});
});

test('all 21 Pagination families and shared native sinks remove UI-only aliases only at the DOM boundary', async () => {
  const { VERSIONS } = await import('../../../../../packages/core/src/versions.ts');
  const read = file => readFileSync(new URL(file, import.meta.url), 'utf8');
  const routerFamilies = new Set(['angular-corner', 'compact', 'data-panel', 'energy-shield', 'holo-frame', 'pill', 'quantum-gate', 'tech-panel']);
  function assertSinks(code, expected, source) {
    const sinks = [...code.replaceAll('React.Ref<HTMLAnchorElement>', 'ReactRef').matchAll(/<(nav|ul|li|a|span|Comp)\b(?:(?!<)[\s\S])*?\{\.\.\.(props|paginationDomProps\(props\))\}/g)];
    assert.equal(sinks.length, expected, source + ': sink inventory changed');
    for (const match of sinks) assert.equal(match[2], 'paginationDomProps(props)', source + ': leaked UI props at ' + match[1]);
  }
  for (const version of VERSIONS) {
    const expected = version === 'default' ? 0 : ['border','circuit-board'].includes(version) ? 1 : routerFamilies.has(version) ? 4 : 5;
    assertSinks(read(`../../${version}/pagination.tsx`), expected, version);
  }
  assertSinks(read('../../_base/pagination.tsx'), 5, '_base');
  assertSinks(read('../../../handlers/pagination.tsx'), 1, 'public root');
  const adapter = read('../pagination-anchor.tsx');
  assert.match(adapter, /const domProps = paginationDomProps\(props\)/);
  assert.match(adapter, /<Link\b[^>]*\{\.\.\.domProps\}/);
  assert.match(adapter, /nativePaginationAnchorProps\(domProps\)/);
});
