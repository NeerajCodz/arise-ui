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
