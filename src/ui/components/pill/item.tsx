import * as React from 'react';
import { ItemBase, ItemActionBase, ItemBadgeBase, ItemContentBase, ItemDescriptionBase, ItemIconBase, ItemIndicatorBase, ItemTitleBase, type ItemBaseProps } from '@/ui/components/_base/item';
import { cn } from '@/lib/utils';
import { cva, type VariantProps } from 'class-variance-authority';

const itemVariants = cva(
  "group flex w-full items-center gap-3 relative overflow-hidden transition-all duration-300",
  {
    variants: {
      type: {
        default: "bg-transparent text-[var(--ac-text,var(--text-primary,var(--color-foreground)))] hover:bg-[var(--ac-accent)]/5 hover:text-[var(--ac-text,var(--ac-edge-light))]",
        outline: "border border-[color:color-mix(in_srgb,var(--ac-border)_40%,var(--ac-text,var(--ac-edge-light)))] bg-transparent hover:border-[color:color-mix(in_srgb,var(--ac-accent)_40%,var(--ac-text,var(--ac-edge-light)))] hover:bg-[var(--ac-accent)]/5 text-[var(--ac-text,var(--text-primary,var(--color-foreground)))]",
        ghost: "hover:bg-[var(--ac-surface)] hover:text-[var(--ac-text,var(--ac-edge-light))] text-[var(--ac-text-dim,var(--text-secondary,var(--color-foreground)))]",
        elevated: "bg-[var(--ac-surface)] border border-[color:color-mix(in_srgb,var(--ac-border)_40%,var(--ac-text,var(--ac-edge-light)))] text-[var(--ac-text,var(--text-primary,var(--color-foreground)))] hover:border-[color:color-mix(in_srgb,var(--ac-accent)_40%,var(--ac-text,var(--ac-edge-light)))] hover:shadow-[0_0_10px_rgba(0,200,255,0.1)]",
        flat: "bg-[var(--ac-surface)]/50 text-[var(--ac-text-dim,var(--text-secondary,var(--color-foreground)))] hover:bg-[var(--ac-surface)] hover:text-[var(--ac-text,var(--text-primary,var(--color-foreground)))]",
        unstyled: "",
      },
      size: {
        xs: "py-1 px-2 text-[10px]",
        sm: "py-2 px-3 text-xs",
        md: "py-3 px-4 text-sm",
        lg: "py-4 px-5 text-base",
        xl: "py-5 px-6 text-lg",
      },
      interactive: {
        true: "cursor-pointer focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--ac-edge-light)] forced-colors:focus-visible:[outline-color:Highlight]",
        false: "pointer-events-none",
      },
      selected: {
        true: "bg-[var(--ac-accent)]/10 text-[var(--ac-text,var(--ac-edge-light))]",
        false: "",
      },
      disabled: {
        true: "opacity-50 cursor-not-allowed pointer-events-none",
        false: "",
      },
    },
    defaultVariants: {
      type: "default",
      size: "md",
      interactive: false,
      selected: false,
      disabled: false,
    },
  }
);

export interface ItemProps extends Omit<ItemBaseProps, 'disabled'>, VariantProps<typeof itemVariants> {}

const Item = React.forwardRef<HTMLDivElement, ItemProps>(
  ({ className, type, size, interactive, selected, disabled, style, ...props }, ref) => {
    return (
      <ItemBase
        ref={ref}
        type={type}
        size={size}
        interactive={interactive}
        selected={selected}
        disabled={disabled}
        className={cn(
            'arise-selectable-cut-panel font-mono',
            type !== 'unstyled' && 'rounded-full',
            type !== 'unstyled' && 'data-[selected]:outline-solid data-[selected]:outline-2 data-[selected]:outline-offset-[-2px] data-[selected]:outline-[var(--ac-text,var(--ac-edge-light))] data-[selected]:focus-visible:outline-4',
            itemVariants({ type, size, interactive, selected, disabled, className })
        )}
        style={style}
        {...props}
      />
    );
  }
);
Item.displayName = 'Item';

