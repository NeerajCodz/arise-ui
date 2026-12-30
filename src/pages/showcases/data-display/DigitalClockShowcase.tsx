/**
 * DigitalClock Showcase
 */

import DigitalClock from '@/ui/handlers/digital-clock';
import { CLOCK_SOURCE_VERSIONS } from '@/ui/handlers/clock-version';
import { ShowcaseTemplate } from '../_components';

const DIGITAL_CLOCK_TYPES = ['default'];

// Map generic Variant to DigitalClockVariant
const DIGITAL_CLOCK_VARIANT_MAP: Record<string, 'primary' | 'neutral' | 'destructive' | 'success' | 'warning' | 'info'> = {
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

export function DigitalClockShowcase() {
  return (
    <ShowcaseTemplate
      componentName="DigitalClock"
      availableTypes={DIGITAL_CLOCK_TYPES}
      defaultType="default"
      typeNotice="24-hour is not a separate format control in this gallery."
      columns={4}
      versions={[...CLOCK_SOURCE_VERSIONS]}
      renderComponent={({ version, variant, effects }) => (
        <DigitalClock
          version={version}
          variant={DIGITAL_CLOCK_VARIANT_MAP[variant] || 'neutral'}
          effects={effects}
        />
      )}
    />
  );
}

export default DigitalClockShowcase;
