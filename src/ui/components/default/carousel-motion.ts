import type useEmblaCarousel from 'embla-carousel-react';

type CarouselOptions = Parameters<typeof useEmblaCarousel>[0];

export const CAROUSEL_STATIC_MEDIA = '(prefers-reduced-motion: reduce), (forced-colors: active)';

/**
 * Keep caller alignment, start index, breakpoints and other Embla options.
 * Keep the preference breakpoint inside Embla so a media change can reInit
 * at the selected snap. Explicit Arise animation settings never rewrite
 * Embla options, which are deep-merged across reInit calls.
 */
export function resolveDefaultCarouselMotionOptions(
  options?: CarouselOptions,
): NonNullable<CarouselOptions> {
  const { breakpoints, ...rest } = options ?? {};
  const remaining = breakpoints ?? {};
  // Keep the caller's original matching order, including a declaration for
  // our exact query. An equivalent query with distinct trailing whitespace
  // lets Embla apply a final duration-only override without moving or
  // replacing other options from any existing matching breakpoint.
  let staticMedia = CAROUSEL_STATIC_MEDIA;
  while (Object.prototype.hasOwnProperty.call(remaining, staticMedia)) staticMedia += ' ';
  return {
    ...rest,
    breakpoints: {
      ...remaining,
      [staticMedia]: { duration: 0 },
    },
  };
}

/** The native Arise commands own their jump flag; the raw caller API is unchanged. */
export function shouldJumpDefaultCarousel(
  animated: boolean,
  ownerWindow: Pick<Window, 'matchMedia'> | null | undefined,
): boolean {
  return !animated || ownerWindow?.matchMedia?.(CAROUSEL_STATIC_MEDIA).matches === true;
}
