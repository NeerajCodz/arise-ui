// Compile-only consumer of the public SDK Card facade.
import { createRef, type ComponentPropsWithoutRef } from 'react';
import { Card, type CardProps, type CardComponentProps, type Version } from '@arise-ui/ui';

// The existing open-version interface can still be extended and used directly.
interface ExtendedCardProps extends CardProps {
  auditLabel?: string;
}
export function ordinaryCard(version: Version, props: ExtendedCardProps) {
  return <Card {...props} version={version} ref={createRef<HTMLDivElement>()} />;
}
export const ordinaryCustomCard = ordinaryCard('custom-card', { children: 'Existing content' });

export const slotFamilies = [
  'angular-corner', 'border', 'circuit-board', 'compact', 'data-panel',
  'default', 'energy-shield', 'holo-frame', 'large', 'pill', 'quantum-gate',
  'raised', 'tactical-hud', 'tech-panel', 'terminal-window',
] as const;
export const familySlots = slotFamilies.map(version =>
  <Card key={version} version={version} asChild><section aria-label={version} /></Card>,
);
export const implicitDefaultSlot = <Card asChild><section /></Card>;
export const techProps = {
  version: 'tech-panel', asChild: true, showLights: true,
  children: <section ref={createRef<HTMLElement>()} />,
} satisfies CardComponentProps;
export const techSlot = <Card {...techProps} />;
export const techLights = <Card version="tech-panel" showLights>Decorative lights</Card>;
export const techOrdinary = <Card version="tech-panel" asChild={false} showLights={false}>Ordinary</Card>;
export function conditionalSlot(asChild: boolean) {
  return <Card version="angular-corner" asChild={asChild}><section /></Card>;
}
export const typedActual: ComponentPropsWithoutRef<typeof Card> = techProps;

// @ts-expect-error A Matrix Card does not delegate its host to Slot.
export const invalidMatrix = <Card version="matrix-grid" asChild><section /></Card>;
// @ts-expect-error Arbitrary families cannot promise native host delegation.
export const invalidCustom = <Card version="custom-card" asChild><section /></Card>;
export function invalidDynamic(version: Version) {
  // @ts-expect-error A broad version must be narrowed before enabling asChild.
  return <Card version={version} asChild><section /></Card>;
}
// @ts-expect-error showLights belongs only to Tech Panel.
export const invalidLights = <Card version="angular-corner" showLights />;
// @ts-expect-error No explicit Tech version means default Card, without Tech lights.
export const invalidDefaultLights = <Card showLights />;
// @ts-expect-error A slotted Card needs a single element, not text.
export const invalidSlotText = <Card version="tech-panel" asChild>Not a host</Card>;
// @ts-expect-error Siblings cannot be the sole caller-owned slot host.
export const invalidSlotSiblings = <Card version="tech-panel" asChild><section /><section /></Card>;
// @ts-expect-error A slotted Card needs a caller-owned element.
export const missingSlotHost = <Card version="tech-panel" asChild />;
