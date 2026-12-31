import * as React from 'react';
import { CardBase, CardHeaderBase, CardTitleBase, CardDescriptionBase, CardContentBase, CardFooterBase, type CardBaseProps } from '../_base/card';
import { cn } from '@/lib/utils';
import { twMerge } from 'tailwind-merge';
import { tacticalHudEffectsClass, type TacticalHudEffects, bracketsStyle } from './_effects';
import { shouldUseShapeFrame } from '../_shared/shape-frame';

export interface CardProps extends CardBaseProps {
  effects?: TacticalHudEffects;
}

const getVisualTypeStyles = (visualType: string = 'default') => {
  switch (visualType) {
    case 'default':
      // No border, handled by bracketsStyle
      return ''; // stock default paint is paired without overriding caller colors
    case 'solid':
      return 'bg-[var(--th-surface)] border border-[var(--th-primary)] text-[var(--th-primary)]';
    case 'outline':
      // No border, handled by bracketsStyle
      return 'bg-transparent text-[var(--th-primary)]';
    case 'ghost':
      return 'bg-transparent border-none text-[var(--th-primary)]';
    case 'inverse':
      return ''; // handled by the caller-aware paired paint utilities
    case 'contrast':
      return 'bg-[var(--th-bg)] border border-[var(--th-secondary)] text-[var(--th-secondary)]';
    case 'soft':
      return 'bg-[var(--th-primary)]/5 border border-[var(--th-primary)]/10 text-[var(--th-primary)]';
    case 'neutral':
      return 'bg-[var(--th-surface)] border border-[var(--th-text-dim)] text-[var(--th-text-dim)]';
    case 'subtle':
      return 'bg-[var(--th-surface)]/30 border-none text-[var(--th-text-dim)]';
    case 'elevated':
      return 'bg-[var(--th-surface)] border border-[var(--th-primary)] text-[var(--th-primary)] shadow-[0_4px_20px_rgba(0,0,0,0.5)]';
    case 'flat':
      return 'bg-transparent border-none text-[var(--th-primary)] p-0';
    case 'tinted':
      return 'bg-[var(--th-secondary)]/10 border border-[var(--th-secondary)]/30 text-[var(--th-secondary)]';
    case 'link':
      return 'bg-transparent border-none text-[var(--th-primary)] hover:underline p-0 clip-path-none';
    case 'disabled':
      return 'bg-[var(--th-bg)] border border-[var(--th-text-dim)]/50 text-[var(--th-text-dim)] opacity-50 cursor-not-allowed';
    case 'unstyled':
      return '';
    default:
      return 'bg-[var(--th-surface)]/80 text-[var(--th-primary)]';
  }
};


const inverseFill = 'bg-[color:var(--th-primary)]';
const inverseInk = 'text-[color:var(--df-accent-foreground,var(--th-bg))]';
const defaultFill = 'bg-[color:var(--th-surface)]/80';
const defaultInk = 'text-[color:var(--th-card-default-foreground,var(--th-primary))]';

function tacticalCardPaint(fill: string, ink: string, className?: string, child?: React.ReactNode) {
  const childClass = React.isValidElement<{ className?: string }>(child) ? child.props.className : undefined;
  const caller = [className, childClass].filter((value): value is string => typeof value === 'string')
    .join(' ').split(/\s+/).filter(Boolean).map(token => token.replace(/^!|!$/g, ''));
  const surviving = new Set(twMerge(`${fill} ${ink}`, caller.join(' ')).split(/\s+/));
  // Resolve only our two base color utilities. Never merge or rewrite any
  // caller geometry, variant utility, or original native Slot child class.
  return [fill, ink].filter(token => {
    const arbitrary = token === fill ? /^\[background(?:-color)?:.+\]$/ : /^\[color:.+\]$/;
    return surviving.has(token) && !caller.some(c => c === token || arbitrary.test(c));
  }).join(' ');
}

const getSizeStyles = (size: string = 'md') => {
  switch (size) {
    case 'sm': return ' p-4 text-sm';
    case 'md': return ' p-6 text-base';
    case 'lg': return ' p-8 text-lg';
    default: return ' p-6 text-base';
  }
};

// The standard Card has at least 16px content padding and owns its local
// positioning. Preserve caller geometry, unknown classes and Slot hosts on
// their legacy path rather than inserting a paint child into an unknown box.
const safeBracketUtility = /^(?:(?:[\w-]+):)*!?(?:(?:relative|block|inline-block|flex|inline-flex|grid|inline-grid)!?$|(?:w|min-w|max-w|h|min-h|max-h|m[xytrblse]?|bg|from|via|to|text|font|leading|tracking|opacity|gap|z|cursor|items|justify|self|flex|grid|col|row)-)/;
const callerMarkerGeometry = /^(?:padding|outline|overflow|mask|WebkitMask|filter|WebkitFilter|position|display|clip)/;
const corners = ['tl', 'tr', 'bl', 'br'] as const;
const pips = ['top', 'right', 'bottom', 'left'] as const;

