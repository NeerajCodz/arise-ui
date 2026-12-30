import * as React from 'react';
import { BadgeBase, type BadgeBaseProps } from '../_base/badge';
import { cn } from '@/lib/utils';
import { X } from 'lucide-react';

export interface BadgeProps extends BadgeBaseProps {}

const getVisualTypeStyles = (type: string = 'default') => {
  switch (type) {
    case 'default':
      return 'bg-[var(--ac-surface)] border-2 border-[color:color-mix(in_srgb,var(--ac-border)_40%,var(--ac-text,var(--ac-edge-light)))] text-[var(--ac-text,var(--text-primary,var(--color-foreground)))]';
    case 'solid':
      return 'bg-[var(--ac-accent-dim)] border-2 border-[color:color-mix(in_srgb,var(--ac-accent)_40%,var(--ac-text,var(--ac-edge-light)))] text-[var(--ac-edge-light)] font-bold';
    case 'outline':
      return 'bg-transparent border-2 border-[color:color-mix(in_srgb,var(--ac-accent)_40%,var(--ac-text,var(--ac-edge-light)))] text-[var(--ac-text,var(--ac-edge-light))]';
    case 'ghost':
      return 'bg-transparent border-none text-[var(--ac-text-dim,var(--text-secondary,var(--color-foreground)))] hover:bg-[var(--ac-surface)]';
    case 'inverse':
      return 'bg-[var(--ac-edge-light)] border-2 border-[var(--ac-bg)] text-black font-bold';
    case 'contrast':
      return 'bg-[var(--ac-danger)] border-2 border-[var(--ac-danger)] text-black font-bold';
    case 'soft':
      return 'bg-[var(--ac-accent)]/10 border-2 border-[var(--ac-accent)]/20 text-[var(--ac-text,var(--ac-edge-light))]';
    case 'neutral':
      return 'bg-[var(--ac-surface)] border-2 border-[color:color-mix(in_srgb,var(--ac-border)_40%,var(--ac-text,var(--ac-edge-light)))] text-[var(--ac-text-dim,var(--text-secondary,var(--color-foreground)))]';
    case 'subtle':
      return 'bg-[var(--ac-surface)]/50 border-none text-[var(--ac-text-dim,var(--text-secondary,var(--color-foreground)))]';
    case 'elevated':
      return 'bg-[var(--ac-surface)] border-2 border-[color:color-mix(in_srgb,var(--ac-border)_40%,var(--ac-text,var(--ac-edge-light)))] text-[var(--ac-text,var(--text-primary,var(--color-foreground)))] shadow-[0_2px_10px_rgba(0,0,0,0.5)]';
    case 'flat':
      return 'bg-transparent border-none text-[var(--ac-text,var(--text-primary,var(--color-foreground)))] p-0';
    case 'tinted':
      return 'bg-[var(--ac-accent)]/20 border-2 border-[var(--ac-accent)]/30 text-[var(--ac-edge-light)]';
    case 'link':
      return 'bg-transparent border-none text-[var(--ac-text,var(--ac-edge-light))] hover:underline p-0 clip-path-none';
    case 'disabled':
      return 'bg-[var(--ac-bg)] border-2 border-[var(--ac-border)]/50 text-[var(--text-muted)] opacity-50';
    case 'unstyled':
      return '';
    default:
      return 'bg-[var(--ac-surface)] border-2 border-[color:color-mix(in_srgb,var(--ac-border)_40%,var(--ac-text,var(--ac-edge-light)))] text-[var(--ac-text,var(--text-primary,var(--color-foreground)))]';
  }
};

const getVariantStyles = (variant?: string) => {
    if (!variant) return '';
    switch (variant) {
        case 'destructive':
            return 'data-[variant=destructive]:border-[var(--ac-danger)] data-[variant=destructive]:text-[color-mix(in_srgb,var(--ac-danger)_30%,var(--ac-edge-light))] data-[variant=destructive]:data-[type=solid]:bg-[var(--ac-danger)] data-[variant=destructive]:data-[type=solid]:text-black';
        case 'success':
            return 'data-[variant=success]:border-green-500 data-[variant=success]:text-green-300 data-[variant=success]:data-[type=solid]:bg-green-900 data-[variant=success]:data-[type=solid]:text-green-300';
        case 'warning':
            return 'data-[variant=warning]:border-yellow-500 data-[variant=warning]:text-yellow-500 data-[variant=warning]:data-[type=solid]:bg-yellow-900 data-[variant=warning]:data-[type=solid]:text-yellow-300';
        default:
            return '';
    }
}

const getSizeStyles = (size: string = 'md') => {
  switch (size) {
    case 'sm': return 'h-5 px-2 text-[10px]';
    case 'md': return 'h-6 px-3 text-xs';
    case 'lg': return 'h-7 px-4 text-sm';
    default: return 'h-6 px-3 text-xs';
  }
};

export const Badge = React.forwardRef<HTMLDivElement, BadgeProps>(
  ({ className, type = 'default', variant, size = 'md', style, children, onRemove, removable, ...props }, ref) => {
    const isRemovable = removable || !!onRemove;

    return (
      <BadgeBase
        ref={ref}
        type={type}
        size={size}
        variant={variant}
        removable={removable}
        onRemove={onRemove}
        style={style}
        className={cn(
          'inline-flex items-center justify-center font-mono uppercase tracking-wider transition-colors duration-200 motion-reduce:transition-none',
          type !== 'unstyled' && type !== 'link' && type !== 'flat' && 'rounded-full',
          getVisualTypeStyles(type),
          getVariantStyles(variant),
          getSizeStyles(size),
          className
        )}
        {...props}
      >
        {children}
        {isRemovable && (
          <button
            type="button"
            onClick={onRemove}
            className="ml-1 -mr-0.5 hover:bg-[var(--ac-bg)]/50 rounded-none transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-1px] focus-visible:outline-current motion-reduce:transition-none"
          >
            <X className="h-3 w-3" />
            <span className="sr-only">Remove</span>
          </button>
        )}
      </BadgeBase>
    );
  }
);
Badge.displayName = 'Badge';
