// Compile-only public SDK source consumer.
import type { ComponentProps, RefObject } from 'react';
import { Sonner, SONNER_SOURCE_VERSIONS, type KnownVersion, type SonnerProps, type SonnerVersion, type Version } from '@arise-ui/ui';

type ActualSonnerProps = ComponentProps<typeof Sonner>;
export const sourceFamilies: readonly KnownVersion[] = SONNER_SOURCE_VERSIONS;
export function sonnerFamily(version: Version): ActualSonnerProps {
  const props: SonnerProps = { version, type: 'loader', position: 'bottom-right', duration: 3 };
  return props;
}
export const canonicalSonner = SONNER_SOURCE_VERSIONS.map(sonnerFamily);
export const legacySonnerVersions: SonnerVersion[] = ['floating', 'minimalist', 'gradient-wave', 'pixel-art', 'hologram'];
export const legacySonner = legacySonnerVersions.map(sonnerFamily);
export const customSonner = sonnerFamily('custom-sonner');
// @ts-expect-error A version must be a string.
export const invalidSonner: ActualSonnerProps = { version: 42 };

// The installed Toaster renders a section, not a div.
declare const sectionRef: RefObject<HTMLElement | null>;
declare const previousDivRef: RefObject<HTMLDivElement | null>;
export const sectionSonner: ActualSonnerProps = { ref: sectionRef, toastOptions: { duration: 2400, classNames: { toast: 'custom-toast' } } };
export const previousDivSonner: ActualSonnerProps = { ref: previousDivRef };
