import * as React from 'react';

import { cn } from '@/lib/utils';
import { twMerge } from 'tailwind-merge';
import { getNeonGlow, isNeonEffectEnabled, type NeonEffects } from './_effects';

// A real tube has a concentrated edge and increasingly diffuse exterior
// light. Keep its native rectangular border separate from optional paint.
const opaqueVariants = new Set(['default', 'secondary', 'info', 'success', 'warning', 'destructive', 'neutral', 'inverse', 'primary', 'accent']);
function getCardTube(type: string, effects: NeonEffects, variant?: string) {
  if (!isNeonEffectEnabled(effects)) return '';
  // Inward light is bounded to the established opaque provider pairs. For
  // soft or unknown semantic fills, retain the exterior tube only.
  const inset = variant === undefined || opaqueVariants.has(variant);
  switch (type) {
    case 'default':
      return inset
        ? 'shadow-[inset_0_0_6px_color-mix(in_srgb,transparent_80%,var(--ne-primary)),0_0_4px_var(--ne-primary),0_0_12px_color-mix(in_srgb,transparent_55%,var(--ne-primary)),0_0_24px_color-mix(in_srgb,transparent_80%,var(--ne-primary))]'
        : 'shadow-[0_0_4px_var(--ne-primary),0_0_12px_color-mix(in_srgb,transparent_55%,var(--ne-primary)),0_0_24px_color-mix(in_srgb,transparent_80%,var(--ne-primary))]';
    case 'solid':
      return inset
        ? 'shadow-[inset_0_0_6px_color-mix(in_srgb,transparent_70%,var(--ne-primary)),0_0_8px_var(--ne-primary),0_0_20px_color-mix(in_srgb,transparent_45%,var(--ne-primary)),0_0_40px_color-mix(in_srgb,transparent_80%,var(--ne-primary))]'
        : 'shadow-[0_0_8px_var(--ne-primary),0_0_20px_color-mix(in_srgb,transparent_45%,var(--ne-primary)),0_0_40px_color-mix(in_srgb,transparent_80%,var(--ne-primary))]';
    case 'outline':
      return 'shadow-[0_0_8px_color-mix(in_srgb,transparent_55%,var(--ne-primary)),0_0_20px_color-mix(in_srgb,transparent_82%,var(--ne-primary))]';
    default:
      return getNeonGlow(effects, 'high');
  }
}

const Card = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement> & {
    effects?: NeonEffects;
    type?: string;
    visualType?: string;
    uiType?: string;
    variant?: string;
  }
>(({ className, effects = true, ...props }, ref) => {
  const type = props.visualType ?? props.uiType ?? props.type ?? 'default';
  const tube = getCardTube(type, effects, props.variant);
  const owned = tube ? cn(tube, 'forced-colors:shadow-none') : '';
  const survivors = new Set(twMerge(owned, className).split(/\s+/));
  // Resolve only the Card's own shadow tokens. Caller classes and all other
  // inline/native attributes are forwarded in their original order.
  const resolved = owned.split(/\s+/).filter(token => survivors.has(token)).join(' ');

  return (
    <div
      ref={ref}
      className={cn(
        'rounded-none border-2 border-[var(--ne-primary)] bg-[var(--ne-bg)] text-[var(--ne-text)]',
        resolved,
        className
      )}
      {...props}
    />
  );
});
Card.displayName = 'Card';

const CardHeader = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <div
    ref={ref}
    className={cn('flex flex-col space-y-1.5 p-6 border-b-2 border-[var(--ne-primary)]', className)}
    {...props}
  />
));
CardHeader.displayName = 'CardHeader';

const CardTitle = React.forwardRef<
  HTMLParagraphElement,
  React.HTMLAttributes<HTMLHeadingElement> & { effects?: NeonEffects }
>(({ className, effects = true, ...props }, ref) => (
  <h3
    ref={ref}
    className={cn(
      'text-2xl font-semibold leading-none tracking-tight font-display text-[var(--ne-primary)] uppercase',
      getNeonGlow(effects, 'text'),
      className
    )}
    {...props}
  />
));
CardTitle.displayName = 'CardTitle';

const CardDescription = React.forwardRef<
  HTMLParagraphElement,
  React.HTMLAttributes<HTMLParagraphElement>
>(({ className, ...props }, ref) => (
  <p
    ref={ref}
    className={cn('text-sm text-[var(--ne-text)]/70 font-body', className)}
    {...props}
  />
));
CardDescription.displayName = 'CardDescription';

const CardContent = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <div ref={ref} className={cn('p-6 pt-0', className)} {...props} />
));
CardContent.displayName = 'CardContent';

const CardFooter = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <div
    ref={ref}
    className={cn('flex items-center p-6 pt-0', className)}
    {...props}
  />
));
CardFooter.displayName = 'CardFooter';

export { Card, CardHeader, CardFooter, CardTitle, CardDescription, CardContent };
