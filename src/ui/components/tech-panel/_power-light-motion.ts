// The native owner, not the optional row, owns a one-shot entry.
const activated = new WeakSet<HTMLElement>();

export function scheduleTechPanelPowerLightEntry(
  row: HTMLElement,
  enabled: boolean,
  consumed = activated,
): () => void {
  const owner = row.parentElement;
  let disposed = false;
  let release = () => {};

  // A React development effect replay must not consume the live mount.
  queueMicrotask(() => {
    if (disposed || !owner?.isConnected || !row.isConnected || row.parentElement !== owner || consumed.has(owner)) return;
    consumed.add(owner);
    const view = owner.ownerDocument.defaultView;
    if (!enabled || !view?.matchMedia || owner.contains(owner.ownerDocument.activeElement)) return;
    const reduced = view.matchMedia('(prefers-reduced-motion: reduce)');
    const forced = view.matchMedia('(forced-colors: active)');
    if (reduced.matches || forced.matches || !reduced.addEventListener || !forced.addEventListener) return;

    const lights = Array.from(row.firstElementChild?.children ?? []);
    if (lights.length !== 3 || !lights.every(light => typeof light.animate === 'function')) return;
    const owned: Animation[] = [];
    const settled: Promise<unknown>[] = [];
    let released = false;
    const finish = (cancel: boolean) => {
      if (released) return;
      released = true;
      owner.removeEventListener('focusin', stop);
      reduced.removeEventListener('change', preference);
      forced.removeEventListener('change', preference);
      if (cancel) for (const animation of owned) if (animation.playState !== 'finished') animation.cancel();
    };
    const stop = () => finish(true);
    const preference = () => { if (reduced.matches || forced.matches) stop(); };
    release = stop;
    owner.addEventListener('focusin', stop);
    reduced.addEventListener('change', preference);
    forced.addEventListener('change', preference);
    try {
      lights.forEach((light, index) => {
        const animation = light.animate([{ opacity: 0 }, { opacity: 1 }], {
          duration: 120,
          delay: 80 * index,
          fill: 'backwards',
          easing: 'linear',
        });
        owned.push(animation);
        // Attach the rejection handler as each lease is created so a
        // partial native failure cannot leave an unhandled cancellation.
        settled.push(animation.finished.catch(() => {}));
      });
      void Promise.all(settled).then(() => finish(false));
    } catch {
      stop();
    }
  });

  return () => {
    disposed = true;
    release();
  };
}
