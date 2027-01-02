/**
 * Accordion Showcase
 */

import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/ui/handlers/accordion';
import { ShowcaseTemplate } from '../_components';
import { resolveCircuitAccordionAmbientEffectsClassName } from '../_components/showcase-ambient-effects';

const ACCORDION_TYPES = ['default', 'outline'];

// Existing native gallery fixture exposes its actual forwarded host refs.
function markCircuitAccordionRef(node: HTMLElement | null) {
  if (node) node.dataset.circuitAccordionRef = node.tagName;
}

export function AccordionShowcase() {
  return (
    <ShowcaseTemplate
      componentName="Accordion"
      ambientEffectsClassName={resolveCircuitAccordionAmbientEffectsClassName}
      availableTypes={ACCORDION_TYPES}
      defaultType="outline"
      columns={3}
      renderComponent={({ version, type, variant, effects }) => (
        <Accordion
          ref={version === 'circuit-board' ? markCircuitAccordionRef : undefined}
          version={version}
          uiType={type}
          variant={variant}
          effects={effects}
          type="single"
          collapsible
          className="w-full max-w-sm"
        >
          <AccordionItem value="item-1" ref={version === 'circuit-board' ? markCircuitAccordionRef : undefined}>
            <AccordionTrigger ref={version === 'circuit-board' ? markCircuitAccordionRef : undefined}>Section 1</AccordionTrigger>
            <AccordionContent ref={version === 'circuit-board' ? markCircuitAccordionRef : undefined}>Content for section 1</AccordionContent>
          </AccordionItem>
          <AccordionItem value="item-2">
            <AccordionTrigger>Section 2</AccordionTrigger>
            <AccordionContent>Content for section 2</AccordionContent>
          </AccordionItem>
          {(version === 'tech-panel' || version === 'circuit-board') && (
            <AccordionItem value="locked" disabled>
              <AccordionTrigger>Locked section</AccordionTrigger>
              <AccordionContent>This section is unavailable.</AccordionContent>
            </AccordionItem>
          )}
        </Accordion>
      )}
    />
  );
}

export default AccordionShowcase;
