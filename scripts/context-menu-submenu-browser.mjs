import assert from 'node:assert/strict';
import { assertBrowserOutline, assertForcedFocus, assertOutlinePixels, outlinePoints, outlineWitnesses } from './outline-pixel-contract.mjs';

const source = '[data-showcase-family="angular-corner"] [data-context-menu-showcase-trigger]';
const menu = '[data-context-menu-showcase-menu][data-state="open"]';
const trigger = '[data-context-menu-showcase-subtrigger]';
const submenu = '[data-context-menu-showcase-submenu][data-state="open"]';
const child = '[data-context-menu-showcase-subitem]';
const cuts = [8, 8, 8, 8];

function beginContextMenuTrace(source, trigger, child) {
  const el = document.querySelector(source);
  if (!el) throw Error('Angular Context Menu trigger missing');
  el.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' });
  el.focus({ preventScroll: true });
  const { left, top, width, height } = el.getBoundingClientRect();
  const x = left + width / 2, y = top + height / 2;
  if (document.activeElement !== el || !el.contains(document.elementFromPoint(x, y))) throw Error('Angular Context Menu trigger not actionable');
  const events = [];
  const capture = event => {
    const node = event.target;
    if (!(node instanceof Element)) return;
    if (event.type === 'contextmenu' && el.contains(node)) events.push(['right-click', event.isTrusted]);
    if (event.type === 'keydown' && event.key === 'ArrowRight' && node.matches(trigger)) events.push(['ArrowRight', event.isTrusted]);
    if (event.type === 'keydown' && event.key === 'Escape' && node.matches(child)) events.push(['Escape', event.isTrusted]);
  };
  const types = ['contextmenu', 'keydown'];
  for (const type of types) document.addEventListener(type, capture, true);
  window.__ariseContextSubmenuTrace = {
    events, dispose() { for (const type of types) document.removeEventListener(type, capture, true); },
  };
  return { x, y };
}

function finishContextMenuTrace() {
  const trace = window.__ariseContextSubmenuTrace;
  trace?.dispose();
  delete window.__ariseContextSubmenuTrace;
  return trace?.events;
}

function inspectSubmenu(source, menu, trigger, submenu, child) {
  const start = document.querySelector(source), root = document.querySelector(menu);
  const toggle = root?.querySelector(trigger), panel = document.querySelector(submenu);
  if (!start || !root || !toggle || !panel) return null;
  const item = panel.querySelector(child);
  const bounds = panel.getBoundingClientRect();
  const { left, top, width, height } = bounds;
  const css = getComputedStyle(panel), frame = getComputedStyle(panel, '::before');
  const labelsInside = [...panel.querySelectorAll('[role="menuitem"]')].map(node => {
    const range = document.createRange();
    range.selectNodeContents(node);
    const rects = [...range.getClientRects()];
    return node.textContent.trim() !== '' && rects.length > 0 && rects.every(rect =>
      rect.left >= bounds.left && rect.right <= bounds.right && rect.top >= bounds.top && rect.bottom <= bounds.bottom);
  });
  return {
    portals: !start.closest('[data-showcase-family]').contains(root) && !root.contains(panel),
    roles: [toggle.getAttribute('role'), panel.getAttribute('role'), item?.getAttribute('role')],
    labels: [toggle.getAttribute('aria-haspopup'), toggle.getAttribute('aria-expanded'),
      toggle.id, panel.getAttribute('aria-labelledby'), toggle.getAttribute('aria-controls'), panel.id],
    activeChild: document.activeElement === item,
    frame: [panel.classList.contains('cyber-shape-frame'), css.getPropertyValue('--cyber-border-width').trim(),
      ...['tl', 'tr', 'br', 'bl'].map(corner => css.getPropertyValue('--cyber-cut-' + corner).trim() === 'var(--corner)'
        ? css.getPropertyValue('--corner').trim() : css.getPropertyValue('--cyber-cut-' + corner).trim())],
    box: { left, top, width, height }, viewport: [innerWidth, innerHeight], dpr: devicePixelRatio,
    fit: {
      room: Number.parseFloat(css.getPropertyValue('--radix-context-menu-content-available-width')),
      maxWidth: Number.parseFloat(css.maxWidth),
      wrap: css.overflowWrap,
      labelsInside,
    },
    animation: css.animationName, pendingAnimation: panel.getAnimations().some(a => a.playState === 'running' || a.pending),
    forced: matchMedia('(forced-colors: active)').matches,
    reduced: matchMedia('(prefers-reduced-motion: reduce)').matches,
    originalPaint: frame.backgroundColor,
  };
}

