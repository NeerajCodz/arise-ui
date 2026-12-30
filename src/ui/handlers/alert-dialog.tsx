"use client";

import * as React from "react";
import * as AlertDialogPrimitive from "../components/_base/alert-dialog-primitives";
import { createHandler } from "../core/create-handler";
import type { BaseUIProps } from "../types/common";

export interface AlertDialogProps extends React.ComponentPropsWithoutRef<typeof AlertDialogPrimitive.Root> {
  version?: BaseUIProps["version"];
  variant?: BaseUIProps["variant"];
  effects?: string;
}

// Commit the modal and its lazy accessible descendants together.
const AlertDialogContentBoundaryContext = React.createContext(false);

const AlertDialogContentHandler = createHandler<React.ComponentPropsWithoutRef<typeof AlertDialogPrimitive.Content> & BaseUIProps>({
  componentName: "alert-dialog",
  exportName: "AlertDialogContent",
  parentSuspenseContext: AlertDialogContentBoundaryContext
});

const AlertDialogActionHandler = createHandler<React.ComponentPropsWithoutRef<typeof AlertDialogPrimitive.Action> & BaseUIProps>({
  componentName: "alert-dialog",
  exportName: "AlertDialogAction",
  parentSuspenseContext: AlertDialogContentBoundaryContext
});

const AlertDialogCancelHandler = createHandler<React.ComponentPropsWithoutRef<typeof AlertDialogPrimitive.Cancel> & BaseUIProps>({
  componentName: "alert-dialog",
  exportName: "AlertDialogCancel",
  parentSuspenseContext: AlertDialogContentBoundaryContext
});

const AlertDialogTitleHandler = createHandler<React.ComponentPropsWithoutRef<typeof AlertDialogPrimitive.Title> & BaseUIProps>({
  componentName: "alert-dialog",
  exportName: "AlertDialogTitle",
  parentSuspenseContext: AlertDialogContentBoundaryContext
});

const AlertDialogDescriptionHandler = createHandler<React.ComponentPropsWithoutRef<typeof AlertDialogPrimitive.Description> & BaseUIProps>({
  componentName: "alert-dialog",
  exportName: "AlertDialogDescription",
  parentSuspenseContext: AlertDialogContentBoundaryContext
});

const AlertDialogHeaderHandler = createHandler<React.HTMLAttributes<HTMLDivElement> & BaseUIProps>({
  componentName: "alert-dialog",
  exportName: "AlertDialogHeader",
  parentSuspenseContext: AlertDialogContentBoundaryContext
});

const AlertDialogFooterHandler = createHandler<React.HTMLAttributes<HTMLDivElement> & BaseUIProps>({
  componentName: "alert-dialog",
  exportName: "AlertDialogFooter",
  parentSuspenseContext: AlertDialogContentBoundaryContext
});

const AlertDialogOverlayHandler = createHandler<React.ComponentPropsWithoutRef<typeof AlertDialogPrimitive.Overlay> & BaseUIProps>({
  componentName: "alert-dialog",
  exportName: "AlertDialogOverlay",
  parentSuspenseContext: AlertDialogContentBoundaryContext
});


const AlertDialogContext = React.createContext<{
  version?: BaseUIProps['version'];
  variant?: BaseUIProps['variant'];
  effects?: string;
}>({});

type AlertDialogNodeKind = "title" | "description";

function getElementDisplayName(type: unknown): string | undefined {
  if (typeof type === "string") return type;
  if (!type || (typeof type !== "function" && typeof type !== "object")) return undefined;
  const typed = type as { displayName?: string; name?: string };
  return typed.displayName || typed.name;
}

function hasAlertDialogNode(node: React.ReactNode, kind: AlertDialogNodeKind): boolean {
  const targets =
    kind === "title"
      ? new Set(["AlertDialogTitle", "AlertDialogTitleBase", AlertDialogPrimitive.Title.displayName || "AlertDialogTitle"])
      : new Set(["AlertDialogDescription", "AlertDialogDescriptionBase", AlertDialogPrimitive.Description.displayName || "AlertDialogDescription"]);

  return React.Children.toArray(node).some((child) => {
    if (!React.isValidElement(child)) return false;
    const childElement = child as React.ReactElement<{ children?: React.ReactNode }>;
    const displayName = getElementDisplayName(childElement.type);
    if (displayName && targets.has(displayName)) {
      return true;
    }
    return hasAlertDialogNode(childElement.props.children, kind);
  });
}

