import { shapeFrameClass } from '../_shared/shape-frame';
import * as React from 'react';
import { BadgeBase, type BadgeBaseProps } from '../_base/badge';
import { cn } from '@/lib/utils';
import { quantumGateEffectsClass, type QuantumGateEffects } from './_effects';
import { X } from 'lucide-react';

export interface BadgeProps extends BadgeBaseProps {
  effects?: QuantumGateEffects;
}


const getVisualTypeStyles = (type: string = 'default') => {
  switch (type) {
    case 'default':
      return 'bg-(--qg-surface) [--cyber-border-width:1px] [--cyber-border-color:color-mix(in_srgb,var(--qg-border)_50%,var(--qg-iris-2))] text-(--text-primary)';
    case 'solid':
      return 'bg-(--qg-iris-2) [--cyber-border-width:1px] [--cyber-border-color:var(--qg-iris-1)] text-black font-bold';
    case 'outline':
      return 'bg-transparent [--cyber-border-width:1px] [--cyber-border-color:color-mix(in_srgb,var(--qg-border)_50%,var(--qg-iris-2))] text-(--qg-iris-2)';
    case 'ghost':
      return 'bg-transparent [--cyber-border-width:0px] text-(--text-secondary) hover:bg-(--qg-surface)';
    case 'inverse':
      return 'bg-(--qg-iris-2) [--cyber-border-width:1px] [--cyber-border-color:var(--qg-bg)] text-black font-bold';
    case 'contrast':
      return 'bg-(--qg-iris-3) [--cyber-border-width:1px] [--cyber-border-color:var(--qg-iris-3)] text-black font-bold';
    case 'soft':
      return 'bg-(--qg-iris-1)/10 [--cyber-border-width:1px] [--cyber-border-color:color-mix(in_oklab,var(--qg-iris-1)_20%,transparent)] text-(--qg-iris-2)';
    case 'neutral':
      return 'bg-(--qg-surface) [--cyber-border-width:1px] [--cyber-border-color:color-mix(in_srgb,var(--qg-border)_50%,var(--qg-iris-2))] text-(--text-secondary)';
    case 'subtle':
      return 'bg-(--qg-surface)/50 [--cyber-border-width:0px] text-(--text-secondary)';
    case 'elevated':
      return 'bg-(--qg-surface) [--cyber-border-width:1px] [--cyber-border-color:color-mix(in_srgb,var(--qg-border)_50%,var(--qg-iris-2))] text-(--text-primary) shadow-[0_2px_10px_rgba(0,0,0,0.5)]';
    case 'flat':
      return 'bg-transparent [--cyber-border-width:0px] text-(--text-primary) p-0';
    case 'tinted':
      return 'bg-(--qg-iris-1)/20 [--cyber-border-width:1px] [--cyber-border-color:color-mix(in_oklab,var(--qg-iris-1)_30%,transparent)] text-(--qg-iris-2)';
    case 'link':
      return 'bg-transparent [--cyber-border-width:0px] text-(--qg-iris-2) hover:underline p-0 clip-path-none';
    case 'disabled':
      return 'bg-(--qg-bg) [--cyber-border-width:1px] [--cyber-border-color:color-mix(in_oklab,var(--qg-border)_50%,transparent)] text-(--text-muted) opacity-50';
    case 'unstyled':
      return '';
    default:
      return 'bg-(--qg-surface) [--cyber-border-width:1px] [--cyber-border-color:color-mix(in_srgb,var(--qg-border)_50%,var(--qg-iris-2))] text-(--text-primary)';
  }
};

const getVariantStyles = (variant?: string) => {
    if (!variant) return '';
    switch (variant) {
        case 'destructive':
            return 'data-[variant=destructive]:[--cyber-border-color:var(--qg-iris-3)] data-[variant=destructive]:text-[color-mix(in_srgb,var(--qg-iris-3)_40%,var(--qg-fold-light))] data-[variant=destructive]:data-[type=solid]:bg-(--qg-iris-3) data-[variant=destructive]:data-[type=solid]:text-black';
        case 'success':
            return 'data-[variant=success]:[--cyber-border-color:var(--color-green-500)] data-[variant=success]:text-green-300 data-[variant=success]:data-[type=solid]:bg-green-900 data-[variant=success]:data-[type=solid]:text-green-300';
        case 'warning':
            return 'data-[variant=warning]:[--cyber-border-color:var(--color-yellow-500)] data-[variant=warning]:text-yellow-500 data-[variant=warning]:data-[type=solid]:bg-yellow-900 data-[variant=warning]:data-[type=solid]:text-yellow-300';
        default:
            return '';
    }
}

const getSizeStyles = (size: string = 'md') => {
  switch (size) {
    case 'sm': return 'h-5 px-2 text-[10px] ';
    case 'md': return 'h-6 px-3 text-xs ';
    case 'lg': return 'h-7 px-4 text-sm ';
    default: return 'h-6 px-3 text-xs ';
  }
};

export const Badge = React.forwardRef<HTMLDivElement, BadgeProps>(
  ({ className, effects = 'on', type = 'default', variant, size = 'md', style, children, onRemove, removable, ...props }, ref) => {
    // Preserve the caller style and the default fold token.
    const componentStyle = (type !== 'unstyled' && type !== 'link')
      ? { '--fold': '6px', ...style } as React.CSSProperties
      : style;

    const isRemovable = removable || !!onRemove;

    return (
      <BadgeBase
        ref={ref}
        type={type}
        size={size}
        variant={variant}
        removable={removable}
        onRemove={onRemove}
        style={componentStyle}
        className={cn(quantumGateEffectsClass(effects), 
          'inline-flex items-center justify-center font-sans uppercase tracking-wider transition-colors duration-200 motion-reduce:transition-none',
          type !== 'unstyled' && type !== 'link' && type !== 'flat' && shapeFrameClass(style, 'cyber-shape-frame-after [--cyber-cut-tl:var(--fold)] [--cyber-cut-tr:0px] [--cyber-cut-br:var(--fold)] [--cyber-cut-bl:0px]'),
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
            className="ml-1 -mr-0.5 hover:bg-[var(--qg-bg)]/50 rounded transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-1px] focus-visible:outline-current motion-reduce:transition-none"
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
