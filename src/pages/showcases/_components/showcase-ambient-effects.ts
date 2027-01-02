import type { Version } from '@/ui/types/common';
import { getNeonGlow } from '@/ui/components/neon/_effects';

// Most previews retain the original ambient drop shadow on their wrapper.
const wrapperAmbientEffects = 'transition-all duration-300 drop-shadow-[0_0_12px_rgba(34,211,238,0.35)]';

// Neon Tooltip's native fixed Radix wrapper must not acquire a filtered
// containing ancestor inside the clipped preview tile. Keep its ambient
// light on the real trigger, composing after the trigger's existing 5px
// Neon glow rather than replacing Tailwind's own drop-shadow value.
const neonTooltipAmbientEffects = 'transition-all duration-300 [@media(forced-colors:none)]:[&_[data-neon-tooltip-trigger]]:[filter:var(--tw-blur,)_var(--tw-brightness,)_var(--tw-contrast,)_var(--tw-grayscale,)_var(--tw-hue-rotate,)_var(--tw-invert,)_var(--tw-saturate,)_var(--tw-sepia,)_var(--tw-drop-shadow,)_drop-shadow(0_0_12px_rgba(34,211,238,0.35))]';

export type ShowcaseAmbientEffectsClassName = (version: Version) => string | undefined;

export function resolveShowcaseAmbientEffects(version: Version, enabled: boolean, override?: ShowcaseAmbientEffectsClassName): string {
  return enabled ? override?.(version) ?? wrapperAmbientEffects : '';
}

export function resolveTooltipAmbientEffectsClassName(version: Version): string | undefined {
  return version === 'neon' ? neonTooltipAmbientEffects : undefined;
}

// The shared Button handler supplies the semantic variant separately from
// the visual outline choice. That legacy Neon button only emits its 5px
// text glow for variant='outline', so power this gallery trigger directly.
// Keep the original intrinsic utility (and its Tailwind filter variables)
// on this native trigger alone, never on the fixed popup's ancestors.
export function resolveTooltipTriggerEffectsClassName(version: Version, effects?: string): string | undefined {
  return version === 'neon' && effects === 'on'
    ? getNeonGlow('on', 'text') + ' motion-reduce:transition-none forced-colors:transition-none forced-colors:[filter:none]'
    : undefined;
}

// Angular HoverCard's fixed native popup spills outside its original tile.
// Only this gallery keeps the authored ambient glow on the real trigger,
// leaving the popup's containing chain unfiltered and caller filters intact.
const angularHoverAmbientEffects = 'transition-all duration-300 [@media(forced-colors:none)]:[&_[data-angular-hover-trigger-ref]]:[filter:var(--tw-blur,)_var(--tw-brightness,)_var(--tw-contrast,)_var(--tw-grayscale,)_var(--tw-hue-rotate,)_var(--tw-invert,)_var(--tw-saturate,)_var(--tw-sepia,)_var(--tw-drop-shadow,)_drop-shadow(0_0_12px_rgba(34,211,238,0.35))]';

export function resolveAngularHoverAmbientEffectsClassName(version: Version): string | undefined {
  return version === 'angular-corner' ? angularHoverAmbientEffects : undefined;
}


// Circuit Accordion's powered wrapper casts a cyan gradient into native
// forced-color seam backing. Keep the ordinary glow; suppress its filter
// immediately when forced colors activate, retaining only the color transition.
const circuitAccordionAmbientEffects = wrapperAmbientEffects + ' forced-colors:[filter:none] forced-colors:[transition-property:color]';

export function resolveCircuitAccordionAmbientEffectsClassName(version: Version): string | undefined {
  return version === 'circuit-board' ? circuitAccordionAmbientEffects : undefined;
}
