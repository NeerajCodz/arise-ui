import assert from 'node:assert/strict';
import test from 'node:test';
import './switch-motion-ssr.test.tsx';
import './tech-panel-toggle-ssr.test.tsx';
import type { ReactElement } from 'react';
import { renderToPipeableStream, renderToStaticMarkup } from 'react-dom/server';
import { Toggle } from '../../../src/ui/handlers/toggle';
import { ToggleGroup, ToggleGroupItem } from '../../../src/ui/handlers/toggle-group';
import { Toggle as LargeToggle } from '../../../src/ui/components/large/toggle';
import { ToggleGroup as LargeGroup, ToggleGroupItem as LargeItem } from '../../../src/ui/components/large/toggle-group';
import { renderPipeableToString } from '../../../src/ui/core/__tests__/render-pipeable.ts';

function buttonTag(markup: string, name: string) {
  const buttons: string[] = markup.match(/<button\b[^>]*>/g) ?? [];
  const matches = buttons.filter(tag => tag.includes(`data-case="${name}"`));
  assert.equal(matches.length, 1, name);
  return matches[0];
}

function renderLazy(element: ReactElement) {
  return renderPipeableToString(element, renderToPipeableStream, 15_000, 'Toggle handler SSR timed out');
}

test('direct legacy outline and actual lazy gallery handler have the same existing outline structure', { timeout: 30000 }, async () => {
  const direct = renderToStaticMarkup(<div>
    <LargeToggle variant="outline" data-case="direct">Legacy</LargeToggle>
    <LargeGroup type="multiple" variant="outline">
      <LargeItem value="a" data-case="direct-group">Legacy group</LargeItem>
    </LargeGroup>
  </div>);
  const markup = await renderLazy(<div>
    <Toggle version="large" variant="outline" data-case="legacy">Legacy</Toggle>
    <Toggle version="large" variant="outline" uiType="default" data-case="explicit-default">Default</Toggle>
    <Toggle version="large" variant="success" uiType="outline" data-case="explicit-outline">Outline</Toggle>
    <ToggleGroup version="large" type="multiple" variant="outline">
      <ToggleGroupItem value="a" data-case="legacy-group">Legacy group</ToggleGroupItem>
    </ToggleGroup>
    <ToggleGroup version="large" type="multiple" variant="outline" uiType="default">
      <ToggleGroupItem value="a" data-case="explicit-group-default">Default group</ToggleGroupItem>
    </ToggleGroup>
  </div>);
  const border = /border-\[var\(--lg-border\)\]/;
  for (const name of ['direct', 'direct-group']) assert.match(buttonTag(direct, name), border);
  for (const name of ['legacy', 'explicit-outline', 'legacy-group']) assert.match(buttonTag(markup, name), border);
  for (const name of ['explicit-default', 'explicit-group-default']) assert.doesNotMatch(buttonTag(markup, name), border);
});
