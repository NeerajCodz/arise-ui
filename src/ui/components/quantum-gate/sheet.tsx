import { overlayFrame } from '../_shared/overlay-frame';
import * as React from 'react';
import { SheetPrimitive } from '../_base/sheet';
import { cva, type VariantProps } from 'class-variance-authority';
import { X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { quantumGateEffectsClass, type QuantumGateEffects } from './_effects';

const Sheet = SheetPrimitive.Root;

const SheetTrigger = SheetPrimitive.Trigger;

const SheetClose = SheetPrimitive.Close;

const SheetPortal = SheetPrimitive.Portal;


const SheetOverlay = React.forwardRef<
  React.ComponentRef<typeof SheetPrimitive.Overlay>,
  React.ComponentPropsWithoutRef<typeof SheetPrimitive.Overlay> & { effects?: QuantumGateEffects }
>(({ className, effects = 'on', ...props }, ref) => (
  <SheetPrimitive.Overlay
    className={cn(quantumGateEffectsClass(effects), 
      'fixed inset-0 z-50 bg-black/80  data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 motion-reduce:animate-none',
      className
    )}
    {...props}
    ref={ref}
  />
));
SheetOverlay.displayName = SheetPrimitive.Overlay.displayName;

const sheetVariants = cva(
  '[--fold:20px] fixed z-50 gap-4 bg-(--qg-surface) p-6 shadow-lg transition ease-in-out data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:duration-400 data-[state=open]:duration-500 text-(--text-primary) motion-reduce:animate-none motion-reduce:transition-none',
  {
    variants: {
      side: {
        top: 'inset-x-0 top-0 [--cyber-cut-tl:0px] [--cyber-cut-tr:0px] [--cyber-cut-br:var(--fold)] [--cyber-cut-bl:var(--fold)] data-[state=closed]:slide-out-to-top data-[state=open]:slide-in-from-top',
        bottom:
          'inset-x-0 bottom-0 [--cyber-cut-tl:var(--fold)] [--cyber-cut-tr:var(--fold)] [--cyber-cut-br:0px] [--cyber-cut-bl:0px] data-[state=closed]:slide-out-to-bottom data-[state=open]:slide-in-from-bottom',
        left: 'inset-y-0 left-0 h-full w-3/4 [--cyber-cut-tl:0px] [--cyber-cut-tr:var(--fold)] [--cyber-cut-br:var(--fold)] [--cyber-cut-bl:0px] data-[state=closed]:slide-out-to-left data-[state=open]:slide-in-from-left sm:max-w-sm',
        right:
          'inset-y-0 right-0 h-full w-3/4 [--cyber-cut-tl:var(--fold)] [--cyber-cut-tr:0px] [--cyber-cut-br:0px] [--cyber-cut-bl:var(--fold)] data-[state=closed]:slide-out-to-right data-[state=open]:slide-in-from-right sm:max-w-sm',
      },
    },
    defaultVariants: {
      side: 'right',
    },
  }
);

type SheetPrimitiveContentProps = React.ComponentPropsWithoutRef<typeof SheetPrimitive.Content>;

interface SheetContentProps
  extends SheetPrimitiveContentProps,
    VariantProps<typeof sheetVariants> {
  effects?: QuantumGateEffects;
}

const SheetContent = React.forwardRef<
  React.ComponentRef<typeof SheetPrimitive.Content>,
  SheetContentProps
>(({ side = 'right', className, children, effects = 'on', ...props }, ref) => (
  <SheetPortal>
    <SheetOverlay effects={effects} />
    <SheetPrimitive.Content
      ref={ref}
      className={cn(quantumGateEffectsClass(effects), overlayFrame(props, className, '[--cyber-border-color:color-mix(in_srgb,var(--qg-border,var(--color-border))_40%,var(--qg-text,var(--color-foreground)))]', 1, 'cyber-shape-frame-after'), sheetVariants({ side: side ?? 'right' }),
        'before:absolute before:inset-0 before:bg-linear-to-br before:from-(--qg-iris-1)/5 before:to-(--qg-iris-2)/5 before:pointer-events-none',
        className
      )}
      {...props}
    >
      {props.asChild ? children : <>
      {children}
      <SheetPrimitive.Close className="absolute right-4 top-4 rounded-sm opacity-70 ring-offset-(--qg-bg) transition-opacity hover:opacity-100 focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-foreground)] forced-colors:focus-visible:[outline-color:Highlight] disabled:pointer-events-none data-[state=open]:bg-(--qg-iris-1) data-[state=open]:text-(--qg-bg) text-(--text-muted) hover:text-(--qg-iris-1)">
        <X className="h-4 w-4" />
        <span className="sr-only">Close</span>
      </SheetPrimitive.Close>
      </>}
    </SheetPrimitive.Content>
  </SheetPortal>
));
SheetContent.displayName = SheetPrimitive.Content.displayName;

const SheetHeader = ({
  className,
  effects = 'on',
  ...props
}: React.HTMLAttributes<HTMLDivElement> & { effects?: QuantumGateEffects }) => (
  <div
    className={cn(quantumGateEffectsClass(effects), 
      'flex flex-col space-y-2 text-center sm:text-left',
      className
    )}
    {...props}
  />
);
SheetHeader.displayName = 'SheetHeader';

const SheetFooter = ({
  className,
  effects = 'on',
  ...props
}: React.HTMLAttributes<HTMLDivElement> & { effects?: QuantumGateEffects }) => (
  <div
    className={cn(quantumGateEffectsClass(effects), 
      'flex flex-col-reverse sm:flex-row sm:justify-end sm:space-x-2',
      className
    )}
    {...props}
  />
);
SheetFooter.displayName = 'SheetFooter';

const SheetTitle = React.forwardRef<
  React.ComponentRef<typeof SheetPrimitive.Title>,
  React.ComponentPropsWithoutRef<typeof SheetPrimitive.Title> & { effects?: QuantumGateEffects }
>(({ className, effects = 'on', ...props }, ref) => (
  <SheetPrimitive.Title
    ref={ref}
    className={cn(quantumGateEffectsClass(effects), 
      'text-lg font-bold font-sans uppercase text-(--qg-iris-1)',
      className
    )}
    {...props}
  />
));
SheetTitle.displayName = SheetPrimitive.Title.displayName;

const SheetDescription = React.forwardRef<
  React.ComponentRef<typeof SheetPrimitive.Description>,
  React.ComponentPropsWithoutRef<typeof SheetPrimitive.Description> & { effects?: QuantumGateEffects }
>(({ className, effects = 'on', ...props }, ref) => (
  <SheetPrimitive.Description
    ref={ref}
    className={cn(quantumGateEffectsClass(effects), 'text-sm text-(--text-muted) font-sans', className)}
    {...props}
  />
));
SheetDescription.displayName = SheetPrimitive.Description.displayName;

export {
  Sheet,
  SheetPortal,
  SheetOverlay,
  SheetTrigger,
  SheetClose,
  SheetContent,
  SheetHeader,
  SheetFooter,
  SheetTitle,
  SheetDescription,
};
