/**
 * Slider Showcase
 */

import { useState, type ComponentProps, type CSSProperties } from 'react';
import { Slider } from '@/ui/handlers/slider';
import { createVariantCssVariables } from '@/ui/core/variant-style-provider';
import { ShowcaseTemplate } from '../_components';
import { ResonanceRangeLab } from './ResonanceRangeLab';

const SLIDER_TYPES = ['default', 'vertical'];

function TacticalSliderPreview({ variant, effects, orientation }: Pick<ComponentProps<typeof Slider>, 'variant' | 'effects' | 'orientation'>) {
  const [values, setValues] = useState<number[]>([50]);
  const [direction, setDirection] = useState<'ltr' | 'rtl'>('ltr');
  const [inverse, setInverse] = useState(false);
  const selected = inverse ? 'inverse' : variant || 'default';
  const ranged = values.length === 2;
  return <div data-tactical-slider-demo="" data-tactical-slider-variant={selected} className="w-full min-w-0 space-y-2"
    style={inverse ? createVariantCssVariables('inverse', 'tactical-hud') as CSSProperties : undefined}>
    <form data-tactical-slider-form="" aria-label="Tactical HUD native range" className="w-full min-w-0 space-y-2">
      <div className={orientation === 'vertical' ? 'w-full flex justify-center' : 'w-full flex min-h-7 items-center justify-center'}>
        <Slider version="tactical-hud" variant={selected} effects={effects} id="slider-tactical-hud"
          ref={(node: HTMLSpanElement | null) => { if (node) node.dataset.tacticalSliderRef = node.tagName; }}
          value={values} onValueChange={setValues} name="hud-range" min={0} max={100} step={ranged ? 5 : 1}
          orientation={orientation} dir={direction} aria-label="Tactical HUD range" className={orientation === 'vertical' ? 'h-32' : 'w-full'} />
      </div>
      <div className="flex flex-wrap items-center gap-1 text-xs">
        <button type="button" data-tactical-range-mode="" aria-pressed={ranged} className="arise-docs-showcase-field px-2 py-1"
          onClick={() => setValues(ranged ? [50] : [25, 75])}>Range</button>
        <label className="flex items-center gap-1">
          <span className="sr-only">Tactical direction</span>
          <select aria-label="Tactical direction" value={direction} onChange={event => setDirection(event.target.value === 'rtl' ? 'rtl' : 'ltr')}
            className="arise-docs-showcase-field min-w-0 px-2 py-1">
            <option value="ltr">LTR</option><option value="rtl">RTL</option>
          </select>
        </label>
        <label className="flex items-center gap-1">
          <span className="sr-only">Tactical palette</span>
          <select aria-label="Tactical palette" value={inverse ? 'inverse' : 'gallery'} onChange={event => setInverse(event.target.value === 'inverse')}
            className="arise-docs-showcase-field min-w-0 px-2 py-1">
            <option value="gallery">Gallery</option><option value="inverse">Inverse</option>
          </select>
        </label>
      </div>
    </form>
  </div>;
}

export function SliderShowcase() {
  return (
    <>
      <ShowcaseTemplate
        componentName="Slider"
        availableTypes={SLIDER_TYPES}
        defaultType="default"
        renderComponent={({ version, type, variant, effects }) => version === 'tactical-hud' ? (
          <TacticalSliderPreview variant={variant} effects={effects} orientation={type === 'vertical' ? 'vertical' : 'horizontal'} />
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