const ItemContent = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <ItemContentBase
      ref={ref}
      className={cn("flex flex-1 flex-col gap-0.5 min-w-0", className)}
      {...props}
    />
  )
);
ItemContent.displayName = 'ItemContent';

const ItemTitle = React.forwardRef<HTMLSpanElement, React.HTMLAttributes<HTMLSpanElement>>(
  ({ className, ...props }, ref) => (
    <ItemTitleBase
      ref={ref}
      className={cn("font-mono font-semibold uppercase tracking-wide leading-none", className)}
      {...props}
    />
  )
);
ItemTitle.displayName = 'ItemTitle';

const ItemDescription = React.forwardRef<HTMLSpanElement, React.HTMLAttributes<HTMLSpanElement>>(
  ({ className, ...props }, ref) => (
    <ItemDescriptionBase
      ref={ref}
      className={cn("truncate text-xs text-[var(--text-muted)] font-mono", className)}
      {...props}
    />
  )
);
ItemDescription.displayName = 'ItemDescription';

const ItemIcon = React.forwardRef<HTMLSpanElement, React.HTMLAttributes<HTMLSpanElement>>(
  ({ className, ...props }, ref) => (
    <ItemIconBase
      ref={ref}
      className={cn("flex h-4 w-4 shrink-0 items-center justify-center text-[var(--ac-text,var(--ac-edge-light))] opacity-70 group-hover:opacity-100 transition-opacity", className)}
      {...props}
    />
  )
);
ItemIcon.displayName = 'ItemIcon';

const ItemIndicator = React.forwardRef<HTMLSpanElement, React.HTMLAttributes<HTMLSpanElement>>(
  ({ className, ...props }, ref) => (
    <ItemIndicatorBase
      ref={ref}
      className={cn("flex h-4 w-4 shrink-0 items-center justify-center text-[var(--ac-text,var(--ac-edge-light))]", className)}
      {...props}
    />
  )
);
ItemIndicator.displayName = 'ItemIndicator';

const ItemBadge = React.forwardRef<HTMLSpanElement, React.HTMLAttributes<HTMLSpanElement>>(
  ({ className, ...props }, ref) => (
    <ItemBadgeBase
      ref={ref}
      className={cn(
          "rounded-full ml-auto flex h-5 min-w-5 items-center justify-center border border-[color:color-mix(in_srgb,var(--ac-border)_40%,var(--ac-text,var(--ac-edge-light)))] bg-[var(--ac-surface)] px-1.5 text-[10px] font-medium text-[var(--ac-text-dim,var(--text-secondary,var(--color-foreground)))] font-mono",
          "group-hover:border-[color:color-mix(in_srgb,var(--ac-accent)_40%,var(--ac-text,var(--ac-edge-light)))] group-hover:text-[var(--ac-text,var(--ac-edge-light))] transition-colors",
          className
      )}
      {...props}
    />
  )
);
ItemBadge.displayName = 'ItemBadge';

const ItemAction = React.forwardRef<HTMLButtonElement, React.ButtonHTMLAttributes<HTMLButtonElement>>(
  ({ className, ...props }, ref) => (
    <ItemActionBase
      ref={ref}
      className={cn(
        "rounded-full ml-auto flex h-7 w-7 items-center justify-center border border-transparent text-[var(--text-muted)] opacity-0 group-hover:opacity-100 hover:border-[color:color-mix(in_srgb,var(--ac-accent)_40%,var(--ac-text,var(--ac-edge-light)))] hover:text-[var(--ac-text,var(--ac-edge-light))] hover:bg-[var(--ac-accent)]/10 focus:opacity-100 focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--ac-edge-light)] forced-colors:focus-visible:[outline-color:Highlight] transition-all",
        className
      )}
      {...props}
    />
  )
);
ItemAction.displayName = 'ItemAction';

export {
  Item,
  ItemContent,
  ItemTitle,
  ItemDescription,
  ItemIcon,
  ItemIndicator,
  ItemBadge,
  ItemAction,
};
