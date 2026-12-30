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
