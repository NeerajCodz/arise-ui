import { nativeFieldFallbackClass } from '../_shared/native-field-frame';
import { cn } from '@/lib/utils';
import * as React from 'react';
import { InputBase, type InputBaseProps } from '../_base/input';

export interface InputProps extends InputBaseProps {}

const getVisualTypeStyles = (visualType = 'default', invalid = false) => {
  if (visualType === 'unstyled') return '';

  if (invalid) {
    return 'text-[var(--ac-danger)] placeholder:text-[var(--ac-danger)]/70 bg-[var(--ac-danger)]/5';
  }

  switch (visualType) {
    case 'outline':
      return 'arise-angular-field--accent bg-transparent text-[var(--ac-accent)] placeholder:text-[var(--ac-accent)]/60 focus:bg-[var(--ac-surface)]';
    case 'ghost':
      return 'arise-angular-field--quiet bg-transparent text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:bg-[var(--ac-surface)]';
    case 'soft':
      return 'arise-angular-field--quiet bg-[var(--ac-accent)]/10 text-[var(--ac-accent)] placeholder:text-[var(--ac-accent)]/60 focus:bg-[var(--ac-accent)]/20';
    case 'subtle':
      return 'arise-angular-field--quiet bg-[var(--ac-surface)]/50 text-[var(--text-secondary)] placeholder:text-[var(--text-muted)] focus:bg-[var(--ac-surface)] focus:text-[var(--text-primary)]';
    case 'flat':
      return 'arise-angular-field--quiet bg-transparent text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:bg-[var(--ac-surface)]/20';
    case 'neutral':
      return 'bg-[var(--ac-surface)] text-[var(--text-secondary)] placeholder:text-[var(--text-muted)]';
    case 'elevated':
      return 'arise-angular-field--raised bg-[var(--ac-surface)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)]';
    default:
      return 'bg-[var(--ac-surface)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:bg-[var(--ac-bg)]';
  }
};

const getSizeStyles = (size = 'md') => {
  switch (size) {
    case 'sm': return 'h-8 px-3 text-xs [--corner:6px]';
    case 'lg': return 'h-12 px-6 text-base [--corner:10px]';
    default: return 'h-10 px-4 text-sm [--corner:8px]';
  }
};

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, visualType = 'default', inputSize = 'md', invalid = false, ...props }, ref) => (
    <InputBase
      ref={ref}
      visualType={visualType}
      inputSize={inputSize}
      invalid={invalid}
      className={cn(
        'w-full font-mono font-medium transition-colors duration-200 motion-reduce:transition-none',
        'file:bg-transparent file:text-sm file:font-medium file:text-[var(--text-primary)] disabled:opacity-50 disabled:cursor-not-allowed',
        visualType !== 'unstyled' && 'arise-angular-field',
        visualType !== 'unstyled' && nativeFieldFallbackClass(props.style),
        getVisualTypeStyles(visualType, invalid),
        getSizeStyles(inputSize),
        className
      )}
      {...props}
    />
  )
);
Input.displayName = 'Input';
