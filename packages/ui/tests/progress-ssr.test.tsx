import assert from 'node:assert/strict';
import test from 'node:test';
import type { ReactElement } from 'react';
import { renderToPipeableStream } from 'react-dom/server';
import { Progress } from '../src';
import { VERSIONS } from '../../../src/ui/types/common';
import { renderPipeableToString } from '../../../src/ui/core/__tests__/render-pipeable';

function renderProgress(element: ReactElement) {
  return renderPipeableToString(element, renderToPipeableStream, 15_000, 'public Progress SSR timed out');
}

function readProgress(markup: string, label: string) {
  const matches = [...markup.matchAll(/<div\b[^>]*>/g)]
    .filter(([tag]) => tag.includes(`aria-label="${label}"`));
  assert.equal(matches.length, 1, `expected one Progress track for ${label}`);
  const [{ 0: root, index }] = matches;
  const indicator = markup.slice(index + root.length).match(/^<div\b[^>]*>/)?.[0];
  assert.ok(indicator, `expected a first-child Progress fill for ${label}`);
  const attr = (tag: string, name: string) => tag.match(new RegExp(`\\s${name}="([^"]*)"`))?.[1];
  return {
    role: attr(root, 'role'),
    min: attr(root, 'aria-valuemin'),
    max: attr(root, 'aria-valuemax'),
    now: attr(root, 'aria-valuenow'),
    label: attr(root, 'aria-valuetext'),
    trackState: attr(root, 'data-state'),
    fillState: attr(indicator, 'data-state'),
    translatePercent: Number(attr(indicator, 'style')?.match(/translateX\((-?[\d.]+)%\)/)?.[1]),
  };
}

test('public Progress exposes zero, fractional custom-max, and complete values consistently in every variant', async () => {
  const cases = [
    { suffix: 'start', value: 0, max: undefined, want: { max: '100', pct: -100, state: 'loading', label: '0%' } },
    { suffix: 'fraction', value: 12.5, max: 50, want: { max: '50', pct: -75, state: 'loading', label: '25%' } },
    { suffix: 'complete', value: 250, max: 250, want: { max: '250', pct: 0, state: 'complete', label: '100%' } },
  ] as const;
  const fractions = VERSIONS.flatMap(version => cases.map(({ suffix, value, max }) =>
    <Progress key={`${version}-${suffix}`} version={version} aria-label={`${version}-${suffix}`} value={value} max={max} />
  ));
  const markup = await renderProgress(<main>{fractions}</main>);
  for (const version of VERSIONS) {
    for (const { suffix, value, want } of cases) {
      const label = `${version}-${suffix}`;
      assert.deepEqual(readProgress(markup, label), {
        role: 'progressbar',
        min: '0',
        max: want.max,
        now: String(value),
        label: want.label,
        trackState: want.state,
        fillState: want.state,
        translatePercent: want.pct,
      }, label);
    }
  }
});

test('public Progress does not invent an amount when the value is omitted, null, or explicitly indeterminate', async () => {
  const cases = [
    { suffix: 'omitted', props: {} },
    { suffix: 'null', props: { value: null } },
    { suffix: 'indeterminate', props: { value: 15, indeterminate: true } },
  ];
  const markup = await renderProgress(<main>{VERSIONS.flatMap(version => cases.map(({ suffix, props }) =>
    <Progress key={`${version}-${suffix}`} version={version} aria-label={`${version}-${suffix}`} max={80} {...props} />
  ))}</main>);
  for (const version of VERSIONS) {
    for (const { suffix } of cases) {
      const label = `${version}-${suffix}`;
      assert.deepEqual(readProgress(markup, label), {
        role: 'progressbar',
        min: '0',
        max: '80',
        now: undefined,
        label: undefined,
        trackState: 'indeterminate',
        fillState: 'indeterminate',
        translatePercent: -100,
      }, label);
    }
  }
});

test('public Progress custom labels receive the original value and max, not a visual percentage', async () => {
  const markup = await renderProgress(<Progress
    version="angular-corner"
    aria-label="downloads"
    value={5}
    max={20}
    getValueLabel={(value, max) => `${value} of ${max} downloads`}
  />);
  assert.equal(readProgress(markup, 'downloads').label, '5 of 20 downloads');
});

for (const family of ['border', 'circuit-board'] as const) {
  test(`${family} Progress has a painted height but does not overrule the caller's own size`, async () => {
    const markup = await renderProgress(<main>
      <Progress version={family} aria-label="rail-default" value={13} max={20} />
      <Progress version={family} aria-label="rail-custom" value={13} max={20}
        className="h-7 size-7 md:h-8" style={{ height: 19 }} />
    </main>);
    const readTags = (label: string) => {
      const match = markup.match(new RegExp(`(<div[^>]*aria-label="${label}"[^>]*>)(<div[^>]*>)`));
      assert.ok(match, label);
      const classes = (tag: string) => tag.match(/class="([^"]*)"/)?.[1].replaceAll('&amp;', '&').split(/\s+/) ?? [];
      return { root: match[1], fill: match[2], rootClasses: classes(match[1]), fillClasses: classes(match[2]) };
    };

    const normal = readTags('rail-default');
    const custom = readTags('rail-custom');
    // Compile the real utility candidates from public Radix markup. The
    // default selector must yield to caller utilities, regardless of order.
    const { compile } = await import('tailwindcss');
    const compiler = await compile('@theme { --spacing: .25rem; --breakpoint-md: 48rem; } @tailwind utilities;');
    const railCss = compiler.build([...normal.rootClasses, ...normal.fillClasses, ...custom.rootClasses]);
    assert.match(railCss, /:where\(&\)\s*\{\s*height: calc\(var\(--spacing\) \* 4\);/,
      'an empty fill needs a definite default track height without claiming caller priority');
    assert.match(railCss, /\.h-7\s*\{\s*height: calc\(var\(--spacing\) \* 7\);/);
    assert.match(railCss, /\.size-7\s*\{\s*width:[^;]+;\s*height: calc\(var\(--spacing\) \* 7\);/);
    assert.match(custom.root, /style="height:19px"/, 'the caller still owns inline height');
    assert.match(normal.root, /role="progressbar"/);
    assert.match(normal.root, /aria-valuenow="13"/);
    assert.doesNotMatch(normal.root, /\stabindex=/i);
    assert.match(normal.fill, /style="transform:translateX\(-35%\)"/);
    assert.match(railCss, /border-width: 1px;/);
    assert.match(railCss, /height: 100%;/);
    assert.match(railCss, /@media \(forced-colors: active\)\s*\{\s*border-color: CanvasText;/);
    assert.match(railCss, /@media \(forced-colors: active\)\s*\{\s*background-color: Highlight;/);
    assert.match(railCss, /@media \(forced-colors: active\)\s*\{\s*forced-color-adjust: none;/);
    assert.match(railCss, /@media \(prefers-reduced-motion: reduce\)\s*\{\s*transition-property: none;/);
  });
}
