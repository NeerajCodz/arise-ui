import assert from 'node:assert/strict';
import test from 'node:test';
import { armGalleryRouteEntrance } from '../../apps/ui/src/gallery-route-motion.ts';

// These native EventTargets only supply the DOM boundaries used by the
// helper. The actual CSS animation and navigation are verified in Chromium.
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

class Wrapper extends EventTarget {
  attributes = new Map();
  setAttribute(name, value) { this.attributes.set(name, value); }
  removeAttribute(name) { this.attributes.delete(name); }
  hasAttribute(name) { return this.attributes.has(name); }
}

const animated = 'arise-gallery-route-entry';
function fixture(normal = true, forced = false) {
  const wrapper = new Wrapper();
  const motion = new Media(normal);
  const colors = new Media(forced);
  const matchMedia = query => {
    if (query === '(prefers-reduced-motion: no-preference)') return motion;
    if (query === '(forced-colors: active)') return colors;
    throw Error('Unexpected query: ' + query);
  };
  const marker = () => wrapper.hasAttribute('data-enter');
  return { wrapper, motion, colors, matchMedia, marker };
}

function terminal(wrapper, type, animationName = animated, pseudoElement = '') {
  wrapper.dispatchEvent(Object.assign(new Event(type), { animationName, pseudoElement }));
}

for (const [normal, forced] of [[false, false], [true, true], [false, true]]) {
  test('ineligible navigation stays static after media restoration: ' + normal + '/' + forced, () => {
    const { wrapper, motion, colors, matchMedia, marker } = fixture(normal, forced);
    assert.equal(armGalleryRouteEntrance(wrapper, matchMedia), undefined);
    assert.equal(marker(), false);
    motion.set(true);
    colors.set(false);
    assert.equal(marker(), false);
  });
}

test('completed entrance is consumed only by its own non-pseudo animation', () => {
  const { wrapper, motion, colors, matchMedia, marker } = fixture();
  const cleanup = armGalleryRouteEntrance(wrapper, matchMedia);
  assert.equal(marker(), true);
  terminal(wrapper, 'animationend', 'another-animation');
  terminal(wrapper, 'animationend', animated, '::before');
  assert.equal(marker(), true);
  terminal(wrapper, 'animationend');
  assert.equal(marker(), false);
  motion.set(false);
  motion.set(true);
  colors.set(true);
  colors.set(false);
  assert.equal(marker(), false);
  // A stale cleanup must not consume a subsequent independent entrance.
  const next = armGalleryRouteEntrance(wrapper, matchMedia);
  cleanup();
  assert.equal(marker(), true);
  next();
  assert.equal(marker(), false);
});

test('cancelled entrance is consumed and cannot replay after restoring media', () => {
  const { wrapper, motion, colors, matchMedia, marker } = fixture();
  const cleanup = armGalleryRouteEntrance(wrapper, matchMedia);
  assert.equal(marker(), true);
  terminal(wrapper, 'animationcancel', 'another-animation');
  assert.equal(marker(), true);
  terminal(wrapper, 'animationcancel');
  assert.equal(marker(), false);
  motion.set(false);
  motion.set(true);
  colors.set(true);
  colors.set(false);
  assert.equal(marker(), false);
  cleanup();
});

for (const preference of ['motion', 'colors']) {
  test(preference + ' eligibility change consumes a pending entrance immediately', () => {
    const { wrapper, motion, colors, matchMedia, marker } = fixture();
    const cleanup = armGalleryRouteEntrance(wrapper, matchMedia);
    assert.equal(marker(), true);
    const media = preference === 'motion' ? motion : colors;
    const previous = media.matches;
    media.set(!previous);
    assert.equal(marker(), false);
    media.set(previous);
    assert.equal(marker(), false);
    cleanup();
  });
}

test('a queued media event consumes entry even if eligibility has already returned', () => {
  const { wrapper, motion, matchMedia, marker } = fixture();
  const cleanup = armGalleryRouteEntrance(wrapper, matchMedia);
  assert.equal(marker(), true);
  // Simulate a disable/enable sequence before the queued event is delivered.
  motion.matches = false;
  motion.matches = true;
  motion.dispatchEvent(new Event('change'));
  assert.equal(marker(), false);
  cleanup();
});

test('route replacement disposes the pending entrance before media restoration', () => {
  const { wrapper, motion, colors, matchMedia, marker } = fixture();
  const cleanup = armGalleryRouteEntrance(wrapper, matchMedia);
  assert.equal(marker(), true);
  cleanup();
  assert.equal(marker(), false);
  motion.set(false);
  motion.set(true);
  colors.set(true);
  colors.set(false);
  assert.equal(marker(), false);
});

test('no entrance on a legacy browser that cannot observe preferences', () => {
  const { wrapper, motion, colors, matchMedia, marker } = fixture();
  motion.addEventListener = undefined;
  assert.equal(armGalleryRouteEntrance(wrapper, matchMedia), undefined);
  assert.equal(marker(), false);
  colors.set(true);
  colors.set(false);
  assert.equal(marker(), false);
});
