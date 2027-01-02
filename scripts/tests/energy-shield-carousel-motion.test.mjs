import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';

const source=readFileSync(new URL('../../src/ui/components/energy-shield/carousel.tsx',import.meta.url),'utf8');

test('Energy Shield binds Embla to its existing rectangular viewport and preserves its outer caller ref',()=>{
  assert.doesNotMatch(source,/const \[,\s*api\] = useEmblaCarousel/,'native viewport callback must not be discarded');
  assert.match(source,/useImperativeHandle\(ref,\s*\(\) => viewport\.current!/);
  assert.match(source,/carouselRef\(viewport\.current\)/);
  assert.match(source,/carouselRef\(null\)/);
  assert.match(source,/<div ref=\{viewport\} className="overflow-hidden" style=\{\{ '--corner': '16px' \} as React\.CSSProperties\}>\s*<div[\s\S]*?className[\s\S]*?\{\.\.\.props\}/);
});

test('Energy Shield preserves native caret and caller key handlers and removes both event subscriptions',()=>{
  assert.match(source,/api\.off\('select', onSelect\)/);
  assert.match(source,/api\.off\('reInit', onSelect\)/);
  assert.match(source,/if \(!api \|\| event\.defaultPrevented\) return/);
  assert.match(source,/target !== event\.currentTarget/);
  assert.match(source,/closest\?\.\('\[data-arise-energy-carousel-root\]'\) !== event\.currentTarget/);
  assert.match(source,/onKeyDown=\{handleKeyDown\}[\s\S]*?\{\.\.\.props\}/,'caller root props remain last');
});

test('Energy Shield shares native owner-window motion preference without changing original Button geometry',()=>{
  assert.match(source,/resolveCarouselMotionOptions\(/);
  assert.match(source,/animated = true/);
  assert.match(source,/shouldJumpCarousel\([\s\S]*?api\?\.rootNode\(\)\.ownerDocument\.defaultView/);
  assert.match(source,/api\?\.scrollTo\(index, jump\(\)\)/);
  assert.match(source,/api\?\.scrollPrev\(jump\(\)\)/);
  assert.match(source,/api\?\.scrollNext\(jump\(\)\)/);
  assert.equal(Array.from(source.matchAll(/'absolute h-8 w-8 rounded p-0'/g)).length,2);
  assert.equal(Array.from(source.matchAll(/<Button\b/g)).length,2);
});
