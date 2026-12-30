import * as React from 'react';
import { cn } from '@/lib/utils';
import { TextareaBase } from '../_base/textarea';

export interface TextareaProps
  extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  visualType?: 'solid' | 'outline' | 'ghost' | 'soft' | 'neon';
}


const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, visualType = 'outline', ...props }, ref) => {
    return (
      <TextareaBase
        className={cn(
          'flex min-h-[80px] w-full rounded-2xl border border-[var(--ac-border)] bg-[var(--ac-surface)] px-3 py-2 text-sm placeholder:text-[var(--text-muted)] focus-visible:outline-2 focus-visible:outline-[var(--ac-accent)] focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-50 font-mono text-[var(--text-primary)]',
          className
        )}
        ref={ref}
        {...props}
      />
    );
  }
);
Textarea.displayName = 'Textarea';

export { Textarea };
