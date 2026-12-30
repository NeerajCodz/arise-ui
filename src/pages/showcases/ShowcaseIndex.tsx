/**
 * Showcase Index Page
 * Navigation hub for all component showcases
 */

import { useId, useLayoutEffect, useRef, useState } from 'react';
import { ArrowRight, Package } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { VERSIONS } from '@/ui/types/common';
import { Link, useLocation, useNavigate, useNavigationType } from 'react-router-dom';
import { filterShowcaseCategories, getShowcaseQuery, shouldSyncShowcaseQuery, withShowcaseQuery, type ShowcaseCategory } from './showcase-index-filter';
import './showcase-index-search.css';

const categories: ShowcaseCategory[] = [
  {
    name: 'Compositions',
    components: [{ name: 'System UI', slug: 'system' }],
  },
  {
    name: 'Buttons & Actions',
    components: [
      { name: 'Button', slug: 'button' },
      { name: 'Button Group', slug: 'button-group' },
      { name: 'Toggle', slug: 'toggle' },
      { name: 'Toggle Group', slug: 'toggle-group' },
    ],
  },
  {
    name: 'Inputs',
    components: [
      { name: 'Input', slug: 'input' },
      { name: 'Textarea', slug: 'textarea' },
      { name: 'Checkbox', slug: 'checkbox' },
      { name: 'Radio Group', slug: 'radio-group' },
      { name: 'Switch', slug: 'switch' },
      { name: 'Slider', slug: 'slider' },
      { name: 'Select', slug: 'select' },
      { name: 'Label', slug: 'label' },
    ],
  },
  {
    name: 'Data Display',
    components: [
      { name: 'Badge', slug: 'badge' },
      { name: 'Avatar', slug: 'avatar' },
      { name: 'Skeleton', slug: 'skeleton' },
      { name: 'Spinner', slug: 'spinner' },
      { name: 'Table', slug: 'table' },
      { name: 'Data Table', slug: 'data-table' },
      { name: 'Calendar', slug: 'calendar' },
      { name: 'Carousel', slug: 'carousel' },
      { name: 'Aspect Ratio', slug: 'aspect-ratio' },
      { name: 'Analog Clock', slug: 'analog-clock' },
      { name: 'Digital Clock', slug: 'digital-clock' },
      { name: 'Typography', slug: 'typography' },
    ],
  },
  {
    name: 'Navigation',
    components: [
      { name: 'Tabs', slug: 'tabs' },
      { name: 'Pagination', slug: 'pagination' },
      { name: 'Breadcrumb', slug: 'breadcrumb' },
      { name: 'Menubar', slug: 'menubar' },
      { name: 'Navigation Menu', slug: 'navigation-menu' },
      { name: 'Command', slug: 'command' },
    ],
  },
  {
    name: 'Layout',
    components: [
      { name: 'Card', slug: 'card' },
      { name: 'Separator', slug: 'separator' },
      { name: 'Accordion', slug: 'accordion' },
      { name: 'Collapsible', slug: 'collapsible' },
      { name: 'Scroll Area', slug: 'scroll-area' },
    ],
  },
  {
    name: 'Overlays',
    components: [
      { name: 'Dialog', slug: 'dialog' },
      { name: 'Alert Dialog', slug: 'alert-dialog' },
      { name: 'Sheet', slug: 'sheet' },
      { name: 'Drawer', slug: 'drawer' },
      { name: 'Popover', slug: 'popover' },
      { name: 'Tooltip', slug: 'tooltip' },
      { name: 'Hover Card', slug: 'hover-card' },
      { name: 'Dropdown Menu', slug: 'dropdown-menu' },
      { name: 'Context Menu', slug: 'context-menu' },
    ],
  },
  {
    name: 'Feedback',
    components: [
      { name: 'Alert', slug: 'alert' },
      { name: 'Progress', slug: 'progress' },
      { name: 'Sonner (Toast)', slug: 'sonner' },
    ],
  },
];

// Search metadata is keyed by a real directory route, not another entry.
const showcaseSearchAliases: ReadonlyMap<string, readonly string[]> = new Map([
  ['toggle-group', ['Vercel UI SDK', 'Field Controls Lab']],
]);

const totalCount = categories.reduce((total, category) => total + category.components.length, 0);

