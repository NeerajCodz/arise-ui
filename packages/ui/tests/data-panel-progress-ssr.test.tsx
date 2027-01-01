import assert from 'node:assert/strict';
import test from 'node:test';
import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { compile } from 'tailwindcss';
import { Progress } from '../../../src/ui/components/data-panel/progress';
import { createVariantCssVariables } from '../../../src/ui/core/variant-style-provider';

const attr = (tag: string, name: string) => tag.match(new RegExp('\\s' + name + '="([^"]*)"'))?.[1];
const classes = (markup: string) => [...markup.matchAll(/class="([^"]*)"/g)]
  .flatMap(match => match[1].replaceAll('&amp;', '&').split(/\s+/)).filter(Boolean);
const cssFor = async (markup: string) => (await compile('@theme { --spacing: .25rem; --radius-lg: .5rem; } @tailwind utilities;')).build([...new Set(classes(markup))]);
const rgb = (value: string) => {
  assert.match(value, /^#[0-9a-f]{6}$/i, 'known opaque provider role');
  return [1, 3, 5].map(index => parseInt(value.slice(index, index + 2), 16));
};
const luminance = (color: number[]) => color.reduce((sum, byte, index) => {
  const channel = byte / 255;
  return sum + [.2126, .7152, .0722][index] * (channel <= .04045 ? channel / 12.92 : ((channel + .055) / 1.055) ** 2.4);
}, 0);
const contrast = (a: number[], b: number[]) => {
  const x = luminance(a), y = luminance(b);
  return (Math.max(x, y) + .05) / (Math.min(x, y) + .05);
};
const backings = [[10, 14, 20], [28, 28, 34], [25, 49, 59]];
const variants = ['primary', 'secondary', 'neutral', 'accent', 'inverse', 'default', 'success', 'warning', 'destructive', 'info'] as const;

test('Data Panel native telemetry rail separates the actual opaque variant fill and track', async () => {
  const markup = renderToStaticMarkup(<main>{variants.map(variant =>
    <Progress key={variant} variant={variant} value={13} max={20} aria-label={variant} />)}</main>);
  const css = await cssFor(markup);
  const paired = css.includes('background-color: color-mix(in srgb,var(--df-accent-foreground,var(--dp-bg,#060810)) 85%,var(--dp-bg,#060810));');
  assert.ok(paired || css.includes('background-color: var(--dp-bg);'), 'actual compiled rail paint');
  assert.match(css, /background-color: var\(--dp-accent\);/);
  const ratios: number[] = [];
  for (const variant of variants) {
    const values = createVariantCssVariables(variant, 'data-panel');
    const fill = rgb(values['--dp-accent']), original = rgb(values['--dp-bg']);
    const neutral = rgb(values['--df-accent-foreground']);
    // The historical SSR class actually compiled to --dp-bg, giving 1:1 in
    // several stock variants. Model only the known opaque provider colors.
    const track = paired ? original.map((channel, index) => Math.round(channel * .15 + neutral[index] * .85)) : original;
    const ratio = contrast(fill, track);
    assert.ok(ratio >= 3, variant + ' actual authored track/fill contrast ' + ratio.toFixed(3) + ':1');
    ratios.push(ratio);
    const edge = rgb(values['--df-ring']);
    assert.ok(backings.every(backing => contrast(edge, backing) >= 3), variant + ' qualified outside edge');
  }
  assert.ok(Math.min(...ratios) >= 3.5, 'paired rail retains a measured contrast margin in stock opaque variants');
  assert.match(css, /:where\(&\)\s*\{\s*height: calc\(var\(--spacing\) \* 4\);/);
  assert.match(css, /:where\(&\)\s*\{\s*border-width: 1px;/);
  assert.match(css, /:where\(&\)\s*\{\s*border-style: solid;/);
  assert.match(css, /:where\(&\)\s*\{\s*border-radius: 0;/);
  assert.match(css, /:where\(&\)\s*\{\s*border-color: var\(--df-ring,var\(--dp-border,#1e2a44\)\);/);
  assert.match(css, /@media \(forced-colors: active\)\s*\{\s*:where\(&\)\s*\{\s*background-color: Canvas;/);
  assert.match(css, /@media \(forced-colors: active\)\s*\{\s*:where\(&\)\s*\{\s*border-color: CanvasText;/);
  assert.doesNotMatch(css, /!important/);
  console.log('Data Panel stock opaque minimum authored contrast ' + Math.min(...ratios).toFixed(3) + ':1');
});

test('Data Panel keeps native range, empty unknown, caller-owned Slot and explicit paint', async () => {
  const cases = [
    { value: 0, max: 20, now: '0', state: 'loading', offset: -100 },
    { value: 13, max: 20, now: '13', state: 'loading', offset: -35 },
    { value: 20, max: 20, now: '20', state: 'complete', offset: 0 },
    { value: null, max: 20, now: undefined, state: 'indeterminate', offset: -100 },
    { value: 13, max: 20, indeterminate: true, now: undefined, state: 'indeterminate', offset: -100 },
  ] as const;
  for (const sample of cases) {
    const html = renderToStaticMarkup(<Progress value={sample.value} max={sample.max}
      indeterminate={'indeterminate' in sample ? sample.indeterminate : undefined} aria-label="Telemetry"
      getValueLabel={(value, max) => value + ' of ' + max + ' objectives'} />);
    const [root, fill] = html.match(/<div\b[^>]*>/g) ?? [];
    assert.ok(root && fill);
    assert.deepEqual(['role', 'aria-valuemin', 'aria-valuemax', 'aria-valuenow', 'aria-valuetext', 'data-state'].map(name => attr(root, name)),
      ['progressbar', '0', '20', sample.now, sample.now === undefined ? undefined : sample.now + ' of 20 objectives', sample.state]);
    assert.equal(attr(fill, 'style'), 'transform:translateX(' + sample.offset + '%)');
    assert.equal(attr(fill, 'data-arise-progress-fill'), 'true');
    assert.equal(attr(root, 'data-arise-progress-fill'), undefined);
  }
  const html = renderToStaticMarkup(<main>
    <Progress asChild value={13} max={20} aria-label="Caller slot" className="h-7 rounded-lg bg-[#123456] [border-width:4px] [border-color:#abcdef]"
      style={{ backgroundColor: '#445566' }}><span id="caller" style={{ backgroundColor: '#112233', borderColor: '#aabbcc' }}><em>Caller data</em></span></Progress>
    <Progress asChild value={null} max={20} aria-label="Raw owner"><span id="raw" dangerouslySetInnerHTML={{ __html: '<i>Raw data</i>' }} /></Progress>
    <Progress value={13} max={20} variant="danger-soft" aria-label="Soft original track" />
  </main>);
  const caller = html.match(/<span\b[^>]* id="caller"[^>]*>/)?.[0];
  const raw = html.match(/<span\b[^>]* id="raw"[^>]*>/)?.[0];
  assert.ok(caller && raw);
  assert.match(caller, /role="progressbar"/);
  assert.match(caller, /background-color:#112233;border-color:#aabbcc/);
  assert.match(caller, /h-7 rounded-lg bg-\[#123456\] \[border-width:4px\] \[border-color:#abcdef\]/);
  assert.match(html, /<em>Caller data<\/em>/);
  assert.match(html, /<span[^>]*aria-hidden="true"[^>]*>.*data-arise-progress-fill="true"/);
  assert.match(raw, /role="progressbar"/);
  assert.match(html, /id="raw"[^>]*><i>Raw data<\/i><\/span>/);
  assert.equal([...html.matchAll(/data-arise-progress-fill="true"/g)].length, 2, 'only supported intrinsic and ordinary host receive paint');
  const css = await cssFor(html);
  assert.match(css, /\.h-7\s*\{\s*height: calc\(var\(--spacing\) \* 7\);/);
  assert.match(css, /border-width: 4px;/);
  assert.match(css, /border-color: #abcdef;/);
  assert.match(css, /background-color: #123456;/);
  assert.match(css, /:where\(&\)\s*\{\s*background-color: var\(--dp-bg\);/);
  assert.match(css, /:where\(&\)\s*\{\s*border-color: var\(--dp-border\);/);
});
