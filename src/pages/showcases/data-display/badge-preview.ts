import type { BadgeType } from '@/ui/types/components/feedback';

/** Preview adapter for families whose badge only has one combined variant slot. */
const LEGACY_VARIANT_ONLY = new Set([
  'ghost', 'glass-morphism', 'honey-comb', 'matrix-grid', 'neon', 'padding', 'terminal-window',
]);
const CVA_SEMANTIC = new Set(['border', 'circuit-board']);

type PreviewType = BadgeType | 'soft';
type PreviewVariant = 'default' | 'secondary' | 'destructive' | 'outline';

export function resolveBadgePreview(version: string, type: string, variant: string): {
  type?: PreviewType;
  variant: PreviewVariant;
  notice?: string;
} {
  const visual: PreviewType = type === 'solid' || type === 'outline' || type === 'soft' ? type : 'default';
  const named: PreviewVariant = variant === 'secondary' || variant === 'destructive' ? variant : 'default';
  if (LEGACY_VARIANT_ONLY.has(version)) {
    const combined: PreviewVariant = visual === 'outline' ? 'outline' : named;
    return {
      variant: combined,
      notice: 'Legacy combined style/color variant: ' + combined +
        (visual === 'solid' || visual === 'soft' ? ' (selected structural style unavailable; gallery palette only)' :
          combined !== variant && variant !== 'default' ? ' (named color unavailable; gallery palette only)' : ''),
    };
  }
  const supported = CVA_SEMANTIC.has(version) && named === 'secondary' ? 'default' : named;
  if (supported !== variant) {
    return { type: visual, variant: supported, notice: 'Named variant unavailable; gallery palette only' };
  }
  return { type: visual, variant: supported };
}
