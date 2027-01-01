import * as React from 'react';
import { Slot } from '../_base/button';
import { stripButtonVisualAliases, type NativeButtonType } from '../_base/button-native-type';
import { resolveButtonTarget } from '../_base/button-target';
import { twMerge } from 'tailwind-merge';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const buttonVariants = cva(
  'inline-flex items-center justify-center whitespace-nowrap text-sm font-medium ring-offset-background transition-colors arise-forced-focus focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 relative overflow-hidden font-mono tracking-wider uppercase',
  {
    variants: {
      variant: {
        default:
          'arise-matrix-button-default rounded-none focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-[color:var(--df-ring,var(--mg-accent))] focus-visible:outline-offset-2 focus-visible:ring-0 focus-visible:ring-offset-0',
        destructive:
          'bg-destructive text-destructive-foreground hover:bg-destructive/90 border border-destructive',
        outline:
          'border border-[var(--mg-accent)] bg-transparent hover:bg-[var(--mg-accent)]/10 text-[var(--mg-accent)]',
        secondary:
          'bg-[var(--mg-surface)] text-[var(--mg-text-dim)] border border-[var(--mg-border)] hover:bg-[var(--mg-accent)]/5',
        ghost: 'hover:bg-[var(--mg-accent)]/10 hover:text-[var(--mg-accent)]',
        link: 'text-[var(--mg-text)] underline-offset-4 hover:underline',
        solid:
          'bg-[var(--mg-accent)]/10 text-[var(--mg-accent)] border border-[var(--mg-accent)] hover:bg-[var(--mg-accent)]/20 shadow-[0_0_15px_var(--mg-accent)]',
      },
      size: {
        default: 'h-10 px-4 py-2',
        sm: 'h-9 px-3',
        lg: 'h-11 px-8',
        icon: 'h-10 w-10',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  htmlType?: NativeButtonType;
  asChild?: boolean;
  effects?: string;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, type: nativeType, htmlType,
    effects = 'on', style, children, ...props }, ref) => {
    const Comp = asChild ? Slot : 'button';
    const target = resolveButtonTarget(asChild, children, htmlType, nativeType);
    const stockDefault = variant === undefined || variant === 'default';
    // Slot, explicit classes, and inline paint remain caller-owned. Decorate
    // only the stock native host without a generated child or hit target.
    const ownArtwork = stockDefault && !asChild &&
      !className?.trim() && (!style || !Object.keys(style).length);
    const active = ownArtwork && effects !== 'off' &&
      !props.disabled && props['aria-disabled'] !== true && props['aria-disabled'] !== 'true';
    const classes = cn(
      buttonVariants({ variant, size }),
      ownArtwork && 'arise-matrix-button-lattice',
      active && 'arise-matrix-button-sweep',
      className
    );
    return (
      <Comp
        className={stockDefault ? twMerge(classes) : classes}
        ref={ref}
        style={style}
        {...stripButtonVisualAliases(props)}
        type={target.type}
      >
        {target.children}
      </Comp>
    );
  }
);
Button.displayName = 'Button';

export { Button, buttonVariants };
