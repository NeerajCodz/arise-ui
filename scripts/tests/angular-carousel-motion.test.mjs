import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
const read=path=>readFileSync(new URL('../../'+path,import.meta.url),'utf8');

test('Angular Corner mounts real Embla on its original clipped viewport and owns only root and navigation commands',()=>{
  const source=read('src/ui/components/angular-corner/carousel.tsx');
  assert.match(source,/const \[carouselRef, api\] = useEmblaCarousel/,'Embla viewport callback cannot be discarded');
  assert.match(source,/AngularViewportContext\.Provider value=\{carouselRef\}/);
  assert.match(source,/useImperativeHandle\(ref,\s*\(\) => viewport\.current!/);
  assert.match(source,/carouselRef\(viewport\.current\)/);
  assert.match(source,/carouselRef\(null\)/);
  assert.match(source,/<div ref=\{viewport\} className="overflow-hidden" style=\{\{ clipPath: AC_CLIP_PATH, '--corner': '16px' \} as React.CSSProperties\}>/);
  assert.match(source,/api\.off\('reInit', onSelect\)/);
  assert.match(source,/api\.off\('select', onSelect\)/);
  assert.match(source,/data-arise-angular-carousel-nav/);
  assert.match(source,/data-arise-angular-carousel-root/);
  assert.match(source,/event\.defaultPrevented/);
  assert.match(source,/target !== event\.currentTarget/);
  assert.match(source,/target\.closest\?\.\('\[data-arise-angular-carousel-nav\]'\)/);
  assert.match(source,/onKeyDown=\{handleKeyDown\}[\s\S]*?\{\.\.\.props\}/,'caller root props remain last');
  assert.match(source,/resolveCarouselMotionOptions\(/);
  assert.match(source,/shouldJumpCarousel\([\s\S]*?\[animated, api\]/);
  assert.match(source,/api\?\.scrollTo\(index, jump\(\)\)/);
  assert.match(source,/api\?\.scrollPrev\(jump\(\)\)/);
  assert.match(source,/api\?\.scrollNext\(jump\(\)\)/);
});

test('only Default, Angular Corner, Pill, Tactical HUD, Compact, Data Panel and Energy Shield native gallery previews reserve and reflow navigation so native controls are reachable',()=>{
  const gallery=read('src/pages/showcases/data-display/CarouselShowcase.tsx');
  assert.match(gallery,/const usesNativeControls = version === 'default' \|\| version === 'angular-corner' \|\| version === 'pill' \|\| version === 'tactical-hud' \|\| version === 'compact' \|\| version === 'data-panel' \|\| version === 'energy-shield';/);
  assert.match(gallery,/className=\{usesNativeControls\s*\?\s*'w-full max-w-xs sm:w-\[calc\(100%_-_6rem\)\]'\s*\+\s*\(version === 'energy-shield' \? ' sm:mx-auto' : ''\)\s*:\s*'w-full max-w-xs'\}/,'seven native gallery families retain the static wide reserve token; only Energy Shield centers');
  assert.match(gallery,/usesNativeControls \? \([\s\S]*?className="mt-2 flex justify-center gap-4 sm:contents"[\s\S]*?<CarouselPrevious className="max-sm:static max-sm:translate-y-0" \/>[\s\S]*?<CarouselNext className="max-sm:static max-sm:translate-y-0" \/>/);
});
