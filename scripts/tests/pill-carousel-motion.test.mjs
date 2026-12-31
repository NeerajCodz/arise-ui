import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
const read=path=>readFileSync(new URL('../../'+path,import.meta.url),'utf8');

test('Pill attaches the Embla viewport callback to its existing rounded native host',()=>{
  const source=read('src/ui/components/pill/carousel.tsx');
  assert.match(source,/const \[carouselRef, api\] = useEmblaCarousel/,'Pill cannot discard the real viewport callback');
  assert.match(source,/PillViewportContext\.Provider value=\{carouselRef\}/);
  assert.match(source,/useImperativeHandle\(ref,\s*\(\) => viewport\.current!/);
  assert.match(source,/carouselRef\(viewport\.current\)/);
  assert.match(source,/carouselRef\(null\)/);
  assert.match(source,/<div ref=\{viewport\} className="overflow-hidden rounded-\[1\.75rem\]">/);
  assert.match(source,/api\.off\('reInit', onSelect\)/);
  assert.match(source,/api\.off\('select', onSelect\)/);
  assert.match(source,/data-arise-pill-carousel-nav/);
  assert.match(source,/data-arise-pill-carousel-root/);
  assert.match(source,/target !== event\.currentTarget/);
  assert.match(source,/onKeyDown=\{handleKeyDown\}[\s\S]*?\{\.\.\.props\}/,'caller root props remain last');
  assert.match(source,/resolveCarouselMotionOptions\(/);
  assert.match(source,/shouldJumpCarousel\([\s\S]*?\[animated, api\]/);
  assert.match(source,/api\?\.scrollTo\(index, jump\(\)\)/);
  assert.match(source,/api\?\.scrollPrev\(jump\(\)\)/);
  assert.match(source,/api\?\.scrollNext\(jump\(\)\)/);
});
