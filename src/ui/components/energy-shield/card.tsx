import { cn } from '@/lib/utils';
import * as React from 'react';
import { twMerge } from 'tailwind-merge';
import { CardBase, CardContentBase, CardDescriptionBase, CardFooterBase, CardHeaderBase, CardTitleBase, type CardBaseProps } from '../_base/card';
import { energyShieldEffectsClass, type EnergyShieldEffects } from './_effects';

export interface CardProps extends CardBaseProps {
  effects?: EnergyShieldEffects;
}

const getVisualTypeStyles = (visualType: string = 'default') => {
  switch (visualType) {
    case 'default':
      return 'bg-[var(--es-surface)] border border-[var(--es-hex-line)] text-[var(--text-primary)]';
    case 'solid':
      return 'bg-[color:color-mix(in_srgb,black_85%,var(--es-plasma-1))] border border-[var(--es-plasma-1)] text-[var(--es-plasma-2)]';
    case 'outline':
      return 'bg-transparent border border-[var(--es-plasma-1)] text-[var(--es-plasma-1)]';
    case 'ghost':
      return 'bg-transparent border-none text-[var(--text-primary)]';
    case 'inverse':
      return 'bg-[var(--es-plasma-2)] border border-[var(--es-bg)] text-[var(--es-bg)]';
    case 'contrast':
      return 'bg-[var(--es-bg)] border border-[var(--es-plasma-3)] text-white';
    case 'soft':
      return 'bg-[var(--es-plasma-1)]/10 border border-[var(--es-plasma-1)]/20 text-[var(--text-primary)]';
    case 'neutral':
      return 'bg-[var(--es-surface)] border border-[var(--es-hex-line)] text-[var(--text-secondary)]';
    case 'subtle':
      return 'bg-[var(--es-surface)]/50 border-none text-[var(--text-secondary)]';
    case 'elevated':
      return 'bg-[var(--es-surface)] border border-[var(--es-hex-line)] text-[var(--text-primary)] shadow-[0_4px_20px_rgba(0,0,0,0.5)]';
    case 'flat':
      return 'bg-transparent border-none text-[var(--text-primary)] p-0';
    case 'tinted':
      return 'bg-[var(--es-plasma-1)]/20 border border-[var(--es-plasma-1)]/30 text-[var(--es-plasma-2)]';
    case 'link':
      return 'bg-transparent border-none text-[var(--es-plasma-1)] hover:underline p-0 clip-path-none';
    case 'disabled':
      return 'bg-[var(--es-bg)] border border-[var(--es-hex-line)]/50 text-[var(--text-muted)] opacity-50 cursor-not-allowed';
    case 'unstyled':
      return '';
    default:
      return 'bg-[var(--es-surface)] border border-[var(--es-hex-line)] text-[var(--text-primary)]';
  }
};

// Content-sized shields retain a continuous native rectangle. The texture
// of its edge is a separate box-shadow, not a clipped border, filter, or
// pointer-intercepting element; caller box-shadow overrides still win.
const getCardPlasmaEffects = (type: string, effects: EnergyShieldEffects) => {
  if (effects !== 'on') return '';

  switch (type) {
    case 'default':
      return 'shadow-[inset_0_0_10px_color-mix(in_srgb,transparent_87%,var(--es-plasma-1)),0_0_8px_color-mix(in_srgb,transparent_68%,var(--es-plasma-1)),0_0_18px_color-mix(in_srgb,transparent_84%,var(--es-plasma-2))] forced-colors:shadow-none';
    case 'outline':
      return 'shadow-[0_0_8px_color-mix(in_srgb,transparent_68%,var(--es-plasma-1)),0_0_16px_color-mix(in_srgb,transparent_82%,var(--es-plasma-2))] forced-colors:shadow-none';
    case 'solid':
      return 'shadow-[inset_0_0_16px_color-mix(in_srgb,transparent_78%,var(--es-plasma-2)),0_0_12px_color-mix(in_srgb,transparent_54%,var(--es-plasma-1)),0_0_24px_color-mix(in_srgb,transparent_76%,var(--es-plasma-2))] forced-colors:shadow-none';
    default:
      return '';
  }
};

