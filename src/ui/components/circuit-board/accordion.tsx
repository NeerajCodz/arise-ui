import { cn } from '@/lib/utils';
import {
  AccordionBase, AccordionContentBase, AccordionHeaderBase,
  AccordionItemBase, AccordionTriggerBase, AccordionPrimitive,
  type AccordionItemBaseProps, type AccordionTriggerBaseProps, type AccordionContentBaseProps,
} from '../_base/accordion';
import { ChevronDown } from 'lucide-react';
import * as React from 'react';

type Effects = { effects?: 'on' | 'off' };

const Accordion = AccordionBase;

// Ordinary PCB leaves keep the original straight one-pixel trace and
// authored green roles. The old dim trace is nearly indistinguishable from
// the dark gallery backing; mix in the existing lit trace, not a new palette.
const traceSeam = 'border-b border-[color:color-mix(in_srgb,var(--cb-trace-lit)_58%,var(--cb-trace))]';
const restingInk = 'text-[color:color-mix(in_srgb,var(--cb-trace-lit)_70%,var(--cb-trace-dim))]';

const AccordionItem = React.forwardRef<React.ComponentRef<typeof AccordionPrimitive.Item>, AccordionItemBaseProps>(
  ({ className, ...props }, ref) => {
    // Valid direct Slot/raw and caller-painted Items keep their previous
    // composition. The public handler still bypasses these owned leaves.
    if (props.asChild || props.dangerouslySetInnerHTML != null || className || props.style) {
      return <AccordionItemBase ref={ref} className={cn('border-b border-[var(--cb-trace)]', className)} {...props} />;
    }
    return <AccordionItemBase ref={ref} data-circuit-accordion-item="" className={traceSeam} {...props} />;
  }
);
AccordionItem.displayName = 'AccordionItem';

const AccordionTrigger = React.forwardRef<React.ComponentRef<typeof AccordionPrimitive.Trigger>, AccordionTriggerBaseProps & Effects>(
  ({ className, children, ...input }, ref) => {
    const { effects, ...props } = input;
    if (props.asChild || props.dangerouslySetInnerHTML != null) {
      return <AccordionTriggerBase ref={ref} className={className} {...props}>{children}</AccordionTriggerBase>;
    }
    if (className || props.style) {
      return (
        <AccordionTriggerBase
          ref={ref}
          className={cn(
            'flex flex-1 items-center justify-between py-4 font-medium transition-all hover:text-[var(--cb-trace-lit)] [&[data-state=open]>svg]:rotate-180 font-mono uppercase tracking-widest text-[var(--cb-trace-dim)] data-[state=open]:text-[var(--cb-trace-lit)] data-[state=open]:drop-shadow-[0_0_5px_var(--cb-trace-lit)]',
            className
          )}
          {...input}
        >
          {children}
          <ChevronDown className="h-4 w-4 shrink-0 transition-transform duration-200" />
        </AccordionTriggerBase>
      );
    }
    return (
      <AccordionHeaderBase className="flex">
        <AccordionTriggerBase
          ref={ref}
          className={cn(
            'flex min-w-0 flex-1 items-center justify-between gap-2 py-4 font-medium font-mono uppercase tracking-widest',
            restingInk, 'hover:text-[color:var(--cb-trace-lit)] data-[state=open]:text-[color:var(--cb-trace-lit)]',
            'focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-[-3px] focus-visible:outline-[var(--cb-trace-lit)] forced-colors:focus-visible:outline-[Highlight]',
            '[&[data-state=open]>[data-circuit-accordion-indicator]]:rotate-180 disabled:cursor-not-allowed',
            effects !== 'off' && '[@media(forced-colors:none)]:data-[state=open]:drop-shadow-[0_0_5px_var(--cb-trace-lit)]'
          )}
          {...props}
        >
          {children}
          <ChevronDown
            data-circuit-accordion-indicator="" aria-hidden="true" focusable="false"
            className={cn('h-4 w-4 shrink-0 text-[color:var(--cb-trace-lit)]',
              'forced-colors:stroke-[ButtonText] forced-colors:[button:disabled>&]:stroke-[GrayText]',
              effects !== 'off' && 'transition-[rotate] duration-160 motion-reduce:transition-none forced-colors:transition-none')}
          />
        </AccordionTriggerBase>
      </AccordionHeaderBase>
    );
  }
);
AccordionTrigger.displayName = 'AccordionTrigger';

const AccordionContent = React.forwardRef<React.ComponentRef<typeof AccordionPrimitive.Content>, AccordionContentBaseProps>(
  ({ className, children, ...props }, ref) => {
    if (props.asChild || props.dangerouslySetInnerHTML != null) {
      return <AccordionContentBase ref={ref} className={className} {...props}>{children}</AccordionContentBase>;
    }
    if (className || props.style || props.forceMount) {
      return (
        <AccordionContentBase
          ref={ref}
          className="overflow-hidden text-sm transition-all data-[state=closed]:animate-accordion-up data-[state=open]:animate-accordion-down"
          {...props}
        >
          <div className={cn('pb-4 pt-0 font-mono text-[var(--cb-trace-dim)] uppercase tracking-wide', className)}>{children}</div>
        </AccordionContentBase>
      );
    }
    return (
      <AccordionContentBase ref={ref} className="text-sm" {...props}>
        <div className={cn('pb-4 pt-0 font-mono uppercase tracking-wide', restingInk)}>{children}</div>
      </AccordionContentBase>
    );
  }
);
AccordionContent.displayName = 'AccordionContent';

export { Accordion, AccordionContent, AccordionItem, AccordionTrigger };
