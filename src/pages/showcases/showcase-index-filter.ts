export interface ShowcaseCategory {
  readonly name: string;
  readonly components: readonly { name: string; slug: string }[];
}

/** Filter only the directory's existing links, keeping source order. */
export function filterShowcaseCategories(
  categories: readonly ShowcaseCategory[],
  query: string,
  aliases?: ReadonlyMap<string, readonly string[]>,
): readonly ShowcaseCategory[] {
  const terms = query.trim().toLowerCase().split(/\s+/u).filter(Boolean);
  if (terms.length === 0) return categories;

  return categories.flatMap(category => {
    // Whole category words allow "inputs" or "data display" without treating
    // the category "Buttons & Actions" as a match for every "button" query.
    const categoryWords = category.name.toLowerCase().split(/\s+/u);
    if (terms.every(term => categoryWords.includes(term))) return [category];

    const components = category.components.filter(({ name, slug }) => {
      // Alternate labels belong to an existing route; an alias by itself
      // never creates a component or a second result.
      const labels = [name, slug, ...(aliases?.get(slug) ?? [])].map(label => label.toLowerCase());
      return terms.every(term => labels.some(label => label.includes(term)));
    });
    return components.length ? [{ ...category, components }] : [];
  });
}

export function getShowcaseQuery(search: string): string {
  return new URLSearchParams(search).get('q') ?? '';
}

/** Preserve unrelated parameters (including repetitions) when typing or clearing. */
export function withShowcaseQuery(search: string, query: string): string {
  const params = new URLSearchParams(search);
  if (query) params.set('q', query);
  else params.delete('q');
  const encoded = params.toString();
  return encoded ? '?' + encoded : '';
}

/** BrowserRouter can commit a replace after a newer native input event. */
export function shouldSyncShowcaseQuery(search: string, pendingSearch: string | null, navigationType: 'POP' | 'PUSH' | 'REPLACE'): boolean {
  return navigationType !== 'REPLACE' || pendingSearch === null || pendingSearch === search;
}

// The directory and its search labels share one canonical source.
export const categories: readonly ShowcaseCategory[] = [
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
export const showcaseSearchAliases: ReadonlyMap<string, readonly string[]> = new Map([
  ['button-group', ['Vercel UI SDK', 'Operations Toolbar']],
  ['toggle-group', ['Vercel UI SDK', 'Field Controls Lab']],
  ['input', ['Vercel UI SDK', 'Number Input', 'Resource Quantity Lab', 'File Input', 'Local Manifest Picker']],
  ['slider', ['Vercel UI SDK', 'Resonance Range Lab', 'Vercel Slider']],
  ['select', ['Vercel UI SDK', 'Signal Channel Lab', 'Vercel Combobox']],
  ['tabs', ['Vercel UI SDK', 'Relay Channels Lab', 'Vercel Tabs']],
  ['pagination', ['Vercel UI SDK', 'Archive Index Lab', 'Vercel Pagination']],
  ['navigation-menu', ['Vercel UI SDK', 'Dossier Tree Lab', 'Vercel Tree']],
  ['scroll-area', ['Vercel UI SDK', 'Dossier Split View Lab', 'Vercel Resizable']],
  ['progress', ['Vercel UI SDK', 'Resource Meter Lab']],
]);
