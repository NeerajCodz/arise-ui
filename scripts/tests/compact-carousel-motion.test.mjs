import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';

const source=readFileSync(new URL('../../src/ui/components/compact/carousel.tsx',import.meta.url),'utf8');

test('Compact attaches real Embla to the original outer viewport without moving the caller ref or the inner track props',()=>{
  assert.doesNotMatch(source,/const \[,\s*api\] = useEmblaCarousel/,'live viewport callback must not be discarded');
  assert.match(source,/useImperativeHandle\(ref,\s*\(\) => viewport\.current!/);
  assert.match(source,/carouselRef\(viewport\.current\)/);
  assert.match(source,/carouselRef\(null\)/);
  assert.match(source,/<div ref=\{viewport\} className="overflow-hidden">\s*<div[\s\S]*?className[\s\S]*?\{\.\.\.props\}/);
});

test('Compact unsubscribes both Embla events and does not capture input, nested roots or caller-owned keys',()=>{
  assert.match(source,/api\.off\('select', onSelect\)/);
  assert.match(source,/api\.off\('reInit', onSelect\)/);
  assert.match(source,/if \(!api \|\| event\.defaultPrevented\) return/);
  assert.match(source,/target !== event\.currentTarget/);
  assert.match(source,/closest\?\.\('\[data-arise-compact-carousel-root\]'\) !== event\.currentTarget/);
  assert.match(source,/onKeyDown=\{handleKeyDown\}[\s\S]*?\{\.\.\.props\}/,'caller root props remain last');
});

test('Compact native navigation uses existing owner-window motion policy without replacing its buttons',()=>{
  assert.match(source,/resolveCarouselMotionOptions\(/);
  assert.match(source,/shouldJumpCarousel\([\s\S]*?api\?\.rootNode\(\)\.ownerDocument\.defaultView/);
  assert.match(source,/api\?\.scrollTo\(index, jump\(\)\)/);
  assert.match(source,/api\?\.scrollPrev\(jump\(\)\)/);
  assert.match(source,/api\?\.scrollNext\(jump\(\)\)/);
  assert.equal(Array.from(source.matchAll(/'absolute h-8 w-8 rounded-none p-0'/g)).length,2);
  assert.equal(Array.from(source.matchAll(/<Button\b/g)).length,2);
});
