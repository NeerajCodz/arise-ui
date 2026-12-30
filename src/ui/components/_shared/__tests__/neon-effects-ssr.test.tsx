import assert from 'node:assert/strict';
import test from 'node:test';
import * as React from 'react';
import { renderToPipeableStream, renderToStaticMarkup } from 'react-dom/server';
import { Badge as PublicBadge } from '@arise-ui/ui';
import { renderPipeableToString } from '../../../core/__tests__/render-pipeable.ts';
import { Badge } from '../../neon/badge';
import { Alert } from '../../neon/alert';
import { Button } from '../../neon/button';
import { PaginationLink } from '../../neon/pagination';
import { Progress } from '../../neon/progress';
import { Toggle } from '../../neon/toggle';
import { ToggleGroup, ToggleGroupItem } from '../../neon/toggle-group';
import { Tabs, TabsList, TabsTrigger } from '../../neon/tabs';
import { Select, SelectTrigger } from '../../neon/select';
import { Textarea } from '../../neon/textarea';
import { Typography } from '../../neon/typography';

const opticalGlow = /(?:shadow-\[0_0_\d+px_var\(--ne-primary\)\]|shadow-\[0_0_\d+px_rgba\(255,0,0,0\.5\)\])/;
const render = (mode?: boolean | 'on' | 'off') => ({
  badge: <Badge effects={mode}>Badge</Badge>,
  alert: <Alert effects={mode}>Alert</Alert>,
  destructive: <Alert variant="destructive" effects={mode}>Danger</Alert>,
  button: <Button effects={mode}>Button</Button>,
  outlineButton: <Button variant="outline" effects={mode}>Outline</Button>,
  activePage: <PaginationLink href="#page" isActive effects={mode}>1</PaginationLink>,
  progress: <Progress value={40} effects={mode} />,
  toggle: <Toggle variant="outline" effects={mode}>Toggle</Toggle>,
  toggleGroup: <ToggleGroup type="single" defaultValue="one"><ToggleGroupItem value="one" variant="outline" effects={mode}>One</ToggleGroupItem></ToggleGroup>,
  tabs: <Tabs defaultValue="one"><TabsList><TabsTrigger value="one" effects={mode}>One</TabsTrigger></TabsList></Tabs>,
  select: <Select><SelectTrigger effects={mode}>Select</SelectTrigger></Select>,
  textarea: <Textarea effects={mode} aria-label="Textarea" />,
  typography: <Typography variant="h2" effects={mode}>Heading</Typography>,
});

test('direct Neon components suppress opt-in shadows for both legacy and string off modes', () => {
  for (const mode of [false, 'off'] as const) {
    for (const [name, node] of Object.entries(render(mode))) {
      const markup = renderToStaticMarkup(node);
      assert.doesNotMatch(markup, opticalGlow, name);
      assert.doesNotMatch(markup, /\seffects=/, name);
    }
  }
});

test('existing Neon glow, state conditions and default modes remain intact', () => {
  for (const mode of [true, 'on', undefined] as const) {
    for (const [name, node] of Object.entries(render(mode))) {
      assert.match(renderToStaticMarkup(node), opticalGlow, name);
    }
  }
  for (const node of [
    <Button variant="ghost" effects="on">Ghost</Button>,
    <Button variant="link" effects="on">Link</Button>,
    <PaginationLink href="#page" effects="on">2</PaginationLink>,
    <Typography variant="p" effects="on">Paragraph</Typography>,
  ]) {
    assert.doesNotMatch(renderToStaticMarkup(node), opticalGlow);
  }
});

test('public SDK Badge dispatches string off/on to the actual Neon family', { timeout: 30000 }, async () => {
  const renderPublic = (mode: 'on' | 'off') =>
    renderPipeableToString(<PublicBadge version="neon" effects={mode}>Neon badge</PublicBadge>, renderToPipeableStream);
  const off = await renderPublic('off');
  const on = await renderPublic('on');
  assert.match(off, /Neon badge/);
  assert.match(off, /border-2/);
  assert.doesNotMatch(off, opticalGlow);
  assert.match(on, opticalGlow);
});
