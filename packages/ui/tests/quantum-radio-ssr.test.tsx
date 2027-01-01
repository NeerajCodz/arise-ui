import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { compile } from 'tailwindcss';
import { RadioGroup, RadioGroupItem } from '../../../src/ui/components/quantum-gate/radio-group';

const theme = JSON.parse(readFileSync(new URL('../../../src/ui/config/components/quantum-gate.json', import.meta.url), 'utf8')).theme;
const frames = readFileSync(new URL('../../../src/ui/styles/clip-paths.css', import.meta.url), 'utf8');
const flags = (tag: string) => (tag.match(/\bclass="([^"]*)"/)?.[1] ?? '').replaceAll('&amp;', '&').split(/\s+/);
const button = (html: string, id: string) => {
  const match = [...html.matchAll(/<button\b[^>]*>[\s\S]*?<\/button>/g)].find(([part]) =>
    part.slice(0, part.indexOf('>')).includes('id="' + id + '"'),
  );
  assert.ok(match, 'original native button ' + id);
  return match[0];
};
const rgb = (token: string) => {
  const [h, sat, light] = theme[token].split(' ').map((part: string) => Number.parseFloat(part));
  const s = sat / 100, l = light / 100, a = s * Math.min(l, 1 - l);
  return [0, 8, 4].map(n => {
    const k = (n + h / 30) % 12;
    return 255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)));
  });
};
const luminance = (sample: number[]) => sample.reduce((total, byte, index) => {
  const value = byte / 255;
  return total + [0.2126, 0.7152, 0.0722][index] * (value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);
}, 0);
const contrast = (a: number[], b: number[]) => {
  const x = luminance(a), y = luminance(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
};

test('Quantum Gate radiogroup keeps two opposite folds and a readable native selection mark with effects off', async () => {
  const html = renderToStaticMarkup(<form><RadioGroup aria-label="Signal aperture" name="signal" required defaultValue="cyan">
    <label htmlFor="cyan">Cyan</label><RadioGroupItem id="cyan" value="cyan" effects="off" />
    <label htmlFor="quiet">Quiet</label><RadioGroupItem id="quiet" value="quiet" effects="off" disabled />
  </RadioGroup></form>);
  const selected = button(html, 'cyan'), quiet = button(html, 'quiet');
  assert.match(html, /role="radiogroup" aria-required="true"[^>]* aria-label="Signal aperture"/);
  assert.match(html, /<label for="cyan">Cyan<\/label>/);
  assert.match(selected, /role="radio" aria-checked="true" data-state="checked"/);
  assert.match(quiet, /role="radio" aria-checked="false" data-state="unchecked" data-disabled="" disabled=""/);
  assert.match(html, /<input(?=[^>]* name="signal")(?=[^>]* required="")(?=[^>]* checked="")(?=[^>]* value="cyan")/);
  const host = flags(selected);
  const oldPaint = host.includes('border-(--qg-iris-1)') && host.includes('text-(--qg-iris-1)');
  const hue = rgb('--qg-iris-1'), iris = rgb('--qg-iris-2');
  const edge = oldPaint ? hue : hue.map((value, i) => value * 0.4 + iris[i] * 0.6);
  const marker = oldPaint ? hue : iris;
  const backings = [rgb('--qg-bg'), rgb('--qg-surface'), [10, 14, 20], [28, 28, 34], [25, 49, 59]];
  assert.ok(Math.min(...backings.map(back => contrast(edge, back))) >= 3,
    'actual authored edge below 3:1 on bundled opaque backings: ' + Math.min(...backings.map(back => contrast(edge, back))).toFixed(3));
  assert.ok(Math.min(...backings.map(back => contrast(marker, back))) >= 3);
  assert.ok(host.includes('cyber-shape-frame'));
  for (const token of [
    'h-4', 'w-4', '[--cyber-cut-tl:3px]', '[--cyber-cut-tr:0px]', '[--cyber-cut-br:3px]',
    '[--cyber-cut-bl:0px]', '[--cyber-border-width:1px]', '[--cyber-focus-width:3px]',
  ]) assert.ok(host.includes(token), token);
  assert.match(selected, /data-quantum-radio-mark=""/);
  assert.doesNotMatch(quiet, /data-quantum-radio-mark=/);
  const mark = selected.match(/<span\b[^>]* data-quantum-radio-mark=""[^>]*>/)?.[0];
  assert.ok(mark);
  const compiled = (await compile(frames + '\n@layer utilities { @tailwind utilities; }'))
    .build([...new Set([...host, ...flags(mark)].filter(Boolean))]);
  const declarations = compiled.replace(/\s+/g, '');
  assert.ok(declarations.includes('--cyber-border-color:color-mix(insrgb,var(--qg-iris-1,#6600ff)40%,var(--qg-iris-2,#00ccff));'));
  assert.ok(declarations.includes('--cyber-focus-color:var(--qg-iris-2,#00ccff);'));
  assert.match(compiled, /background-color:\s*Highlight/);
  assert.match(compiled, /background-color:\s*CanvasText/);
  assert.match(compiled, /forced-color-adjust:\s*none/);
  assert.match(compiled, /background-color:\s*ButtonText/);
  assert.ok(declarations.includes('clip-path:polygon(2px0,100%0,100%calc(100%-2px),calc(100%-2px)100%,0100%,02px);'));
});

test('Quantum Gate radiogroup preserves caller-owned native Button, raw Slot and explicit native border', () => {
  const html = renderToStaticMarkup(<form><RadioGroup name="gate" required defaultValue="own">
    <RadioGroupItem asChild value="own" className="caller-control text-[#123456]">
      <button id="own" type="button" style={{ border: '3px solid red' }}><span data-owned="">Caller</span></button>
    </RadioGroupItem>
    <RadioGroupItem asChild value="raw">
      <button id="raw" type="button" dangerouslySetInnerHTML={{ __html: '<i data-owned>Raw</i>' }} />
    </RadioGroupItem>
    <RadioGroupItem id="explicit" value="explicit" style={{ border: '3px solid red', clipPath: 'inset(1px)' }} />
  </RadioGroup></form>);
  const own = button(html, 'own'), raw = button(html, 'raw'), explicit = button(html, 'explicit');
  assert.match(own, /role="radio" aria-checked="true"/);
  assert.match(own, /caller-control text-\[#123456\]/);
  assert.match(own.replaceAll('&amp;', '&'), /\[:where\(&\)\]:text-/);
  assert.match(own, /border:3px solid red/);
  assert.match(own, /<span data-owned="">Caller<\/span>/);
  assert.match(raw, /<i data-owned>Raw<\/i>/);
  assert.match(explicit, /border:3px solid red;clip-path:inset\(1px\)/);
  assert.doesNotMatch(own + raw + explicit, /\bcyber-shape-frame\b|data-quantum-radio-mark=/);
  for (const native of [own, raw, explicit]) {
    assert.match(native, /focus-visible:outline-2/);
    assert.match(native, /forced-colors:focus-visible:\[outline-color:Highlight\]/);
  }
});
