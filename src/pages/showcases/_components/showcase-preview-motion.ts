export type ShowcasePreviewDirection = 'in' | 'out';

export interface ShowcasePreviewRequest {
  id: number;
  direction: ShowcasePreviewDirection;
}

type PreferenceQuery = (query: string) => MediaQueryList;

/** Animate only persistent gallery preview faces, never their React identity. */
export function playShowcasePreview(
  faces: readonly HTMLElement[],
  direction: ShowcasePreviewDirection,
  matchMedia: PreferenceQuery,
  complete: () => void,
): (() => void) | undefined {
  const motion = matchMedia('(prefers-reduced-motion: no-preference)');
  const colors = matchMedia('(forced-colors: active)');
  const eligible = () => motion.matches && !colors.matches;
  if (!faces.length || !eligible() ||
      faces.some(face => typeof face.animate !== 'function') ||
      [motion, colors].some(query =>
        typeof query.addEventListener !== 'function' ||
        typeof query.removeEventListener !== 'function')) {
    complete();
    return;
  }

  // A near-opaque six-pixel gesture keeps each interactive component legible
  // and never reflows the grid. "Out" previews the exit and then settles back.
  const resting = { opacity: 1, transform: 'none' };
  const frames: Keyframe[] = direction === 'in'
    ? [{ opacity: .9, transform: 'translateY(6px)' }, resting]
    : [resting, { opacity: .9, transform: 'translateY(-6px)', offset: .55 }, resting];
  const options: KeyframeAnimationOptions = {
    duration: direction === 'in' ? 180 : 240,
    easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)',
    iterations: 1,
    fill: 'none',
  };

  const animations: Animation[] = [];
  const finished: Promise<void>[] = [];
  let active = true;
  const settle = (notify: boolean) => {
    if (!active) return;
    active = false;
    motion.removeEventListener('change', cancelForPreference);
    colors.removeEventListener('change', cancelForPreference);
    for (const animation of animations) animation.cancel();
    if (notify) complete();
  };
  const cancelForPreference = () => settle(true);

  // A media change consumes this request permanently, even if preferences
  // return to their previous value. New button activation is required.
  motion.addEventListener('change', cancelForPreference);
  colors.addEventListener('change', cancelForPreference);
  try {
    for (const face of faces) {
      if (!active || !eligible()) {
        settle(true);
        return;
      }
      const animation = face.animate(frames, options);
      animations.push(animation);
      // Handle cancellation immediately, including if a later face fails.
      finished.push(animation.finished.then(() => undefined, () => undefined));
    }
  } catch {
    settle(true);
    return;
  }

  // A preference can change while the final native animation is being
  // created but before its queued change event arrives.
  if (!eligible()) {
    settle(true);
    return;
  }
  void Promise.all(finished).then(() => settle(true));
  // Replacement/unmount must not notify a newer React request.
  return () => settle(false);
}
