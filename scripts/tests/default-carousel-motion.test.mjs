import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
const read=path=>readFileSync(new URL('../../'+path,import.meta.url),'utf8');

test('actual Default Carousel binds Embla to the outer native viewport while preserving caller ref and subscription cleanup',()=>{
  const source=read('src/ui/components/default/carousel.tsx');
  assert.match(source,/const \[carouselRef, api\] = useEmblaCarousel/);
  assert.match(source,/DefaultViewportContext\.Provider value=\{carouselRef\}/);
  assert.match(source,/useImperativeHandle\(ref,\s*\(\) => viewport\.current!/);
  assert.match(source,/carouselRef\(viewport\.current\)/);
  assert.match(source,/carouselRef\(null\)/);
  assert.match(source,/<div ref=\{viewport\} className="overflow-hidden">/);
  assert.match(source,/api\.off\('reInit', onSelect\)/);
  assert.match(source,/api\.off\('select', onSelect\)/);
  assert.match(source,/setSelectedIndex\(api\.selectedScrollSnap\(\)\)/);
  assert.match(source,/data-arise-default-carousel-nav/);
  assert.match(source,/data-arise-default-carousel-root/);
  assert.match(source,/event\.defaultPrevented/);
  assert.match(source,/event\.target/);
  assert.match(source,/target !== event\.currentTarget/);
  assert.match(source,/target\.closest\?\.\('\[data-arise-default-carousel-nav\]'\)/);
  assert.match(source,/onKeyDown=\{handleKeyDown\}[\s\S]*?\{\.\.\.props\}/,'caller root props remain last');
  const gallery=read('src/pages/showcases/data-display/CarouselShowcase.tsx');
  assert.match(gallery,/const usesNativeControls = version === 'default' \|\| version === 'angular-corner' \|\| version === 'pill' \|\| version === 'tactical-hud' \|\| version === 'compact' \|\| version === 'data-panel' \|\| version === 'energy-shield';/,'only the seven native families covered by the gallery contract receive the gallery layout');
  assert.match(gallery,/className=\{usesNativeControls\s*\?\s*'w-full max-w-xs sm:w-\[calc\(100%_-_6rem\)\]'\s*\+\s*\(version === 'energy-shield' \? ' sm:mx-auto' : ''\)\s*:\s*'w-full max-w-xs'\}/,'seven native gallery families retain the static wide reserve token; only Energy Shield centers');
  assert.equal((gallery.match(/\bsm:mx-auto\b/g) ?? []).length,1,'the wide centering class is scoped to Energy Shield');
  assert.match(gallery,/usesNativeControls \? \([\s\S]*?className="mt-2 flex justify-center gap-4 sm:contents"[\s\S]*?<CarouselPrevious className="max-sm:static max-sm:translate-y-0" \/>[\s\S]*?<CarouselNext className="max-sm:static max-sm:translate-y-0" \/>/,'those narrow native previews use real in-flow navigation controls');
  assert.match(source,/animated = true/);
  assert.match(source,/resolveDefaultCarouselMotionOptions\(\{[\s\S]*?\},?\s*\)/);
  assert.match(source,/shouldJumpDefaultCarousel\([\s\S]*?\[animated, api\]/);
  assert.match(source,/api\?\.scrollTo\(index, jump\(\)\)/);
  assert.match(source,/api\?\.scrollPrev\(jump\(\)\)/);
  assert.match(source,/api\?\.scrollNext\(jump\(\)\)/);
  assert.match(source,/\{\.\.\.props\}/);
});

test('Default native carousel duration policy preserves every caller non-motion option and appends display preference precedence',async()=>{
  const { resolveDefaultCarouselMotionOptions, CAROUSEL_STATIC_MEDIA }=await import('../../src/ui/components/default/carousel-motion.ts');
  const query='(min-width: 800px)',pref='(prefers-reduced-motion: reduce)';
  const original={duration:31,startIndex:1,loop:true,align:'center',watchDrag:false,
    breakpoints:{[CAROUSEL_STATIC_MEDIA]:{active:true,duration:45,slidesToScroll:2},[query]:{duration:20,loop:false},[pref]:{duration:49,align:'start'}}};
  const before=structuredClone(original);
  const normal=resolveDefaultCarouselMotionOptions(original);
  assert.deepEqual(original,before,'caller object untouched');
  assert.equal(normal.duration,31);assert.equal(normal.startIndex,1);assert.equal(normal.loop,true);assert.equal(normal.align,'center');assert.equal(normal.watchDrag,false);
  assert.deepEqual(normal.breakpoints[query],{duration:20,loop:false});
  assert.deepEqual(normal.breakpoints[pref],{duration:49,align:'start'});
  const override=Object.keys(normal.breakpoints).at(-1);
  assert.notEqual(override,CAROUSEL_STATIC_MEDIA,'existing caller query order is preserved');
  assert.equal(override.trim(),CAROUSEL_STATIC_MEDIA,'equivalent native media query');
  assert.deepEqual(Object.keys(normal.breakpoints).slice(0,-1),Object.keys(original.breakpoints));
  assert.deepEqual(normal.breakpoints[CAROUSEL_STATIC_MEDIA],original.breakpoints[CAROUSEL_STATIC_MEDIA]);
  assert.deepEqual(normal.breakpoints[override],{duration:0});
  const merged=Object.assign({},...Object.values(normal.breakpoints));
  assert.deepEqual(merged,{active:true,duration:0,slidesToScroll:2,loop:false,align:'start'},'effective non-motion matching precedence unchanged');
  assert.match(CAROUSEL_STATIC_MEDIA,/prefers-reduced-motion: reduce/);assert.match(CAROUSEL_STATIC_MEDIA,/forced-colors: active/);
  const reversed='(forced-colors: active), (prefers-reduced-motion: reduce)';
  const collisions=resolveDefaultCarouselMotionOptions({breakpoints:{[CAROUSEL_STATIC_MEDIA]:{loop:true},[override]:{loop:false},[reversed]:{active:false,duration:70}}});
  assert.deepEqual(Object.keys(collisions.breakpoints).slice(0,-1),[CAROUSEL_STATIC_MEDIA,override,reversed]);
  assert.deepEqual(collisions.breakpoints[reversed],{active:false,duration:70});
  assert.equal(Object.keys(collisions.breakpoints).at(-1).trim(),CAROUSEL_STATIC_MEDIA);
  assert.notEqual(Object.keys(collisions.breakpoints).at(-1),override);
  assert.deepEqual(resolveDefaultCarouselMotionOptions(undefined),{breakpoints:{[CAROUSEL_STATIC_MEDIA]:{duration:0}}});
});

test('live native command motion toggles do not inject persistent Embla durations',async()=>{
  const { resolveDefaultCarouselMotionOptions, shouldJumpDefaultCarousel, CAROUSEL_STATIC_MEDIA }=await import('../../src/ui/components/default/carousel-motion.ts');
  const width='(min-width: 800px)';
  const caller={duration:35,breakpoints:{[width]:{align:'start'}}};
  const reads=[];
  let preferred=false;
  const owner={matchMedia(query){reads.push(query);return {matches:preferred};}};
  assert.deepEqual([true,false,true].map(animated=>shouldJumpDefaultCarousel(animated,owner)),[false,true,false]);
  assert.deepEqual(reads,[CAROUSEL_STATIC_MEDIA,CAROUSEL_STATIC_MEDIA]);
  assert.equal(shouldJumpDefaultCarousel(true,undefined),false);
  assert.equal(shouldJumpDefaultCarousel(false,undefined),true);
  preferred=true;
  assert.equal(shouldJumpDefaultCarousel(true,owner),true);
  preferred=false;
  assert.equal(shouldJumpDefaultCarousel(true,owner),false);
  assert.deepEqual(resolveDefaultCarouselMotionOptions(caller),{
    duration:35,breakpoints:{[width]:{align:'start'},[CAROUSEL_STATIC_MEDIA]:{duration:0}},
  },'the live animated prop cannot rewrite any caller duration or breakpoint');
});
