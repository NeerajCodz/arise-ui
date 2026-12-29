import { buttonFrameClass } from '../_shared/button-frame';
import { cn } from '@/lib/utils';
import { cva, type VariantProps } from 'class-variance-authority';
import * as React from 'react';
import { ButtonBase, type ButtonBaseProps } from '../_base/button';

export const buttonVariants = cva(
  'font-mono font-bold uppercase tracking-wider transition-colors duration-200 ease-out motion-reduce:transition-none inline-flex items-center justify-center whitespace-nowrap disabled:opacity-50 disabled:pointer-events-none',
  {
    variants: {
      visualType: {
        default: 'bg-[var(--ac-bg)] text-[var(--text-primary)] active:bg-[var(--ac-surface)]',
        solid: 'arise-angular-button--accent bg-[var(--ac-accent-dim)] text-[var(--ac-edge-light)] hover:bg-[var(--ac-accent)]/30 active:brightness-110',
        outline: 'arise-angular-button--accent bg-transparent text-[var(--ac-accent)] hover:bg-[var(--ac-accent)]/10 active:bg-[var(--ac-accent)]/20',
        ghost: 'arise-angular-button--quiet bg-transparent text-[var(--text-secondary)] hover:bg-[var(--ac-surface)] hover:text-[var(--ac-accent)] active:bg-[var(--ac-surface)]/80',
        inverse: 'arise-angular-button--inverse bg-[var(--ac-edge-light)] text-[var(--ac-bg)] font-bold hover:opacity-90 active:opacity-80',
        contrast: 'arise-angular-button--contrast bg-black text-white hover:bg-[#111] active:bg-[#222]',
        soft: 'arise-angular-button--soft bg-[var(--ac-accent)]/6 text-[var(--text-secondary)] hover:bg-[var(--ac-accent)]/10 active:bg-[var(--ac-accent)]/15',
        neutral: 'arise-angular-button--neutral bg-[var(--ac-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]',
        subtle: 'arise-angular-button--quiet bg-[var(--ac-surface)]/50 text-[var(--text-secondary)] hover:bg-[var(--ac-surface)] hover:text-[var(--text-primary)]',
        elevated: 'bg-[var(--ac-surface)] text-[var(--text-primary)]',
        flat: 'arise-angular-button--quiet bg-transparent text-[var(--text-primary)] hover:bg-[var(--ac-surface)]/50',
        tinted: 'arise-angular-button--soft bg-[var(--ac-accent)]/20 text-[var(--ac-edge-light)] hover:bg-[var(--ac-accent)]/30',
        link: 'bg-transparent border-none text-[var(--ac-accent)] hover:underline hover:text-[var(--ac-edge-light)] p-0 h-auto focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ac-accent)]',
        disabled: 'arise-angular-button--muted bg-[var(--ac-bg)] text-[var(--text-muted)] opacity-50 cursor-not-allowed',
        unstyled: '',
      },
      size: {
        xs: 'h-5 px-2 text-[10px] [--corner:4px]',
        sm: 'h-7 px-3 text-xs [--corner:8px]',
        md: 'h-9 px-4 text-sm [--corner:12px]',
        lg: 'h-11 px-5 text-base [--corner:16px]',
        xl: 'h-[52px] px-6 text-lg [--corner:18px]',
        icon: 'h-9 w-9 p-0 [--corner:8px]',
      },
    },
    compoundVariants: [
      {
        visualType: [
          'default', 'solid', 'outline', 'ghost', 'inverse', 'contrast', 'soft',
          'neutral', 'subtle', 'elevated', 'flat', 'tinted', 'disabled',
        ],
        class: 'arise-angular-button cyber-shape-frame',
      },
    ],
    defaultVariants: {
      visualType: 'default',
      size: 'md',
    },
  }
);

export interface ButtonProps extends Omit<ButtonBaseProps, 'size' | 'visualType'>, VariantProps<typeof buttonVariants> {}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, visualType, size, style, ...props }, ref) => (
    <ButtonBase
      ref={ref}
      visualType={visualType}
      size={size}
      className={cn(buttonFrameClass(buttonVariants({ visualType, size }), style, props.asChild, props.children), className)}
      style={style}
      {...props}
    />
  )
);
Button.displayName = 'Button';
