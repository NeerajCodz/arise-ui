// Keep registration and forwarded-ref cleanup independent of rendering, so
// different Cancel nodes cannot accidentally clear each other's registration.
type MutableRef<T> = { current: T | null };
type ForwardedRef<T> = ((node: T | null) => unknown) | MutableRef<T> | null;

export function registerAlertCancelRef<T>(
  cancelRef: MutableRef<T> | null,
  lastNode: MutableRef<T>,
  ref: ForwardedRef<T>,
  node: T | null,
): (() => void) | undefined {
  const previous = lastNode.current;
  lastNode.current = node;
  if (cancelRef) {
    if (node) cancelRef.current = node;
    else if (cancelRef.current === previous) cancelRef.current = null;
  }
  if (typeof ref === 'function') {
    const cleanup: unknown = ref(node);
    // React 19 callback refs may return a cleanup rather than receive null.
    if (node && typeof cleanup === 'function') {
      return () => {
        if (lastNode.current === node) lastNode.current = null;
        if (cancelRef?.current === node) cancelRef.current = null;
        cleanup();
      };
    }
  } else if (ref) {
    ref.current = node;
  }
}
