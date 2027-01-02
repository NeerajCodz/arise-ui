/**
 * Progress Showcase
 */

import { useState, type ComponentProps } from 'react';
import { Progress } from '@/ui/handlers/progress';
import { ShowcaseTemplate } from '../_components';
import { MeterResourceLab } from './MeterResourceLab';

const PROGRESS_TYPES = ['default'];
const telemetryRef = (node: HTMLDivElement | null) => {
  if (node) node.dataset.dataPanelProgressRef = node.tagName;
};

function DataPanelProgressPreview({ variant, effects }: Pick<ComponentProps<typeof Progress>, 'variant' | 'effects'>) {
  const [sample, setSample] = useState('13');
  return (
    <div data-data-panel-progress-demo="" className="w-full min-w-0 space-y-2">
      <Progress version="data-panel" variant={variant} effects={effects} ref={telemetryRef}
        aria-label="data panel objective progress" value={sample === 'unknown' ? null : Number(sample)} max={20}
        getValueLabel={(value, max) => `${value} of ${max} objectives`} className="w-full max-w-64 min-w-0" />
      <label className="flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-xs">
        Objective state
        <select aria-label="Data Panel objective state" value={sample} onChange={event => setSample(event.target.value)}
          className="arise-docs-showcase-field min-w-0 px-2 py-1 text-xs">
          <option value="0">0 of 20</option>
          <option value="13">13 of 20</option>
          <option value="20">20 of 20</option>
          <option value="unknown">Unknown</option>
        </select>
      </label>
    </div>
  );
}

const compactProgressRef = (node: HTMLDivElement | null) => {
  if (node) node.dataset.compactProgressRef = node.tagName;
};

function CompactProgressPreview({ variant, effects }: Pick<ComponentProps<typeof Progress>, 'variant' | 'effects'>) {
  const [sample, setSample] = useState('13');
  return (
    <div data-compact-progress-demo="" className="w-full min-w-0 space-y-2">
      <Progress version="compact" variant={variant} effects={effects} ref={compactProgressRef}
        aria-label="compact objective progress" value={sample === 'unknown' ? null : Number(sample)} max={20}
        getValueLabel={(value, max) => `${value} of ${max} objectives`} className="w-full max-w-64 min-w-0" />
      <label className="flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-xs">
        Objective state
        <select aria-label="Compact objective state" value={sample} onChange={event => setSample(event.target.value)}
          className="arise-docs-showcase-field min-w-0 px-2 py-1 text-xs">
          <option value="0">0 of 20</option>
          <option value="13">13 of 20</option>
          <option value="20">20 of 20</option>
          <option value="unknown">Unknown</option>
        </select>
      </label>
    </div>
  );
}

export function ProgressShowcase() {
  return (
    <>
      <ShowcaseTemplate
        componentName="Progress"
        availableTypes={PROGRESS_TYPES}
        defaultType="default"
        columns={3}
        renderComponent={({ version, variant, effects }) => version === 'data-panel' ? (
          <DataPanelProgressPreview variant={variant} effects={effects} />
        ) : version === 'compact' ? (
          <CompactProgressPreview variant={variant} effects={effects} />
        ) : (
          <Progress
            version={version}
            variant={variant}
            effects={effects}
            aria-label={`${version.replaceAll('-', ' ')} objective progress`}
            value={13}
            max={20}
            getValueLabel={(value, max) => `${value} of ${max} objectives`}
            className="w-full max-w-64 min-w-0"
          />
        )}
      />
      <MeterResourceLab />
    </>
  );
}

export default ProgressShowcase;
