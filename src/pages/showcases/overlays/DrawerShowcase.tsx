/**
 * Drawer Showcase
 */

import { Button } from '@/ui/handlers/button';
import { Drawer, DrawerContent, DrawerDescription, DrawerHeader, DrawerTitle, DrawerTrigger } from '@/ui/handlers/drawer';
import { ShowcaseTemplate } from '../_components';

const DRAWER_TYPES = ['default'];

export function DrawerShowcase() {
  return (
    <ShowcaseTemplate
      componentName="Drawer"
      availableTypes={DRAWER_TYPES}
      defaultType="default"
      typeNotice="The default drawer preview opens from the bottom."
      columns={4}
      renderComponent={({ version, variant, effects }) => (
        <Drawer version={version} variant={variant} effects={effects ?? 'off'}>
          <DrawerTrigger asChild>
            <Button version={version} variant={variant} effects={effects ?? 'off'} uiType="outline" size="sm">
              Open Drawer
            </Button>
          </DrawerTrigger>
          <DrawerContent>
            <DrawerHeader>
              <DrawerTitle>Drawer Title</DrawerTitle>
              <DrawerDescription>
                Drawer description and content.
              </DrawerDescription>
            </DrawerHeader>
            <div className="p-4">
              <p className="text-sm">Drawer content area.</p>
            </div>
          </DrawerContent>
        </Drawer>
      )}
    />
  );
}

export default DrawerShowcase;
