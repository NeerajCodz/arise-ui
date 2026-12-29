/**
 * AspectRatio Showcase
 */

import AspectRatio from '@/ui/handlers/aspect-ratio';
import { ASPECT_RATIO_SOURCE_VERSIONS } from '@/ui/handlers/aspect-ratio-version';
import { ShowcaseTemplate } from '../_components';

const ASPECT_RATIO_TYPES = ['default'];

// Map generic Variant to AspectRatioVariant
const ASPECT_RATIO_VARIANT_MAP: Record<string, 'primary' | 'neutral' | 'destructive' | 'success' | 'warning' | 'info'> = {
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

export function AspectRatioShowcase() {
  return (
    <ShowcaseTemplate
      componentName="AspectRatio"
      availableTypes={ASPECT_RATIO_TYPES}
      defaultType="default"
      columns={4}
      versions={[...ASPECT_RATIO_SOURCE_VERSIONS]}
      renderComponent={({ version, variant, effects }) => (
        <div className="w-[200px]">
          <AspectRatio version={version} variant={ASPECT_RATIO_VARIANT_MAP[variant] || 'neutral'} effects={effects} ratio={16 / 9}>
            <div className="flex h-full items-center justify-center bg-muted rounded-md">
              <span className="text-sm">16:9</span>
            </div>
          </AspectRatio>
        </div>
      )}
    />
  );
}

export default AspectRatioShowcase;
