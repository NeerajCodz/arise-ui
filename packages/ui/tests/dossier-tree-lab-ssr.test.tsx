import assert from 'node:assert/strict';
import test from 'node:test';
import { registerHooks } from 'node:module';
import { renderToPipeableStream } from 'react-dom/server';
import { renderPipeableToString } from '../../../src/ui/core/__tests__/render-pipeable';
import { MemoryRouter } from 'react-router-dom';

// Vite consumes these presentation-only side effects; native Node SSR does
// not load stylesheets. Keep the exception local to this real route import.
const routeStyles = new Set([
  new URL('../../../src/pages/showcases/_components/showcase-preview-motion.css', import.meta.url).href,
  new URL('../../../src/pages/showcases/navigation/dossier-tree-lab.css', import.meta.url).href,
]);

async function loadNavigationMenu() {
  const hooks = registerHooks({
    load(url, context, nextLoad) {
      if (routeStyles.has(url)) return { format: 'module', source: 'export {};', shortCircuit: true };
      return nextLoad(url, context);
    },
  });
  try {
    return await import('../../../src/pages/showcases/navigation/NavigationMenuShowcase');
  } finally {
    hooks.deregister();
  }
}

let route: ReturnType<typeof loadNavigationMenu> | undefined;
async function renderRoute() {
  const { NavigationMenuShowcase } = await (route ??= loadNavigationMenu());
  return renderPipeableToString(<MemoryRouter initialEntries={['/ui/navigation-menu']}><NavigationMenuShowcase /></MemoryRouter>,
    renderToPipeableStream, 30_000, 'Navigation Menu route SSR timeout');
}

function tagParts(markup: string, role: string) {
  return [...markup.matchAll(/<[a-z][^>]*>/g)].map(match => match[0]).filter(tag => attr(tag, 'role') === role);
}

function attr(tag: string, name: string) {
  return tag.match(new RegExp('\\s' + name + '="([^"]*)"'))?.[1];
}

test('Navigation Menu keeps its links alongside one real labelled Dossier Tree', async () => {
  const html = await renderRoute();
  assert.ok(/href="\/about"[^>]*>About<\/a>/.test(html), "existing About link should render");
  assert.ok(/<button[^>]*>Products</.test(html), "existing Products trigger should render");
  const trees = tagParts(html, 'tree');
  assert.equal(trees.length, 1, 'one separate Dossier Tree in the existing route');
  assert.match(trees[0], /^<div\b/);
  assert.equal(attr(trees[0], 'data-slot'), 'tree');
  const treeLabel = attr(trees[0], 'aria-labelledby');
  assert.ok(treeLabel && html.includes('id="' + treeLabel + '"') && html.includes('>Dossier Tree Lab</h2>'));
  assert.equal(tagParts(html, 'group').filter(tag => attr(tag, 'data-slot') === 'tree-group').length, 1,
    'only the initially expanded branch group is rendered');
  const items = tagParts(html, 'treeitem');
  assert.deepEqual(items.map(tag => attr(tag, 'data-dossier-item')), ['surfaces', 'perimeter', 'retired', 'signals']);
  assert.deepEqual(items.map(tag => attr(tag, 'aria-level')), ['1', '2', '2', '1']);
  assert.deepEqual(items.map(tag => attr(tag, 'aria-posinset')), ['1', '1', '2', '2']);
  assert.deepEqual(items.map(tag => attr(tag, 'aria-setsize')), ['2', '2', '2', '2']);
  assert.deepEqual(items.map(tag => attr(tag, 'aria-expanded')), ['true', undefined, undefined, 'false']);
  for (const item of items) {
    const label = attr(item, 'aria-labelledby');
    assert.ok(label && html.includes('id="' + label + '"'), 'actual treeitem has its own linked label');
  }
});

test('Dossier selection starts on the available leaf with a single tab stop and independent local readout', async () => {
  const html = await renderRoute();
  const items = tagParts(html, 'treeitem');
  const selected = items.filter(tag => attr(tag, 'aria-selected') === 'true');
  const roving = items.filter(tag => attr(tag, 'tabindex') === '0');
  assert.deepEqual(selected.map(tag => attr(tag, 'data-dossier-item')), ['perimeter']);
  assert.deepEqual(roving, selected);
  const retired = items.find(tag => attr(tag, 'data-dossier-item') === 'retired');
  assert.equal(retired && attr(retired, 'aria-disabled'), 'true');
  assert.ok(retired && attr(retired, 'tabindex') !== '0');
  assert.doesNotMatch(html, /data-dossier-item="(?:broadcast|motion)"/, 'collapsed branch leaves do not render');
  assert.match(html, /<div[^>]*data-dossier-readout="perimeter"[^>]*>[\s\S]*?Perimeter geometry<\/h3>[\s\S]*?Continuous cut edges in the preview\./);
});
