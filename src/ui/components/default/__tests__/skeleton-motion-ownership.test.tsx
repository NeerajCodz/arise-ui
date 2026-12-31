import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { compile } from 'tailwindcss';
import * as React from 'react';
import { renderToPipeableStream } from 'react-dom/server';
import test from 'node:test';
import Skeleton, { type SkeletonProps } from '../../../handlers/skeleton';
import { renderPipeableToString } from '../../../core/__tests__/render-pipeable';

const render = (props: SkeletonProps & { type?: 'pulse' | 'wave'; loaded?: boolean }, children?: React.ReactNode) =>
  renderPipeableToString(
    React.createElement(Skeleton, { version: 'default', className: 'h-12 w-32', ...props }, children),
    renderToPipeableStream,
    30_000,
    'actual Default Skeleton motion SSR timed out',
  );
const native = (html: string) => {
  const root = html.match(/<div\b[^>]*aria-busy="true"[^>]*>/)?.[0];
  assert.ok(root, 'actual native busy placeholder');
  assert.match(root, /aria-live="polite"/);
  return root;
};
const pulse = /\b(?:animate-pulse|arise-skeleton__default-pulse)\b/;
const wave = /class="arise-skeleton__wave" aria-hidden="true"/;

test('actual Default Skeleton pulse respects both public opt-outs without a native prop leak', async () => {
  const on = native(await render({ effects: 'on', style: { height: 37 } }));
  assert.match(on, pulse, 'normal generated pulse remains');
  for (const props of [{ animated: false }, { effects: 'off' }]) {
    const off = native(await render({ ...props, style: { height: 37 } }));
    assert.doesNotMatch(off, pulse, 'generated pulse is absent when explicitly disabled');
    assert.doesNotMatch(off, /\s(?:animated|effects)=/);
    assert.match(off, /data-type="pulse"/);
    assert.match(off, /height:37px/);
  }
});

test('actual Default Skeleton wave keeps its native type/shape while only its generated decoration opts out', async () => {
  const on = await render({ type: 'wave' });
  assert.match(on, wave);
  for (const props of [{ animated: false }, { effects: 'off' }]) {
    const html = await render({ type: 'wave', ...props });
    assert.match(native(html), /data-type="wave"/);
    assert.doesNotMatch(html, wave);
  }
});

test('legal raw native Skeleton keeps sole HTML while genuinely conflicting caller children still throw', async () => {
  const raw = { dangerouslySetInnerHTML: { __html: '<b data-native-raw="kept">Raw native body</b>' } };
  for (const type of ['pulse', 'wave'] as const) {
    const markup = await render({ type, ...raw });
    assert.match(native(markup), new RegExp('data-type="' + type + '"'));
    assert.match(markup, /<b data-native-raw="kept">Raw native body<\/b>/);
    assert.doesNotMatch(markup, wave);
  }
  await assert.rejects(render({ type: 'wave', ...raw }, 'Real conflicting caller child'), /Can only set one of/);
});

test('explicit native caller animation styles and completed caller content survive the owned motion gate', async () => {
  const html = await render({
    animated: false,
    className: 'h-12 w-32 animate-bounce',
    style: { animation: 'caller 800ms linear infinite', borderRadius: 6 },
  });
  const host = native(html);
  assert.match(host, /\banimate-bounce\b/);
  assert.match(host, /animation:caller 800ms linear infinite/);
  assert.match(host, /border-radius:6px/);
  const loaded = await render(
    { type: 'wave', loaded: true },
    React.createElement('button', { type: 'button' }, 'Completed caller content'),
  );
  assert.match(loaded, /<button type="button">Completed caller content<\/button>/);
  assert.doesNotMatch(loaded, /aria-busy|arise-skeleton__wave/);
});

test('actual locked Default pulse CSS keeps normal timing and system-color static treatment', async () => {
  const req = createRequire(import.meta.url);
  const upstream = readFileSync(req.resolve('tailwindcss/theme.css'), 'utf8');
  const source = readFileSync(new URL('../../../styles/skeleton-motion.css', import.meta.url), 'utf8');
  const css = (await compile(upstream + '\n' + source + '\n@tailwind utilities;')).build(['animate-bounce']);
  assert.match(css, /@layer components\s*\{[\s\S]*?:where\(\.arise-skeleton__default-pulse\)\s*\{[\s\S]*?animation:\s*var\(--animate-pulse,\s*arise-skeleton-default-pulse\s+2s\s+cubic-bezier\(0\.4,\s*0,\s*0\.6,\s*1\)\s+infinite\)/);
  assert.match(css, /@media \(forced-colors: active\)\s*\{[\s\S]*?:where\(\.arise-skeleton__default-pulse\)\s*\{\s*animation:\s*none;/);
  assert.match(css, /\.animate-bounce\s*\{\s*animation:\s*var\(--animate-bounce\)/, 'caller utility still compiles in its priority layer');
});

test('actual browser oracle rejects duplicate motion, replaced scope, and quiet geometry drift', async () => {
  const { assertDefaultSkeletonReceipt } = await import('../../../../../scripts/default-skeleton-motion-browser.mjs');
  const a = (name: string, duration: number) => ({ name, duration, state: 'running', infinite: true, ownsTarget: true });
  const host = (type: 'pulse' | 'wave') => ({
    tag: 'DIV', type, busy: 'true', live: 'polite', tabIndex: null, leaked: false, box: [96,28], opacity: 1,
    animations: type === 'pulse' ? [a('pulse', 2000)] : [],
    wave: type === 'wave' ? { aria: 'true', display: 'block', animations: [a('arise-skeleton-wave',1800)] } : null,
  });
  const normal = { pulse: host('pulse'), wave: host('wave'), width: 320, client: 305, scroll: 305, reduced: false, forced: false };
  assert.equal(assertDefaultSkeletonReceipt(normal, 'normal', 'positive').width,320);
  assert.throws(()=>assertDefaultSkeletonReceipt({...normal,scroll:318},'normal','clipped'),/viewport overflow/);
  const dup = structuredClone(normal);
  dup.pulse.animations.push(a('pulse',2000));
  assert.throws(()=>assertDefaultSkeletonReceipt(dup,'normal','duplicate'),/one generated native pulse/);
  const native = structuredClone(normal);
  native.pulse.animations[0].ownsTarget = false;
  assert.throws(()=>assertDefaultSkeletonReceipt(native,'normal','wrong target'),/owned by its decoration/);
  const off = structuredClone(normal);
  off.pulse.animations = [];
  off.wave.wave = null;
  assert.doesNotThrow(()=>assertDefaultSkeletonReceipt(off,'opt-out','quiet',normal));
  const moved = structuredClone(off);
  moved.pulse.box[1]++;
  assert.throws(()=>assertDefaultSkeletonReceipt(moved,'opt-out','changed size',normal),/identical quiet geometry/);
  const forced = structuredClone(off);
  forced.wave.wave = {aria:'true',display:'block',animations:[]};
  forced.forced = true;
  assert.throws(()=>assertDefaultSkeletonReceipt(forced,'media','visible decoration'),/decoration suppressed/);
});
