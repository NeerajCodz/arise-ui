import './data-panel-progress-ssr.test.tsx';
import './compact-progress-ssr.test.tsx';
import assert from 'node:assert/strict';
import test from 'node:test';
import { createElement, type ComponentPropsWithoutRef, type ReactElement } from 'react';
import { Root as RadixProgressRoot } from '@radix-ui/react-progress';
import { Progress as DefaultProgress } from '../../../src/ui/components/default/progress';
import { Progress as MatrixProgress } from '../../../src/ui/components/matrix-grid/progress';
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

test('public Progress asChild keeps the caller native host, content and normalized fill in every family', async () => {
  // Matrix Grid used to throw before the remaining families could be inspected.
  // Keep that path in its own assertion so the lost native hosts also fail RED.
  const families = VERSIONS.filter(family => family !== 'matrix-grid');
  const markup = await renderProgress(<main>{families.map(family =>
    <Progress key={family} version={family} asChild value={13} max={20}
      aria-label={`slot-${family}`} getValueLabel={(value, max) => `${value} of ${max}`}
      style={{ width: 171, height: 11 }} className="outer-track">
      <section id={`host-${family}`} className="caller-track" style={{ height: 25 }}>
        Original text <span data-slot-label={family}>Caller label</span>
      </section>
    </Progress>)}</main>);
  for (const family of families) {
    const match = markup.match(new RegExp(`(<section[^>]*id="host-${family}"[^>]*>)(.*?)</section>`));
    assert.ok(match, `missing caller-owned SECTION for ${family}`);
    const [, root, body] = match;
    assert.match(root, /role="progressbar"/);
    assert.match(root, /aria-valuenow="13"/);
    assert.match(root, /aria-valuemax="20"/);
    assert.match(root, /aria-valuemin="0"/);
    assert.match(root, /aria-valuetext="13 of 20"/);
    assert.match(root, /width:171px/);
    assert.match(root, /height:25px/);
    assert.doesNotMatch(root, /translateX/);
    assert.match(root, /class="[^"]*outer-track[^"]*caller-track/);
    assert.match(body, /<span[^>]*aria-hidden="true"[^>]*>/);
    assert.match(body, /<span[^>]*data-value="13"[^>]*style="transform:translateX\(-35%\)"/);
    assert.match(body, new RegExp(`Original text <span data-slot-label="${family}">Caller label</span>`));
    assert.equal((body.match(/translateX\(-35%\)/g) ?? []).length, 1);
  }
});

test('Matrix Grid asChild retains its native inline host, original children and both generated paints in a valid phrasing layer', async () => {
  const markup = await renderProgress(<Progress version="matrix-grid" asChild value={12.5} max={50} aria-label="matrix-slot">
    <span id="matrix-inline" className="block" style={{ height: 28 }}><span id="matrix-caller-label">Caller text</span></span>
  </Progress>);
  const root = markup.match(/<span[^>]*id="matrix-inline"[^>]*>/)?.[0];
  assert.ok(root, 'Matrix must project the caller span, not Radix indicator or decoration');
  assert.match(root, /role="progressbar"/);
  assert.match(root, /aria-valuenow="12.5"/);
  assert.match(root, /aria-valuemax="50"/);
  assert.doesNotMatch(root, /translateX/);
  assert.doesNotMatch(markup, /<div\b/, 'inline Slot must not introduce a block-level div into the span');
  assert.match(markup, /<span[^>]*aria-hidden="true"[^>]*>/);
  assert.match(markup, /<span[^>]*data-value="12.5"[^>]*style="transform:translateX\(-75%\)"/);
  assert.match(markup, /<span[^>]*bg-\[linear-gradient[^>]*pointer-events-none[^>]*><\/span>/);
  assert.match(markup, /<span id="matrix-caller-label">Caller text<\/span>/);
});

test('Progress asChild preserves caller-owned void and raw HTML hosts without injecting library children', async () => {
  const markup = await renderProgress(<main>
    <Progress version="default" asChild max={20} value={null} aria-label="image-slot">
      <img id="progress-image" alt="Caller artwork" />
    </Progress>
    <Progress version="border" asChild max={20} value={7} aria-label="raw-slot">
      <span id="raw-progress" dangerouslySetInnerHTML={{ __html: '<em>Caller raw content</em>' }} />
    </Progress>
  </main>);
  const image = markup.match(/<img[^>]*id="progress-image"[^>]*>/)?.[0];
  assert.ok(image, 'void host preserved');
  assert.match(image, /role="progressbar"/);
  assert.match(image, /data-state="indeterminate"/);
  assert.doesNotMatch(image, /aria-valuenow|translateX/);
  assert.match(markup, /<span[^>]*id="raw-progress"[^>]*><em>Caller raw content<\/em><\/span>/);
  assert.doesNotMatch(markup, /aria-hidden="true"|translateX/);
});

test('indeterminate container Slot retains caller content and an empty generated range, not an invented value', async () => {
  const markup = await renderProgress(<Progress version="circuit-board" asChild max={80} value={34} indeterminate aria-label="unknown-slot">
    <section id="unknown-progress"><span>Unknown</span></section>
  </Progress>);
  const root = markup.match(/<section[^>]*id="unknown-progress"[^>]*>/)?.[0];
  assert.ok(root);
  assert.match(root, /data-state="indeterminate"/);
  assert.match(root, /aria-valuemax="80"/);
  assert.doesNotMatch(root, /aria-valuenow|aria-valuetext|translateX/);
  assert.match(markup, /<span[^>]*data-state="indeterminate"[^>]*style="transform:translateX\(-100%\)"/);
  assert.match(markup, /<span>Unknown<\/span>/);
});

test('generated Slot geometry stays below caller classes even when family effects add positioning', async () => {
  const markup = await renderProgress(<main>{['glass-morphism', 'terminal-window'].map(family =>
    <Progress key={family} version={family} asChild value={13} max={20} effects="on">
      <section id={`sizing-${family}`} className="absolute inline-flex h-7 w-36 overflow-visible" />
    </Progress>)}</main>);
  for (const family of ['glass-morphism', 'terminal-window']) {
    const root = markup.match(new RegExp(`<section[^>]*id="sizing-${family}"[^>]*>`))?.[0];
    assert.ok(root);
    const classes = root.match(/class="([^"]*)"/)?.[1].replaceAll('&amp;', '&').split(/\s+/) ?? [];
    for (const builtin of ['relative', 'h-4', 'w-full', 'overflow-hidden', 'block', 'isolate']) {
      assert.ok(classes.includes(`[:where(&)]:${builtin}`), `${family}: missing low-priority ${builtin}`);
      assert.ok(!classes.includes(builtin), `${family}: generated ${builtin} may override the caller`);
    }
    for (const caller of ['absolute','inline-flex','h-7','w-36','overflow-visible']) {
      assert.ok(classes.includes(caller), `${family}: caller ${caller} lost`);
    }
    const { compile } = await import('tailwindcss');
    const compiler = await compile('@theme { --spacing: .25rem; } @tailwind utilities;');
    const css = compiler.build(classes);
    assert.match(css, /:where\(&\)\s*\{\s*position: relative;/);
    assert.match(css, /:where\(&\)\s*\{\s*display: block;/);
    assert.match(css, /:where\(&\)\s*\{\s*height: calc\(var\(--spacing\) \* 4\);/);
    assert.match(css, /\.absolute \{\s*position: absolute;/);
    assert.match(css, /\.h-7 \{\s*height: calc\(var\(--spacing\) \* 7\);/);
    assert.match(css, /\.overflow-visible \{\s*overflow: visible;/);
  }
});

// A React component can forward Slot props to an intrinsically different host.
// In particular it can render a void node or supply raw HTML itself, neither
// of which may accept children inserted by the library.
function CustomLeaf(props: ComponentPropsWithoutRef<'img'>) {
  return <img {...props} alt="Caller artwork" />;
}
function CustomRaw(props: ComponentPropsWithoutRef<'span'>) {
  return <span {...props} dangerouslySetInnerHTML={{ __html: '<em>Caller raw content</em>' }} />;
}
function CustomSection(props: ComponentPropsWithoutRef<'section'>) {
  return <section {...props} />;
}

const opaqueHostProps = (id: string) => ({
  id, className: 'opaque-caller', style: { height: 25 },
});
const opaqueSlotCases = [
  { name: 'custom void component', tag: 'img', content: null,
    child: (id: string) => <CustomLeaf {...opaqueHostProps(id)} /> },
  { name: 'custom raw HTML component', tag: 'span', content: '<em>Caller raw content</em>',
    child: (id: string) => <CustomRaw {...opaqueHostProps(id)} /> },
  { name: 'custom SECTION component', tag: 'section', content: '<em>Caller section content</em>',
    child: (id: string) => <CustomSection {...opaqueHostProps(id)}><em>Caller section content</em></CustomSection> },
  { name: 'custom-element host', tag: 'arise-custom-track', content: '<em>Custom element content</em>',
    child: (id: string) => createElement('arise-custom-track', { id }, <em>Custom element content</em>) },
];
const opaqueSlotRootProps = {
  asChild: true, value: 13, max: 20, getValueLabel: (value: number, max: number) => `${value} of ${max}`,
  className: 'opaque-root', style: { width: 171, height: 11 },
};

function assertOpaqueSlot(markup: string, id: string, sample: typeof opaqueSlotCases[number]) {
  const match = markup.match(new RegExp(`<${sample.tag}[^>]*id="${id}"[^>]*>`));
  assert.ok(match, `missing caller-owned ${sample.tag} for ${id}`);
  const root = match[0];
  assert.match(root, /role="progressbar"/);
  assert.match(root, /aria-valuenow="13"/);
  assert.match(root, /aria-valuemin="0"/);
  assert.match(root, /aria-valuemax="20"/);
  assert.match(root, /aria-valuetext="13 of 20"/);
  assert.match(root, /data-state="loading"/);
  assert.doesNotMatch(root, /translateX|:isolate/);
  if (sample.tag !== 'arise-custom-track') {
    assert.match(root, /class="[^"]*opaque-root[^"]*opaque-caller/);
    assert.match(root, /width:171px/);
    assert.match(root, /height:25px/);
    if (sample.tag === 'img') assert.match(root, /alt="Caller artwork"/);
  }
  if (sample.content) assert.ok(markup.slice(markup.indexOf(root) + root.length).startsWith(sample.content),
    `caller content lost or displaced for ${id}`);
  assert.doesNotMatch(markup, /aria-hidden="true"|translateX\(/, 'opaque hosts must not acquire library children');
}

for (const sample of opaqueSlotCases) {
  test(`direct family Progress preserves a ${sample.name} through standard Radix projection`, async () => {
    const raw = await renderProgress(<RadixProgressRoot {...opaqueSlotRootProps}>{sample.child('raw-control')}</RadixProgressRoot>);
    assertOpaqueSlot(raw, 'raw-control', sample);
    for (const [name, Family] of [['default', DefaultProgress], ['matrix-grid', MatrixProgress]] as const) {
      const markup = await renderProgress(<Family {...opaqueSlotRootProps}>{sample.child(name)}</Family>);
      assertOpaqueSlot(markup, name, sample);
    }
  });
  test(`public Progress preserves a ${sample.name} in every theme without assuming its children are safe`, async () => {
    const markup = await renderProgress(<main>{VERSIONS.map(family =>
      <Progress key={family} version={family} {...opaqueSlotRootProps}>{sample.child(family)}</Progress>
    )}</main>);
    for (const family of VERSIONS) assertOpaqueSlot(markup, family, sample);
  });
}
