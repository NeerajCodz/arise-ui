// Compile-only public source consumer, included in the root TypeScript check.
import type { ComponentProps } from 'react';
import { AnalogClock, CLOCK_SOURCE_VERSIONS, DigitalClock, type KnownVersion, type Version } from '@arise-ui/ui';

type AnalogProps = ComponentProps<typeof AnalogClock>;
type DigitalProps = ComponentProps<typeof DigitalClock>;

export const namedClockSourceFamilies: readonly KnownVersion[] = CLOCK_SOURCE_VERSIONS;

export function analogFamily(version: Version): AnalogProps {
  return { version, size: 'md' };
}
export function digitalFamily(version: Version): DigitalProps {
  return { version, size: 'md' };
}

export const canonicalAnalog = CLOCK_SOURCE_VERSIONS.map(analogFamily);
export const canonicalDigital = CLOCK_SOURCE_VERSIONS.map(digitalFamily);
export const legacyAnalog: AnalogProps = { version: 'minimal' };
export const legacyDigital: DigitalProps = { version: 'technical' };
export const openAnalog: AnalogProps = { version: 'custom-clock' };
export const openDigital: DigitalProps = { version: 'custom-clock' };

// @ts-expect-error A clock version must be a string.
export const invalidAnalog: AnalogProps = { version: 42 };
// @ts-expect-error A clock version must be a string.
export const invalidDigital: DigitalProps = { version: 42 };
