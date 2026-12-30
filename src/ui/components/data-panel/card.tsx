import { cn } from '@/lib/utils';
import * as React from 'react';
import { CardBase, CardContentBase, CardDescriptionBase, CardFooterBase, CardHeaderBase, CardTitleBase, type CardBaseProps } from '../_base/card';
import { shouldUseShapeFrame } from '../_shared/shape-frame';

export interface CardProps extends CardBaseProps {}

const getVisualTypeStyles = (visualType: string = 'default') => {
  switch (visualType) {
    case 'default':
      return 'bg-[var(--dp-surface)] border border-[var(--dp-border)] text-[var(--text-primary)] shadow-sm';
    case 'solid':
      return 'bg-[var(--dp-accent-dim)] border border-[var(--dp-accent)] text-[var(--dp-data)]';
    case 'outline':
      return 'bg-transparent border border-[var(--dp-accent)] text-[var(--dp-accent)]';
    case 'ghost':
      return 'bg-transparent border-none text-[var(--text-primary)]';
    case 'inverse':
      return 'bg-[var(--dp-data)] border border-[var(--dp-bg)] text-[var(--dp-bg)]';
    case 'contrast':
      return 'bg-[var(--dp-bg)] border border-[var(--dp-critical)] text-white';
    case 'soft':
      return 'bg-[var(--dp-accent)]/10 border border-[var(--dp-accent)]/20 text-[var(--text-primary)]';
    case 'neutral':
      return 'bg-[var(--dp-surface)] border border-[var(--dp-border)] text-[var(--text-secondary)]';
    case 'subtle':
      return 'bg-[var(--dp-surface)]/50 border-none text-[var(--text-secondary)]';
    case 'elevated':
      return 'bg-[var(--dp-surface)] border border-[var(--dp-border)] text-[var(--text-primary)] shadow-[0_4px_20px_rgba(0,0,0,0.5)]';
    case 'flat':
      return 'bg-transparent border-none text-[var(--text-primary)] p-0';
    case 'tinted':
      return 'bg-[var(--dp-accent)]/20 border border-[var(--dp-accent)]/30 text-[var(--dp-data)]';
    case 'link':
      return 'bg-transparent border-none text-[var(--dp-accent)] hover:underline p-0 clip-path-none';
    case 'disabled':
      return 'bg-[var(--dp-bg)] border border-[var(--dp-border)]/50 text-[var(--text-muted)] opacity-50 cursor-not-allowed';
    case 'unstyled':
      return '';
    default:
      return 'bg-[var(--dp-surface)] border border-[var(--dp-border)] text-[var(--text-primary)]';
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
  ({ className, type = 'default', size = 'md', clickable, style, ...props }, ref) => {
    // Merge custom style with clip-path, unless unstyled or link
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
        className={cn(
          'transition-all duration-300 relative font-mono',
          getVisualTypeStyles(type),
          getSizeStyles(size),
          clickable && 'cursor-pointer hover:border-[var(--dp-accent)] hover:shadow-[0_0_20px_rgba(0,200,255,0.1)] active:scale-[0.99]',
          className
        )}
        {...props}
      />
    );
  }
);
Card.displayName = 'Card';

type DataPanelHeaderProps = React.HTMLAttributes<HTMLDivElement> & { type?: CardBaseProps['type'] };

// Native caller paint, unknown classes and custom positioning must not be
// silently overridden by a new header shape. The ordinary compound header
// keeps its meaningful content unskewed, with an independent paint target.
const safeHeaderUtility = /^(?:(?:[\w-]+):)*!?(?:(?:w-full|min-w-0|text-(?:xs|sm|base|lg|xl|[2-9]xl))!?$|(?:font|leading|tracking|items|justify|self)-)/;
const callerHeaderGeometry = /^(?:padding|margin|background|color|boxShadow|outline|overflow|mask|WebkitMask|filter|WebkitFilter|position|display|height|width|minHeight|maxHeight|minWidth|maxWidth|clip|transform)/;

const CardHeader = React.forwardRef<HTMLDivElement, DataPanelHeaderProps>(
  ({ className, style, children, ...props }, ref) => {
    const type=props.type??'default';
    const tab=(type==='default'||type==='outline')
      && shouldUseShapeFrame(style)
      && !props.dangerouslySetInnerHTML
      && !Object.keys(style??{}).some(key=>callerHeaderGeometry.test(key))
      && (!className?.trim()||className.trim().split(/\s+/).every(token=>safeHeaderUtility.test(token)));
    return (
      <CardHeaderBase ref={ref}
        className={cn('flex flex-col',tab?'gap-1.5 arise-data-panel-header-tab':'space-y-1.5',className)}
        style={style} data-data-panel-header-type={tab?type:undefined} {...props}>
        {props.dangerouslySetInnerHTML ? children : <>
          {children}
          {tab && <span aria-hidden="true" className="arise-data-panel-header-tab__paint" />}
        </>}
      </CardHeaderBase>
    );
  }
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

export { Card,CardContent,CardDescription,CardFooter,CardHeader,CardTitle };
