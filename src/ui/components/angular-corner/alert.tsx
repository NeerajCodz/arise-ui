import { shapeFrameClass } from '../_shared/shape-frame';
import { alertPaint } from '../_shared/alert-paint';
import { cn } from '@/lib/utils';
import { X } from 'lucide-react';
import * as React from 'react';
import { AlertBase, AlertCloseBase, AlertDescriptionBase, AlertTitleBase, type AlertBaseProps } from '../_base/alert';

export interface AlertProps extends AlertBaseProps {}

const Alert = React.forwardRef<HTMLDivElement, AlertProps>(
  ({ className, variant = 'default', type = 'default', dismissible, style, children, ...props }, ref) => {
    return (
      <AlertBase
        ref={ref}
        variant={variant}
        type={type}
        dismissible={dismissible}
        style={style}
        className={cn(
          'relative w-full p-4 [&>svg~*]:pl-7 [&>svg+div]:translate-y-[-3px] [&>svg]:absolute [&>svg]:left-4 [&>svg]:top-4 [&>svg]:text-current [--cyber-border-width:var(--alert-stroke)] [--cyber-border-color:var(--alert-tone)] data-[dismissible]:pr-14',
          shapeFrameClass(style, 'cyber-shape-frame-after [--cyber-cut-tl:8px] [--cyber-cut-tr:8px] [--cyber-cut-br:8px] [--cyber-cut-bl:8px]'),
          alertPaint(variant, type),
          className
        )}
        {...props}
      >
        {children}
        {dismissible && (
          <AlertCloseBase className="absolute right-2 top-2 grid size-9 place-items-center rounded-sm opacity-70 ring-offset-[var(--ac-bg)] transition-opacity hover:opacity-100 focus-visible:opacity-100 focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-current forced-colors:focus-visible:[outline-color:Highlight] disabled:pointer-events-none data-[state=open]:bg-[var(--ac-surface)]">
            <X className="h-4 w-4" />
          </AlertCloseBase>
        )}
      </AlertBase>
    );
  }
);
Alert.displayName = 'Alert';

const AlertTitle = React.forwardRef<HTMLParagraphElement, React.HTMLAttributes<HTMLHeadingElement>>(
  ({ className, ...props }, ref) => (
    <AlertTitleBase
      ref={ref}
      className={cn('mb-1 font-mono font-bold leading-none tracking-tight uppercase', className)}
      {...props}
    />
  )
);
AlertTitle.displayName = 'AlertTitle';

const AlertDescription = React.forwardRef<HTMLParagraphElement, React.HTMLAttributes<HTMLParagraphElement>>(
  ({ className, ...props }, ref) => (
    <AlertDescriptionBase
      ref={ref}
      className={cn('text-sm [&_p]:leading-relaxed font-mono', className)}
      {...props}
    />
  )
);
AlertDescription.displayName = 'AlertDescription';

export { Alert,AlertDescription,AlertTitle };
