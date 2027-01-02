import assert from 'node:assert/strict';
import test from 'node:test';
import './circuit-board-accordion-ssr.test.tsx';
import { renderToStaticMarkup } from 'react-dom/server';
import { ButtonGroup as DefaultButtonGroup } from '../../../src/ui/components/default/button-group';
import { ButtonGroup as AngularButtonGroup } from '../../../src/ui/components/angular-corner/button-group';
import { ButtonGroup as BorderButtonGroup } from '../../../src/ui/components/border/button-group';
import { ButtonGroup as HoneyButtonGroup } from '../../../src/ui/components/honey-comb/button-group';
import { ButtonGroup as PillButtonGroup } from '../../../src/ui/components/pill/button-group';
import { ButtonGroup as GhostButtonGroup } from '../../../src/ui/components/ghost/button-group';
import { ButtonGroup as LargeButtonGroup } from '../../../src/ui/components/large/button-group';
import { ButtonGroup as RaisedButtonGroup } from '../../../src/ui/components/raised/button-group';
import { ButtonGroup as TerminalButtonGroup } from '../../../src/ui/components/terminal-window/button-group';
import { ButtonGroup as TechButtonGroup } from '../../../src/ui/components/tech-panel/button-group';
import { ToggleGroup } from '@arise-ui/ui';
import { ToggleGroup as AngularToggleGroup, ToggleGroupItem as AngularToggleItem } from '../../../src/ui/components/angular-corner/toggle-group';
import { ToggleGroup as HoneyToggleGroup, ToggleGroupItem as HoneyToggleItem } from '../../../src/ui/components/honey-comb/toggle-group';
import { ToggleGroup as TechToggleGroup, ToggleGroupItem as TechToggleItem } from '../../../src/ui/components/tech-panel/toggle-group';

// Server structure/attributes and class contract only; actual computed
// orientation, seam pixels and interactions are separate browser assertions.
test('real representative ButtonGroup SSR preserves native children and semantically oriented attached/detached roots', () => {
  for (const Group of [
    DefaultButtonGroup, AngularButtonGroup, BorderButtonGroup, HoneyButtonGroup,
    PillButtonGroup, GhostButtonGroup, LargeButtonGroup, RaisedButtonGroup,
    TerminalButtonGroup, TechButtonGroup,
  ]) {
    for (const attached of [true, false]) {
      const markup = renderToStaticMarkup(
        <Group orientation="vertical" attached={attached} aria-label="Related actions" dir="rtl">
          <button type="button">First</button>
          <button type="button">Last</button>
        </Group>
      );
      assert.match(markup, /role="group"/);
      assert.match(markup, /aria-label="Related actions"/);
      assert.match(markup, /data-orientation="vertical"/);
      assert.match(markup, /dir="rtl"/);
      assert.ok(markup.includes(`data-attached="${attached}"`));
      assert.match(markup, /flex-col/);
      assert.equal((markup.match(/<button\b/g) ?? []).length, 2);
      if (!attached) assert.match(markup, /gap-[12]/);
    }
  }
});

test('actual public Default and gallery ToggleGroup roots keep vertical Radix semantics with a visual column', () => {
  const fragments = [
    <ToggleGroup key="default" type="multiple" defaultValue={['a']} orientation="vertical" appearance="separated" aria-label="Default toggles">
      <ToggleGroup.Item value="a">A</ToggleGroup.Item>
      <ToggleGroup.Item value="b">B</ToggleGroup.Item>
    </ToggleGroup>,
    <AngularToggleGroup key="angular" type="multiple" defaultValue={['a']} orientation="vertical" aria-label="Angular toggles">
      <AngularToggleItem value="a">A</AngularToggleItem><AngularToggleItem value="b">B</AngularToggleItem>
    </AngularToggleGroup>,
    <HoneyToggleGroup key="honey" type="multiple" defaultValue={['a']} orientation="vertical" aria-label="HoneyComb toggles">
      <HoneyToggleItem value="a">A</HoneyToggleItem><HoneyToggleItem value="b">B</HoneyToggleItem>
    </HoneyToggleGroup>,
    <TechToggleGroup key="tech" type="multiple" defaultValue={['a']} orientation="vertical" aria-label="Tech toggles">
      <TechToggleItem value="a">A</TechToggleItem><TechToggleItem value="b">B</TechToggleItem>
    </TechToggleGroup>,
  ];
  for (const fragment of fragments) {
    const markup = renderToStaticMarkup(fragment);
    assert.match(markup, /data-orientation="vertical"/);
    assert.match(markup, /data-\[orientation=vertical\]:flex-col/);
    assert.match(markup, /aria-pressed="true"/);
    assert.match(markup, /aria-pressed="false"/);
  }
});

test('existing outline style reaches selected standalone and group skins, including Neon children', async () => {
  const { Toggle: LargeToggle } = await import('../../../src/ui/components/large/toggle');
  const { ToggleGroup: LargeGroup, ToggleGroupItem: LargeItem } = await import('../../../src/ui/components/large/toggle-group');
  const { ToggleGroup: NeonGroup, ToggleGroupItem: NeonItem } = await import('../../../src/ui/components/neon/toggle-group');
  const standalone = renderToStaticMarkup(<LargeToggle visualType="outline">Outline</LargeToggle>);
  const ordinary = renderToStaticMarkup(<LargeToggle visualType="default">Default</LargeToggle>);
  assert.match(standalone, /border-\[var\(--lg-border\)\]/);
  assert.doesNotMatch(ordinary, /border-\[var\(--lg-border\)\]/);
  const grouped = renderToStaticMarkup(<LargeGroup type="multiple" visualType="outline"><LargeItem value="a">A</LargeItem></LargeGroup>);
  assert.match(grouped, /border-\[var\(--lg-border\)\]/);
  const pub = renderToStaticMarkup(<ToggleGroup type="multiple" visualType="outline"><ToggleGroup.Item value="a">A</ToggleGroup.Item></ToggleGroup>);
  assert.match(pub, /border-\[var\(--df-border\)\]/);
  const neon = renderToStaticMarkup(<NeonGroup type="multiple" visualType="outline"><NeonItem value="a">Visible neon item</NeonItem></NeonGroup>);
  assert.match(neon, /Visible neon item/);
  assert.match(neon, /border-\[var\(--ne-primary\)\]/);
});
