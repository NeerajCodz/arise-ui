/**
 * HoverCard Showcase
 */

import { Button } from '@/ui/handlers/button';
import { HoverCard, HoverCardContent, HoverCardTrigger } from '@/ui/handlers/hover-card';
import { ShowcaseTemplate } from '../_components';
import { resolveAngularHoverAmbientEffectsClassName } from '../_components/showcase-ambient-effects';

const HOVER_CARD_TYPES = ['default'];
const angularHoverTriggerRef = (node: HTMLButtonElement | null) => {
  if (node) node.dataset.angularHoverTriggerRef = node.tagName;
};
const angularHoverContentRef = (node: HTMLDivElement | null) => {
  if (node) node.dataset.angularHoverContentRef = node.tagName;
};

export function HoverCardShowcase() {
  return (
    <ShowcaseTemplate
      componentName="HoverCard"
      ambientEffectsClassName={resolveAngularHoverAmbientEffectsClassName}
      availableTypes={HOVER_CARD_TYPES}
      defaultType="default"
      columns={5}
      renderComponent={({ version, variant, effects }) => (
        <HoverCard version={version} variant={variant} effects={effects ?? 'off'}>
          <HoverCardTrigger asChild>
            <Button version={version} variant={variant} effects={effects ?? 'off'} uiType="link" size="sm"
              ref={version === 'angular-corner' ? angularHoverTriggerRef : undefined}>
              @username
            </Button>
          </HoverCardTrigger>
          <HoverCardContent ref={version === 'angular-corner' ? angularHoverContentRef : undefined}
            collisionPadding={version === 'angular-corner' ? 4 : undefined}>
            <div className="space-y-2">
              <h4 className="text-sm font-semibold">@username</h4>
              <p className="text-sm">
                User profile information appears here on hover.
              </p>
            </div>
          </HoverCardContent>
        </HoverCard>
      )}
    />
  );
}

export default HoverCardShowcase;
