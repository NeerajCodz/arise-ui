/**
 * Progress Showcase
 */

import { Progress } from '@/ui/handlers/progress';
import { ShowcaseTemplate } from '../_components';
import { MeterResourceLab } from './MeterResourceLab';

const PROGRESS_TYPES = ['default'];

export function ProgressShowcase() {
  return (
    <>
      <ShowcaseTemplate
        componentName="Progress"
        availableTypes={PROGRESS_TYPES}
        defaultType="default"
        columns={3}
        renderComponent={({ version, variant, effects }) => (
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