const Card = React.forwardRef<HTMLDivElement, CardProps>(
  ({ className, effects = 'on', type = 'default', size = 'md', clickable, style, asChild, children, ...props }, ref) => {
    const useBrackets = ['default', 'outline', 'destructive', 'secondary'].includes(type || '');
    const separateMarks = (type === 'default' || type === 'outline')
      && shouldUseShapeFrame(style, asChild)
      && !props.dangerouslySetInnerHTML
      && !Object.keys(style ?? {}).some(key => callerMarkerGeometry.test(key))
      && (!className?.trim() || className.trim().split(/\s+/).every(token => safeBracketUtility.test(token)));
    // Only the legacy fallback claims background longhands. Standard hosts
    // own their supplied backgrounds; the physical marks are independent.
    const componentStyle = useBrackets && !separateMarks ? { ...bracketsStyle, ...style } : style;

    return (
      <CardBase
        ref={ref}
        type={type}
        size={size}
        clickable={clickable}
        asChild={asChild}
        style={componentStyle}
        className={cn(tacticalHudEffectsClass(effects),
          'transition-all duration-400 relative font-sans',
          getVisualTypeStyles(type),
          type === 'default' && cn(tacticalCardPaint(defaultFill, defaultInk, className, asChild ? children : undefined), 'shadow-sm'),
          type === 'inverse' && tacticalCardPaint(inverseFill, inverseInk, className, asChild ? children : undefined),
          getSizeStyles(size),
          clickable && (type === 'inverse' || type === 'default'
            // Do not fade a paired surface to 5% accent on hover.
            // Keep the native fill and caller hover utilities in control.
            ? 'cursor-pointer active:scale-[0.99]'
            : 'cursor-pointer hover:bg-[var(--th-primary)]/5 active:scale-[0.99]'),
          separateMarks && 'arise-tactical-card-brackets motion-reduce:transition-none motion-reduce:active:scale-100',
          className
        )}
        {...props}
      >
        {/* Keep the caller's keyed children in one stable ordinary host
            boundary; the optional decorations alone may enter or leave. */}
        {asChild || props.dangerouslySetInnerHTML ? children : <>
          {children}
          {separateMarks && <span aria-hidden="true" className={cn('arise-tactical-card-markings',
            type === 'default' && !Object.hasOwn(style ?? {}, '--th-bracket') && 'arise-tactical-card-default-bracket',
            type === 'default' && !Object.hasOwn(style ?? {}, '--th-pip') && 'arise-tactical-card-default-pip')}>
            {corners.map(corner => <span key={corner} data-tactical-corner={corner} />)}
            {type === 'default' && pips.map(pip => <span key={pip} data-tactical-pip={pip} />)}
          </span>}
        </>}
      </CardBase>
    );
  }
);
Card.displayName = 'Card';

const CardHeader = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement> & { effects?: TacticalHudEffects }>(
  ({ className, effects = 'on', ...props }, ref) => (
    <CardHeaderBase ref={ref} className={cn(tacticalHudEffectsClass(effects), 'flex flex-col space-y-1.5', className)} {...props} />
  )
);
CardHeader.displayName = 'CardHeader';

const CardTitle = React.forwardRef<HTMLParagraphElement, React.HTMLAttributes<HTMLHeadingElement> & { effects?: TacticalHudEffects }>(
  ({ className, effects = 'on', ...props }, ref) => (
    <CardTitleBase ref={ref} className={cn(tacticalHudEffectsClass(effects), 'font-bold leading-none tracking-tight uppercase font-sans', className)} {...props} />
  )
);
CardTitle.displayName = 'CardTitle';

const CardDescription = React.forwardRef<HTMLParagraphElement, React.HTMLAttributes<HTMLParagraphElement> & { effects?: TacticalHudEffects }>(
  ({ className, effects = 'on', ...props }, ref) => (
    <CardDescriptionBase ref={ref} className={cn(tacticalHudEffectsClass(effects), 'text-sm text-[var(--text-muted)] font-sans mt-1.5', className)} {...props} />
  )
);
CardDescription.displayName = 'CardDescription';

const CardContent = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement> & { effects?: TacticalHudEffects }>(
  ({ className, effects = 'on', ...props }, ref) => (
    <CardContentBase ref={ref} className={cn(tacticalHudEffectsClass(effects), 'pt-4', className)} {...props} />
  )
);
CardContent.displayName = 'CardContent';

const CardFooter = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement> & { effects?: TacticalHudEffects }>(
  ({ className, effects = 'on', ...props }, ref) => (
    <CardFooterBase ref={ref} className={cn(tacticalHudEffectsClass(effects), 'flex items-center pt-4', className)} {...props} />
  )
);
CardFooter.displayName = 'CardFooter';

export { Card, CardHeader, CardFooter, CardTitle, CardDescription, CardContent };
