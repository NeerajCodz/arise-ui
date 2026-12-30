import * as React from 'react';
import { cn } from '@/lib/utils';
import { createVariantCssVariables } from '../../core/variant-style-provider';
import type { Variant } from '../../types/common';

// A stronger grid is safe on these known opaque surface/ink pairs, but not
// on every semantic fill or a caller-owned background. The default is the
// conservative lattice; the style query checks the actual host tokens before
// increasing contrast. A browser without style queries also keeps the fallback.
const verifiedVariants = new Set<Variant>([
  'default', 'secondary', 'info', 'success', 'warning', 'destructive', 'neutral', 'inverse',
]);
const knownSizingClass = /^(?:w|h|min-w|min-h|max-w|max-h)-(?:full|auto|min|max|fit|none|\d+(?:\.\d+)?)$/;
const verifiedLattice = '[@container_style(--mg-surface:_var(--arise-matrix-lattice-surface))_and_style(--mg-text:_var(--arise-matrix-lattice-ink))_and_style(--mg-grid:_var(--arise-matrix-lattice-grid))_and_style(--mg-grid-bright:_var(--arise-matrix-lattice-grid-bright))]:before:opacity-20';

const Card = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement> & { variant?: Variant }
>(({ className, style, ...props }, ref) => {
  const expected = props.variant && verifiedVariants.has(props.variant)
    && (!style || !Object.keys(style).length)
    && (!className?.trim() || className.trim().split(/\s+/).every(token => knownSizingClass.test(token)))
    ? createVariantCssVariables(props.variant, 'matrix-grid') : undefined;
  // These private comparison values don't replace any appearance token.
  const latticeStyle = expected ? {
    ...style,
    '--arise-matrix-lattice-surface': expected['--mg-surface'],
    '--arise-matrix-lattice-ink': expected['--mg-text'],
    '--arise-matrix-lattice-grid': expected['--mg-grid'],
    '--arise-matrix-lattice-grid-bright': expected['--mg-grid-bright'],
  } as React.CSSProperties : style;

  return (
    <div
      ref={ref}
      style={latticeStyle}
      className={cn(
        'bg-[var(--mg-surface)] text-[var(--mg-text)] border border-[var(--mg-border)] relative isolate overflow-hidden',
        // One tile on each axis: major line at 0, minor lines every 20px.
        // Disjoint stops avoid double painting the majors with minor ink.
        'before:absolute before:inset-0 before:z-[-1] before:bg-[linear-gradient(to_right,var(--mg-grid-bright)_0_1px,transparent_1px_20px,var(--mg-grid)_20px_21px,transparent_21px_40px,var(--mg-grid)_40px_41px,transparent_41px_60px,var(--mg-grid)_60px_61px,transparent_61px_80px),linear-gradient(to_bottom,var(--mg-grid-bright)_0_1px,transparent_1px_20px,var(--mg-grid)_20px_21px,transparent_21px_40px,var(--mg-grid)_40px_41px,transparent_41px_60px,var(--mg-grid)_60px_61px,transparent_61px_80px)] before:bg-[size:80px_80px] before:pointer-events-none before:opacity-[.08] forced-colors:before:hidden',
        expected && verifiedLattice,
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
    className={cn('flex flex-col space-y-1.5 p-6 border-b border-[var(--mg-border)] bg-[var(--mg-surface)]/50', className)}
    {...props}
  />
));
CardHeader.displayName = 'CardHeader';

const CardTitle = React.forwardRef<
  HTMLParagraphElement,
  React.HTMLAttributes<HTMLHeadingElement>
>(({ className, ...props }, ref) => (
  <h3
    ref={ref}
    className={cn(
      'text-2xl font-semibold leading-none tracking-tight text-[var(--mg-text)] font-mono uppercase',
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
    className={cn('text-sm text-[var(--mg-text-dim)] font-mono', className)}
    {...props}
  />
));
CardDescription.displayName = 'CardDescription';

const CardContent = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <div ref={ref} className={cn('p-6 relative z-10', className)} {...props} />
));
CardContent.displayName = 'CardContent';

const CardFooter = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <div
    ref={ref}
    className={cn('flex items-center p-6 pt-0 border-t border-[var(--mg-border)] bg-[var(--mg-surface)]/30 mt-auto', className)}
    {...props}
  />
));
CardFooter.displayName = 'CardFooter';

export { Card, CardHeader, CardFooter, CardTitle, CardDescription, CardContent };
