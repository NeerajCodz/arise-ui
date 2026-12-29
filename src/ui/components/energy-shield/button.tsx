import { buttonFrameClass } from '../_shared/button-frame';
import { cn } from '@/lib/utils';
import { cva, type VariantProps } from 'class-variance-authority';
import * as React from 'react';
import { ButtonBase, type ButtonBaseProps } from '../_base/button';
import { energyShieldEffectsClass, type EnergyShieldEffects } from './_effects';

// Plasma glow effect classes - applied based on effects prop
const getPlasmaEffects = (visualType: string | null | undefined, effects: EnergyShieldEffects = 'on') => {
  if (effects === 'off' || visualType === 'link' || visualType === 'unstyled') return '';
  
  switch (visualType) {
    case 'default':
      return '[filter:drop-shadow(0_0_4px_var(--es-plasma-1))] hover:[filter:drop-shadow(0_0_8px_var(--es-plasma-1))_drop-shadow(0_0_12px_var(--es-plasma-2))]';
    case 'solid':
      return '[filter:drop-shadow(0_0_4px_var(--es-plasma-1))] hover:[filter:drop-shadow(0_0_12px_var(--es-plasma-2))_drop-shadow(0_0_20px_var(--es-plasma-1))]';
    case 'outline':
      return '[filter:drop-shadow(0_0_4px_var(--es-plasma-1))] hover:[filter:drop-shadow(0_0_8px_var(--es-plasma-1))]';
    case 'ghost':
      return 'hover:[filter:drop-shadow(0_0_4px_var(--es-plasma-1))]';
    case 'inverse':
      return '[filter:drop-shadow(0_0_4px_var(--es-plasma-1))] hover:[filter:drop-shadow(0_0_16px_var(--es-plasma-1))]';
    case 'contrast':
      return '[filter:drop-shadow(0_0_4px_var(--es-plasma-3))] hover:[filter:drop-shadow(0_0_12px_var(--es-plasma-3))]';
    case 'soft':
      return 'hover:[filter:drop-shadow(0_0_6px_rgba(0,170,255,0.3))]';
    case 'elevated':
      return '[filter:drop-shadow(0_0_4px_var(--es-plasma-1))] hover:[filter:drop-shadow(0_0_16px_var(--es-plasma-1))_drop-shadow(0_4px_24px_rgba(0,170,255,0.2))]';
    default:
      return '';
  }
};

export const buttonVariants = cva(
  'font-sans font-bold uppercase tracking-wide transition-all duration-400 ease-out inline-flex items-center justify-center whitespace-nowrap motion-reduce:transition-none disabled:opacity-50 disabled:pointer-events-none',
  {
    variants: {
      visualType: {
        default: 'bg-[var(--es-surface)] text-[var(--text-primary)] active:bg-[var(--es-bg)]',
        solid: 'arise-energy-button--bright bg-[rgba(0,170,255,0.15)] text-[var(--es-plasma-2)] hover:bg-[rgba(0,170,255,0.25)] active:brightness-125',
        outline: 'arise-energy-button--accent bg-transparent text-[var(--es-plasma-1)] hover:bg-[var(--es-plasma-1)]/5 active:bg-[var(--es-plasma-1)]/10',
        ghost: 'arise-energy-button--quiet bg-transparent text-[var(--text-secondary)] hover:bg-[var(--es-surface)] hover:text-[var(--es-plasma-1)] active:bg-[var(--es-surface)]/80',
        inverse: 'arise-energy-button--accent bg-[var(--es-plasma-1)]/30 text-[var(--es-bg)] font-bold hover:opacity-90 active:opacity-80',
        contrast: 'arise-energy-button--danger bg-[#000] text-[var(--es-plasma-3)] hover:bg-[#0a0014] active:bg-[#14002a]',
        soft: 'arise-energy-button--soft bg-[rgba(0,100,200,0.06)] text-[var(--text-secondary)] hover:bg-[rgba(0,100,200,0.1)] active:bg-[rgba(0,100,200,0.15)]',
        neutral: 'arise-energy-button--soft bg-[var(--es-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]/50',
        subtle: 'arise-energy-button--quiet bg-[var(--es-surface)]/50 text-[var(--text-secondary)] hover:bg-[var(--es-surface)] hover:text-[var(--text-primary)]',
        elevated: 'bg-[var(--es-surface)] text-[var(--text-primary)]',
        flat: 'arise-energy-button--quiet bg-transparent text-[var(--text-primary)] hover:bg-[var(--es-surface)]/50',
        tinted: 'arise-energy-button--soft bg-[var(--es-plasma-1)]/20 text-[var(--es-plasma-2)] hover:bg-[var(--es-plasma-1)]/30',
        link: 'bg-transparent text-[var(--es-plasma-1)] hover:underline hover:text-[var(--es-plasma-2)] p-0 h-auto focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--es-plasma-1)]',
        disabled: 'arise-energy-button--soft bg-[var(--es-bg)] text-[var(--text-muted)] opacity-50 cursor-not-allowed',
        unstyled: '',
      },
      size: {
        xs: 'h-5 px-2 text-[10px]',
        sm: 'h-7 px-3 text-xs',
        md: 'h-9 px-4 text-sm',
        lg: 'h-11 px-5 text-base',
        xl: 'h-[52px] px-6 text-lg',
        icon: 'h-9 w-9 p-0',
      },
    },
    compoundVariants: [
      {
        visualType: [
          'default', 'solid', 'outline', 'ghost', 'inverse', 'contrast', 'soft',
          'neutral', 'subtle', 'elevated', 'flat', 'tinted', 'disabled',
        ],
        class: 'arise-energy-button cyber-shape-frame cyber-shape-hex-pointed',
      },
    ],
    defaultVariants: {
      visualType: 'default',
      size: 'md',
    },
  }
);

export interface ButtonProps extends Omit<ButtonBaseProps, 'size' | 'visualType'>, VariantProps<typeof buttonVariants> {
  /**
   * Enable or disable plasma glow effects (drop-shadow filters)
   * @default true
   */
  effects?: EnergyShieldEffects;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, effects = 'on', visualType, size, style, ...props }, ref) => {
    return (
      <ButtonBase
        ref={ref}
        visualType={visualType}
        size={size}
        className={cn(energyShieldEffectsClass(effects),
          buttonFrameClass(buttonVariants({ visualType, size }), style, props.asChild, props.children),
          getPlasmaEffects(visualType, effects),
          className
        )}
        style={style}
        {...props}
      />
    );
  }
);
Button.displayName = 'Button';
