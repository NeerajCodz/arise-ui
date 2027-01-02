/**
 * RadioGroup Showcase
 */

import type { ComponentProps } from 'react';
import { RadioGroup, RadioGroupItem } from '@/ui/handlers/radio-group';
import { ShowcaseTemplate } from '../_components';

const RADIO_TYPES = ['default', 'outline'];
const OUTLINE_FAMILIES = new Set(['border','circuit-board']);

const quantumNativeRef = (node: HTMLButtonElement | null) => {
  if (node) node.dataset.quantumRadioRef = node.tagName;
};

function QuantumRadioPreview({ variant, effects }: Pick<ComponentProps<typeof RadioGroup>, 'variant' | 'effects'>) {
  return (
    <form data-quantum-radio-form="">
      <RadioGroup version="quantum-gate" variant={variant} effects={effects} orientation="vertical"
        aria-label="quantum-gate preview choices" name="aperture" required defaultValue="option1">
        <div className="flex items-center space-x-2">
          <RadioGroupItem value="option1" id="r1-quantum-gate" ref={quantumNativeRef} />
          <label htmlFor="r1-quantum-gate" className="text-sm">Option 1</label>
        </div>
        <div className="flex items-center space-x-2">
          <RadioGroupItem value="locked" id="locked-quantum-gate" ref={quantumNativeRef} disabled />
          <label htmlFor="locked-quantum-gate" className="text-sm">Locked channel</label>
        </div>
        <div className="flex items-center space-x-2">
          <RadioGroupItem value="option2" id="r2-quantum-gate" ref={quantumNativeRef} />
          <label htmlFor="r2-quantum-gate" className="text-sm">Option 2</label>
        </div>
      </RadioGroup>
    </form>
  );
}

const raisedNativeRef = (node: HTMLButtonElement | null) => {
  if (node) node.dataset.raisedRadioRef = node.tagName;
};

function RaisedRadioPreview({ variant, effects }: Pick<ComponentProps<typeof RadioGroup>, 'variant' | 'effects'>) {
  return (
    <form data-raised-radio-form="">
      <RadioGroup version="raised" variant={variant} effects={effects} orientation="vertical"
        aria-label="raised preview choices" name="raised-choice" required defaultValue="option1">
        <div className="flex items-center space-x-2">
          <RadioGroupItem value="option1" id="r1-raised" ref={raisedNativeRef} />
          <label htmlFor="r1-raised" className="text-sm">Option 1</label>
        </div>
        <div className="flex items-center space-x-2">
          <RadioGroupItem value="locked" id="locked-raised" ref={raisedNativeRef} disabled />
          <label htmlFor="locked-raised" className="text-sm">Locked channel</label>
        </div>
        <div className="flex items-center space-x-2">
          <RadioGroupItem value="option2" id="r2-raised" ref={raisedNativeRef} />
          <label htmlFor="r2-raised" className="text-sm">Option 2</label>
        </div>
      </RadioGroup>
    </form>
  );
}

const energyNativeRef = (node: HTMLButtonElement | null) => {
  if (node) node.dataset.energyRadioRef = node.tagName;
};

function EnergyRadioPreview({ variant, effects }: Pick<ComponentProps<typeof RadioGroup>, 'variant' | 'effects'>) {
  return (
    <form data-energy-radio-form="">
      <RadioGroup version="energy-shield" variant={variant} effects={effects} orientation="vertical"
        aria-label="energy-shield preview choices" name="energy-choice" required defaultValue="option1">
        <div className="flex items-center space-x-2">
          <RadioGroupItem value="option1" id="r1-energy-shield" ref={energyNativeRef} />
          <label htmlFor="r1-energy-shield" className="text-sm">Option 1</label>
        </div>
        <div className="flex items-center space-x-2">
          <RadioGroupItem value="locked" id="locked-energy-shield" ref={energyNativeRef} disabled />
          <label htmlFor="locked-energy-shield" className="text-sm">Locked channel</label>
        </div>
        <div className="flex items-center space-x-2">
          <RadioGroupItem value="option2" id="r2-energy-shield" ref={energyNativeRef} />
          <label htmlFor="r2-energy-shield" className="text-sm">Option 2</label>
        </div>
      </RadioGroup>
    </form>
  );
}

export function RadioGroupShowcase() {
  return (
    <ShowcaseTemplate
      componentName="RadioGroup"
      availableTypes={RADIO_TYPES}
      defaultType="default"
      typeNotice="Outline is available in Border and Circuit Board; other families keep their default style."
      renderComponent={({ version, type, variant, effects }) => version === 'quantum-gate'
        ? <QuantumRadioPreview variant={variant} effects={effects} />
        : version === 'raised' ? <RaisedRadioPreview variant={variant} effects={effects} />
        : version === 'energy-shield' ? <EnergyRadioPreview variant={variant} effects={effects} /> : (
          <RadioGroup version={version} variant={variant} effects={effects} defaultValue="option1" aria-label={`${version} preview choices`}>
            <div className="flex items-center space-x-2">
              <RadioGroupItem uiType={type === 'outline' && OUTLINE_FAMILIES.has(version) ? 'outline' : 'default'} value="option1" id={`r1-${version}`} />
              <label htmlFor={`r1-${version}`} className="text-sm">Option 1</label>
            </div>
            <div className="flex items-center space-x-2">
              <RadioGroupItem uiType={type === 'outline' && OUTLINE_FAMILIES.has(version) ? 'outline' : 'default'} value="option2" id={`r2-${version}`} />
              <label htmlFor={`r2-${version}`} className="text-sm">Option 2</label>
            </div>
          </RadioGroup>
        )}
    />
  );
}

export default RadioGroupShowcase;
