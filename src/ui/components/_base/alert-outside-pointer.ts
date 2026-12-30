// Radix dispatches a separate cancelable outside event. Preventing it
// blocks dismissal but does not stop the native pointerdown focus default.
type NativePointer = Pick<PointerEvent, 'pointerType' | 'isPrimary' | 'button' | 'ctrlKey' | 'cancelable' | 'preventDefault'>;
type OutsidePointer = {
  preventDefault(): void;
  detail: { originalEvent: NativePointer };
};

export function preventAlertOutsidePointer(event: OutsidePointer): void {
  event.preventDefault();

  const originalEvent = event.detail.originalEvent;
  // DismissableLayer dispatches touch notifications later, on click.
  // Cancel only primary, ordinary mouse/pen down while it is cancelable.
  if ((originalEvent.pointerType === 'mouse' || originalEvent.pointerType === 'pen') &&
      originalEvent.isPrimary && originalEvent.button === 0 && !originalEvent.ctrlKey && originalEvent.cancelable) {
    originalEvent.preventDefault();
  }
}
