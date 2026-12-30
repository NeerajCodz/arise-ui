import * as React from 'react';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import type * as RadixAlert from '@radix-ui/react-alert-dialog';
import { registerAlertCancelRef } from './alert-cancel-ref';
import { preventAlertOutsidePointer } from './alert-outside-pointer';

// Locked Radix AlertDialog 1.1.15 wraps its Content in its own Slottable.
// Slot 1.2.3 uses a module-local marker; the lock legitimately contains
// separate copies, so the Dialog primitive's Slot can reject that child.
// Keep Alert's composition on the actual Dialog primitives, without a
// foreign Slot wrapper. One module-level scope isolates nested ordinary
// Dialogs and AlertDialogs just as the upstream Alert scope does.
const useAlertDialogScope = DialogPrimitive.createDialogScope();
type CancelRegistration = { current: HTMLButtonElement | null };
const CancelContext = React.createContext<CancelRegistration | null>(null);

export type AlertDialogProps = RadixAlert.AlertDialogProps;
export type AlertDialogPortalProps = RadixAlert.AlertDialogPortalProps;

export const Root = (props: AlertDialogProps) => {
  const scope = useAlertDialogScope(undefined);
  return <DialogPrimitive.Root {...scope} {...props} modal={true} />;
};
Root.displayName = 'AlertDialog';

export const Trigger = React.forwardRef<
  React.ComponentRef<typeof RadixAlert.Trigger>,
  React.ComponentPropsWithoutRef<typeof RadixAlert.Trigger>
>((props, ref) => {
  const scope = useAlertDialogScope(undefined);
  return <DialogPrimitive.Trigger {...scope} {...props} ref={ref} />;
});
Trigger.displayName = 'AlertDialogTrigger';

export const Portal = (props: AlertDialogPortalProps) => {
  const scope = useAlertDialogScope(undefined);
  return <DialogPrimitive.Portal {...scope} {...props} />;
};
Portal.displayName = 'AlertDialogPortal';

export const Overlay = React.forwardRef<
  React.ComponentRef<typeof RadixAlert.Overlay>,
  React.ComponentPropsWithoutRef<typeof RadixAlert.Overlay>
>((props, ref) => {
  const scope = useAlertDialogScope(undefined);
  return <DialogPrimitive.Overlay {...scope} {...props} ref={ref} />;
});
Overlay.displayName = 'AlertDialogOverlay';

export const Content = React.forwardRef<
  React.ComponentRef<typeof RadixAlert.Content>,
  React.ComponentPropsWithoutRef<typeof RadixAlert.Content>
>(({ children, onOpenAutoFocus, ...props }, ref) => {
  const scope = useAlertDialogScope(undefined);
  const cancelRef = React.useRef<HTMLButtonElement | null>(null);

  return (
    <DialogPrimitive.WarningProvider contentName="AlertDialogContent" titleName="AlertDialogTitle" docsSlug="alert-dialog">
      <CancelContext.Provider value={cancelRef}>
        <DialogPrimitive.Content
          role="alertdialog"
          {...scope}
          {...props}
          ref={ref}
          onOpenAutoFocus={event => {
            onOpenAutoFocus?.(event);
            if (!event.defaultPrevented) {
              event.preventDefault();
              cancelRef.current?.focus({ preventScroll: true });
            }
          }}
          onPointerDownOutside={preventAlertOutsidePointer}
          onInteractOutside={event => event.preventDefault()}
        >
          {children}
        </DialogPrimitive.Content>
      </CancelContext.Provider>
    </DialogPrimitive.WarningProvider>
  );
});
Content.displayName = 'AlertDialogContent';

export const Title = React.forwardRef<
  React.ComponentRef<typeof RadixAlert.Title>,
  React.ComponentPropsWithoutRef<typeof RadixAlert.Title>
>((props, ref) => {
  const scope = useAlertDialogScope(undefined);
  return <DialogPrimitive.Title {...scope} {...props} ref={ref} />;
});
Title.displayName = 'AlertDialogTitle';

export const Description = React.forwardRef<
  React.ComponentRef<typeof RadixAlert.Description>,
  React.ComponentPropsWithoutRef<typeof RadixAlert.Description>
>((props, ref) => {
  const scope = useAlertDialogScope(undefined);
  return <DialogPrimitive.Description {...scope} {...props} ref={ref} />;
});
Description.displayName = 'AlertDialogDescription';

export const Action = React.forwardRef<
  React.ComponentRef<typeof RadixAlert.Action>,
  React.ComponentPropsWithoutRef<typeof RadixAlert.Action>
>((props, ref) => {
  const scope = useAlertDialogScope(undefined);
  return <DialogPrimitive.Close {...scope} {...props} ref={ref} />;
});
Action.displayName = 'AlertDialogAction';

export const Cancel = React.forwardRef<
  React.ComponentRef<typeof RadixAlert.Cancel>,
  React.ComponentPropsWithoutRef<typeof RadixAlert.Cancel>
>((props, ref) => {
  const scope = useAlertDialogScope(undefined);
  const cancelRef = React.useContext(CancelContext);
  const lastNode = React.useRef<HTMLButtonElement | null>(null);
  const composedRef = React.useCallback(
    (node: HTMLButtonElement | null) => registerAlertCancelRef(cancelRef, lastNode, ref, node),
    [cancelRef, ref],
  );

  if (!cancelRef) throw new Error('AlertDialogCancel must be used within AlertDialogContent.');
  return <DialogPrimitive.Close {...scope} {...props} ref={composedRef} />;
});
Cancel.displayName = 'AlertDialogCancel';
