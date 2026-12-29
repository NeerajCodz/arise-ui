// Compile-only public SDK source consumer, included in the root TypeScript check.
import type { ComponentProps } from 'react';
import { AspectRatio, ASPECT_RATIO_SOURCE_VERSIONS, type KnownVersion, type Version } from '@arise-ui/ui';

type AspectRatioProps = ComponentProps<typeof AspectRatio>;

export const namedAspectRatioSourceFamilies: readonly KnownVersion[] = ASPECT_RATIO_SOURCE_VERSIONS;

export function aspectRatioFamily(version: Version): AspectRatioProps {
  return { version, ratio: 16 / 9, children: null };
}

export const canonicalAspectRatio = ASPECT_RATIO_SOURCE_VERSIONS.map(aspectRatioFamily);
export const priorAspectRatio = (['angular-corner', 'holo-frame', 'data-panel', 'circuit-board', 'neon'] as const).map(aspectRatioFamily);
export const openAspectRatio: AspectRatioProps = { version: 'custom-aspect-ratio', ratio: 1, children: null };

// @ts-expect-error A version must be a string.
export const invalidAspectRatio: AspectRatioProps = { version: 42, ratio: 1, children: null };
