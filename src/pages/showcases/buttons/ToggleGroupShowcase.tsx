/**
 * Toggle Group Showcase
 * Displays all toggle-group versions with interactive controls
 */

import { ToggleGroup, ToggleGroupItem } from '@/ui/handlers/toggle-group';
import { Bold, Italic, Underline } from 'lucide-react';
import { ShowcaseTemplate } from '../_components';

// Toggle Group types
const TOGGLE_GROUP_TYPES = ['default', 'outline', 'solid'];

export function ToggleGroupShowcase() {
  return (
    <ShowcaseTemplate
      componentName="Toggle Group"
      availableTypes={TOGGLE_GROUP_TYPES}
      defaultType="outline"
      columns={3}
      renderComponent={({ version, type, variant, effects }) => (
        <ToggleGroup
          version={version}
          uiType={type}
          variant={variant}
          effects={effects}
          aria-label="Text formatting"
          type="multiple"
          defaultValue={["bold"]}
        >
          <ToggleGroupItem value="bold" aria-label="Bold">
            <Bold aria-hidden="true" className="h-4 w-4" />
          </ToggleGroupItem>
          <ToggleGroupItem value="italic" aria-label="Italic">
            <Italic aria-hidden="true" className="h-4 w-4" />
          </ToggleGroupItem>
          <ToggleGroupItem value="underline" aria-label="Underline">
            <Underline aria-hidden="true" className="h-4 w-4" />
          </ToggleGroupItem>
        </ToggleGroup>
      )}
    />
  );
}

export default ToggleGroupShowcase;