export function ShowcaseIndex() {
  const location = useLocation();
  const navigate = useNavigate();
  const navigationType = useNavigationType();
  const [query, setQuery] = useState(() => getShowcaseQuery(location.search));
  const [hasFiltered, setHasFiltered] = useState(false);
  const reducedMotion = useReducedMotion();
  const skipEntryMotion = hasFiltered || Boolean(query) || Boolean(reducedMotion);
  const pendingSearch = useRef<string | null>(null);
  const visibleCategories = filterShowcaseCategories(categories, query, showcaseSearchAliases);
  const resultCount = visibleCategories.reduce((total, category) => total + category.components.length, 0);
  const searchId = useId();
  const resultsId = useId();
  const searchRef = useRef<HTMLInputElement>(null);

  useLayoutEffect(() => {
    if (!shouldSyncShowcaseQuery(location.search, pendingSearch.current, navigationType)) return;
    pendingSearch.current = null;
    setQuery(getShowcaseQuery(location.search));
  }, [location.key, location.search, navigationType]);

  function changeQuery(value: string) {
    setQuery(value);
    setHasFiltered(true);
    const currentSearch = pendingSearch.current ?? location.search;
    const search = withShowcaseQuery(currentSearch, value);
    if (search === currentSearch) return;
    pendingSearch.current = search;
    navigate({ pathname: location.pathname, search, hash: location.hash },
      { replace: true, state: location.state, preventScrollReset: true });
  }

  function clearQuery() {
    changeQuery('');
    searchRef.current?.focus();
  }

  return (
    <div className="arise-docs-catalog w-full max-w-[1400px] mx-auto sm:px-4 py-12">
      {/* Header */}
      <motion.div
        initial={reducedMotion ? false : { opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: reducedMotion ? 0 : 0.3 }}
        className="mb-6 sm:mb-8 text-center"
      >
        <div className="flex items-center justify-center gap-3 mb-4">
          <Package aria-hidden="true" className="w-7 h-7 shrink-0 sm:w-10 sm:h-10 text-[color:var(--docs-visible-accent)]" />
          <h1 className="min-w-0 text-3xl sm:text-5xl font-black tracking-tight uppercase [overflow-wrap:anywhere]">
            Component Showcases
          </h1>
        </div>
        <p className="tracking-wider">
          Explore component previews and {VERSIONS.length} design versions with interactive controls
        </p>
      </motion.div>

      <div className="arise-docs-search" role="search" aria-label="Filter component showcases">
        <span aria-hidden="true" className="arise-docs-search-frame cyber-shape-frame" />
        <label htmlFor={searchId}>Find a showcase</label>
        <div className="arise-docs-search-controls">
          <input id={searchId} ref={searchRef} type="search" value={query}
            aria-controls={resultsId} autoComplete="off" placeholder="Name, route or category"
            onChange={event => changeQuery(event.currentTarget.value)} />
          <button type="button" disabled={!query} onClick={clearQuery}>Clear filter</button>
        </div>
        <p role="status" aria-atomic="true">Showing {resultCount} of {totalCount} showcases</p>
      </div>

      {/* Categories Grid */}
      <div id={resultsId} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        {visibleCategories.length === 0 && (
          <p className="arise-docs-search-empty">No showcases match your filter. Try a component name or clear the filter.</p>
        )}
        {visibleCategories.map((category, idx) => (
          <motion.div
            key={category.name}
            initial={skipEntryMotion ? false : { opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={skipEntryMotion ? { duration: 0 } : { duration: 0.3, delay: idx * 0.1 }}
            className="arise-docs-index-category relative p-4 sm:p-6"
          >
            <span aria-hidden="true" className="arise-docs-index-backdrop cyber-shape-frame" />
            {/* Category Title */}
            <h2 className="relative text-xl font-black uppercase tracking-wider mb-4">
              {category.name}
            </h2>

            {/* Component Links */}
            <div className="relative space-y-2">
              {category.components.map((component) => {
                const aliases = showcaseSearchAliases.get(component.slug);
                return (
                  <Link
                    key={component.slug}
                    to={`/ui/${component.slug}`}
                    className="arise-docs-index-link cyber-shape-frame group flex items-center justify-between gap-2 p-3"
                  >
                    <span className="min-w-0 text-sm font-bold uppercase tracking-wider [overflow-wrap:anywhere]">
                      {component.name}
                      {!!aliases?.length && (
                        <span className="mt-1 block text-xs font-medium normal-case tracking-normal leading-snug">
                          Includes {aliases.join(' · ')}
                        </span>
                      )}
                    </span>
                    <ArrowRight
                      size={16}
                      aria-hidden="true"
                      className="shrink-0 text-[color:var(--docs-visible-accent)]"
                    />
                  </Link>
                );
              })}
            </div>
          </motion.div>
        ))}
      </div>

      {/* Footer Note */}
      <motion.div
        initial={reducedMotion ? false : { opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={reducedMotion ? { duration: 0 } : { duration: 0.5, delay: 0.5 }}
        className="mt-12 text-center"
      >
        <p className="text-xs tracking-widest uppercase">
          {totalCount} component showcases in the local directory
        </p>
      </motion.div>
    </div>
  );
}

export default ShowcaseIndex;