function inspectSubmenuPlacement(source, menu, trigger, submenu) {
  const origin = document.querySelector(source), root = document.querySelector(menu);
  const panel = document.querySelector(submenu), toggle = root?.querySelector(trigger);
  const rect = el => {
    const r = el.getBoundingClientRect();
    return [r.left, r.top, r.right, r.bottom, r.width, r.height];
  };
  const inspect = el => {
    if (!el) return null;
    const wrapper = el.closest('[data-radix-popper-content-wrapper]');
    const style = wrapper?.style;
    return { rect: rect(el), side: el.dataset.side, align: el.dataset.align,
      popper: wrapper && { rect: rect(wrapper), transform: style.transform,
        measuring: /-200%/.test(style.transform),
        available: ['width', 'height'].map(axis => style.getPropertyValue('--radix-popper-available-' + axis)) } };
  };
  return { origin: inspect(origin), root: inspect(root), toggle: inspect(toggle), panel: inspect(panel),
    viewport: [innerWidth, innerHeight, document.documentElement.clientWidth, document.documentElement.clientHeight],
    visualViewport: window.visualViewport && [visualViewport.offsetLeft, visualViewport.offsetTop, visualViewport.width, visualViewport.height],
    scroll: [scrollX, scrollY], activeChild: panel?.contains(document.activeElement) };
}

function describeOffscreenProbes(frame) {
  const { box, viewport } = frame;
  const [w, h] = viewport;
  const outside = outlineWitnesses(box, cuts, 1).flatMap(probe =>
    outlinePoints(probe).filter(([x, y]) => x < 0 || y < 0 || x >= w || y >= h)
      .map(point => ({ label: probe.label, kind: probe.thickness ? 'thickness' : probe.painted ? 'stroke' : 'clear', point })));
  return { frameInside: box.left >= 0 && box.top >= 0 && box.left + box.width <= w && box.top + box.height <= h,
    outsideCount: outside.length, firstOutside: outside.slice(0, 12) };
}

// Compare original forced-color pixels to the same menu with only its ring
// paint removed. Keep the Radix portal, layout, clip-path and focus untouched.
async function forcedOutline(send, call, settle, read, state) {
  const marker = 'data-arise-submenu-ring-probe';
  const probes = outlineWitnesses(state.box, cuts, 1);
  const samples = probes.map(probe => ({ points: outlinePoints(probe), sum: Boolean(probe.thickness) }));
  assert.ok(samples.every(({ points }) => points.length && points.every(([x, y]) =>
    x >= 0 && y >= 0 && x < state.viewport[0] && y < state.viewport[1])), 'forced submenu perimeter is clipped');
  const capture = async () => (await send('Page.captureScreenshot', {
    format: 'png', fromSurface: true, captureBeyondViewport: false,
  })).data;
  const actual = await capture();
  try {
    await call((selector, marker) => {
      const el = document.querySelector(selector);
      if (!el || document.getElementById(marker)) throw Error('missing submenu or probe collision');
      el.setAttribute(marker, '');
      const css = document.createElement('style');
      css.id = marker;
      css.textContent = '[' + marker + ']::before{background-color:transparent!important}';
      document.head.append(css);
    }, submenu, marker);
    await settle();
    const peer = await read();
    assert.deepEqual([peer.box, peer.frame, peer.activeChild], [state.box, state.frame, true]);
    assert.match(peer.originalPaint, /^(?:transparent|rgba\(0, 0, 0, 0\))$/);
    const values = await call(async (images, expected, samples) => {
      const readImage = async data => {
        const bitmap = await createImageBitmap(new Blob([Uint8Array.from(atob(data), c => c.charCodeAt(0))], { type: 'image/png' }));
        try {
          const [w, h] = expected;
          if (bitmap.width !== w || bitmap.height !== h) throw Error('submenu screenshot viewport mismatch');
          const canvas = document.createElement('canvas');
          canvas.width = w; canvas.height = h;
          const context = canvas.getContext('2d');
          context.drawImage(bitmap, 0, 0);
          return context.getImageData(0, 0, w, h).data;
        } finally { bitmap.close(); }
      };
      const [a, b] = await Promise.all(images.map(readImage));
      return samples.map(({ points, sum }) => {
        const contrast = points.map(([x, y]) => {
          const i = (y * expected[0] + x) * 4;
          return Math.max(...[0, 1, 2].map(channel => Math.abs(a[i + channel] - b[i + channel])));
        });
        return sum ? contrast.reduce((total, value) => total + value, 0) : Math.max(...contrast);
      });
    }, [actual, await capture()], state.viewport, samples);
    assertOutlinePixels(probes, values, 'actual forced CanvasText submenu perimeter');
  } finally {
    await call((selector, marker) => {
      document.querySelector(selector)?.removeAttribute(marker);
      document.getElementById(marker)?.remove();
    }, submenu, marker);
    await settle();
  }
}

