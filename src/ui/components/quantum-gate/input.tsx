import { nativeFieldFallbackClass } from '../_shared/native-field-frame';
import * as React from 'react';
import { InputBase, type InputBaseProps } from '../_base/input';
import { cn } from '@/lib/utils';
import { quantumGateEffectsClass, type QuantumGateEffects } from './_effects';

export interface InputProps extends InputBaseProps {
  effects?: QuantumGateEffects;
}

const getVisualTypeStyles = (visualType: string = 'default', invalid: boolean = false) => {
  if (visualType === 'unstyled') return '';

  if (invalid) {
    return 'text-(--qg-iris-3) placeholder:text-(--qg-iris-3)/50 bg-(--qg-iris-3)/5';
  }

  switch (visualType) {
    case 'default':
      return 'bg-(--qg-surface) text-[rgba(200,180,255,0.8)] placeholder:text-[rgba(200,180,255,0.4)] focus:bg-(--qg-bg)';
    case 'outline':
      return 'arise-angular-field--accent bg-transparent text-(--qg-iris-1) placeholder:text-(--qg-iris-1)/50 focus:bg-(--qg-surface)';
    case 'ghost':
      return 'arise-angular-field--quiet bg-transparent text-[rgba(200,180,255,0.8)] placeholder:text-[rgba(200,180,255,0.4)] focus:bg-(--qg-surface)';
    case 'soft':
      return 'arise-angular-field--quiet bg-(--qg-iris-1)/10 text-(--qg-iris-1) placeholder:text-(--qg-iris-1)/50 focus:bg-(--qg-iris-1)/20';
    case 'subtle':
      return 'arise-angular-field--quiet bg-(--qg-surface)/50 text-[rgba(200,180,255,0.6)] placeholder:text-[rgba(200,180,255,0.3)] focus:bg-(--qg-surface) focus:text-[rgba(200,180,255,0.8)]';
    case 'flat':
      return 'arise-angular-field--quiet bg-transparent p-0 text-[rgba(200,180,255,0.8)] placeholder:text-[rgba(200,180,255,0.4)] focus:bg-(--qg-surface)/20';
    case 'neutral':
      return 'bg-(--qg-surface) text-[rgba(200,180,255,0.6)] placeholder:text-[rgba(200,180,255,0.3)] focus:border-[rgba(200,180,255,0.8)]';
    case 'elevated':
      return 'arise-angular-field--raised bg-(--qg-surface) text-[rgba(200,180,255,0.8)]';
    default:
      return 'bg-(--qg-surface) text-[rgba(200,180,255,0.8)] placeholder:text-[rgba(200,180,255,0.4)]';
  }
};

const getSizeStyles = (size: string = 'md') => {
  switch (size) {
    case 'sm': return 'h-8 px-3 text-xs [--fold:6px]';
    case 'md': return 'h-10 px-4 text-sm [--fold:10px]';
    case 'lg': return 'h-12 px-6 text-base [--fold:14px]';
    default: return 'h-10 px-4 text-sm [--fold:10px]';
  }
};

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, effects = 'on', visualType = 'default', inputSize = 'md', invalid = false, style, ...props }, ref) => {
    return (
      <InputBase
        ref={ref}
        visualType={visualType}
        inputSize={inputSize}
        invalid={invalid}
        style={style}
        className={cn(quantumGateEffectsClass(effects, { preserveBackground: true }),
          'w-full font-sans font-medium',
          'transition-all duration-200 motion-reduce:transition-none file:bg-transparent file:text-sm file:font-medium file:text-[rgba(200,180,255,0.8)]',
          'disabled:opacity-50 disabled:cursor-not-allowed',
          visualType !== 'unstyled' && 'arise-angular-field arise-angular-field--bevel arise-angular-field--quantum',
          visualType !== 'unstyled' && nativeFieldFallbackClass(style),
          getVisualTypeStyles(visualType, invalid),
          getSizeStyles(inputSize),
          className
        )}
        {...props}
      />
    );
  }
);
Input.displayName = 'Input';
