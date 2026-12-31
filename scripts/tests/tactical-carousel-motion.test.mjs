import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
const read=path=>readFileSync(new URL('../../'+path,import.meta.url),'utf8');

test('Tactical HUD mounts Embla on only the original outer viewport and retains the caller-owned native track',()=>{
  const source=read('src/ui/components/tactical-hud/carousel.tsx');
  assert.match(source,/const \[carouselRef, api\] = useEmblaCarousel/,'Tactical HUD must attach the real viewport callback');
  assert.match(source,/TacticalHudViewportContext\.Provider value=\{carouselRef\}/);
  assert.match(source,/carouselRef\(viewport\.current\)/);
  assert.match(source,/carouselRef\(null\)/);
  const content=source.slice(source.indexOf('const CarouselContent ='),source.indexOf('CarouselContent.displayName'));
  assert.match(content,/<div ref=\{viewport\} className="overflow-hidden" style=\{\{ '--corner': '16px' \} as React.CSSProperties\}>\s*<div\s+ref=\{ref\}\s+className=\{cn\([\s\S]*?className[\s\S]*?\{\.\.\.props\}/);
  assert.doesNotMatch(content,/clipPath|useImperativeHandle/,'existing caller-owned inner ref; no new outer clip');
});

test('Tactical HUD leaves editor keys and caller handlers alone and unsubscribes both native Embla events',()=>{
  const source=read('src/ui/components/tactical-hud/carousel.tsx');
  assert.match(source,/if \(!api \|\| event\.defaultPrevented\) return/);
  assert.match(source,/target !== event\.currentTarget/);
  assert.match(source,/target\.closest\?\.\('\[data-arise-tactical-carousel-root\]'\) !== event\.currentTarget/);
  assert.match(source,/onKeyDown=\{handleKeyDown\}[\s\S]*?data-arise-tactical-carousel-root=""[\s\S]*?\{\.\.\.props\}/);
  assert.match(source,/api\.off\('reInit', onSelect\)/);
  assert.match(source,/api\.off\('select', onSelect\)/);
});

test('only native Tactical HUD navigation uses the shared motion policy and the unchanged themed Buttons',()=>{
  const source=read('src/ui/components/tactical-hud/carousel.tsx');
  assert.match(source,/resolveCarouselMotionOptions\(/);
  assert.match(source,/shouldJumpCarousel\([\s\S]*?\[animated, api\]/);
  assert.match(source,/api\?\.scrollTo\(index, jump\(\)\)/);
  assert.match(source,/api\?\.scrollPrev\(jump\(\)\)/);
  assert.match(source,/api\?\.scrollNext\(jump\(\)\)/);
  assert.match(source,/import \{ Button \} from '.\/button'/);
  assert.equal([...source.matchAll(/<Button[\s\S]*?effects=\{effects\}[\s\S]*?data-arise-tactical-carousel-nav="(previous|next)"/g)].length,2);
});
