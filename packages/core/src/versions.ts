/**
 * All available UI versions (design system layers)
 * Total: 21 versions
 */
export const VERSIONS = Object.freeze([
  'angular-corner', 'border', 'circuit-board', 'compact', 'data-panel',
  'default', 'energy-shield', 'ghost', 'glass-morphism', 'holo-frame',
  'honey-comb', 'large', 'matrix-grid', 'neon', 'padding',
  'quantum-gate', 'pill', 'raised', 'tactical-hud', 'tech-panel', 'terminal-window',
] as const);
export type KnownVersion = (typeof VERSIONS)[number];
export type Version = KnownVersion | (string & {});

export function resolveKnownVersion(value: string): KnownVersion {
  return (VERSIONS as readonly string[]).includes(value) ? value as KnownVersion : 'default';
}