const AlertDialog = ({ version = "default", variant = "default", effects, ...props }: AlertDialogProps) => {
  return (
    <AlertDialogContext.Provider value={{ version, variant, effects }}>
      <AlertDialogPrimitive.Root {...props} />
    </AlertDialogContext.Provider>
  );
};

const AlertDialogTrigger = AlertDialogPrimitive.Trigger;

const AlertDialogPortal = AlertDialogPrimitive.Portal;

const AlertDialogOverlay = React.forwardRef<
  React.ElementRef<typeof AlertDialogPrimitive.Overlay>,
  React.ComponentPropsWithoutRef<typeof AlertDialogPrimitive.Overlay> & BaseUIProps
>(({ className, ...props }, ref) => {
  const context = React.useContext(AlertDialogContext);
  return (
    <AlertDialogOverlayHandler
      ref={ref}
      className={className}
      version={context.version}
      variant={context.variant}
      effects={context.effects}
      {...props}
    />
  );
});
AlertDialogOverlay.displayName = AlertDialogPrimitive.Overlay.displayName;

const AlertDialogContent = React.forwardRef<
  React.ElementRef<typeof AlertDialogPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof AlertDialogPrimitive.Content> & BaseUIProps
>(({ className, children, ...props }, ref) => {
  const context = React.useContext(AlertDialogContext);
  const hasTitle = hasAlertDialogNode(children, "title");
  const hasDescription = hasAlertDialogNode(children, "description");

  const slotProps = props.asChild && React.isValidElement<React.AriaAttributes>(children) ? children.props : undefined;
  const ariaLabelledBy = slotProps?.["aria-labelledby"] ?? props["aria-labelledby"];
  const ariaDescribedBy = slotProps?.["aria-describedby"] ?? props["aria-describedby"];
  const ariaLabel = slotProps?.["aria-label"] ?? props["aria-label"];
  const needsFallbackTitle = !hasTitle && ariaLabelledBy == null;
  const needsFallbackDescription = !hasDescription && ariaDescribedBy == null;

  // Let the Radix title/description use its own generated IDs. Do not
  // override the Content's ARIA defaults with explicit undefined values.
  let content = children;
  if (needsFallbackTitle || needsFallbackDescription) {
    const fallback = <>
      {needsFallbackTitle && <AlertDialogPrimitive.Title className="sr-only">{ariaLabel?.trim() || "Confirmation"}</AlertDialogPrimitive.Title>}
      {needsFallbackDescription && <AlertDialogPrimitive.Description className="sr-only">Confirm or cancel this action.</AlertDialogPrimitive.Description>}
    </>;

    if (props.asChild) {
      // Slot must receive the caller's original single element. Add any
      // missing labels inside that element, preserving its props and ref.
      if (!React.isValidElement<{ children?: React.ReactNode }>(children)) {
        throw new Error("AlertDialog.Content asChild requires a single React element.");
      }
      content = React.cloneElement(children, undefined, <>{children.props.children}{fallback}</>);
    } else {
      content = <>{children}{fallback}</>;
    }
  }

  // Keep the closed-state lazy gate; the active family owns the visible backdrop.
  return (
    <React.Suspense fallback={null}>
      <AlertDialogContentBoundaryContext.Provider value={true}>
        <AlertDialogPortal>
          <AlertDialogContentHandler
            ref={ref}
            className={className}
            version={context.version}
            variant={context.variant}
            effects={context.effects}
            {...props}
          >
            {content}
          </AlertDialogContentHandler>
        </AlertDialogPortal>
      </AlertDialogContentBoundaryContext.Provider>
    </React.Suspense>
  );
});
AlertDialogContent.displayName = AlertDialogPrimitive.Content.displayName;

