/**
 * Checkbox Showcase
 */

import { Checkbox } from '@/ui/handlers/checkbox';
import { ShowcaseTemplate } from '../_components';

const CHECKBOX_TYPES = ['default'];

export function CheckboxShowcase() {
  return (
    <ShowcaseTemplate
      componentName="Checkbox"
      availableTypes={CHECKBOX_TYPES}
      defaultType="default"
      typeNotice="The shared checkbox preview does not expose the outline choice."
      columns={5}
      renderComponent={({ version, variant, effects }) => version === 'holo-frame' ? (
        <form id="holo-checkbox-form" className="flex flex-col items-start gap-3">
          <button id="holo-checkbox-reset" type="reset" className="border border-[var(--hf-border-main)] px-2 py-1 text-xs">Reset</button>
          <div className="flex items-center gap-2">
            <Checkbox version={version} variant={variant} effects={effects} id="checkbox-holo-frame"
              ref={node => { if (node) node.dataset.holoCheckboxRef = node.tagName; }}
              name="holo-check" value="yes" />
            <label htmlFor="checkbox-holo-frame" className="text-sm">Check me</label>
          </div>
          <div className="flex items-center gap-2">
            <Checkbox version={version} variant={variant} effects={effects} id="checkbox-holo-frame-mixed"
              ref={node => { if (node) node.dataset.holoCheckboxRef = node.tagName; }}
              name="holo-mixed" value="yes" defaultChecked="indeterminate" />
            <label htmlFor="checkbox-holo-frame-mixed" className="text-sm">Mixed</label>
          </div>
        </form>
      ) : (
        <div className="flex items-center gap-2">
          <Checkbox
            version={version}
            variant={variant}
            effects={effects}
            id={`checkbox-${version}`}
          />
          <label htmlFor={`checkbox-${version}`} className="text-sm">Check me</label>
        </div>
      )}
    />
  );
}

export default CheckboxShowcase;
