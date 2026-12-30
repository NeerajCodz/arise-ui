import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { setImmediate } from 'node:timers/promises';
import test from 'node:test';

const read = name => readFileSync(new URL('../../src/pages/showcases/_components/' + name, import.meta.url), 'utf8');

test('the grid keeps each family and its real component mounted across previews', () => {
  const grid = read('VersionGrid.tsx');
  assert.match(grid, /key=\{version\}/);
  assert.match(grid, /data-showcase-family=\{version\}/);
  assert.doesNotMatch(grid, /key=\{.*(?:isAnimating|animationDirection|animationRequest)/);
  assert.doesNotMatch(grid, /AnimatePresence|initial="hidden"/);
  assert.match(grid, /data-showcase-preview[^>]*>\s*\{renderComponent\(version\)\}/s);
});

test('animation controls replace requests instead of locking focus or racing a timeout', () => {
  const template = read('ShowcaseTemplate.tsx');
  const header = read('ShowcaseHeader.tsx');
  assert.doesNotMatch(template, /\bsetTimeout\b/);
  assert.match(template, /current\?\.id === id \? null : current/);
  assert.doesNotMatch(header, /disabled=\{isAnimating\}/);
  assert.match(header, /data-preview-motion="in"/);
  assert.match(header, /data-preview-motion="out"/);
});

class Media extends EventTarget {
  constructor(matches) {
    super();
    this.matches = matches;
  }
  set(matches) {
    this.matches = matches;
    this.dispatchEvent(new Event('change'));
  }
}

class Animation {
  calls = 0;
  finished = new Promise((resolve, reject) => {
    this.resolve = resolve;
    this.reject = reject;
  });
  finish() { this.resolve(this); }
  cancel() { this.calls++; this.reject(Error('cancelled')); }
}

function fixture(count = 3, normal = true, forced = false) {
  const motion = new Media(normal);
  const colors = new Media(forced);
  const media = query => {
    if (query === '(prefers-reduced-motion: no-preference)') return motion;
    if (query === '(forced-colors: active)') return colors;
    throw Error('Unexpected query: ' + query);
  };
  const calls = [];
  const targets = Array.from({ length: count }, (_, index) => ({
    animate(frames, options) {
      const animation = new Animation();
      calls.push({ index, frames, options, animation });
      return animation;
    },
  }));
  return { calls, targets, motion, colors, media };
}
const load = async () => (await import('../../src/pages/showcases/_components/showcase-preview-motion.ts')).playShowcasePreview;
const flush = () => setImmediate();

test('every mounted family gets a bounded entrance and completion waits for every finish', async () => {
  const play = await load();
  const { targets, media, calls, motion, colors } = fixture(21);
  let done = 0;
  const cleanup = play(targets, 'in', media, () => done++);
  assert.equal(calls.length, 21);
  assert.deepEqual(calls.map(c => c.index), Array.from({ length: 21 }, (_, i) => i));
  for (const { frames, options } of calls) {
    assert.ok(options.duration > 0 && options.duration <= 260);
    assert.equal(options.fill, 'none');
    assert.equal(options.iterations, 1);
    assert.ok(frames[0].opacity >= .85 && frames[0].opacity < 1);
    assert.match(frames[0].transform, /^translateY\([1-8]px\)$/);
    assert.deepEqual(frames.at(-1), { opacity: 1, transform: 'none' });
    for (const frame of frames) assert.ok(Object.keys(frame).every(name => ['opacity', 'transform', 'offset'].includes(name)));
  }
  calls.slice(0, -1).forEach(({ animation }) => animation.finish());
  await flush();
  assert.equal(done, 0);
  calls.at(-1).animation.finish();
  await flush();
  assert.equal(done, 1);
  assert.ok(calls.every(({ animation }) => animation.calls === 1));
  motion.set(false);
  motion.set(true);
  colors.set(true);
  colors.set(false);
  cleanup();
  assert.equal(done, 1);
  assert.equal(calls.length, 21);
});

test('exit preview briefly moves upward but restores full opacity and layout', async () => {
  const play = await load();
  const { targets, media, calls } = fixture(1);
  let done = 0;
  play(targets, 'out', media, () => done++);
  const [{ frames, options, animation }] = calls;
  assert.ok(options.duration > 0 && options.duration <= 260);
  assert.deepEqual(frames[0], { opacity: 1, transform: 'none' });
  assert.ok(frames[1].opacity >= .85 && frames[1].opacity < 1);
  assert.match(frames[1].transform, /^translateY\(-[1-8]px\)$/);
  assert.deepEqual(frames.at(-1), { opacity: 1, transform: 'none' });
  animation.finish();
  await flush();
  assert.equal(done, 1);
});

for (const [normal, forced] of [[false, false], [true, true], [false, true]]) {
  test('ineligible request remains static after restoring preferences: ' + normal + '/' + forced, async () => {
    const play = await load();
    const { targets, media, calls, motion, colors } = fixture(3, normal, forced);
    let done = 0;
    const cleanup = play(targets, 'in', media, () => done++);
    assert.equal(calls.length, 0);
    assert.equal(done, 1);
    motion.set(true);
    colors.set(false);
    cleanup?.();
    await flush();
    assert.equal(done, 1);
    assert.equal(calls.length, 0);
  });
}

for (const preference of ['motion', 'colors']) {
  test(preference + ' change cancels an active preview exactly once with no replay', async () => {
    const play = await load();
    const f = fixture();
    let done = 0;
    const cleanup = play(f.targets, 'in', f.media, () => done++);
    const query = f[preference];
    const previous = query.matches;
    query.set(!previous);
    query.set(previous);
    await flush();
    assert.equal(done, 1);
    assert.equal(f.calls.length, 3);
    assert.ok(f.calls.every(({ animation }) => animation.calls === 1));
    cleanup();
    assert.equal(done, 1);
  });
}

test('replacing or unmounting a pending request cancels without emitting stale completion', async () => {
  const play = await load();
  const { targets, media, calls, motion } = fixture();
  let older = 0, newer = 0;
  const previous = play(targets, 'in', media, () => older++);
  previous();
  const current = play(targets, 'out', media, () => newer++);
  assert.equal(calls.length, 6);
  assert.ok(calls.slice(0, 3).every(({ animation }) => animation.calls === 1));
  await flush();
  assert.equal(older, 0);
  assert.equal(newer, 0);
  motion.set(false);
  await flush();
  assert.equal(older, 0);
  assert.equal(newer, 1);
  current();
});

test('eligibility is rechecked even if media changes during the last animation setup', async () => {
  const play = await load();
  const { targets, media, calls, motion } = fixture(3);
  const animate = targets.at(-1).animate;
  targets.at(-1).animate = (...args) => {
    const animation = animate(...args);
    // Model the new media value before the queued change event arrives.
    motion.matches = false;
    return animation;
  };
  let done = 0;
  play(targets, 'in', media, () => done++);
  assert.equal(done, 1);
  assert.ok(calls.every(({ animation }) => animation.calls === 1));
  await flush();
  assert.equal(done, 1);
});

test('partial native animation failure cancels already-started faces and settles safely', async () => {
  const play = await load();
  const { targets, media, calls } = fixture(3);
  targets[1].animate = () => { throw Error('unsupported'); };
  let done = 0;
  play(targets, 'in', media, () => done++);
  await flush();
  assert.equal(calls.length, 1);
  assert.equal(calls[0].animation.calls, 1);
  assert.equal(done, 1);
});

test('empty or unsupported browser boundaries complete without arming animation', async () => {
  const play = await load();
  for (const f of [fixture(0), fixture(3)]) {
    if (f.targets.length === 3) {
      f.targets[0].animate = undefined;
    }
    let done = 0;
    play(f.targets, 'in', f.media, () => done++);
    assert.equal(f.calls.length, 0);
    assert.equal(done, 1);
  }
  const f = fixture(1);
  f.motion.addEventListener = undefined;
  let done = 0;
  play(f.targets, 'out', f.media, () => done++);
  assert.equal(f.calls.length, 0);
  assert.equal(done, 1);
});
