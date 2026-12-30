import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const read = path => readFileSync(new URL('../../' + path, import.meta.url), 'utf8');

test('only existing digital-clock separators opt into the private motion marker', () => {
  const source = family => read('src/ui/components/' + family + '/digital-clock.tsx');
  for (const family of ['large', 'matrix-grid', 'raised']) {
    const code = source(family);
    assert.equal([...code.matchAll(/<span[^>]*data-arise-clock-separator="pulse"[^>]*>:<\/span>/g)].length, 2, family);
    assert.doesNotMatch(code, /\banimate-pulse\b/);
    assert.match(code, /setInterval\(\(\) => \{\s*setTime\(new Date\(\)\);\s*\}, 1000\)/s);
    assert.match(code, /clearInterval\(timer\)/);
  }
  assert.doesNotMatch(source('default'), /\banimate-pulse\b/);
  const base = source('_base');
  assert.match(base, /timeFormatter\.format\(now\)/);
  assert.match(base, /blinkingSeparator/);
  assert.match(base, /window\.setInterval\(\(\) => setNow\(new Date\(\)\), cadence\)/);
  assert.match(base, /window\.clearInterval\(timer\)/);
  const terminal = source('terminal-window');
  assert.doesNotMatch(terminal, /\banimate-pulse\b|setInterval/);
  assert.match(terminal, /time = new Date\(\)/);
});

test('clock separator animation is finite, low-amplitude and disabled under reduced motion and forced colors', () => {
  const css = read('src/ui/styles/digital-clock-motion.css');
  assert.match(css, /\[data-arise-clock-separator\]\s*\{\s*animation:\s*none;/);
  assert.match(css, /@media \(prefers-reduced-motion: no-preference\)\s*\{\s*\[data-arise-clock-separator="pulse"\]\s*\{\s*animation:\s*arise-clock-separator-pulse 2s ease-in-out 2;/s);
  assert.match(css, /@media \(forced-colors: active\)\s*\{\s*\[data-arise-clock-separator="pulse"\]\s*\{\s*animation:\s*none;/s);
  assert.match(css, /@keyframes arise-clock-separator-pulse\s*\{\s*0%, 100%\s*\{\s*opacity:\s*1;\s*\}\s*50%\s*\{\s*opacity:\s*0\.85;\s*\}/s);
  assert.doesNotMatch(css, /\binfinite\b|\btransform\b|!important|data-clock-time/);
  assert.equal(read('src/index.css').split('@import "./ui/styles/digital-clock-motion.css";').length, 2);
});
