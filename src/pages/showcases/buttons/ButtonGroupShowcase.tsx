/**
 * Button Group Showcase
 */

import { Button } from '@/ui/handlers/button';
import { ButtonGroup } from '@/ui/handlers/button-group';
import { ShowcaseTemplate } from '../_components';

const BUTTON_GROUP_TYPES = ['default'];

export function ButtonGroupShowcase() {
  return (
    <ShowcaseTemplate
      componentName="Button Group"
      availableTypes={BUTTON_GROUP_TYPES}
      defaultType="default"
      columns={3}
      renderComponent={({ version, variant, effects }) => (
        <ButtonGroup version={version} variant={variant} effects={effects} aria-label="Related actions">
          <Button version={version} variant={variant} effects={effects}>First</Button>
          <Button version={version} variant={variant} effects={effects}>Second</Button>
          <Button version={version} variant={variant} effects={effects}>Third</Button>
        </ButtonGroup>
      )}
    />
  );
}

export default ButtonGroupShowcase;
