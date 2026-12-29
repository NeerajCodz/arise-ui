/** Structural subset of React Router's To, kept framework-free for contract tests. */
export type PaginationDestination = string | { pathname?: string; search?: string; hash?: string };
export type PaginationTarget =
  | { kind: 'router'; to: PaginationDestination }
  | { kind: 'anchor'; href: string | undefined };

function nativeHref(destination: PaginationDestination | undefined): string | undefined {
  if (destination === undefined) return undefined;
  if (typeof destination === 'string') return destination;
  const { pathname = '', search, hash } = destination;
  const query = search && search !== '?' ? (search.startsWith('?') ? search : '?' + search) : '';
  const fragment = hash && hash !== '#' ? (hash.startsWith('#') ? hash : '#' + hash) : '';
  return pathname + query + fragment;
}

const absoluteOrExternal = /^(?:[a-z][a-z0-9+.-]*:|\/\/)/i;

/**
 * Public href is a normal document link unless a Router can handle its local route.
 * Explicit legacy to takes priority and keeps React Router's own navigation logic.
 */
export function resolvePaginationTarget(inRouter: boolean, href?: string, to?: PaginationDestination): PaginationTarget {
  const destination = to ?? href ?? undefined;
  // Without an explicit to, keep empty, fragment-only, absolute and protocol-relative
  // public hrefs native. This retains query strings for fragments and requires no origin guess.
  const localHref = typeof href === 'string' && href !== '' && href === href.trim() &&
    !href.startsWith('#') && !absoluteOrExternal.test(href) &&
    !/[\\\u0000-\u001f\u007f]/.test(href);
  if (inRouter && destination !== undefined && (to != null || localHref)) {
    return { kind: 'router', to: destination };
  }
  return { kind: 'anchor', href: nativeHref(destination) };
}

// These React Router Link options have no native anchor meaning, as of the locked API.
// Anchor onClick, target, rel, class, style and aria/data attributes must survive.
const routerOnlyProps = new Set([
  'discover', 'prefetch', 'relative', 'reloadDocument', 'replace', 'unstable_mask', 'state',
  'preventScrollReset', 'viewTransition', 'unstable_defaultShouldRevalidate',
]);

export function nativePaginationAnchorProps(props: Readonly<Record<string, unknown>>): Record<string, unknown> {
  return Object.fromEntries(Object.entries(props).filter(([key]) => !routerOnlyProps.has(key)));
}


/** UI selection aliases do not belong on native Pagination elements.
 * Remove exactly these two props at a native sink; preserve all ordinary
 * anchor, list and Router options, value identity, and the original input.
 */
export function paginationDomProps<T extends object>(props: T): Omit<T, 'uiType' | 'visualType'> {
  const { uiType: _uiType, visualType: _visualType, ...domProps } = props as T & { uiType?: unknown; visualType?: unknown };
  return domProps as Omit<T, 'uiType' | 'visualType'>;
}
