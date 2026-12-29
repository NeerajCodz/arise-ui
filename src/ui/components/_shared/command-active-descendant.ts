/**
 * cmdk 1.1.1 can leave the active-descendant ID absent or stale after filtering
 * (upstream dip/cmdk#413). Reflect only the actual committed selection; never
 * select an item, invent an ID, fire callbacks, or change focus/keyboard handling.
 */

function uniqueDocumentElement(document: Document, id: string | null): Element | null {
  // aria-controls/activedescendant must refer to one exact, nonblank DOM ID.
  if (!id || /\s/.test(id)) return null;
  const element = document.getElementById(id);
  if (!element || element.ownerDocument !== document || !element.isConnected) return null;
  const matches = Array.from(document.querySelectorAll('[id]')).filter(node => node.getAttribute('id') === id);
  return matches.length === 1 && matches[0] === element ? element : null;
}

function eligibleOption(option: Element, list: Element, root: Element, document: Document): boolean {
  if (!option.hasAttribute('cmdk-item') || option.ownerDocument !== document || !option.isConnected || !list.contains(option)
      || option.closest('[cmdk-root]') !== root || option.closest('[role="listbox"]') !== list
      || option.closest('[hidden], [inert], [aria-hidden="true"]')
      || option.closest('[disabled], [aria-disabled="true"], [data-disabled="true"], [data-disabled=""]')) return false;
  const rect = option.getBoundingClientRect();
  const computed = document.defaultView?.getComputedStyle(option);
  return rect.width > 0 && rect.height > 0 && !!computed && computed.visibility === 'visible' && computed.display !== 'none';
}

function commandRoot(input: HTMLInputElement): Element | null {
  if (!input.isConnected || input.localName !== 'input' || !input.hasAttribute('cmdk-input') || input.getAttribute('role') !== 'combobox') return null;
  return input.closest('[cmdk-root]');
}

/** Idempotently synchronize just this real cmdk input's active descendant. */
export function syncCommandActiveDescendant(input: HTMLInputElement): void {
  const root = commandRoot(input);
  if (!root) return;
  const document = input.ownerDocument;
  const list = uniqueDocumentElement(document, input.getAttribute('aria-controls'));
  let selectedId: string | null = null;
  if (list && list.hasAttribute('cmdk-list') && list.getAttribute('role') === 'listbox' && root.contains(list) && list.closest('[cmdk-root]') === root) {
    const selected = Array.from(list.querySelectorAll('[role="option"][aria-selected="true"]'))
      .filter(option => eligibleOption(option, list, root, document));
    // Even if only one of two selected options has a valid ID, do not choose it.
    if (selected.length === 1) {
      const id = selected[0].getAttribute('id');
      if (uniqueDocumentElement(document, id) === selected[0]) selectedId = id;
    }
  }
  if (input.getAttribute('aria-activedescendant') === selectedId) return;
  if (selectedId === null) input.removeAttribute('aria-activedescendant');
  else input.setAttribute('aria-activedescendant', selectedId);
}

/** Observe the owning command root only, and recheck cmdk's committed mutations,
 * including overwrites of the single ARIA attribute this adapter maintains. */
export function observeCommandActiveDescendant(input: HTMLInputElement): () => void {
  const root = commandRoot(input);
  const view = input.ownerDocument.defaultView as (Window & typeof globalThis) | null;
  if (!root || !view?.MutationObserver) return () => {};
  const sync = () => {
    if (commandRoot(input) === root) syncCommandActiveDescendant(input);
  };
  const observer = new view.MutationObserver(sync);
  observer.observe(root, {
    childList: true, subtree: true, attributes: true,
    attributeFilter: ['aria-controls', 'aria-activedescendant', 'aria-selected', 'aria-disabled',
      'aria-hidden', 'hidden', 'inert', 'disabled', 'data-disabled', 'id', 'style', 'class', 'role', 'cmdk-root', 'cmdk-input', 'cmdk-list', 'cmdk-item'],
  });
  sync();
  return () => observer.disconnect();
}

/** React's ForwardedRef callback type may return void even when the runtime
 * supports a cleanup callback (React 19). Inspect the return value, without
 * asserting that a void-typed callback is callable on teardown. */
export function forwardCommandInputRef<T>(
  ref: ((node: T | null) => unknown) | { current: T | null } | null,
  node: T | null,
  onCallbackCleanup: () => void,
): (() => void) | undefined {
  if (typeof ref === 'function') {
    const cleanup: unknown = ref(node);
    if (typeof cleanup === 'function') return () => {
      onCallbackCleanup();
      cleanup();
    };
  } else if (ref) ref.current = node;
}
