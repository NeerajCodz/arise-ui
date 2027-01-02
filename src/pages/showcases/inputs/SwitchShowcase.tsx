/**
 * Switch Showcase
 */

import { useState, type CSSProperties, type ComponentProps } from 'react';
import { Switch } from '@/ui/handlers/switch';
import { createVariantCssVariables } from '@/ui/core/variant-style-provider';
import { ShowcaseTemplate } from '../_components';

const SWITCH_TYPES = ['default', 'outline'];
const OUTLINE_FAMILIES = new Set(['border','circuit-board']);

function markMatrixSwitch(node: HTMLButtonElement | null) {
  if (node) node.dataset.matrixSwitchRef = node.tagName;
}

function markGhostSwitch(node: HTMLButtonElement | null) {
  if (node) node.dataset.ghostSwitchRef = node.tagName;
}

function GhostSwitchPreview({ variant, effects }: Pick<ComponentProps<typeof Switch>, 'variant' | 'effects'>) {
  const [inverse, setInverse] = useState(false);
  const selected = inverse ? 'inverse' : variant || 'default';
  // The shared gallery offers common variants only. Expose the real inverse
  // provider roles locally without changing any other family's variant or
  // leasing document-global variables from a nested provider.
  return <div data-ghost-switch-demo="" data-ghost-switch-variant={selected}
    data-ghost-switch-native-type={inverse ? 'button' : 'omitted'} className="w-full min-w-0 space-y-2"
    style={inverse ? createVariantCssVariables('inverse', 'ghost') as CSSProperties : undefined}>
    <form className="flex items-center gap-2">
      <Switch version="ghost" variant={selected} effects={effects} id="switch-ghost"
        name="ghost-signal" value="enabled" ref={markGhostSwitch} {...(inverse ? { type: 'button' as const } : {})} />
      <label htmlFor="switch-ghost" className="text-sm">Toggle</label>
    </form>
    <label className="flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-xs">
      Palette
      <select aria-label="Ghost switch palette" value={inverse ? 'inverse' : 'gallery'} onChange={event => setInverse(event.target.value === 'inverse')}
        className="arise-docs-showcase-field min-w-0 px-2 py-1 text-xs">
        <option value="gallery">Gallery</option>
        <option value="inverse">Inverse</option>
      </select>
    </label>
  </div>;
}

export function SwitchShowcase() {
  return (
    <ShowcaseTemplate
      componentName="Switch"
      availableTypes={SWITCH_TYPES}
      defaultType="default"
      typeNotice="Outline is available in Border and Circuit Board; other families keep their default style."
      columns={5}
      renderComponent={({ version, type, variant, effects }) => {
        if (version === 'ghost') return <GhostSwitchPreview variant={variant} effects={effects} />;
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
