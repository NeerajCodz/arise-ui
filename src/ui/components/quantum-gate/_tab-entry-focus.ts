import type { FocusEvent, FocusEventHandler } from 'react';

// Locked Radix RovingFocusGroup 1.1.11 dispatches this native event when its
// keyboard entry handler runs. An already-focused pointer press can leave its
// click flag set until the next focus event, skipping that native entry.
const NATIVE_ENTRY = 'rovingFocusGroup.onEntryFocus';
const BLOCKED = '[hidden], [inert], [aria-hidden="true"], [aria-disabled="true"], [data-disabled], :disabled';
const REGISTERED_TAB = '[role="tab"][data-radix-collection-item][tabindex]';

function eligible(tab: HTMLElement, list: HTMLElement): boolean {
  const view = list.ownerDocument.defaultView;
  if (!view || !(tab instanceof view.HTMLElement) || !tab.isConnected || tab.ownerDocument !== list.ownerDocument
    || tab.closest('[role="tablist"]') !== list || tab.closest(BLOCKED)) return false;
  const rect = tab.getBoundingClientRect();
  if (!tab.getClientRects().length || !(rect.width > 0 && rect.height > 0)) return false;
  // The computed opacity of a child does not include an invisible ancestor.
  for (let node: HTMLElement | null = tab; node; node = node.parentElement) {
    const style = view.getComputedStyle(node);
    if (style.display === 'none' || style.visibility === 'hidden' || style.visibility === 'collapse' || Number.parseFloat(style.opacity) === 0) return false;
  }
  return true;
}

export function handleQuantumTabListFocus(event: FocusEvent<HTMLDivElement>, caller?: FocusEventHandler<HTMLDivElement>): void {
  // Radix Slot invokes the consumer-owned child's handler before this one.
  // Always preserve the parent's original handler call, including when the
  // child already prevented default. Then respect either handler's decision.
  caller?.(event);
  const list = event.currentTarget;
  const prevented = () => event.defaultPrevented || event.nativeEvent.defaultPrevented;
  const entryRootIsActive = () => list.isConnected && list.ownerDocument.activeElement === list
    && list.getAttribute('role') === 'tablist' && list.matches(':focus-visible') && !list.closest(BLOCKED);
  if (prevented() || !event.isTrusted || event.target !== list || !entryRootIsActive()) return;

  // Our list handler precedes Radix's own entry handler. Leave all dispatched
  // native entry outcomes alone, including an intentional onEntryFocus block.
  let nativeEntry = false;
  const markNativeEntry = (native: Event) => { if (native.target === list) nativeEntry = true; };
  list.addEventListener(NATIVE_ENTRY, markNativeEntry, true);
  queueMicrotask(() => {
    list.removeEventListener(NATIVE_ENTRY, markNativeEntry, true);
    if (nativeEntry || prevented() || !entryRootIsActive()) return;
    // Radix skipped its entry dispatch. Preserve the same cancelable native
    // entry hook before focusing, including a listener that vetoes or moves
    // focus elsewhere. Never duplicate an entry that Radix already emitted.
    const view = list.ownerDocument.defaultView;
    if (!view) return;
    const entry = new view.CustomEvent(NATIVE_ENTRY, { bubbles: false, cancelable: true });
    if (!list.dispatchEvent(entry) || entry.defaultPrevented || prevented() || !entryRootIsActive()) return;
    const tabs = [...list.querySelectorAll<HTMLElement>(REGISTERED_TAB)].filter(tab => eligible(tab, list));
    const selected = tabs.find(tab => tab.getAttribute('aria-selected') === 'true');
    const current = tabs.find(tab => tab.tabIndex === 0);
    // Match Radix's selected → current → first order, without writing any
    // selection or tabIndex. Focus itself retains Radix auto/manual behavior.
    for (const candidate of new Set([selected, current, ...tabs])) {
      if (!candidate || !entryRootIsActive() || !eligible(candidate, list)) continue;
      candidate.focus();
      if (list.ownerDocument.activeElement !== list) break;
    }
  });
}
