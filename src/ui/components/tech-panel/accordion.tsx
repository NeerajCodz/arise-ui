import * as React from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  AccordionPrimitive, AccordionBase, AccordionItemBase, AccordionHeaderBase,
  AccordionTriggerBase, AccordionContentBase, type AccordionBaseProps,
  type AccordionItemBaseProps, type AccordionTriggerBaseProps, type AccordionContentBaseProps,
} from '../_base/accordion';
import { techPanelEffectsClass, type TechPanelEffects } from './_effects';

type Effects = { effects?: TechPanelEffects };
export type TechPanelAccordionProps = AccordionBaseProps & Effects;

const Accordion = React.forwardRef<React.ComponentRef<typeof AccordionPrimitive.Root>, TechPanelAccordionProps>(
  ({ className, effects = 'on', ...props }, ref) => (
    <AccordionBase ref={ref} className={cn(techPanelEffectsClass(effects), 'space-y-2', className)} {...props} />
  )
);
Accordion.displayName = 'Accordion';

const AccordionItem = React.forwardRef<React.ComponentRef<typeof AccordionPrimitive.Item>, AccordionItemBaseProps & Effects>(
  ({ className, effects: _effects, ...props }, ref) => {
    if (props.asChild || props.dangerouslySetInnerHTML != null) {
      return <AccordionItemBase ref={ref} className={className} {...props} />;
    }
    return (
      <AccordionItemBase
        ref={ref}
        data-tech-accordion-item=""
        className={cn(
          '[:where(&)]:border [:where(&)]:rounded-none [:where(&)]:bg-[var(--tp-panel)]',
          '[:where(&)]:border-[color-mix(in_srgb,var(--tp-accent)_86%,var(--tp-border-outer))]',
          '[:where(&[data-state=open])]:border-[var(--tp-accent)]',
          className
        )}
        {...props}
      />
    );
  }
);
AccordionItem.displayName = 'AccordionItem';

const AccordionTrigger = React.forwardRef<React.ComponentRef<typeof AccordionPrimitive.Trigger>, AccordionTriggerBaseProps & Effects>(
  ({ className, effects = 'on', children, ...props }, ref) => (
    <AccordionHeaderBase className="flex">
      {props.asChild || props.dangerouslySetInnerHTML != null ? (
        <AccordionTriggerBase ref={ref} className={className} {...props}>{children}</AccordionTriggerBase>
      ) : (
        <AccordionTriggerBase
          ref={ref}
          className={cn(
            '[:where(&)]:flex [:where(&)]:min-w-0 [:where(&)]:flex-1 [:where(&)]:items-center [:where(&)]:justify-between [:where(&)]:gap-2 [:where(&)]:px-4 [:where(&)]:py-4',
            '[:where(&)]:font-display [:where(&)]:font-bold [:where(&)]:uppercase [:where(&)]:tracking-wider',
            '[:where(&)]:text-[var(--df-foreground)] [@media(hover:hover)]:[:where(&:hover)]:text-[var(--tp-accent)] [:where(&:disabled)]:cursor-not-allowed',
            '[:where(&:focus-visible)]:outline-solid [:where(&:focus-visible)]:outline-2 [:where(&:focus-visible)]:outline-offset-[-4px]',
            '[:where(&:focus-visible)]:outline-[var(--tp-accent)] forced-colors:[:where(&:focus-visible)]:outline-[Highlight]',
            '[&[data-state=open]>[data-tech-accordion-indicator]]:rotate-180',
            className
          )}
          {...props}
        >
          {children}
          <ChevronDown
            aria-hidden="true"
            focusable="false"
            data-tech-accordion-indicator=""
            className={cn('h-4 w-4 shrink-0 text-[var(--tp-accent)]',
              effects !== 'off' && 'transition-[rotate] duration-160 motion-reduce:transition-none forced-colors:transition-none')}
          />
        </AccordionTriggerBase>
      )}
    </AccordionHeaderBase>
  )
);
AccordionTrigger.displayName = 'AccordionTrigger';

const AccordionContent = React.forwardRef<React.ComponentRef<typeof AccordionPrimitive.Content>, AccordionContentBaseProps & Effects>(
  ({ className, effects: _effects, children, ...props }, ref) => {
    if (props.asChild || props.dangerouslySetInnerHTML != null) {
      return <AccordionContentBase ref={ref} className={className} {...props}>{children}</AccordionContentBase>;
    }
    return (
      <AccordionContentBase ref={ref} className={cn('[:where(&)]:text-sm', className)} {...props}>
        <div className="border-t border-[var(--tp-border-inner)]/50 bg-[var(--tp-inset)]/20 px-4 py-4 font-mono text-[var(--text-secondary)]">
          {children}
        </div>
      </AccordionContentBase>
    );
  }
);
AccordionContent.displayName = 'AccordionContent';

export { Accordion, AccordionItem, AccordionTrigger, AccordionContent };
