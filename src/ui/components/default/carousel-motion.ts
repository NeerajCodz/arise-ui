import type useEmblaCarousel from 'embla-carousel-react';

type CarouselOptions = Parameters<typeof useEmblaCarousel>[0];

export const CAROUSEL_STATIC_MEDIA = '(prefers-reduced-motion: reduce), (forced-colors: active)';

/**
 * Keep caller alignment, start index, breakpoints and other Embla options.
 * The native media breakpoint is evaluated by Embla; normal caller cadence
 * is unchanged, while reduced/forced preference or explicit opt-out jumps.
 * Drag and caller-owned plugins retain their original behavior.
 */
export function resolveDefaultCarouselMotionOptions(
  options?: CarouselOptions,
  animated = true,
): NonNullable<CarouselOptions> {
  const { breakpoints, ...rest } = options ?? {};
  const remaining = Object.fromEntries(Object.entries(breakpoints ?? {})
    .map(([media, value]) => [media, animated ? value : { ...value, duration: 0 }]));
  // Keep the caller's original matching order, including a declaration for
  // our exact query. An equivalent query with distinct trailing whitespace
  // lets Embla apply a final duration-only override without moving or
  // replacing other options from any existing matching breakpoint.
  let staticMedia = CAROUSEL_STATIC_MEDIA;
  while (Object.prototype.hasOwnProperty.call(remaining, staticMedia)) staticMedia += ' ';
  return {
    ...rest,
    ...(animated ? {} : { duration: 0 }),
    breakpoints: {
      ...remaining,
      [staticMedia]: { duration: 0 },
    },
  };
}
