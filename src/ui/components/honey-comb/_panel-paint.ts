/** Honey surfaces keep the authored warm palette even when a generic variant
 * supplies slate, bright, or translucent tokens through the showcase provider. */
// Keep every Tailwind class literal detectable by the scanner, including the
// complete arbitrary border class (do not build it from runtime fragments).
const defaultCardPaint = '[--cyber-border-width:1px] [--cyber-border-color:color-mix(in_srgb,var(--hc-border)_40%,var(--hc-text,var(--hc-accent-bright)))] bg-[color-mix(in_srgb,var(--hc-bg)_15%,#030608)] text-[var(--hc-text-primary)]';

export function honeyCardType(type: unknown) {
  return type === 'solid' || type === 'outline' || type === 'ghost' || type === 'flat' ||
    type === 'inverse' || type === 'contrast' || type === 'soft' || type === 'elevated' ? type : 'default';
}

export function honeyCardPaint(type?: string) {
  switch (type) {
    case 'solid':
      return '[--cyber-border-width:2px] [--cyber-border-color:var(--hc-accent-bright)] bg-[color-mix(in_srgb,var(--hc-accent)_20%,#030608)] text-[var(--hc-text-primary)]';
    case 'outline':
      return '[--cyber-border-width:1px] [--cyber-border-color:color-mix(in_srgb,var(--hc-border)_40%,var(--hc-text,var(--hc-accent-bright)))] bg-transparent text-[var(--hc-text-primary)]';
    case 'ghost':
    case 'flat':
      return '[--cyber-border-width:0px] bg-transparent text-[var(--hc-text-primary)]';
    case 'inverse':
      return '[--cyber-border-width:1px] [--cyber-border-color:#030608] bg-[var(--hc-accent-bright)] text-black';
    case 'contrast':
      return '[--cyber-border-width:2px] [--cyber-border-color:var(--hc-accent-bright)] bg-[#030608] text-white';
    case 'soft':
      return '[--cyber-border-width:1px] [--cyber-border-color:color-mix(in_srgb,var(--hc-border)_40%,var(--hc-text,var(--hc-accent-bright)))] bg-[color-mix(in_srgb,var(--hc-accent)_12%,#030608)] text-[var(--hc-text-primary)]';
    case 'elevated':
      return defaultCardPaint + ' shadow-lg';
    default:
      return defaultCardPaint;
  }
}

export function honeyCardHasGrid(type?: string) {
  return type !== 'outline' && type !== 'ghost' && type !== 'flat' && type !== 'inverse';
}

export function honeyBadgeVariant(variant: unknown) {
  return variant === 'secondary' || variant === 'destructive' || variant === 'outline' ? variant : 'default';
}

export function honeyAlertVariant(variant: unknown) {
  if (variant === 'destructive' || variant === 'danger-soft') return 'destructive';
  if (variant === 'success' || variant === 'success-soft') return 'success';
  if (variant === 'warning' || variant === 'warning-soft') return 'warning';
  if (variant === 'info') return 'info';
  return 'default';
}

/** Preserve the exact honey lattice shape and spacing, but attenuate
 * overlapping translucent lines to keep card and alert ink readable. */
export function honeyPanelGrid(pattern: string) {
  return pattern.replace('rgba(255,209,102,0.22)', 'rgba(255,209,102,0.07)')
    .replaceAll('rgba(255,209,102,0.14)', 'rgba(255,209,102,0.045)');
}
