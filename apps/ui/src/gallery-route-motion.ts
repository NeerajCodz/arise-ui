type PreferenceQuery = (query: string) => MediaQueryList;

const entranceName = 'arise-gallery-route-entry';

/** Arm one gallery navigation, never a change in the appearance preferences. */
export function armGalleryRouteEntrance(
  wrapper: HTMLElement,
  matchMedia: PreferenceQuery,
): (() => void) | undefined {
  const motion = matchMedia('(prefers-reduced-motion: no-preference)');
  const colors = matchMedia('(forced-colors: active)');
  const eligible = () => motion.matches && !colors.matches;

  // A browser that cannot observe preference changes must not arm motion.
  if (!eligible() ||
      [motion, colors].some(query =>
        typeof query.addEventListener !== 'function' ||
        typeof query.removeEventListener !== 'function')) return;

  let active = true;
  const consume = () => {
    if (!active) return;
    active = false;
    wrapper.removeAttribute('data-enter');
    wrapper.removeEventListener('animationend', finish);
    wrapper.removeEventListener('animationcancel', finish);
    motion.removeEventListener('change', consume);
    colors.removeEventListener('change', consume);
  };
  const finish = (event: AnimationEvent) => {
    if (event.target === wrapper && event.animationName === entranceName && !event.pseudoElement) consume();
  };

  // Any media change consumes the invitation, including a rapid disable/enable
  // sequence before a CSS animation has started. Only a fresh route can rearm.
  wrapper.addEventListener('animationend', finish);
  wrapper.addEventListener('animationcancel', finish);
  motion.addEventListener('change', consume);
  colors.addEventListener('change', consume);
  if (eligible()) wrapper.setAttribute('data-enter', '');
  else consume();

  return consume;
}
