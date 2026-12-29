import { mergeSonnerStyleProps } from '../_shared/sonner-style-props';
import * as React from 'react';
import { Toaster as Sonner } from "sonner";

type ToasterProps = React.ComponentProps<typeof Sonner>

const Toaster = ({ style, ...props }: ToasterProps) => {
  return (
    <Sonner
      theme="dark"
      style={{
        '--border-radius': '0.375rem',
        '--normal-bg': 'var(--hc-surface, var(--color-card))',
        '--normal-border': 'var(--hc-border, var(--color-border))',
        '--normal-text': 'var(--hc-text-primary, var(--color-foreground))',
        ...style,
      } as React.CSSProperties}
      {...mergeSonnerStyleProps({
        className: "toaster group",
        toastOptions: {
          classNames: {
            toast:
              "group toast group-[.toaster]:shadow-lg",
            description: "group-[.toast]:text-muted-foreground",
            actionButton:
              "group-[.toast]:bg-primary group-[.toast]:text-primary-foreground",
            cancelButton:
              "group-[.toast]:bg-muted group-[.toast]:text-muted-foreground",
          },
        },
      }, props)}
    />
  )
}

export { Toaster }
