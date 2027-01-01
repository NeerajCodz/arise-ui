/**
 * Slider Showcase
 */

import { useState, type ComponentProps } from 'react';
import { Slider } from '@/ui/handlers/slider';
import { ShowcaseTemplate } from '../_components';
import { ResonanceRangeLab } from './ResonanceRangeLab';

const SLIDER_TYPES = ['default', 'vertical'];

function PillSliderPreview({ variant, effects, vertical }: Pick<ComponentProps<typeof Slider>, 'variant' | 'effects'> & { vertical: boolean }) {
  const [value, setValue] = useState([25, 75]);
  const [rtl, setRtl] = useState(false);
  return (
    <form id="pill-slider-form" aria-label="Pill range" className="w-full min-w-0 flex flex-col items-center gap-3">
      <div className="flex flex-wrap justify-center gap-2">
        <button id="pill-slider-reset" type="button" className="arise-docs-showcase-field px-2 py-1 text-xs"
          onClick={() => setValue([25, 75])}>Reset</button>
        <button id="pill-slider-direction" type="button" aria-pressed={rtl} className="arise-docs-showcase-field px-2 py-1 text-xs"
          onClick={() => setRtl(v => !v)}>Direction: {rtl ? 'RTL' : 'LTR'}</button>
      </div>
      <Slider version="pill" variant={variant} effects={effects} id="pill-slider" name="pill-range"
        ref={node => { if (node) node.dataset.pillSliderRef = node.tagName; }}
        value={value} onValueChange={setValue} max={100} step={1} dir={rtl ? 'rtl' : 'ltr'}
        orientation={vertical ? 'vertical' : 'horizontal'} className={vertical ? 'h-32' : 'w-full'} />
      <output aria-live="off" className="text-xs tabular-nums">{value[0]} – {value[1]}</output>
    </form>
  );
}

export function SliderShowcase() {
  return (
    <>
      <ShowcaseTemplate
        componentName="Slider"
        availableTypes={SLIDER_TYPES}
        defaultType="default"
        renderComponent={({ version, type, variant, effects }) => version === 'pill' ? (
          <PillSliderPreview variant={variant} effects={effects} vertical={type === 'vertical'} />
        ) : (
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
