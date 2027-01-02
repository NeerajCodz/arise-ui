/**
 * Switch Showcase
 */

import { useState, type ComponentProps } from 'react';
import { Switch } from '@/ui/handlers/switch';
import type { Variant } from '@/ui/types/common';
import { ShowcaseTemplate } from '../_components';

const SWITCH_TYPES = ['default', 'outline'];
const SWITCH_VARIANTS: Variant[] = ['default', 'primary', 'secondary', 'success', 'warning', 'destructive', 'info', 'neutral', 'inverse', 'accent'];
const OUTLINE_FAMILIES = new Set(['border','circuit-board']);

function markMatrixSwitch(node: HTMLButtonElement | null) {
  if (node) node.dataset.matrixSwitchRef = node.tagName;
}

function markGlassSwitch(node: HTMLButtonElement | null) {
  if (node) node.dataset.glassSwitchRef = node.tagName;
}

function GlassSwitchPreview({ variant, effects }: Pick<ComponentProps<typeof Switch>, 'variant' | 'effects'>) {
  const [checked, setChecked] = useState(false);
  const [locked, setLocked] = useState(false);
  return (
    <form data-glass-switch-form="" aria-label="Glass Morphism switch" className="w-full min-w-0 space-y-2">
      <button type="button" id="glass-switch-entry" className="arise-docs-showcase-field px-2 py-1 text-xs" onClick={() => setChecked(false)}>Turn off</button>
      <div className="flex items-center gap-2">
        <Switch version="glass-morphism" uiType="default" variant={variant} effects={effects}
          id="switch-glass-morphism" name="glass-signal" value="enabled" required disabled={locked} checked={checked} onCheckedChange={setChecked} ref={markGlassSwitch}/>
        <label htmlFor="switch-glass-morphism" className="text-sm">Toggle</label>
      </div>
      <button type="button" id="glass-switch-lock" aria-pressed={locked} className="arise-docs-showcase-field px-2 py-1 text-xs" onClick={() => setLocked(value => !value)}>{locked ? 'Unlock switch' : 'Lock switch'}</button>
    </form>
  );
}

export function SwitchShowcase() {
  return (
    <ShowcaseTemplate
      componentName="Switch"
      availableTypes={SWITCH_TYPES}
      availableVariants={SWITCH_VARIANTS}
      defaultType="default"
      typeNotice="Outline is available in Border and Circuit Board; other families keep their default style."
      columns={5}
      renderComponent={({ version, type, variant, effects }) => {
        if(version === 'glass-morphism')return <GlassSwitchPreview variant={variant} effects={effects}/>;
        const isCircuit = version === 'circuit-board';
        const isNeon = version === 'neon';
        const isMatrix = version === 'matrix-grid';
        const Frame = isCircuit || isNeon || isMatrix ? 'form' : 'div';
        return <Frame className="flex items-center gap-2">
          <Switch
            uiType={type === 'outline' && OUTLINE_FAMILIES.has(version) ? 'outline' : 'default'}
            version={version}
            variant={variant}
            effects={effects}
            id={`switch-${version}`}
            {...(isCircuit ? { name: 'circuit-signal', value: 'enabled' } : isNeon ? { name: 'neon-signal', value: 'enabled' } : isMatrix ? { name: 'matrix-signal', value: 'enabled' } : {})}
            {...(isNeon ? { ref: (node: HTMLButtonElement | null) => { if (node) node.dataset.neonRef = node.tagName; } } : isMatrix ? { ref: markMatrixSwitch } : {})}
          />
          <label htmlFor={`switch-${version}`} className="text-sm">Toggle</label>
        </Frame>;
      }}
    />
  );
}

export default SwitchShowcase;
