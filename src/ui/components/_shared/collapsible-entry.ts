import type { ForwardedRef } from 'react';

const ACTIVE_ENTRY = 'data-arise-collapsible-entry-active';
const ENTRY_ANIMATION = 'arise-collapsible-enter';

/** The current native open lifetime, never a second source of disclosure state. */
export function createCollapsibleEntryGate(initiallyOpen: boolean) {
  let open = initiallyOpen;
  let armed = false;
  return {
    update(actualOpen: boolean, sawClosed: boolean, eligible: boolean) {
      const newlyOpened = actualOpen && (!open || sawClosed);
      open = actualOpen;
      if (!open) armed = false;
      else if (newlyOpened) armed = eligible;
      return armed;
    },
    consume() {
      armed = false;
      return armed;
    },
  };
}

/** Compose the eligible native host ref without replacing the caller's React 19 cleanup. */
export function attachCollapsibleNativeRef<T>(
  local: { current: T | null },
  caller: ForwardedRef<T>,
  node: T | null,
): (() => void) | undefined {
  const previous = local.current;
  local.current = node;
  if (node === null) {
    if (typeof caller === 'function') caller(null);
    else if (caller?.current === previous) caller.current = null;
    return;
  }

  let callerCleanup: unknown;
  if (typeof caller === 'function') callerCleanup = caller(node);
  else if (caller) caller.current = node;

  let cleaned = false;
  return () => {
    if (cleaned) return;
    cleaned = true;
    if (local.current === node) local.current = null;
    if (typeof callerCleanup === 'function') callerCleanup();
    else if (typeof caller === 'function') caller(null);
    else if (caller?.current === node) caller.current = null;
  };
}

/**
 * Observe the actual native Radix content host. No duplicate open state,
 * synthetic events, frame timing, or root/focus manipulation. Only a new
 * native opening can arm the ephemeral marker; every interruption consumes it.
 */
export function observeCollapsibleEntry(node: HTMLDivElement): (() => void) | undefined {
  const view = node.ownerDocument.defaultView;
  if (!view || typeof view.MutationObserver !== 'function' || typeof view.matchMedia !== 'function' ||
    typeof node.getAnimations !== 'function') return;
  const reduced = view.matchMedia('(prefers-reduced-motion: reduce)');
  const forced = view.matchMedia('(forced-colors: active)');
  if (typeof reduced.addEventListener !== 'function' || typeof forced.addEventListener !== 'function') return;

  const gate = createCollapsibleEntryGate(node.dataset.state === 'open');
  const paint = (armed: boolean) => {
    if (armed) node.setAttribute(ACTIVE_ENTRY, '');
    else node.removeAttribute(ACTIVE_ENTRY);
  };
  const consume = () => paint(gate.consume());
  const eligible = () => node.isConnected && !node.hidden && !reduced.matches && !forced.matches && !node.matches(':focus-within');

  const observer = new view.MutationObserver(records => {
    const stateRecords = records.filter(record => record.attributeName === 'data-state');
    if (stateRecords.length) {
      const armed = gate.update(node.dataset.state === 'open',
        stateRecords.some(record => record.oldValue === 'closed'), eligible());
      paint(armed);
    }
    // Class/style changes may pause or change the already-running animation
    // without an end/cancel event. Revalidate only an armed entry: restoring
    // caller styling on the same open host can never re-arm it.
    if (node.hasAttribute(ACTIVE_ENTRY)) {
      const style = view.getComputedStyle(node);
      // An explicit caller animation (including duration, iteration or paused
      // overrides) is not the library's promised finite native entry.
      const duration = parseFloat(style.animationDuration) * (style.animationDuration.endsWith('ms') ? 1 : 1000);
      if (!eligible() || style.animationName !== ENTRY_ANIMATION || !Number.isFinite(duration) || Math.abs(duration - 180) > 0.001 ||
        style.animationIterationCount !== '1' || style.animationPlayState !== 'running' ||
        parseFloat(style.animationDelay) !== 0 || style.animationFillMode !== 'none') consume();
    }
  });
  observer.observe(node, { attributes: true, attributeOldValue: true, attributeFilter: ['data-state', 'class', 'style'] });
  const preference = (event: MediaQueryListEvent) => { if (event.matches) consume(); };
  const finish = (event: AnimationEvent) => {
    if (event.target !== node || event.animationName !== ENTRY_ANIMATION) return;
    // A queued end/cancel from a preceding opening must not consume a new
    // actual entry animation that is pending or running on this same host.
    const currentEntry = node.getAnimations().some(animation => {
      if (!('animationName' in animation) || animation.animationName !== ENTRY_ANIMATION) return false;
      if (animation.pending) return true;
      if (animation.playState !== 'running') return false;
      const time = animation.currentTime, end = animation.effect?.getComputedTiming().endTime;
      return typeof time !== 'number' || typeof end !== 'number' || time < end;
    });
    if (!currentEntry) consume();
  };
  node.addEventListener('focusin', consume);
  node.addEventListener('animationend', finish);
  node.addEventListener('animationcancel', finish);
  reduced.addEventListener('change', preference);
  forced.addEventListener('change', preference);

  return () => {
    observer.disconnect();
    node.removeEventListener('focusin', consume);
    node.removeEventListener('animationend', finish);
    node.removeEventListener('animationcancel', finish);
    reduced.removeEventListener('change', preference);
    forced.removeEventListener('change', preference);
    consume();
  };
}
