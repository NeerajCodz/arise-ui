import { buttonFrameClass } from '../_shared/button-frame';
import * as React from "react";
import { Slot } from '../_base/button';
import { stripButtonVisualAliases, type NativeButtonType } from '../_base/button-native-type';
import { resolveButtonTarget } from '../_base/button-target';
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center whitespace-nowrap text-sm font-medium transition-colors motion-reduce:transition-none disabled:pointer-events-none disabled:opacity-50 uppercase tracking-widest font-display relative overflow-hidden",
  {
    variants: {
      variant: {
        default:
          "bg-[var(--hc-accent)] text-primary-foreground hover:bg-[var(--hc-accent)]/90 text-black font-bold",
        destructive:
          "bg-destructive text-destructive-foreground hover:bg-destructive/90",
        outline:
          "arise-honey-button--outline bg-transparent hover:bg-[var(--hc-accent)]/10 text-[var(--hc-accent)]",
        secondary:
          "bg-[var(--hc-surface)] text-[var(--hc-accent)] hover:bg-[var(--hc-surface)]/80",
        ghost: "arise-honey-button--quiet hover:bg-[var(--hc-hex-hover)] hover:text-[var(--hc-accent)]",
        link: "text-[var(--hc-accent)] underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--hc-accent)]",
        hex: "bg-[var(--hc-surface)] text-[var(--hc-accent)] hover:bg-[var(--hc-hex-hover)] cyber-shape-hex-flat aspect-square p-0 flex items-center justify-center",
      },
      size: {
        default: "h-10 px-6 py-2",
        sm: "h-8 px-4 text-xs",
        lg: "h-12 px-8 text-base",
        icon: "h-10 w-10",
      },
    },
    compoundVariants: [
      {
        variant: ["default", "destructive", "outline", "secondary", "ghost", "hex"],
        class: "arise-honey-button cyber-shape-frame",
      },
    ],
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  htmlType?: NativeButtonType;
  asChild?: boolean
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, type: nativeType, htmlType, children, ...props }, ref) => {
    const Comp = asChild ? Slot : "button"
    const target = resolveButtonTarget(asChild, children, htmlType, nativeType);
    return (
      <Comp
        className={cn(buttonFrameClass(buttonVariants({ variant, size }), props.style, asChild, children), className)}
        ref={ref}
        {...stripButtonVisualAliases(props)}
        type={target.type}
      >
        {target.children}
      </Comp>
    )
  }
)
Button.displayName = "Button"

export { Button, buttonVariants }
