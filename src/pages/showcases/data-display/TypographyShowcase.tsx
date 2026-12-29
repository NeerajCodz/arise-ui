/**
 * Typography Showcase
 */

import { Typography } from '@/ui/handlers/typography';
import { getTypographySourceParts } from '@/ui/handlers/typography-parts';
import { ShowcaseTemplate } from '../_components';

const TYPOGRAPHY_TYPES = ['h1', 'h2', 'h3', 'h4', 'p', 'lead'];

export function TypographyShowcase() {
  return (
    <ShowcaseTemplate
      componentName="Typography"
      availableTypes={TYPOGRAPHY_TYPES}
      defaultType="p"
      columns={3}
      renderComponent={({ version, type, variant, effects }) => {
        // Map the selected example to its named part.
        const part =
          type === 'h1' ? 'H1' :
          type === 'h2' ? 'H2' :
          type === 'h3' ? 'H3' :
          type === 'h4' ? 'H4' :
          type === 'lead' ? 'Lead' : 'P';
        const Component = Typography[part];

        const example = (
          <Component
            version={version}
            variant={variant}
            effects={effects}
          >
            Sample Text
          </Component>
        );
        if (getTypographySourceParts(version).includes(part)) return example;

        return (
          <div>
            {example}
            <p className="mt-2 text-xs text-muted-foreground">
              No named {part} in this family’s source; using fallback.
            </p>
          </div>
        );
      }}
    />
  );
}

export default TypographyShowcase;
