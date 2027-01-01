/**
 * Switch Showcase
 */

import { Switch } from '@/ui/handlers/switch';
import { ShowcaseTemplate } from '../_components';

const SWITCH_TYPES = ['default', 'outline'];
const OUTLINE_FAMILIES = new Set(['border','circuit-board']);

export function SwitchShowcase() {
  return (
    <ShowcaseTemplate
      componentName="Switch"
      availableTypes={SWITCH_TYPES}
      defaultType="default"
      typeNotice="Outline is available in Border and Circuit Board; other families keep their default style."
      columns={5}
      renderComponent={({ version, type, variant, effects }) => {
        const isCircuit = version === 'circuit-board';
        const isNeon = version === 'neon';
        const Frame = isCircuit || isNeon ? 'form' : 'div';
        return <Frame className="flex items-center gap-2">
          <Switch
            uiType={type === 'outline' && OUTLINE_FAMILIES.has(version) ? 'outline' : 'default'}
            version={version}
            variant={variant}
            effects={effects}
            id={`switch-${version}`}
            {...(isCircuit ? { name: 'circuit-signal', value: 'enabled' } : isNeon ? { name: 'neon-signal', value: 'enabled' } : {})}
            {...(isNeon ? { ref: (node: HTMLButtonElement | null) => { if (node) node.dataset.neonRef = node.tagName; } } : {})}
          />
          <label htmlFor={`switch-${version}`} className="text-sm">Toggle</label>
        </Frame>;
      }}
    />
  );
}

export default SwitchShowcase;
