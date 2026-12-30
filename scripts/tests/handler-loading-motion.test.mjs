import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const read = path => readFileSync(new URL('../../' + path, import.meta.url), 'utf8');

test('all built-in handler placeholders use the scoped motion treatment, preserving their geometry and caller fallbacks', () => {
  const factory = read('src/ui/core/create-handler.tsx');
  assert.match(factory, /arise-handler-loading bg-muted\/20 rounded \$\{className \|\| 'h-10 w-24'\}/);
  assert.match(factory, /loadingComponent: LoadingComponent = DefaultLoading/);
  assert.match(factory, /return coordinated \? component : <Suspense fallback=\{<LoadingComponent \/>\}>\{component\}<\/Suspense>/);

  const universal = read('src/ui/core/handler-factory.tsx');
  assert.match(universal, /arise-handler-loading bg-muted\/20 rounded/);
  assert.match(universal, /width: '100%'/);
  assert.match(universal, /height: size === 'sm' \? '2rem' : size === 'lg' \? '3rem' : '2.5rem'/);
  assert.match(universal, /suspenseFallback=\{skeleton \|\| defaultSkeleton\}/);

  const legacy = read('src/ui/core/universal-handler.tsx');
  assert.match(legacy, /arise-handler-loading bg-muted rounded/);
  assert.match(legacy, /style=\{\{ height: '40px', width: '100%' \}\}/);
  assert.match(legacy, /data-component=\{component\}/);

  for (const owner of [factory, universal, legacy]) assert.doesNotMatch(owner, /\banimate-pulse\b/);
});

test('typography loading text is static and remains readable', () => {
  const handler = read('src/ui/handlers/typography.tsx');
  assert.match(handler, /<div className="rounded bg-muted\/20 px-3 py-2 text-xs">Loading typography…<\/div>/);
  assert.doesNotMatch(handler, /\banimate-pulse\b|arise-handler-loading/);
});

test('the loading stylesheet has one finite, subtle pulse only when preferences allow motion', () => {
  const css = read('src/ui/styles/handler-loading-motion.css');
  assert.match(css, /@media \(prefers-reduced-motion: no-preference\)\s*\{\s*\.arise-handler-loading\s*\{\s*animation:\s*arise-handler-loading-pulse 1\.2s ease-in-out 2;/s);
  assert.match(css, /@media \(forced-colors: active\)\s*\{\s*\.arise-handler-loading\s*\{\s*animation:\s*none;/s);
  assert.match(css, /@keyframes arise-handler-loading-pulse\s*\{\s*0%, 100%\s*\{\s*opacity:\s*1;\s*\}\s*50%\s*\{\s*opacity:\s*0\.85;\s*\}/s);
  assert.doesNotMatch(css, /\binfinite\b|\btransform\b|!important/);
  assert.equal(read('src/index.css').split('@import "./ui/styles/handler-loading-motion.css";').length, 2);
});
