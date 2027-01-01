import { resolveToggleStructure, type ToggleStructureInput } from '../_shared/toggle-structure';
import * as React from 'react';
import { TogglePrimitive } from '../_base/toggle';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';
import { techPanelEffectsClass, type TechPanelEffects } from './_effects';


const toggleVariants = cva(
  'inline-flex items-center justify-center text-sm font-display font-medium uppercase tracking-wider transition-colors hover:bg-[var(--tp-accent)]/10 hover:text-[var(--tp-accent)] arise-forced-focus focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--tp-accent)] disabled:pointer-events-none disabled:opacity-50 data-[state=on]:bg-[var(--tp-accent)] data-[state=on]:text-[var(--tp-bg)] border border-[var(--tp-border-outer)] rounded-none',
  {
    variants: {
      variant: {
        default: 'bg-[var(--tp-panel)]',
        outline:
          'bg-transparent hover:bg-[var(--tp-accent)]/10 hover:text-[var(--tp-accent)]',
      },
      size: {
        default: 'h-10 px-3',
        sm: 'h-9 px-2.5',
        lg: 'h-11 px-5',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  }
);

// The opaque stock palette can assign --tp-accent and --tp-bg the
// same value. Keep the authored accent face; use the provider's paired ink
// and qualified outer ring. Only weak stock paint owns the native host.
// Semantic translucent, explicit nonstock, raw and Slot paths keep the
// existing legacy treatment.
const stockToggleVariants = cva(
  cn(
    '[:where(&)]:inline-flex [:where(&)]:items-center [:where(&)]:justify-center [:where(&)]:text-sm [:where(&)]:font-display [:where(&)]:font-medium [:where(&)]:uppercase [:where(&)]:tracking-wider [:where(&)]:rounded-none',
    '[:where(&)]:[border-width:1px] [:where(&)]:[border-style:solid] [:where(&)]:border-[var(--df-ring,var(--tp-border-outer))]',
    '[:where(&[data-state=on])]:bg-[var(--tp-accent)] [:where(&[data-state=on])]:text-[var(--df-accent-foreground,#000000)]',
    '[@media(hover:hover)_and_(forced-colors:none)]:[:where(&[data-state=off]:hover)]:bg-[var(--tp-accent)]/10',
    '[:where(&:focus-visible)]:outline-solid [:where(&:focus-visible)]:outline-2 [:where(&:focus-visible)]:outline-offset-2 [:where(&:focus-visible)]:outline-[var(--df-ring,var(--tp-accent))]',
    'transition-colors motion-reduce:transition-none forced-colors:transition-none disabled:pointer-events-none disabled:opacity-50',
    'forced-colors:[:where(&)]:[forced-color-adjust:none] forced-colors:[:where(&)]:border-[ButtonText] forced-colors:[:where(&[data-state=off])]:bg-[ButtonFace] forced-colors:[:where(&[data-state=off])]:text-[ButtonText]',
    'forced-colors:[:where(&[data-state=on])]:bg-[Highlight] forced-colors:[:where(&[data-state=on])]:text-[HighlightText] forced-colors:[:where(&:focus-visible)]:outline-[Highlight]'
  ),
  {
    variants: {
      variant: {
        default: '[:where(&[data-state=off])]:bg-[var(--tp-panel)]',
        outline: '[:where(&[data-state=off])]:bg-transparent',
      },
      size: {
        default: '[:where(&)]:h-10 [:where(&)]:px-3',
        sm: '[:where(&)]:h-9 [:where(&)]:px-2.5',
        lg: '[:where(&)]:h-11 [:where(&)]:px-5',
      },
    },
    defaultVariants: { variant: 'default', size: 'default' },
  }
);

type TechPanelToggleSkinInput = {
  variant: ReturnType<typeof resolveToggleStructure>;
  visualType?: string | null;
  semanticVariant?: string | null;
  size?: VariantProps<typeof toggleVariants>['size'] | 'md';
  callerOwnsHost?: boolean;
};

export function techPanelToggleSkin({
  variant: structure, visualType, semanticVariant, size, callerOwnsHost = false,
}: TechPanelToggleSkinInput) {
  const stock = !callerOwnsHost && (visualType == null || visualType === 'default' || visualType === 'outline') &&
    !semanticVariant?.endsWith('-soft');
  // The generic public handler supplies md when size is omitted; this
  // family's existing stock default track is 40px. Do not reinterpret
  // legacy/Slot/raw or semantic-soft sizing.
  return stock
    ? stockToggleVariants({ variant: structure, size: size === 'md' ? 'default' : size })
    : toggleVariants({ variant: structure, size: size as VariantProps<typeof toggleVariants>['size'] });
}

const Toggle = React.forwardRef<
  React.ComponentRef<typeof TogglePrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof TogglePrimitive.Root> & { effects?: TechPanelEffects } &
    VariantProps<typeof toggleVariants> & ToggleStructureInput
>(({ className, effects = 'on', visualType, variant, size, ...props }, ref) => (
  <TogglePrimitive.Root
    ref={ref}
    className={cn(
      techPanelEffectsClass(effects),
      techPanelToggleSkin({
        variant: resolveToggleStructure(visualType, variant),
        visualType,
        semanticVariant: variant,
        size,
        callerOwnsHost: props.asChild || props.dangerouslySetInnerHTML != null,
      }),
      className
    )}
    style={{ } as React.CSSProperties}
    {...props}
  />
));

Toggle.displayName = TogglePrimitive.Root.displayName;

export { Toggle, toggleVariants };
