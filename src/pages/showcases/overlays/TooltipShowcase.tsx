/**
 * Tooltip Showcase
 */

import { Button } from '@/ui/handlers/button';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/ui/handlers/tooltip';
import { ShowcaseTemplate } from '../_components';
import { resolveTooltipAmbientEffectsClassName, resolveTooltipTriggerEffectsClassName } from '../_components/showcase-ambient-effects';

const TOOLTIP_TYPES = ['default'];
const markNeonTooltip = (node: HTMLDivElement | null) => { if (node) node.dataset.neonTooltipRef = node.tagName; };

export function TooltipShowcase() {
  return (
    <TooltipProvider>
      <ShowcaseTemplate
        componentName="Tooltip"
        reservePreviewMotionNotice
        ambientEffectsClassName={resolveTooltipAmbientEffectsClassName}
        availableTypes={TOOLTIP_TYPES}
        defaultType="default"
        columns={5}
        renderComponent={({ version, variant, effects }) => (
          <Tooltip version={version} variant={variant} effects={effects ?? 'off'}>
            <TooltipTrigger asChild>
              <Button version={version} variant={variant} effects={effects ?? 'off'} uiType="outline" size="sm" className={resolveTooltipTriggerEffectsClassName(version, effects)} data-default-tooltip-trigger={version==='default'?'':undefined} data-neon-tooltip-trigger={version==='neon'?'':undefined}>
                Hover
              </Button>
            </TooltipTrigger>
            <TooltipContent
              data-default-tooltip-content={version==='default'?'':undefined}
              data-neon-tooltip-content={version==='neon'?'':undefined}
              data-caller={version==='default'?'showcase':undefined}
              ref={version==='default'?node=>{if(node)node.dataset.tooltipRef=node.tagName;}:version==='neon'?markNeonTooltip:undefined}
            >
              <p data-neon-tooltip-label={version==='neon'?'':undefined}>Tooltip content</p>
            </TooltipContent>
          </Tooltip>
        )}
      />
    </TooltipProvider>
  );
}

export default TooltipShowcase;
