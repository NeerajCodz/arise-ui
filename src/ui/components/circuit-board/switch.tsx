import { cn } from '@/lib/utils';
import { SwitchBase, SwitchThumbBase, type SwitchBaseProps } from '@/ui/components/_base/switch';
import { cva, type VariantProps } from 'class-variance-authority';
import * as React from 'react';

const switchVariants = cva(
  'peer inline-flex shrink-0 cursor-pointer items-center border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--cb-trace-lit)] disabled:cursor-not-allowed disabled:opacity-50',
  {
    variants: {
      size: {
        sm: 'h-4 w-8',
        md: 'h-5 w-9',
        lg: 'h-6 w-11',
      },
      visualType: {
        default: 'data-[state=checked]:bg-[var(--cb-trace-lit)] data-[state=unchecked]:bg-[var(--cb-soldermask)]',
        solid: 'data-[state=checked]:bg-[var(--cb-trace-lit)] data-[state=unchecked]:bg-[var(--cb-trace-dim)]',
        outline: 'bg-transparent',
        tinted: 'bg-[var(--cb-trace)]/10 border-[var(--cb-trace)]/30',
        soft: 'bg-[var(--cb-soldermask)]',
        neutral: 'bg-[var(--cb-soldermask)] border-[var(--cb-trace-dim)]',
        unstyled: '',
      }
    },
    defaultVariants: {
      size: 'md',
      visualType: 'default',
    },
  }
);

const thumbVariants = cva('pointer-events-none block ring-0 transition-transform data-[state=unchecked]:translate-x-0', {
  variants: {
    size: {
      sm: 'h-3 w-3 data-[state=checked]:translate-x-4',
      md: 'h-4 w-4 data-[state=checked]:translate-x-4',
      lg: 'h-5 w-5 data-[state=checked]:translate-x-5',
    }
  },
  defaultVariants: {
    size: 'md',
  }
});

type SwitchVisualType = Exclude<NonNullable<VariantProps<typeof switchVariants>['visualType']>, null | undefined>;
type SwitchVisualSize = Exclude<NonNullable<VariantProps<typeof switchVariants>['size']>, null | undefined>;

export interface SwitchProps extends Omit<SwitchBaseProps, 'size'> {
  visualType?: SwitchVisualType;
  effects?: string;
  visualSize?: SwitchVisualSize;
}

const Switch = React.forwardRef<React.ComponentRef<typeof SwitchBase>, SwitchProps>(
  ({ className, visualSize, visualType = 'default', effects, asChild, children, ...props }, ref) => {
    const { version: _version, uiType: _uiType, ...native } = props as typeof props & { version?: string; uiType?: string };
    const stock = !asChild && (visualType === 'default' || visualType === 'outline');
    const outline = visualType === 'outline';
    return (
      <SwitchBase
        {...native}
        asChild={asChild}
        ref={ref}
        className={cn(
          switchVariants({ size: visualSize, visualType }),
          stock ? cn(
            '[:where(&)]:rounded-none focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--cb-bg)]',
            outline ? '[:where(&)]:border-[var(--cb-trace-lit)]'
              : '[:where(&[data-state=unchecked])]:border-[var(--cb-node)] [:where(&[data-state=checked])]:border-[var(--cb-trace)]',
            'motion-reduce:transition-none forced-colors:transition-none forced-colors:border-[ButtonText] forced-colors:bg-[ButtonFace]',
            'forced-colors:data-[state=checked]:bg-[ButtonFace] forced-colors:data-[state=unchecked]:bg-[ButtonFace]',
            'forced-colors:focus-visible:outline-solid forced-colors:focus-visible:outline-2 forced-colors:focus-visible:outline-offset-2 forced-colors:focus-visible:outline-[Highlight]',
          ) : cn('border-[var(--cb-trace)]', outline && 'border-[var(--cb-trace-lit)]'),
          (!stock || effects !== 'off') && 'focus-visible:shadow-[0_0_8px_var(--cb-trace-lit)]',
          visualType === 'default' && (!stock || effects !== 'off') && 'data-[state=checked]:shadow-[0_0_8px_var(--cb-trace-lit)]',
          className,
        )}
      >
        {asChild ? children : <SwitchThumbBase className={cn(
          thumbVariants({ size: visualSize }),
          stock ? 'shadow-none bg-[var(--cb-trace-lit)] motion-reduce:transition-none forced-colors:transition-none forced-colors:bg-[ButtonText] forced-colors:data-[state=checked]:bg-[ButtonText] forced-colors:[forced-color-adjust:none]' : 'shadow-lg bg-[var(--cb-bg)]',
          stock && !outline && 'data-[state=checked]:bg-[var(--cb-bg)]',
        )} />}
      </SwitchBase>
    );
  }
);
Switch.displayName = 'Switch';

export { Switch };
