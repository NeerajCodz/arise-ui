import assert from 'node:assert/strict';
import test from 'node:test';
import { compile } from 'tailwindcss';
import { renderToPipeableStream } from 'react-dom/server';
import type { CSSProperties, ReactElement } from 'react';
import Input from '../../handlers/input';
import { Textarea } from '../../handlers/textarea';
import { VariantStyleProvider } from '../variant-style-provider';
import { renderPipeableToString } from './render-pipeable';

function renderLazy(element: ReactElement) {
  return renderPipeableToString(element, renderToPipeableStream, 15_000, 'public Default field SSR timed out');
}

function tagFor(markup: string, name: string) {
  const tags = Array.from(markup.matchAll(/<(?:input|textarea)\b[^>]*>/g), match => match[0])
    .filter(tag => tag.includes('name="' + name + '"'));
  assert.equal(tags.length, 1, 'expected exactly one native field: ' + name);
  return tags[0];
}

function placeholderClass(tag: string) {
  return tag.match(/\sclass="([^"]*)"/)?.[1].split(/\s+/)
    .filter(candidate => candidate.startsWith('placeholder:text-')) ?? [];
}

function luminance(hex: string) {
  assert.match(hex, /^#[0-9a-f]{6}$/i, 'contrast requires a resolved opaque color');
  const rgb = [1, 3, 5].map(offset => parseInt(hex.slice(offset, offset + 2), 16) / 255)
    .map(channel => channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4);
  return 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
}

test('public Default field placeholders contrast with their scoped opaque fills', async () => {
  const compiled = new Map<string, string>();
  for (const variant of ['default', 'neutral', 'success', 'warning', 'destructive'] as const) {
    const html = await renderLazy(
      <VariantStyleProvider variant={variant} version="default">
        <Input version="default" variant={variant} name="input" placeholder="Short answer" />
        <Textarea version="default" variant={variant} name="textarea" placeholder="Long answer" />
      </VariantStyleProvider>
    );
    const vars = Object.fromEntries([...html.matchAll(/(--df-[\w-]+):([^;"]+)/g)]
      .map(([, key, value]) => [key, value]));
    for (const name of ['input', 'textarea']) {
      const label = variant + ' ' + name;
      const host = tagFor(html, name);
      const candidates = placeholderClass(host);
      assert.equal(candidates.length, 1, label + ' must have one placeholder color');
      assert.match(host, /\bbg-\[var\(--df-surface\)\]/, label + ' must have an opaque fill');
      // Read the variable actually emitted by the locked compiler, not the
      // nominal name of a token which may never set the placeholder paint.
      const candidate = candidates[0];
      if (!compiled.has(candidate)) {
        const compiler = await compile('@tailwind utilities;');
        compiled.set(candidate, compiler.build(candidates));
      }
      const css = compiled.get(candidate)!;
      const ink = css.match(/&::placeholder\s*\{\s*color:\s*var\((--df-[\w-]+)\)/)?.[1];
      assert.ok(ink && vars[ink], label + ' unresolved compiled placeholder paint: ' + css);
      const a = luminance(vars[ink]), b = luminance(vars['--df-surface']);
      const contrast = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
      assert.ok(contrast >= 4.5, label + ' placeholder contrast ' + contrast.toFixed(2) + ':1');
    }
  }
});

test('public Default fields keep caller ink, paint and native form behavior', async () => {
  const override = { '--df-muted-foreground': '#ddeeff', backgroundColor: '#121212' } as CSSProperties;
  const html = await renderLazy(<form>
    <Input version="default" name="contact" inputMode="email" required defaultValue="user@example.test"
      className="placeholder:text-[#f0e1d2]" style={override} />
    <Textarea version="default" name="notes" rows={4} disabled defaultValue="Keep me"
      className="placeholder:text-[#f0e1d2]" style={override} />
  </form>);
  const input = tagFor(html, 'contact');
  const textarea = tagFor(html, 'notes');
  assert.match(input, /\stype="text"/);
  assert.match(input, /\sinputmode="email"/i);
  assert.match(input, /\sname="contact"/);
  assert.match(input, /\srequired=""/);
  assert.match(input, /\svalue="user@example\.test"/);
  assert.match(textarea, /\srows="4"/);
  assert.match(textarea, /\sdisabled=""/);
  assert.match(html, />Keep me<\/textarea>/);
  for (const host of [input, textarea]) {
    assert.match(host, /--df-muted-foreground:#ddeeff/);
    assert.match(host, /background-color:#121212/);
    const compiler = await compile('@tailwind utilities;');
    const css = compiler.build(placeholderClass(host));
    const paint = [...css.matchAll(/&::placeholder\s*\{\s*color:\s*([^;]+);/g)];
    assert.equal(paint.at(-1)?.[1], '#f0e1d2', 'caller ink should win at equal specificity');
  }
});
