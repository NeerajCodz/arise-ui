/**
 * Toggle Group Showcase
 * Displays all toggle-group versions with interactive controls
 */

import { ToggleGroup, ToggleGroupItem } from '@/ui/handlers/toggle-group';
import { Bold, Italic, Underline } from 'lucide-react';
import { lazy, Suspense } from 'react';
import { ShowcaseTemplate } from '../_components';
import '@apps/ui/vercel-field-controls/field-controls.css';

const FieldControlsLab = lazy(() => import('@apps/ui/vercel-field-controls/FieldControlsShowcase'));

// Ref witness uses the existing native host; no change to its content or paint.
function markTechToggle(node: HTMLButtonElement | null) {
  if (node) node.dataset.techToggleRef = node.tagName;
}

// Toggle Group types
const TOGGLE_GROUP_TYPES = ['default', 'outline'];

export function ToggleGroupShowcase() {
  return (
    <div className="arise-field-lab-page">
      <div className="arise-field-lab-jump">
        <a href="#field-controls-lab">Jump to Vercel UI SDK Field Controls</a>
      </div>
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
            <ToggleGroupItem ref={version === 'tech-panel' ? markTechToggle : undefined} value="bold" aria-label="Bold">
              <Bold aria-hidden="true" className="h-4 w-4" />
            </ToggleGroupItem>
            <ToggleGroupItem ref={version === 'tech-panel' ? markTechToggle : undefined} value="italic" aria-label="Italic">
              <Italic aria-hidden="true" className="h-4 w-4" />
            </ToggleGroupItem>
            <ToggleGroupItem ref={version === 'tech-panel' ? markTechToggle : undefined} value="underline" aria-label="Underline">
              <Underline aria-hidden="true" className="h-4 w-4" />
            </ToggleGroupItem>
          </ToggleGroup>
        )}
      />
      <div id="field-controls-lab" className="arise-field-lab-anchor" tabIndex={-1}>
        <Suspense fallback={<p role="status" className="arise-field-lab-loading">Loading Field Controls Lab</p>}>
          <FieldControlsLab />
        </Suspense>
      </div>
    </div>
  );
}

export default ToggleGroupShowcase;
