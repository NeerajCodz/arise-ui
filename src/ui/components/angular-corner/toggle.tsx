import { resolveToggleStructure, type ToggleStructureInput } from '../_shared/toggle-structure';
import { shouldUseShapeFrame } from '../_shared/shape-frame';
import { cn } from '@/lib/utils';
import { cva, type VariantProps } from 'class-variance-authority';
import * as React from 'react';
import { TogglePrimitive } from '../_base/toggle';

const toggleVariants = cva(
  'inline-flex items-center justify-center text-sm font-mono font-medium uppercase tracking-wider transition-colors hover:bg-[var(--ac-surface)] hover:text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ac-accent)] disabled:pointer-events-none disabled:opacity-50 data-[state=on]:bg-[var(--ac-accent)] data-[state=on]:text-[var(--ac-bg)] border border-[var(--ac-border)] ring-offset-[var(--ac-bg)]',
  {
    variants: {
      variant: {
        default: 'bg-transparent',
        outline:
          'bg-transparent hover:bg-[var(--ac-surface)] hover:text-[var(--text-primary)]',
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

export const toggleShapeClass = (style?: React.CSSProperties, asChild = false) =>
  shouldUseShapeFrame(style, asChild) ? 'cyber-shape-frame border-0 focus-visible:outline-none [--cyber-cut-tl:4px] [--cyber-cut-tr:4px] [--cyber-cut-br:4px] [--cyber-cut-bl:4px] [--cyber-border-color:var(--ac-border)] [--cyber-border-width:1px] [--cyber-focus-color:var(--ac-edge-light)] [--cyber-focus-width:3px] data-[state=on]:[--cyber-focus-color:var(--ac-bg)]' : undefined;

const Toggle = React.forwardRef<
  React.ComponentRef<typeof TogglePrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof TogglePrimitive.Root> &
    VariantProps<typeof toggleVariants> & ToggleStructureInput
>(({ className, visualType, variant, size, ...props }, ref) => (
  <TogglePrimitive.Root
    ref={ref}
    className={cn(toggleVariants({ variant: resolveToggleStructure(visualType, variant), size }), toggleShapeClass(props.style, props.asChild), className)}
    {...props}
  />
));

Toggle.displayName = TogglePrimitive.Root.displayName;

export { Toggle,toggleVariants };
