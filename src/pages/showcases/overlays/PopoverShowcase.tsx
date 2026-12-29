/**
 * Popover Showcase
 */

import { Button } from '@/ui/handlers/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/ui/handlers/popover';
import { ShowcaseTemplate } from '../_components';

const POPOVER_TYPES = ['default'];

export function PopoverShowcase() {
  return (
    <ShowcaseTemplate
      componentName="Popover"
      availableTypes={POPOVER_TYPES}
      defaultType="default"
      typeNotice="The default popover is already a floating overlay."
      columns={5}
      renderComponent={({ version, variant, effects }) => (
        <Popover version={version} variant={variant} effects={effects ?? 'off'}>
          <PopoverTrigger asChild>
            <Button version={version} variant={variant} effects={effects ?? 'off'} uiType="outline" size="sm">
              Open
            </Button>
          </PopoverTrigger>
          <PopoverContent>
            <div className="space-y-2">
              <h4 className="font-medium text-sm">Popover Title</h4>
              <p className="text-sm text-muted-foreground">
                Popover content here.
              </p>
            </div>
          </PopoverContent>
        </Popover>
      )}
    />
  );
}

export default PopoverShowcase;
