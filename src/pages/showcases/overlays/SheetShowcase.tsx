/**
 * Sheet Showcase
 */

import { Button } from '@/ui/handlers/button';
import { SheetBase } from '@/ui/components/_base/sheet';
import { SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from '@/ui/handlers/sheet';
import { ShowcaseTemplate } from '../_components';

const SHEET_TYPES = ['default'];

export function SheetShowcase() {
  return (
    <ShowcaseTemplate
      componentName="Sheet"
      availableTypes={SHEET_TYPES}
      defaultType="default"
      typeNotice="The default sheet preview opens from the right side."
      columns={4}
      renderComponent={({ version, variant, effects }) => (
        <SheetBase>
          <SheetTrigger asChild>
            <Button version={version} variant={variant} effects={effects ?? 'off'} uiType="outline" size="sm">
              Open Sheet
            </Button>
          </SheetTrigger>
          <SheetContent version={version} variant={variant} effects={effects ?? 'off'} side="right">
            <SheetHeader version={version} variant={variant} effects={effects ?? 'off'}>
              <SheetTitle version={version} variant={variant} effects={effects ?? 'off'}>Sheet Title</SheetTitle>
              <SheetDescription version={version} variant={variant} effects={effects ?? 'off'}>
                Sheet description and content goes here.
              </SheetDescription>
            </SheetHeader>
            <div className="py-4">
              <p className="text-sm">Sheet content area.</p>
            </div>
          </SheetContent>
        </SheetBase>
      )}
    />
  );
}

export default SheetShowcase;
