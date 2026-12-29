import * as React from 'react';
import { CardBase, CardHeaderBase, CardTitleBase, CardDescriptionBase, CardContentBase, CardFooterBase, type CardBaseProps } from '../_base/card';
import { cn } from '@/lib/utils';

export interface CardProps extends CardBaseProps {}

const getVisualTypeStyles = (visualType: string = 'default') => {
  switch (visualType) {
    case 'default':
      return 'bg-[var(--ac-surface)] border-2 border-[color:color-mix(in_srgb,var(--ac-border)_40%,var(--ac-text,var(--ac-edge-light)))] text-[var(--ac-text,var(--text-primary,var(--color-foreground)))] shadow-sm';
    case 'solid':
      return 'bg-[var(--ac-accent-dim)] border-2 border-[color:color-mix(in_srgb,var(--ac-accent)_40%,var(--ac-text,var(--ac-edge-light)))] text-[var(--ac-edge-light)]';
    case 'outline':
      return 'bg-transparent border-2 border-[color:color-mix(in_srgb,var(--ac-accent)_40%,var(--ac-text,var(--ac-edge-light)))] text-[var(--ac-text,var(--ac-edge-light))]';
    case 'ghost':
      return 'bg-transparent border-none text-[var(--ac-text,var(--text-primary,var(--color-foreground)))]';
    case 'inverse':
      return 'bg-[var(--ac-edge-light)] border-2 border-[var(--ac-bg)] text-black';
    case 'contrast':
      return 'bg-[var(--ac-bg)] border-2 border-[var(--ac-danger)] text-white';
    case 'soft':
      return 'bg-[var(--ac-accent)]/10 border-2 border-[var(--ac-accent)]/20 text-[var(--ac-text,var(--text-primary,var(--color-foreground)))]';
    case 'neutral':
      return 'bg-[var(--ac-surface)] border-2 border-[color:color-mix(in_srgb,var(--ac-border)_40%,var(--ac-text,var(--ac-edge-light)))] text-[var(--ac-text-dim,var(--text-secondary,var(--color-foreground)))]';
    case 'subtle':
      return 'bg-[var(--ac-surface)]/50 border-none text-[var(--ac-text-dim,var(--text-secondary,var(--color-foreground)))]';
    case 'elevated':
      return 'bg-[var(--ac-surface)] border-2 border-[color:color-mix(in_srgb,var(--ac-border)_40%,var(--ac-text,var(--ac-edge-light)))] text-[var(--ac-text,var(--text-primary,var(--color-foreground)))] shadow-[0_4px_20px_rgba(0,0,0,0.5)]';
    case 'flat':
      return 'bg-transparent border-none text-[var(--ac-text,var(--text-primary,var(--color-foreground)))] p-0';
    case 'tinted':
      return 'bg-[var(--ac-accent)]/20 border-2 border-[var(--ac-accent)]/30 text-[var(--ac-edge-light)]';
    case 'link':
      return 'bg-transparent border-none text-[var(--ac-text,var(--ac-edge-light))] hover:underline p-0 clip-path-none';
    case 'disabled':
      return 'bg-[var(--ac-bg)] border-2 border-[var(--ac-border)]/50 text-[var(--text-muted)] opacity-50 cursor-not-allowed';
    case 'unstyled':
      return '';
    default:
      return 'bg-[var(--ac-surface)] border-2 border-[color:color-mix(in_srgb,var(--ac-border)_40%,var(--ac-text,var(--ac-edge-light)))] text-[var(--ac-text,var(--text-primary,var(--color-foreground)))]';
  }
};

const getSizeStyles = (size: string = 'md') => {
  switch (size) {
    case 'sm': return 'p-4 text-sm';
    case 'md': return 'p-6 text-base';
    case 'lg': return 'p-8 text-lg';
    default: return 'p-6 text-base';
  }
};

const Card = React.forwardRef<HTMLDivElement, CardProps>(
  ({ className, type = 'default', size = 'md', clickable, style, ...props }, ref) => {
    return (
      <CardBase
        ref={ref}
        type={type}
        size={size}
        clickable={clickable}
        style={style}
        className={cn(
          'arise-selectable-cut-panel transition-all duration-300 relative font-mono',
          type !== 'unstyled' && type !== 'link' && type !== 'flat' && 'rounded-[2.25rem] data-[size=sm]:rounded-[1.75rem] data-[size=lg]:rounded-[2.75rem]',
          type !== 'unstyled' && type !== 'link' && type !== 'flat' && 'data-[selected]:outline-solid data-[selected]:outline-2 data-[selected]:outline-offset-[-2px] data-[selected]:outline-current data-[selected]:focus-visible:outline-4',
          getVisualTypeStyles(type),
          getSizeStyles(size),
          clickable && 'cursor-pointer hover:border-[color:color-mix(in_srgb,var(--ac-accent)_40%,var(--ac-text,var(--ac-edge-light)))] hover:shadow-[0_0_20px_rgba(0,200,255,0.1)] active:scale-[0.99]',
          className
        )}
        {...props}
      />
    );
  }
);
Card.displayName = 'Card';

const CardHeader = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <CardHeaderBase ref={ref} className={cn('flex flex-col space-y-1.5', className)} {...props} />
  )
);
CardHeader.displayName = 'CardHeader';

const CardTitle = React.forwardRef<HTMLParagraphElement, React.HTMLAttributes<HTMLHeadingElement>>(
  ({ className, ...props }, ref) => (
    <CardTitleBase ref={ref} className={cn('font-bold leading-none tracking-tight uppercase font-mono', className)} {...props} />
  )
);
CardTitle.displayName = 'CardTitle';

const CardDescription = React.forwardRef<HTMLParagraphElement, React.HTMLAttributes<HTMLParagraphElement>>(
  ({ className, ...props }, ref) => (
    <CardDescriptionBase ref={ref} className={cn('text-sm text-[var(--text-muted)] font-mono mt-1.5', className)} {...props} />
  )
);
CardDescription.displayName = 'CardDescription';

const CardContent = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <CardContentBase ref={ref} className={cn('pt-4', className)} {...props} />
  )
);
CardContent.displayName = 'CardContent';

const CardFooter = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <CardFooterBase ref={ref} className={cn('flex items-center pt-4', className)} {...props} />
  )
);
CardFooter.displayName = 'CardFooter';

export { Card, CardHeader, CardFooter, CardTitle, CardDescription, CardContent };
