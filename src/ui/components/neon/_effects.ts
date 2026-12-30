
export const neonGlow = "shadow-[0_0_10px_var(--ne-primary)]";
export const neonGlowHigh = "shadow-[0_0_20px_var(--ne-primary)]";
export const neonGlowInset = "shadow-[inset_0_0_10px_var(--ne-primary)]";
export const neonTextGlow = "drop-shadow-[0_0_5px_var(--ne-primary)]";

// The direct Neon API historically accepted booleans; public handlers send
// the shared string mode instead. Keep both representations equivalent.
export type NeonEffects = boolean | 'on' | 'off';

export function isNeonEffectEnabled(effects: NeonEffects = true): boolean {
  return Boolean(effects) && effects !== 'off';
}

export function getNeonGlow(enabled: NeonEffects = true, type: 'default' | 'high' | 'inset' | 'text' = 'default') {
  if (!isNeonEffectEnabled(enabled)) return "";
  switch (type) {
    case 'high': return neonGlowHigh;
    case 'inset': return neonGlowInset;
    case 'text': return neonTextGlow;
    default: return neonGlow;
  }
}
