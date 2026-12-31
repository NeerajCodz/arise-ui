import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import test from 'node:test';
import './default-carousel-motion.test.mjs';
import './angular-carousel-motion.test.mjs';
import './pill-carousel-motion.test.mjs';
import './tactical-carousel-motion.test.mjs';
import './compact-carousel-motion.test.mjs';
import './data-panel-carousel-motion.test.mjs';
import './energy-shield-carousel-motion.test.mjs';
import './energy-shield-carousel-browser.test.mjs';
import './default-carousel-browser.test.mjs';
// Register the related range-motion source and browser-oracle contracts in
// the existing normal CI motion source suite; the browser tests remain real
// separate acceptance gates.
import './progress-motion.test.mjs';
import './progress-motion-browser.test.mjs';
import './collapsible-motion.test.mjs';
import './collapsible-entry-gate.test.mjs';
import './collapsible-motion-browser.test.mjs';

const root = new URL('../../', import.meta.url);
const read = path => readFileSync(new URL(path, root), 'utf8');
const base = read('src/ui/components/_base/skeleton.tsx');
const css = read('src/ui/styles/skeleton-motion.css');

test('all 21 Skeleton visual families share the animation-owning base', () => {
  const families = readdirSync(new URL('src/ui/components/', root), { withFileTypes: true })
    .filter(entry => entry.isDirectory() && !entry.name.startsWith('_'));
  assert.equal(families.length, 21);
  for (const { name } of families) {
    const source = read('src/ui/components/' + name + '/skeleton.tsx');
    assert.match(source, /<SkeletonBase\b/, name);
    assert.match(source, /\{\.\.\.props\}/, name);
  }
  assert.match(base, /className=\{className \? 'arise-skeleton ' \+ className : 'arise-skeleton'\}/);
  assert.match(base, /data-type=\{type\}/);
  assert.match(base, /if \(loaded && children\)/);
});

test('wave has one declared animation and a non-interactive decorative layer', () => {
  assert.match(base, /animated !== false && type === 'wave' && <span className="arise-skeleton__wave" aria-hidden="true"\s*\/>/);
  assert.match(css, /\.arise-skeleton__wave\s*\{[^}]*pointer-events: none;[^}]*animation: arise-skeleton-wave 1\.8s ease-in-out infinite;/s);
  assert.match(css, /@keyframes arise-skeleton-wave\s*\{\s*from\s*\{ transform: translateX\(-100%\); \}\s*to\s*\{ transform: translateX\(100%\); \}/);
  assert.doesNotMatch(read('src/ui/components/default/skeleton.tsx'), /before:animate|shimmer_2s/);
});

test('explicit static types and wave do not inherit theme pulse', () => {
  assert.match(css, /\.arise-skeleton\[data-type='none'\],\s*\.arise-skeleton\[data-type='unstyled'\],\s*\.arise-skeleton\[data-type='wave'\]\s*\{\s*animation: none;/);
  assert.match(css, /\.arise-skeleton\[data-type='wave'\]\s*\{\s*position: relative;\s*overflow: hidden;/);
});

test('reduced motion disables root and wave animation and hides the decoration', () => {
  assert.match(css, /@media \(prefers-reduced-motion: reduce\)\s*\{\s*\.arise-skeleton,\s*\.arise-skeleton__wave\s*\{\s*animation: none !important;\s*\}\s*\.arise-skeleton__wave\s*\{\s*display: none;/);
  assert.match(css, /@media \(forced-colors: active\)\s*\{\s*\.arise-skeleton__wave\s*\{ display: none;/);
  assert.equal(read('src/index.css').split('@import "./ui/styles/skeleton-motion.css";').length, 2);
});