const getSizeStyles = (size: string = 'md') => {
  switch (size) {
    case 'sm': return ' p-4 text-sm';
    case 'md': return ' p-6 text-base';
    case 'lg': return ' p-8 text-lg';
    default: return ' p-6 text-base';
  }
};

const Card = React.forwardRef<HTMLDivElement, CardProps>(
  ({ className, effects = 'on', type = 'default', size = 'md', clickable, style, ...props }, ref) => {
    const plasmaEffects = getCardPlasmaEffects(type, effects);
    const shadow = plasmaEffects || (type === 'default' ? 'shadow-sm' : '');
    const hoverShadow = clickable && effects === 'on' && !plasmaEffects
      ? 'hover:shadow-[0_0_20px_rgba(0,200,255,0.1)] forced-colors:hover:shadow-none'
      : '';
    // The shared cn only concatenates; use merge inference solely to drop
    // our shadow tokens shadowed by caller utilities. Retain the caller's
    // full class string unchanged, including its non-shadow utility order.
    const ownShadow = cn(shadow, hoverShadow);
    const remaining = new Set(twMerge(ownShadow, className).split(/\s+/));
    const resolvedShadow = ownShadow.split(/\s+/).filter(token => remaining.has(token)).join(' ');
    const componentStyle = (type !== 'unstyled' && type !== 'link')
      ? { ...style } 
      : style;

    return (
      <CardBase
        ref={ref}
        type={type}
        size={size}
        clickable={clickable}
        style={componentStyle}
        className={cn(energyShieldEffectsClass(effects), 
          'transition-all duration-400 relative font-mono',
          getVisualTypeStyles(type),
          getSizeStyles(size),
          clickable && 'cursor-pointer hover:border-[var(--es-plasma-1)] active:scale-[0.99]',
          resolvedShadow,
          className
        )}
        {...props}
      />
    );
  }
);
Card.displayName = 'Card';

const CardHeader = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement> & { effects?: EnergyShieldEffects }>(
  ({ className, effects = 'on', ...props }, ref) => (
    <CardHeaderBase ref={ref} className={cn(energyShieldEffectsClass(effects), 'flex flex-col space-y-1.5', className)} {...props} />
  )
);
CardHeader.displayName = 'CardHeader';

const CardTitle = React.forwardRef<HTMLParagraphElement, React.HTMLAttributes<HTMLHeadingElement> & { effects?: EnergyShieldEffects }>(
  ({ className, effects = 'on', ...props }, ref) => (
    <CardTitleBase ref={ref} className={cn(energyShieldEffectsClass(effects), 'font-bold leading-none tracking-tight uppercase font-sans', className)} {...props} />
  )
);
CardTitle.displayName = 'CardTitle';

const CardDescription = React.forwardRef<HTMLParagraphElement, React.HTMLAttributes<HTMLParagraphElement> & { effects?: EnergyShieldEffects }>(
  ({ className, effects = 'on', ...props }, ref) => (
    <CardDescriptionBase ref={ref} className={cn(energyShieldEffectsClass(effects), 'text-sm text-[var(--text-muted)] font-mono mt-1.5', className)} {...props} />
  )
);
CardDescription.displayName = 'CardDescription';

const CardContent = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement> & { effects?: EnergyShieldEffects }>(
  ({ className, effects = 'on', ...props }, ref) => (
    <CardContentBase ref={ref} className={cn(energyShieldEffectsClass(effects), 'pt-4', className)} {...props} />
  )
);
CardContent.displayName = 'CardContent';

const CardFooter = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement> & { effects?: EnergyShieldEffects }>(
  ({ className, effects = 'on', ...props }, ref) => (
    <CardFooterBase ref={ref} className={cn(energyShieldEffectsClass(effects), 'flex items-center pt-4', className)} {...props} />
  )
);
CardFooter.displayName = 'CardFooter';

export { Card,CardContent,CardDescription,CardFooter,CardHeader,CardTitle };
