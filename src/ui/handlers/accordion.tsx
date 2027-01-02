"use client";

import * as React from "react";
import * as AccordionPrimitive from "@radix-ui/react-accordion";
import { createHandler } from "../core/create-handler";
import type { BaseUIProps } from "../types/common";

export type AccordionProps = Omit<
  React.ComponentPropsWithoutRef<typeof AccordionPrimitive.Root>,
  "type" | "value" | "defaultValue" | "onValueChange"
> &
  BaseUIProps & {
    type?: "single" | "multiple";
    value?: string | string[];
    defaultValue?: string | string[];
    onValueChange?: ((value: string) => void) | ((value: string[]) => void);
    collapsible?: boolean;
  };

const AccordionHandler = createHandler<AccordionProps>({
  componentName: "accordion",
  exportName: "Accordion",
});

const AccordionContext = React.createContext<{
  version?: BaseUIProps["version"];
  variant?: BaseUIProps["variant"];
  effects?: string;
  uiType?: BaseUIProps["uiType"];
}>({});

const Accordion = React.forwardRef<React.ElementRef<typeof AccordionPrimitive.Root>, AccordionProps>(
  ({ version = "default", variant = "default", effects, uiType = "default", type = "single", ...props }, ref) => (
    <AccordionContext.Provider value={{ version, variant, effects, uiType }}>
      <AccordionHandler
        ref={ref}
        version={version}
        variant={variant}
        effects={effects}
        uiType={uiType}
        type={type}
        {...props}
      />
    </AccordionContext.Provider>
  )
);
Accordion.displayName = AccordionPrimitive.Root.displayName;

// These families own their distinct native accordion frames and focus ink.
// Keep the raw Radix path for caller-owned Slot and raw HTML so those hosts
// never acquire another child, header, or icon.
const AngularItem = React.lazy(() => import('../components/angular-corner/accordion')
  .then(module => ({ default: module.AccordionItem })));
const AngularTrigger = React.lazy(() => import('../components/angular-corner/accordion')
  .then(module => ({ default: module.AccordionTrigger })));
const AngularContent = React.lazy(() => import('../components/angular-corner/accordion')
  .then(module => ({ default: module.AccordionContent })));

const QuantumItem = React.lazy(() => import('../components/quantum-gate/accordion')
  .then(module => ({ default: module.AccordionItem })));
const QuantumTrigger = React.lazy(() => import('../components/quantum-gate/accordion')
  .then(module => ({ default: module.AccordionTrigger })));
const QuantumContent = React.lazy(() => import('../components/quantum-gate/accordion')
  .then(module => ({ default: module.AccordionContent })));

const PillItem = React.lazy(() => import('../components/pill/accordion')
  .then(module => ({ default: module.AccordionItem })));
const PillTrigger = React.lazy(() => import('../components/pill/accordion')
  .then(module => ({ default: module.AccordionTrigger })));
const PillContent = React.lazy(() => import('../components/pill/accordion')
  .then(module => ({ default: module.AccordionContent })));

const TechItem = React.lazy(() => import('../components/tech-panel/accordion')
  .then(module => ({ default: module.AccordionItem })));
const TechTrigger = React.lazy(() => import('../components/tech-panel/accordion')
  .then(module => ({ default: module.AccordionTrigger })));
const TechContent = React.lazy(() => import('../components/tech-panel/accordion')
  .then(module => ({ default: module.AccordionContent })));

const BorderItem = React.lazy(() => import('../components/border/accordion')
  .then(module => ({ default: module.AccordionItem })));
const BorderTrigger = React.lazy(() => import('../components/border/accordion')
  .then(module => ({ default: module.AccordionTrigger })));
const BorderContent = React.lazy(() => import('../components/border/accordion')
  .then(module => ({ default: module.AccordionContent })));

type CallerOwnedPart = Pick<React.ComponentPropsWithoutRef<typeof AccordionPrimitive.Trigger>,
  'asChild' | 'dangerouslySetInnerHTML' | 'className' | 'style'> & { forceMount?: boolean };
