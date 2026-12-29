import { mergeSonnerStyleProps } from '../_shared/sonner-style-props';
import * as React from 'react';
import { Toaster as Sonner } from 'sonner';

type ToasterProps = React.ComponentProps<typeof Sonner>;

const Toaster = ({ style, ...props }: ToasterProps) => {
  return (
    <Sonner
      style={{ '--border-radius': '1rem', ...style } as React.CSSProperties}
      {...mergeSonnerStyleProps({
        className: "toaster group font-mono",
        toastOptions: {
          classNames: {
            toast:
              'group toast group-[.toaster]:bg-[var(--ac-surface)] group-[.toaster]:text-[var(--text-primary)] group-[.toaster]:border-[var(--ac-border)] group-[.toaster]:shadow-lg',
            description: 'group-[.toast]:text-[var(--text-muted)]',
            actionButton:
              'group-[.toast]:rounded-full! group-[.toast]:bg-[var(--ac-accent)] group-[.toast]:text-[var(--df-accent-foreground,var(--color-accent-foreground))]',
            cancelButton:
              'group-[.toast]:rounded-full! group-[.toast]:bg-[var(--ac-surface)] group-[.toast]:text-[var(--text-muted)]',
          },
        },
      }, props)}
    />
  );
};

export { Toaster };
