/**
 * ScrollArea Showcase
 */

import { ScrollArea } from '@/ui/handlers/scroll-area';
import { ShowcaseTemplate } from '../_components';
import { DossierSplitViewLab } from './DossierSplitViewLab';

const SCROLL_AREA_TYPES = ['default'];

export function ScrollAreaShowcase() {
  return (
    <>
    <ShowcaseTemplate
      componentName="ScrollArea"
      availableTypes={SCROLL_AREA_TYPES}
      defaultType="default"
      typeNotice="Only the vertical scroll preview is available; horizontal scrolling is not wired here."
      columns={3}
      renderComponent={({ version, variant, effects }) => (
        <ScrollArea version={version} variant={variant} effects={effects} className="h-[200px] w-full max-w-[250px] min-w-0 rounded-md border p-4">
          <div className="space-y-2">
            {Array.from({ length: 20 }).map((_, i) => (
              <div key={i} className="text-sm">
                Item {i + 1}
              </div>
            ))}
          </div>
        </ScrollArea>
      )}
    />
    <DossierSplitViewLab />
    </>
  );
}

export default ScrollAreaShowcase;
