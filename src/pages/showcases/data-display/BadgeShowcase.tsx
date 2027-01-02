/**
 * Badge Showcase
 */

import { Badge } from '@/ui/handlers/badge';
import { ShowcaseTemplate } from '../_components';
import { resolveBadgePreview } from './badge-preview';

const BADGE_TYPES = ['default', 'solid', 'outline', 'soft'];
const markTacticalBadge = (node: HTMLDivElement | null) => { if (node) node.dataset.tacticalBadgeRef = node.tagName; };
const markEnergyBadge = (node: HTMLDivElement | null) => { if (node) node.dataset.energyBadgeRef = node.tagName; };
const markCompactBadge = (node: HTMLDivElement | null) => { if (node) node.dataset.compactBadgeRef = node.tagName; };

export function BadgeShowcase() {
  return (
    <ShowcaseTemplate
      componentName="Badge"
      availableTypes={BADGE_TYPES}
      defaultType="solid"
      columns={5}
      renderComponent={({ version, type, variant, effects }) => {
        const preview = resolveBadgePreview(version, type, variant);
        return (
          <div className="flex flex-col items-center gap-2 min-w-0">
            <Badge {...(version === 'tactical-hud' ? { ref: markTacticalBadge } : version === 'energy-shield' ? { ref: markEnergyBadge } : {})}
              {...(version === 'compact' ? { ref: markCompactBadge } : {})}
              version={version} type={preview.type} variant={preview.variant} effects={effects}>
              {version === 'holo-frame' ? <span data-holo-badge-visible-label="">New</span> : 'New'}
            </Badge>
            {preview.notice && <p className="text-xs text-center">{preview.notice}</p>}
          </div>
        );
      }}
    />
  );
}

export default BadgeShowcase;
