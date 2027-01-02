import { cn } from '@/lib/utils';
import { AccordionBase, AccordionContentBase, AccordionItemBase, AccordionTriggerBase } from '@/ui/components/_base/accordion';
import { ChevronDown } from 'lucide-react';
import * as React from 'react';

const Accordion = AccordionBase;

type BorderLeafPaint = {
  variant?: string;
  effects?: 'on' | 'off';
  uiType?: string;
  visualType?: string;
  animated?: boolean;
};
const opaqueVariants = new Set(['default', 'primary', 'secondary', 'accent', 'neutral', 'inverse', 'info', 'success', 'warning', 'destructive']);
const stockTypes = new Set(['default', 'outline']);
const stockPaint = (props: BorderLeafPaint & { asChild?: boolean; dangerouslySetInnerHTML?: unknown; forceMount?: boolean }, className?: string, style?: React.CSSProperties) =>
  opaqueVariants.has(props.variant ?? 'default') && stockTypes.has(props.uiType ?? 'default') &&
  stockTypes.has(props.visualType ?? 'default') && !props.asChild && props.dangerouslySetInnerHTML == null &&
  !props.forceMount && className == null && style == null;

function nativeProps<P extends BorderLeafPaint>(props: P) {
  const { variant: _variant, effects: _effects, uiType: _uiType, visualType: _visualType, animated: _animated, ...native } = props;
  return native;
}

const AccordionItem = React.forwardRef<React.ComponentRef<typeof AccordionItemBase>, React.ComponentPropsWithoutRef<typeof AccordionItemBase> & BorderLeafPaint>(
  ({ className, ...props }, ref) => {
    if (!stockPaint(props, className, props.style)) {
      return (
        <AccordionItemBase
          ref={ref}
          className={cn('border-b border-[var(--br-border-dim)]', className)}
          {...props}
        />
      );
    }
    return (
      <AccordionItemBase
        ref={ref}
        data-border-accordion-seam=""
        className={cn(
          '[:where(&)]:border-b [:where(&)]:border-b-[color:var(--df-ring,var(--br-border-dim))] forced-colors:[:where(&)]:border-b-[CanvasText]',
          className
        )}
        {...nativeProps(props)}
      />
    );
  }
);
AccordionItem.displayName = 'AccordionItem';

const AccordionTrigger = React.forwardRef<React.ComponentRef<typeof AccordionTriggerBase>, React.ComponentPropsWithoutRef<typeof AccordionTriggerBase> & BorderLeafPaint>(
  ({ className, children, ...props }, ref) => {
    if (props.asChild || props.dangerouslySetInnerHTML != null) {
      return <AccordionTriggerBase ref={ref} className={className} {...nativeProps(props)}>{children}</AccordionTriggerBase>;
    }
    if (!stockPaint(props, className, props.style)) {
      return (
        <AccordionTriggerBase
          ref={ref}
          className={cn(
            'flex flex-1 items-center justify-between py-4 font-medium transition-all hover:underline [&[data-state=open]>svg]:rotate-180 font-mono',
            className
          )}
          {...props}
        >
          {children}
          <ChevronDown className="h-4 w-4 shrink-0 transition-transform duration-200" />
        </AccordionTriggerBase>
      );
    }
    return (
      <AccordionTriggerBase
        ref={ref}
        data-border-accordion-trigger=""
        className={cn(
          '[:where(&)]:flex [:where(&)]:min-w-0 [:where(&)]:flex-1 [:where(&)]:items-center [:where(&)]:justify-between [:where(&)]:py-4',
          '[:where(&)]:font-medium [:where(&)]:font-mono [:where(&)]:text-[color:var(--text-primary,var(--df-foreground))] hover:underline',
          '[:where(&:focus-visible)]:outline-solid [:where(&:focus-visible)]:outline-2 [:where(&:focus-visible)]:outline-offset-[-4px]',
          '[:where(&:focus-visible)]:outline-[color:var(--df-ring,var(--br-accent))] forced-colors:[:where(&:focus-visible)]:outline-[Highlight]',
          '[&[data-state=open]>[data-border-accordion-indicator]]:rotate-180',
          className
        )}
        {...nativeProps(props)}
      >
        {children}
        <ChevronDown data-border-accordion-indicator="" aria-hidden="true" focusable="false"
          className={cn('h-4 w-4 shrink-0',
            props.effects !== 'off' && props.animated !== false &&
            'transition-[rotate] duration-200 motion-reduce:transition-none forced-colors:transition-none')} />
      </AccordionTriggerBase>
    );
  }
);
AccordionTrigger.displayName = 'AccordionTrigger';

const AccordionContent = React.forwardRef<React.ComponentRef<typeof AccordionContentBase>, React.ComponentPropsWithoutRef<typeof AccordionContentBase> & BorderLeafPaint>(
  ({ className, children, ...props }, ref) => {
    if (props.asChild || props.dangerouslySetInnerHTML != null) {
      return <AccordionContentBase ref={ref} className={className} {...nativeProps(props)}>{children}</AccordionContentBase>;
    }
    if (!stockPaint(props, className, props.style)) {
      return (
        <AccordionContentBase
          ref={ref}
          className="overflow-hidden text-sm transition-all data-[state=closed]:animate-accordion-up data-[state=open]:animate-accordion-down"
          {...props}
        >
          <div className={cn('pb-4 pt-0 font-mono text-muted-foreground', className)}>{children}</div>
        </AccordionContentBase>
      );
    }
    return (
      <AccordionContentBase ref={ref} data-border-accordion-content="" className="overflow-hidden text-sm" {...nativeProps(props)}>
        <div className={cn('pb-4 pt-0 font-mono text-muted-foreground', className)}>{children}</div>
      </AccordionContentBase>
    );
  }
);
AccordionContent.displayName = 'AccordionContent';

export { Accordion,AccordionContent,AccordionItem,AccordionTrigger };
