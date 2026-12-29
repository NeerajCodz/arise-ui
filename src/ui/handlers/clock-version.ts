import { VERSIONS, type Version } from '../../../packages/core/src/index.ts';

/**
 * Canonical family names with both named clock sources. This is source inventory,
 * not evidence of runtime rendering, timekeeping, or visual parity.
 */
export const CLOCK_SOURCE_VERSIONS = VERSIONS;

/**
 * The old clock-only version names remain accepted as aliases for the default
 * family; neither has a source folder. Preserve all other open Version inputs
 * and the existing generic loader behavior for missing custom versions.
 */
export function resolveClockVersion(version: Version | undefined, inheritedVersion: Version | undefined): Version {
  const requested = version ?? (inheritedVersion || 'default');
  return requested === 'minimal' || requested === 'technical' ? 'default' : requested;
}
