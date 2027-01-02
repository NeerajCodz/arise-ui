/**
 * Checkbox Showcase
 */

import { useState, type ComponentProps } from 'react';
import { Checkbox } from '@/ui/handlers/checkbox';
import { ShowcaseTemplate } from '../_components';

const CHECKBOX_TYPES = ['default'];
const dataPanelRef = (node: HTMLButtonElement | null) => {
  if (node) node.dataset.dataPanelCheckboxRef = node.tagName;
};

function DataPanelCheckboxPreview({ variant, effects }: Pick<ComponentProps<typeof Checkbox>, 'variant' | 'effects'>) {
  const [checked, setChecked] = useState<boolean | 'indeterminate'>(false);
  return (
    <form data-data-panel-checkbox-demo="" aria-label="Data Panel checkbox telemetry" className="w-full min-w-0 space-y-2">
      <button type="button" data-data-panel-set-mixed="" className="arise-docs-showcase-field px-2 py-1 text-xs" onClick={() => setChecked('indeterminate')}>Set mixed</button>
      <div className="flex flex-wrap items-center gap-2">
        <Checkbox version="data-panel" variant={variant} effects={effects} id="checkbox-data-panel" ref={dataPanelRef}
          checked={checked} onCheckedChange={setChecked} name="data-panel-signal" value="ready" required />
        <label htmlFor="checkbox-data-panel" className="text-sm">Check me</label>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Checkbox version="data-panel" variant={variant} effects={effects} id="checkbox-data-panel-locked" name="data-panel-locked" value="locked" disabled />
        <label htmlFor="checkbox-data-panel-locked" className="text-xs">Locked</label>
      </div>
      <button type="reset" data-data-panel-reset="" className="arise-docs-showcase-field px-2 py-1 text-xs">Reset</button>
    </form>
  );
}

const ghostRef = (node: HTMLButtonElement | null) => {
  if (node) node.dataset.ghostCheckboxRef = node.tagName;
};

function GhostCheckboxPreview({ variant, effects }: Pick<ComponentProps<typeof Checkbox>, 'variant' | 'effects'>) {
  const [checked, setChecked] = useState<boolean | 'indeterminate'>(false);
  const [nativeType, setNativeType] = useState(false);
  return (
    <form data-ghost-checkbox-demo="" aria-label="Ghost checkbox selection" className="w-full min-w-0 space-y-2">
      <button type="button" data-ghost-set-mixed="" className="arise-docs-showcase-field px-2 py-1 text-xs" onClick={() => setChecked('indeterminate')}>Set mixed</button>
      <div className="flex flex-wrap items-center gap-2">
        <Checkbox version="ghost" variant={variant} effects={effects} id="checkbox-ghost" ref={ghostRef}
          checked={checked} onCheckedChange={setChecked} name="ghost-selection" value="ready" required
          {...(nativeType ? { type: 'button' as const } : {})} />
        <label htmlFor="checkbox-ghost" className="text-sm">Check me</label>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Checkbox version="ghost" variant={variant} effects={effects} id="checkbox-ghost-locked" name="ghost-locked" value="locked" disabled />
        <label htmlFor="checkbox-ghost-locked" className="text-xs">Locked</label>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <button type="reset" data-ghost-reset="" className="arise-docs-showcase-field px-2 py-1 text-xs">Reset</button>
        <button type="button" data-ghost-native-type="" aria-pressed={nativeType} className="arise-docs-showcase-field px-2 py-1 text-xs" onClick={() => setNativeType(value => !value)}>{nativeType ? 'Type: button' : 'Type: auto'}</button>
      </div>
    </form>
  );
}

const paddingCheckboxRef = (node: HTMLButtonElement | null) => {
  if (node) node.dataset.paddingCheckboxRef = node.tagName;
};

function PaddingCheckboxPreview({ variant, effects }: Pick<ComponentProps<typeof Checkbox>, 'variant' | 'effects'>) {
  const [checked, setChecked] = useState<boolean | 'indeterminate'>(false);
  return (
    <form id="padding-checkbox-form" data-padding-checkbox-demo="" aria-label="Padding choice" className="w-full min-w-0 space-y-2">
      <button id="padding-set-mixed" type="button" data-padding-set-mixed="" className="arise-docs-showcase-field px-2 py-1 text-xs" onClick={() => setChecked('indeterminate')}>Set mixed</button>
      <div className="flex flex-wrap items-center gap-2">
        <Checkbox version="padding" variant={variant} effects={effects} id="checkbox-padding" ref={paddingCheckboxRef}
          checked={checked} onCheckedChange={setChecked} name="padding-signal" value="ready" required />
        <label htmlFor="checkbox-padding" className="text-sm">Check me</label>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Checkbox version="padding" variant={variant} effects={effects} id="checkbox-padding-locked" name="padding-locked" value="locked" disabled />
        <label htmlFor="checkbox-padding-locked" className="text-xs">Locked</label>
      </div>
      <button type="reset" data-padding-reset="" className="arise-docs-showcase-field px-2 py-1 text-xs">Reset</button>
    </form>
  );
}

export function CheckboxShowcase() {
  return (
    <ShowcaseTemplate
      componentName="Checkbox"
      availableTypes={CHECKBOX_TYPES}
      defaultType="default"
      typeNotice="The shared checkbox preview does not expose the outline choice."
      columns={5}
      renderComponent={({ version, variant, effects }) => version === 'data-panel' ? (
        <DataPanelCheckboxPreview variant={variant} effects={effects} />
      ) : version === 'ghost' ? (
        <GhostCheckboxPreview variant={variant} effects={effects} />
      ) : version === 'padding' ? (
        <PaddingCheckboxPreview variant={variant} effects={effects} />
      ) : version === 'holo-frame' ? (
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
