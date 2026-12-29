/**
 * Spinner Showcase
 */

import Spinner from '@/ui/handlers/spinner';
import type { SpinnerVariant } from '@/ui/types/components/feedback';
import { VERSIONS } from '@/ui/types/common';
import { ShowcaseTemplate } from '../_components';

const SPINNER_TYPES = ['default', 'outline'];

// Map generic Variant to SpinnerVariant
const SPINNER_VARIANT_MAP: Record<string, SpinnerVariant> = {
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

export function SpinnerShowcase() {
  return (
    <ShowcaseTemplate
      componentName="Spinner"
      availableTypes={SPINNER_TYPES}
      defaultType="default"
      columns={5}
      versions={[...VERSIONS]}
      renderComponent={({ version, variant, effects }) => (
        <Spinner
          version={version}
          variant={SPINNER_VARIANT_MAP[variant] || 'neutral'}
          effects={effects}
        />
      )}
    />
  );
}

export default SpinnerShowcase;
