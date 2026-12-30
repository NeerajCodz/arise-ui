import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const read = path => readFileSync(new URL('../../' + path, import.meta.url), 'utf8');

test('generated Progress indicator alone carries the private motion marker', () => {
  const source = read('src/ui/components/_base/progress.tsx');
  const indicator = source.slice(source.indexOf('export const ProgressIndicatorBase'), source.indexOf('ProgressIndicatorBase.displayName'));
  assert.match(indicator, /<ProgressPrimitive\.Indicator\b[^>]*data-arise-progress-fill/);
  assert.match(indicator, /transform: `translateX\(\$\{offset\}%\)`/);
  assert.doesNotMatch(source.slice(0, source.indexOf('export const ProgressIndicatorBase')), /data-arise-progress-fill/);
  assert.doesNotMatch(source.slice(source.indexOf('ProgressIndicatorBase.displayName')), /data-arise-progress-fill/);
});

test('the existing range cadence is transform-only, null and preferences remove transition immediately, and only generated fill uses system ink', () => {
  const css = read('src/ui/styles/progress-motion.css').replace(/\/\*[\s\S]*?\*\//g, '');
  assert.match(css, /\[data-arise-progress-fill\]\s*\{\s*transition:\s*transform 150ms cubic-bezier\(\.4,\s*0,\s*\.2,\s*1\);/s);
  assert.match(css, /\[data-arise-progress-fill\]\[data-state="indeterminate"\]\s*\{\s*transition:\s*none;\s*visibility:\s*hidden;/s);
  assert.match(css, /@media \(prefers-reduced-motion: reduce\), \(forced-colors: active\)\s*\{\s*\[data-arise-progress-fill\]\s*\{\s*transition:\s*none;/s);
  assert.match(css, /@media \(forced-colors: active\)\s*\{\s*\[data-arise-progress-fill\]\s*\{[^}]*background-color:\s*Highlight;[^}]*forced-color-adjust:\s*none;[^}]*box-shadow:\s*none;/s);
  assert.doesNotMatch(css, /!important|transition:\s*all|\banimation:|\bwidth:|\bheight:|\btransform:/);
  assert.equal(read('src/index.css').split('@import "./ui/styles/progress-motion.css";').length, 2);
});