const borderOpaqueVariants = new Set(['default', 'primary', 'secondary', 'accent', 'neutral', 'inverse', 'info', 'success', 'warning', 'destructive']);
function useOrdinaryFamily(props: CallerOwnedPart) {
  const { version, variant, effects, uiType } = React.useContext(AccordionContext);
  const raw = props.asChild || props.dangerouslySetInnerHTML != null || (version === 'tech-panel' && uiType === 'unstyled');
  // Border previously used raw Radix leaves. Route only its ordinary default/
  // outline stock into the family skin, never explicit caller-owned leaves.
  const borderStock = version === 'border' && !raw && !props.forceMount && props.className == null && props.style == null &&
    (uiType === 'default' || uiType === 'outline' || uiType == null) && borderOpaqueVariants.has(variant ?? 'default');
  return { version: raw ? undefined : version,
    leafEffects: effects === 'off' ? 'off' as const : undefined,
    borderVariant: borderStock ? variant ?? 'default' : undefined };
}

const AccordionItem = React.forwardRef<
  React.ElementRef<typeof AccordionPrimitive.Item>,
  React.ComponentPropsWithoutRef<typeof AccordionPrimitive.Item>
>((props, ref) => {
  const { version, leafEffects, borderVariant } = useOrdinaryFamily(props);
  if (borderVariant !== undefined) return <BorderItem ref={ref} {...props} variant={borderVariant} />;
  if (version === 'quantum-gate') return <QuantumItem effects={leafEffects} ref={ref} {...props} />;
  if (version === 'pill') return <PillItem ref={ref} {...props} />;
  if (version === 'tech-panel') return <TechItem ref={ref} {...props} />;
  const Item = version === 'angular-corner' ? AngularItem : AccordionPrimitive.Item;
  return <Item ref={ref} {...props} />;
});
AccordionItem.displayName = "AccordionItem";

const AccordionTrigger = React.forwardRef<
  React.ElementRef<typeof AccordionPrimitive.Trigger>,
  React.ComponentPropsWithoutRef<typeof AccordionPrimitive.Trigger>
>((props, ref) => {
  const { version, leafEffects, borderVariant } = useOrdinaryFamily(props);
  if (borderVariant !== undefined) return (
    <AccordionPrimitive.Header className="flex">
      <BorderTrigger ref={ref} {...props} variant={borderVariant} effects={leafEffects} />
    </AccordionPrimitive.Header>
  );
  if (version === 'angular-corner') return <AngularTrigger ref={ref} {...props} />;
  if (version === 'quantum-gate') return <QuantumTrigger effects={leafEffects} ref={ref} {...props} />;
  if (version === 'pill') return <PillTrigger ref={ref} {...props} />;
  if (version === 'tech-panel') return <TechTrigger effects={leafEffects} ref={ref} {...props} />;

  return (
    <AccordionPrimitive.Header className="flex">
      <AccordionPrimitive.Trigger ref={ref} {...props} />
    </AccordionPrimitive.Header>
  );
});
AccordionTrigger.displayName = AccordionPrimitive.Trigger.displayName;

const AccordionContent = React.forwardRef<
  React.ElementRef<typeof AccordionPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof AccordionPrimitive.Content>
>((props, ref) => {
  const { version, leafEffects, borderVariant } = useOrdinaryFamily(props);
  if (borderVariant !== undefined) return <BorderContent ref={ref} {...props} variant={borderVariant} />;
  if (version === 'quantum-gate') return <QuantumContent effects={leafEffects} ref={ref} {...props} />;
  if (version === 'pill') return <PillContent ref={ref} {...props} />;
  if (version === 'tech-panel') return <TechContent ref={ref} {...props} />;
  const Content = version === 'angular-corner' ? AngularContent : AccordionPrimitive.Content;
  return <Content ref={ref} {...props} />;
});
AccordionContent.displayName = AccordionPrimitive.Content.displayName;

const AccordionExport = Object.assign(Accordion, {
  Item: AccordionItem,
  Trigger: AccordionTrigger,
  Content: AccordionContent,
});

export { AccordionExport as Accordion, AccordionItem, AccordionTrigger, AccordionContent };
export default AccordionExport;
export type { BaseUIProps };
