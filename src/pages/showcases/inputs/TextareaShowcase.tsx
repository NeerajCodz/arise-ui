/**
 * Textarea Showcase
 */

import { Textarea } from '@/ui/handlers/textarea';
import { ShowcaseTemplate } from '../_components';

const TEXTAREA_TYPES = ['default', 'filled', 'outline'];

export function TextareaShowcase() {
  return (
    <ShowcaseTemplate
      componentName="Textarea"
      availableTypes={TEXTAREA_TYPES}
      defaultType="outline"
      typeNotice="Filled and outline apply to Angular Corner; other families keep their default style."
      renderComponent={({ version, type, variant, effects }) => (
        <Textarea
          version={version}
          variant={variant}
          effects={effects}
          uiType={version === 'angular-corner' ? (type === 'filled' ? 'solid' : type === 'outline' ? 'outline' : 'default') : undefined}
          aria-label={`${version} multi-line text input`}
          placeholder="Enter multi-line text..."
          rows={3}
        />
      )}
    />
  );
}

export default TextareaShowcase;
