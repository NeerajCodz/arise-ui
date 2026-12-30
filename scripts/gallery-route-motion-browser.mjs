import assert from 'node:assert/strict';

// This initializer is evaluated before the production page loads so it can
// also catch an unwanted first-paint route animation.
export function recordRouteMotion() {
  const events = [];
  const listener = (event) => {
    const target = document.querySelector('main.arise-docs-main > div');
    if (event.target !== target || event.pseudoElement) return;
    const animation = target.getAnimations().find((entry) => entry.animationName === event.animationName);
    events.push({
      type: event.type,
      name: event.animationName,
      pathname: location.pathname,
      duration: animation?.effect?.getTiming().duration,
      frames: animation?.effect?.getKeyframes().map(({ opacity, transform }) => {
        const matrix = new DOMMatrixReadOnly(transform === 'none' ? undefined : transform);
        return { opacity, x: matrix.m41, y: matrix.m42, unitScale: matrix.m11 === 1 && matrix.m22 === 1 };
      }),
    });
  };
  for (const event of ['animationstart', 'animationend']) document.addEventListener(event, listener);
  window.__ariseRouteMotionEvents = events;
}

function routeSnapshot() {
  const wrapper = document.querySelector('main.arise-docs-main > div');
  const style = getComputedStyle(wrapper);
  return {
    path: location.pathname,
    system: wrapper.querySelectorAll('.arise-system-preview').length,
    catalog: wrapper.querySelectorAll('.arise-docs-catalog').length,
    animations: wrapper.getAnimations().length,
    opacity: style.opacity,
    transform: style.transform,
    events: window.__ariseRouteMotionEvents,
  };
}

export async function assertGalleryRouteMotion({ evaluate, click, poll, settle, setMedia }) {
  const read = () => evaluate('(' + routeSnapshot.toString() + ')()');
  // The caller has waited for the initial production route to mount.
  const initial = await read();
  assert.equal(initial.path, '/ui/system');
  assert.equal(initial.system, 1);
  assert.deepEqual(initial.events, [], 'direct route load must not play an entrance');

  await click('.arise-system-preview__back');
  const entered = await poll('gallery route entrance finishes', async () => {
    const state = await read();
    return state.path === '/ui' && state.events.some(({ type }) => type === 'animationend') ? state : null;
  });
  assert.equal(entered.catalog, 1, 'new gallery content must be present');
  assert.equal(entered.system, 0, 'old route must not remain interactive');
  assert.deepEqual(entered.events.map(({ type, name, pathname }) => [type, name, pathname]), [
    ['animationstart', 'arise-gallery-route-entry', '/ui'],
    ['animationend', 'arise-gallery-route-entry', '/ui'],
  ]);
  const [start] = entered.events;
  assert.ok(start.duration > 0 && start.duration <= 220, 'entry must be brief');
  assert.equal(start.frames.length, 2);
  assert.ok(Number(start.frames[0].opacity) >= 0.85 && Number(start.frames[0].opacity) < 1,
    'incoming content must remain legible while moving');
  assert.ok(start.frames[0].y > 0 && start.frames[0].y <= 8, 'entry shift must stay within eight pixels');
  assert.ok(start.frames.every(({ x, unitScale }) => x === 0 && unitScale), 'no sideways shift or scaling');
  assert.equal(Number(start.frames[1].opacity), 1);
  assert.equal(start.frames[1].y, 0);
  assert.equal(entered.animations, 0, 'the route must not retain an active animation');

  await setMedia(false, true);
  await click('.arise-docs-index-link[href="/ui/system"]');
  await poll('System UI after reduced-motion link navigation', async () => {
    const state = await read();
    return state.path === '/ui/system' && state.system === 1 && state.catalog === 0;
  });
  await settle();
  const reduced = await read();
  assert.equal(reduced.animations, 0);
  assert.equal(reduced.opacity, '1');
  assert.equal(reduced.transform, 'none');
  assert.deepEqual(reduced.events, entered.events, 'reduced-motion route must emit no extra CSS animation');
  await setMedia(false, false);
}
