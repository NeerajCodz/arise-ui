/**
 * Slider Showcase
 */

import { Slider } from '@/ui/handlers/slider';
import { ShowcaseTemplate } from '../_components';
import { ResonanceRangeLab } from './ResonanceRangeLab';

const SLIDER_TYPES = ['default', 'vertical'];

export function SliderShowcase() {
  return (
    <>
      <ShowcaseTemplate
        componentName="Slider"
        availableTypes={SLIDER_TYPES}
        defaultType="default"
        renderComponent={({ version, type, variant, effects }) => (
          <Slider
            version={version}
            variant={variant}
            effects={effects}
            defaultValue={[50]}
            max={100}
            step={1}
            orientation={type === 'vertical' ? 'vertical' : 'horizontal'}
            className={type === 'vertical' ? 'h-32' : 'w-full'}
          />
        )}
      />
      <ResonanceRangeLab />
    </>
  );
}

export default SliderShowcase;
