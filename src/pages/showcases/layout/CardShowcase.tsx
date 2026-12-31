/**
 * Card Showcase
 */

import Card, { CardHeader, CardTitle, CardDescription, CardContent } from '@/ui/handlers/card';
import { ShowcaseTemplate } from '../_components';

const CARD_TYPES = ['default', 'outline', 'solid'];

export function CardShowcase() {
  return (
    <ShowcaseTemplate
      componentName="Card"
      availableTypes={CARD_TYPES}
      defaultType="outline"
      columns={3}
      renderComponent={({ version, type, variant, effects }) => version === 'tech-panel' ? (
        <Card
          version="tech-panel"
          type={type === 'outline' || type === 'solid' ? type : 'default'}
          variant={variant}
          effects={effects}
          showLights={type === 'solid'}
          className="w-full max-w-64 min-w-0"
        >
          <div className="p-6">
            <h3 className="text-lg font-bold mb-2">Card Title</h3>
            <p className="text-sm text-muted-foreground mb-4">Card description goes here</p>
            <p className="text-sm">Card content area</p>
          </div>
        </Card>
      ) : (
        <Card
          version={version}
          type={type === 'outline' || type === 'solid' ? type : 'default'}
          variant={variant}
          effects={effects}
          className="w-full max-w-64 min-w-0"
        >
          {version === 'data-panel' ? <>
            <CardHeader>
              <CardTitle>Card Title</CardTitle>
              <CardDescription>Card description goes here</CardDescription>
            </CardHeader>
            <CardContent>Card content area</CardContent>
          </> : <div className="p-6">
            <h3 className="text-lg font-bold mb-2">Card Title</h3>
            <p className="text-sm text-muted-foreground mb-4">Card description goes here</p>
            {version === 'ghost' && type === 'default' ? (
              <details className="text-sm">
                <summary data-ghost-card-focus-control className="cursor-pointer underline">Keyboard focus preview</summary>
                <p className="mt-1">The Ghost surface appears around the focused control.</p>
              </details>
            ) : <p className="text-sm">Card content area</p>}
          </div>}
        </Card>
      )}
    />
  );
}

export default CardShowcase;
