import type { Ref, RefCallback } from 'react';

const snapAttribute = 'data-arise-segmented-layout-snap';

export interface SegmentedIndicatorRefSlot {
  current: HTMLSpanElement | null;
  attachment: object | null;
  forwarded: Ref<HTMLSpanElement> | undefined;
}

/** Attach the actual native host and preserve React 19's callback-cleanup contract. */
export function composeSegmentedIndicatorRef(
  slot: SegmentedIndicatorRefSlot, forwarded: Ref<HTMLSpanElement> | undefined,
): RefCallback<HTMLSpanElement> {
  let detach: (() => void) | undefined;
  return node => {
    detach?.();
    if (!node) return;
    const token = {};
    slot.current = node;
    slot.attachment = token;
    slot.forwarded = forwarded;
    let cleanup: unknown;
    try {
      if (typeof forwarded === 'function') cleanup = forwarded(node);
      else if (forwarded) forwarded.current = node;
    } catch (error) {
      if (slot.attachment === token) {
        slot.current = null;
        slot.attachment = null;
        slot.forwarded = undefined;
      }
      throw error;
    }
    let attached = true;
    const release = () => {
      if (!attached) return;
      attached = false;
      const owns = slot.attachment === token;
      const newerRef = slot.forwarded;
      if (owns) {
        slot.current = null;
        slot.attachment = null;
        slot.forwarded = undefined;
      }
      if (detach === release) detach = undefined;
      if (typeof cleanup === 'function') cleanup();
      else if (typeof forwarded === 'function') forwarded(null);
      else if (forwarded?.current === node && (owns || newerRef !== forwarded)) forwarded.current = null;
    };
    detach = release;
    return release;
  };
}

/**
 * Vercel measures its indicator on ResizeObserver delivery as well as on a
 * selection change. Resize geometry must snap to the vendor's new target,
 * not animate through a stale, formerly wider rectangle outside the root.
 */
export function observeSegmentedIndicatorLayout(root: HTMLDivElement, indicator: HTMLSpanElement) {
  const view = root.ownerDocument.defaultView;
  const Observer = view?.ResizeObserver;
  if (!view || !Observer || !view.requestAnimationFrame || !view.cancelAnimationFrame) return () => {};
  const size = () => {
    const { width, height } = root.getBoundingClientRect();
    return { width, height };
  };
  let last = size();
  let frame: number | null = null;
  let revision = 0;
  let disposed = false;
  let snapping = false;
  const restore = () => {
    if (!snapping) return;
    snapping = false;
    indicator.removeAttribute(snapAttribute);
  };
  const observer = new Observer(() => {
    if (disposed) return;
    const next = size();
    if (next.width === last.width && next.height === last.height) return;
    last = next;
    snapping = true;
    indicator.setAttribute(snapAttribute, '');
    if (frame !== null) view.cancelAnimationFrame(frame);
    const ticket = ++revision;
    frame = view.requestAnimationFrame(() => {
      if (disposed || ticket !== revision) return;
      frame = null;
      // All ResizeObserver deliveries (including the vendor's synchronous
      // writes to its target variables) precede paint. Leave motion off for
      // that layout, then flush the latest geometry before restoring the
      // finite transition. No target variables or radio state are written.
      indicator.getBoundingClientRect();
      restore();
    });
  });
  observer.observe(root, { box: 'border-box' });
  return () => {
    if (disposed) return;
    disposed = true;
    revision++;
    observer.disconnect();
    if (frame !== null) view.cancelAnimationFrame(frame);
    frame = null;
    restore();
  };
}

export interface SegmentedIndicatorOwner {
  indicator: HTMLSpanElement;
  root: HTMLDivElement;
  dispose: () => void;
}

/** Preserve the observer across caller ref handoffs to the same actual host. */
export function reconcileSegmentedIndicatorOwner(
  previous: SegmentedIndicatorOwner | null, indicator: HTMLSpanElement | null,
): SegmentedIndicatorOwner | null {
  const root = indicator?.closest<HTMLDivElement>('.arise-segmented-control');
  if (previous && previous.indicator === indicator && previous.root === root) return previous;
  previous?.dispose();
  if (!indicator || root?.tagName !== 'DIV') return null;
  return { indicator, root, dispose: observeSegmentedIndicatorLayout(root, indicator) };
}
