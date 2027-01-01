/**
 * Tooltip Showcase
 */

import { Button } from '@/ui/handlers/button';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/ui/handlers/tooltip';
import { ShowcaseTemplate } from '../_components';

const TOOLTIP_TYPES = ['default'];

export function TooltipShowcase() {
  return (
    <TooltipProvider>
      <ShowcaseTemplate
        componentName="Tooltip"
        reservePreviewMotionNotice
        availableTypes={TOOLTIP_TYPES}
        defaultType="default"
        columns={5}
        renderComponent={({ version, variant, effects }) => (
          <Tooltip version={version} variant={variant} effects={effects ?? 'off'}>
            <TooltipTrigger asChild>
              <Button version={version} variant={variant} effects={effects ?? 'off'} uiType="outline" size="sm" data-default-tooltip-trigger={version==='default'?'':undefined}>
                Hover
              </Button>
            </TooltipTrigger>
            <TooltipContent
              data-default-tooltip-content={version==='default'?'':undefined}
              data-caller={version==='default'?'showcase':undefined}
              ref={version==='default'?node=>{if(node)node.dataset.tooltipRef=node.tagName;}:undefined}
            >
              <p>Tooltip content</p>
            </TooltipContent>
          </Tooltip>
        )}
      />
    </TooltipProvider>
  );
}

export default TooltipShowcase;