export async function assertGalleryContextSubmenu({ send, evaluate, poll, settle, viewport, setMedia, visit }) {
  const call = (fn, ...args) => evaluate('(' + fn.toString() + ')(' + args.map(arg => JSON.stringify(arg)).join(',') + ')');
  const read = () => call(inspectSubmenu, source, menu, trigger, submenu, child);
  const visible = selector => call(selector => Boolean(document.querySelector(selector)), selector);
  const focused = selector => call(selector => document.activeElement?.matches(selector), selector);
  const focusInside = selector => call(selector => document.querySelector(selector)?.contains(document.activeElement), selector);
  async function key(name, code) {
    const data = { key: name, code: name, windowsVirtualKeyCode: code, nativeVirtualKeyCode: code };
    await send('Input.dispatchKeyEvent', { type: 'keyDown', ...data });
    await send('Input.dispatchKeyEvent', { type: 'keyUp', ...data });
  }
  try {
    await viewport(1440);
    await setMedia(false, false);
    await visit('/ui/context-menu', 'Boolean(document.querySelector(' + JSON.stringify(source) + '))');
    for (const width of [1440, 320]) {
      await viewport(width);
      for (const forced of [false, true]) {
        await setMedia(forced, forced);
        const point = await call(beginContextMenuTrace, source, trigger, child);
        await send('Input.dispatchMouseEvent', { type: 'mousePressed', ...point, button: 'right', clickCount: 1 });
        await send('Input.dispatchMouseEvent', { type: 'mouseReleased', ...point, button: 'right', clickCount: 1 });
        await poll('native Angular Context Menu root with submenu trigger and focus', async () =>
          await visible(menu + ' ' + trigger) && await focusInside(menu));
        assert.equal(await visible(submenu), false, 'submenu starts closed after the native context click');
        await key('End', 35);
        await poll('native menu End moves to the submenu trigger', () => focused(trigger));
        await key('ArrowRight', 39);
        await poll('native ArrowRight opens and focuses the Angular submenu Portal', async () =>
          await visible(submenu + ' ' + child) && await focusInside(submenu));
        await key('Home', 36);
        const state = await poll('actual Angular submenu child focused, portal settled', async () => {
          const reading = await read();
          return reading?.activeChild && !reading.pendingAnimation && reading;
        });
        assert.equal(state.portals, true, 'Angular root and submenu retain distinct real portals');
        assert.deepEqual(state.roles, ['menuitem', 'menu', 'menuitem']);
        const [hasPopup, expanded, triggerId, labelledBy, controls, contentId] = state.labels;
        assert.ok(triggerId && contentId && triggerId !== contentId);
        assert.deepEqual([hasPopup, expanded, labelledBy, controls], ['menu', 'true', triggerId, contentId]);
        assert.deepEqual(state.frame, [true, '1px', '8px', '8px', '8px', '8px']);
        assert.deepEqual([state.viewport[0], state.dpr, state.forced, state.reduced], [width, 1, forced, forced]);
        let sampledFrame = state;
        const inspectOutline = async expression => {
          const result = await evaluate(expression);
          if (result?.box && Array.isArray(result.viewport) && typeof result.focus === 'boolean') sampledFrame = result;
          return result;
        };
        try {
          if (forced) {
            assert.equal(state.animation, 'none', 'actual open submenu honors reduced motion');
            await assertForcedFocus(evaluate, { selector: submenu, pseudo: '::before', minWidth: 1, focused: false });
            await forcedOutline(send, call, settle, read, state);
          } else await assertBrowserOutline(send, inspectOutline, { selector: submenu, cuts, stroke: 1, scroll: false });
        } catch (error) {
          try {
            const live = await call(inspectSubmenuPlacement, source, menu, trigger, submenu);
            console.error('DIAGNOSTIC: native Context Menu submenu contour placement', JSON.stringify({
              width, forced, acceptedBox: state.box, sampledBox: sampledFrame.box, sampledViewport: sampledFrame.viewport,
              ...describeOffscreenProbes(sampledFrame), live,
            }));
          } catch (diagnosticError) {
            console.error('DIAGNOSTIC: native submenu placement unavailable:', diagnosticError?.message);
          }
          throw error;
        }
        // Recheck the native room after paint; do not constrain the captured
        // layout from the harness or exempt an offscreen contour sample.
        const fit = await read();
        assert.ok(fit.box.left >= 4 && fit.box.left + fit.box.width <= width - 4,
          'actual submenu keeps its 4px stock viewport gutter');
        assert.ok(fit.fit.room > 0 && fit.box.width <= fit.fit.room + 0.125 &&
          Math.abs(fit.fit.maxWidth - fit.fit.room) <= 0.125, 'actual border box respects Radix available width');
        assert.equal(fit.fit.wrap, 'anywhere');
        assert.deepEqual(fit.fit.labelsInside, [true, true], 'both native menu item labels fit inside the submenu');
        await key('Escape', 27);
        await poll('native Escape closes both menus and restores the original caller trigger', async () =>
          !(await visible(menu)) && !(await visible(submenu)) && await focused(source));
        assert.deepEqual(await call(finishContextMenuTrace), [['right-click', true], ['ArrowRight', true], ['Escape', true]]);
      }
    }
  } finally {
    await call(finishContextMenuTrace);
    await viewport(1440);
    await setMedia(false, false);
  }
}
