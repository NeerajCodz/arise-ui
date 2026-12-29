import { nativeFieldFallbackClass } from '../_shared/native-field-frame';
import { cn } from '@/lib/utils';
import * as React from 'react';
import { TextareaBase } from '../_base/textarea';

export interface TextareaProps
  extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  visualType?: 'solid' | 'outline' | 'ghost' | 'soft' | 'neon';
}

const visualStyles: Record<NonNullable<TextareaProps['visualType']>, string> = {
  solid: 'arise-angular-field--raised bg-[var(--ac-bg)]',
  outline: 'bg-[var(--ac-surface)]',
  ghost: 'arise-angular-field--quiet bg-transparent focus:bg-[var(--ac-surface)]',
  soft: 'arise-angular-field--quiet bg-[var(--ac-accent)]/10',
  neon: 'arise-angular-field--accent bg-[var(--ac-bg)]',
};

const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, visualType = 'outline', ...props }, ref) => (
    <TextareaBase
      className={cn(
        'arise-angular-field flex min-h-[80px] w-full px-3 py-2 text-sm font-mono text-[var(--text-primary)] placeholder:text-[var(--text-muted)] disabled:cursor-not-allowed disabled:opacity-50',
        nativeFieldFallbackClass(props.style),
        visualStyles[visualType],
        className
      )}
      ref={ref}
      {...props}
    />
  )
);
Textarea.displayName = 'Textarea';

export { Textarea };
