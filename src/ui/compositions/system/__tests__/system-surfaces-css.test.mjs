import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const css = readFileSync(new URL('../system-surfaces.css', import.meta.url), 'utf8');

test('System surfaces default to the root System palette instead of a visual family alias', () => {
  for (const [name, value] of [
    ['ink', 'var(--color-foreground, #e0e6ff)'],
    ['muted', 'var(--color-muted-foreground, #8895b8)'],
    ['edge', 'var(--color-border, #1a3a52)'],
    ['surface', 'var(--color-card, #0d1520)'],
    ['accent', 'var(--color-accent, #00d9ff)'],
  ]) assert.ok(css.includes(`--arise-system-${name}: ${value};`), name);
  assert.doesNotMatch(css, /var\(--df-/);
  for (const [tone, fallback] of [
    ['success', '#44ff44'], ['warning', '#ffaa00'], ['destructive', '#ff4444'],
  ]) assert.ok(css.includes(`--arise-system-accent: var(--color-${tone}, ${fallback});`), tone);
});

test('effects target only the immediate decorative frame, including reduced motion', () => {
  const selectors = [...css.matchAll(/\.arise-system-shell\[data-effects='(?:on|off)'\][^{\n]+/g)]
    .map(([selector]) => selector.trim());
  assert.equal(selectors.length, 3);
  for (const selector of selectors) assert.match(selector, / > \.arise-system-frame$/);
});

test('focusable System shells have the same explicit focus outline as descendant controls', () => {
  assert.match(css, /\.arise-system-shell:focus-visible,\s*\.arise-system-shell :where\([^)]*\):focus-visible\s*\{\s*outline: 2px solid var\(--arise-system-accent\);\s*outline-offset: 3px;/);
  const forcedColors = css.slice(css.indexOf('@media (forced-colors: active) {'));
  assert.match(forcedColors, /\.arise-system-shell:focus-visible,\s*\.arise-system-shell :where\([^)]*\):focus-visible\s*\{\s*outline-color: Highlight;/);
});

test('decorative frame glow is suppressed in forced colors as well as reduced motion', () => {
  assert.match(css, /@media \(prefers-reduced-motion: reduce\), \(forced-colors: active\)\s*\{\s*\.arise-system-shell\[data-effects='on'\] > \.arise-system-frame\s*\{\s*filter: none;/);
});