const AlertDialogHeader = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement> & BaseUIProps
>(({ className, ...props }, ref) => {
  const context = React.useContext(AlertDialogContext);
  return (
    <AlertDialogHeaderHandler
      ref={ref}
      className={className}
      version={context.version}
      variant={context.variant}
      effects={context.effects}
      {...props}
    />
  );
});
AlertDialogHeader.displayName = "AlertDialogHeader";

const AlertDialogFooter = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement> & BaseUIProps
>(({ className, ...props }, ref) => {
  const context = React.useContext(AlertDialogContext);
  return (
    <AlertDialogFooterHandler
      ref={ref}
      className={className}
      version={context.version}
      variant={context.variant}
      effects={context.effects}
      {...props}
    />
  );
});
AlertDialogFooter.displayName = "AlertDialogFooter";

const AlertDialogTitle = React.forwardRef<
  React.ElementRef<typeof AlertDialogPrimitive.Title>,
  React.ComponentPropsWithoutRef<typeof AlertDialogPrimitive.Title> & BaseUIProps
>(({ className, ...props }, ref) => {
  const context = React.useContext(AlertDialogContext);
  return (
    <AlertDialogTitleHandler
      ref={ref}
      className={className}
      version={context.version}
      variant={context.variant}
      effects={context.effects}
      {...props}
    />
  );
});
AlertDialogTitle.displayName = AlertDialogPrimitive.Title.displayName;

const AlertDialogDescription = React.forwardRef<
  React.ElementRef<typeof AlertDialogPrimitive.Description>,
  React.ComponentPropsWithoutRef<typeof AlertDialogPrimitive.Description> & BaseUIProps
>(({ className, ...props }, ref) => {
  const context = React.useContext(AlertDialogContext);
  return (
    <AlertDialogDescriptionHandler
      ref={ref}
      className={className}
      version={context.version}
      variant={context.variant}
      effects={context.effects}
      {...props}
    />
  );
});
AlertDialogDescription.displayName = AlertDialogPrimitive.Description.displayName;

const AlertDialogAction = React.forwardRef<
  React.ElementRef<typeof AlertDialogPrimitive.Action>,
  React.ComponentPropsWithoutRef<typeof AlertDialogPrimitive.Action> & BaseUIProps
>(({ className, ...props }, ref) => {
  const context = React.useContext(AlertDialogContext);
  return (
    <AlertDialogActionHandler
      ref={ref}
      className={className}
      version={context.version}
      variant={context.variant}
      effects={context.effects}
      {...props}
    />
  );
});
AlertDialogAction.displayName = AlertDialogPrimitive.Action.displayName;

const AlertDialogCancel = React.forwardRef<
  React.ElementRef<typeof AlertDialogPrimitive.Cancel>,
  React.ComponentPropsWithoutRef<typeof AlertDialogPrimitive.Cancel> & BaseUIProps
>(({ className, ...props }, ref) => {
  const context = React.useContext(AlertDialogContext);
  return (
    <AlertDialogCancelHandler
      ref={ref}
      className={className}
      version={context.version}
      variant={context.variant}
      effects={context.effects}
      {...props}
    />
  );
});
AlertDialogCancel.displayName = AlertDialogPrimitive.Cancel.displayName;

const AlertDialogExport = Object.assign(AlertDialog, {
  Portal: AlertDialogPortal,
  Overlay: AlertDialogOverlay,
  Trigger: AlertDialogTrigger,
  Content: AlertDialogContent,
  Header: AlertDialogHeader,
  Footer: AlertDialogFooter,
  Title: AlertDialogTitle,
  Description: AlertDialogDescription,
  Action: AlertDialogAction,
  Cancel: AlertDialogCancel,
});

export {
  AlertDialogExport as AlertDialog,
  AlertDialogPortal,
  AlertDialogOverlay,
  AlertDialogTrigger,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogFooter,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogAction,
  AlertDialogCancel,
};
export default AlertDialogExport;


export type { BaseUIProps };
