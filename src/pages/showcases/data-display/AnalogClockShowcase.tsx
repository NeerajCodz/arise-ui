/**
 * AnalogClock Showcase
 */

import AnalogClock from '@/ui/handlers/analog-clock';
import { CLOCK_SOURCE_VERSIONS } from '@/ui/handlers/clock-version';
import { ShowcaseTemplate } from '../_components';

const ANALOG_CLOCK_TYPES = ['default'];

// Map generic Variant to AnalogClockVariant
const ANALOG_CLOCK_VARIANT_MAP: Record<string, 'primary' | 'neutral' | 'destructive' | 'success' | 'warning' | 'info'> = {
  'primary': 'primary',
  'secondary': 'neutral',
  'destructive': 'destructive',
  'outline': 'neutral',
  'ghost': 'neutral',
  'success': 'success',
  'warning': 'warning',
  'info': 'info',
  'default': 'neutral',
};

export function AnalogClockShowcase() {
  return (
    <ShowcaseTemplate
      componentName="AnalogClock"
      availableTypes={ANALOG_CLOCK_TYPES}
      defaultType="default"
      typeNotice="Minimal clock type is not exposed by the shared clock preview."
      columns={4}
      versions={[...CLOCK_SOURCE_VERSIONS]}
      renderComponent={({ version, variant, effects }) => (
        <AnalogClock
          version={version}
          variant={ANALOG_CLOCK_VARIANT_MAP[variant] || 'neutral'}
          effects={effects}
          size="md"
        />
      )}
    />
  );
}

export default AnalogClockShowcase;
