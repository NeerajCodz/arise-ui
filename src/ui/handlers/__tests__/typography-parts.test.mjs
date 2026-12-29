import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { VERSIONS } from '../../../../packages/core/src/versions.ts';

// The resolver must be importable without React, browser globals, or Vite.
const typography = await import('../typography-parts.ts').catch((error) => {
  if (error.code === 'ERR_MODULE_NOT_FOUND' && error.url?.endsWith('/typography-parts.ts')) return undefined;
  throw error;
});
const fn = () => null;
const forwarded = { $$typeof: Symbol.for('react.forward_ref'), render: fn };

test('exact named typography exports are preferred, then prefixed and lowercase aliases', () => {
  assert.ok(typography, 'missing pure typography dispatch contract');
  const { resolveTypographyPart } = typography;
  const prefixed = { $$typeof: Symbol.for('react.forward_ref'), render: () => null };
  const lower = () => null;
  assert.deepEqual(resolveTypographyPart({ H1: fn, TypographyH1: prefixed, h1: lower }, 'H1'), { component: fn, exportName: 'H1' });
  assert.deepEqual(resolveTypographyPart({ TypographyH1: prefixed, h1: lower }, 'H1'), { component: prefixed, exportName: 'TypographyH1' });
  assert.deepEqual(resolveTypographyPart({ h1: lower }, 'H1'), { component: lower, exportName: 'h1' });
  assert.deepEqual(resolveTypographyPart({ TypographyList: forwarded }, 'List'), { component: forwarded, exportName: 'TypographyList' });
});

test('generic, unrelated, inherited and malformed exports cannot masquerade as a named typography part', () => {
  assert.ok(typography, 'missing pure typography dispatch contract');
  const { resolveTypographyPart } = typography;
  assert.equal(resolveTypographyPart({ Typography: fn, default: fn }, 'H1'), undefined);
  assert.equal(resolveTypographyPart({ TypographyOrderedList: fn, TypographyListItem: fn }, 'List'), undefined);
  assert.equal(resolveTypographyPart(Object.create({ H1: fn }), 'H1'), undefined);
  assert.equal(resolveTypographyPart({ H1: 'h1', TypographyH1: {}, h1: false }, 'H1'), undefined);
  assert.equal(resolveTypographyPart({ H1: { $$typeof: Symbol.for('react.forward_ref') } }, 'H1'), undefined);
});

test('all fourteen unavailable parts retain their original intrinsic semantic tag', () => {
  assert.ok(typography, 'missing pure typography dispatch contract');
  const { TYPOGRAPHY_PARTS, getTypographyFallbackTag } = typography;
  const expected = {
    H1: 'h1', H2: 'h2', H3: 'h3', H4: 'h4', P: 'p', Blockquote: 'blockquote',
    List: 'ul', Code: 'code', Lead: 'p', Large: 'div', Small: 'small', Muted: 'p',
    Callout: 'div', CodeBlock: 'pre',
  };
  assert.deepEqual(TYPOGRAPHY_PARTS, Object.keys(expected));
  assert.deepEqual(Object.fromEntries(TYPOGRAPHY_PARTS.map(part => [part, getTypographyFallbackTag(part)])), expected);
});

test('source availability distinguishes partial families from semantic fallback and never claims generic-only families', () => {
  assert.ok(typography, 'missing pure typography dispatch contract');
  const { getTypographySourceParts } = typography;
  const prefixed = ['H1', 'H2', 'H3', 'H4', 'P', 'Blockquote', 'List', 'Code', 'Lead', 'Large', 'Small', 'Muted'];
  const expected = {
    border: prefixed, 'circuit-board': prefixed, default: prefixed,
    'honey-comb': ['H1', 'H2', 'H3', 'H4', 'P', 'Blockquote'],
    padding: ['H1', 'H2', 'H3', 'H4', 'P', 'Blockquote', 'Code', 'Lead', 'Large', 'Small', 'Muted'],
  };
  for (const version of VERSIONS) {
    const parts = getTypographySourceParts(version);
    assert.deepEqual(parts, expected[version] ?? [], version);
    assert.ok(Object.isFrozen(parts), version);
    assert.ok(!parts.includes('Callout') && !parts.includes('CodeBlock'), version);
  }
  for (const version of ['constructor', '__proto__', 'DEFAULT', 'custom']) assert.deepEqual(getTypographySourceParts(version), []);
});

function sourceExports(source) {
  const names = new Set([...source.matchAll(/export\s+(?:const|function|class)\s+(\w+)/g)].map(match => match[1]));
  for (const match of source.matchAll(/export\s*\{([^}]+)\}/g)) {
    for (const member of match[1].split(',')) {
      const entry = member.trim();
      if (entry && !entry.startsWith('type ')) names.add(entry.split(/\s+as\s+/).at(-1));
    }
  }
  return names;
}

test('reported named availability equals the real family modules, not mere file presence', () => {
  assert.ok(typography, 'missing pure typography dispatch contract');
  for (const version of VERSIONS) {
    const source = readFileSync(new URL(`../../components/${version}/typography.tsx`, import.meta.url), 'utf8');
    const exports = Object.fromEntries([...sourceExports(source)].map(name => [name, fn]));
    const supported = typography.TYPOGRAPHY_PARTS.filter(part => typography.resolveTypographyPart(exports, part));
    assert.deepEqual(typography.getTypographySourceParts(version), supported, version);
  }
});

test('loaded named parts from a previous family cannot be used while the new family loads', () => {
  const defaultModule = { TypographyH1: fn };
  const snapshot = { version: 'default', module: defaultModule };
  assert.equal(typeof typography.selectTypographyModule, 'function', 'version-bound module selection missing');
  assert.equal(typography.selectTypographyModule('default', snapshot), defaultModule);
  assert.equal(typography.selectTypographyModule('angular-corner', snapshot), null);
  assert.equal(typography.selectTypographyModule('default', null), null);
  const failed = {};
  assert.equal(typography.selectTypographyModule('padding', { version: 'padding', module: failed }), failed);
});

test('showcase labels source absence without claiming a specific fallback renderer', () => {
  const showcase = readFileSync(new URL('../../../pages/showcases/data-display/TypographyShowcase.tsx', import.meta.url), 'utf8');
  assert.match(showcase, /getTypographySourceParts\(version\)\.includes\(part\)/);
  assert.match(showcase, /No named \{part\} in this family.s source;[^<]*fallback/i);
  assert.doesNotMatch(showcase, /semantic text fallback|intrinsic HTML fallback/i);
});

test('Blockquote alone exposes the native cite attribute and retains the shared ref API', () => {
  const handler = readFileSync(new URL('../typography.tsx', import.meta.url), 'utf8');
  assert.match(handler, /export type TypographyBlockquoteProps = TypographyPartProps & Pick<React\.BlockquoteHTMLAttributes<HTMLQuoteElement>, 'cite'>;/);
  assert.match(handler, /function createTypographyPart\(part: 'Blockquote'\): React\.ForwardRefExoticComponent<TypographyBlockquoteProps & React\.RefAttributes<HTMLElement>>;/);
  assert.match(handler, /function createTypographyPart\(part: TypographyPartName\): React\.ForwardRefExoticComponent<TypographyPartProps & React\.RefAttributes<HTMLElement>>;/);
  assert.match(handler, /Blockquote: createTypographyPart\('Blockquote'\)/);
  const publicEntry = readFileSync(new URL('../../index.ts', import.meta.url), 'utf8');
  assert.match(publicEntry, /export type \{ TypographyBlockquoteProps \} from '.\/handlers\/typography';/);
});

test('native cite is typed by the five actual quote families and existing semantic branch forwarding stays intact', () => {
  const base = readFileSync(new URL('../../components/_base/typography.tsx', import.meta.url), 'utf8');
  assert.match(base, /interface TypographyBlockquoteBaseProps extends React\.BlockquoteHTMLAttributes<HTMLQuoteElement>/);
  assert.match(base, /<blockquote ref=\{ref\} data-variant=\{variant\} \{\.\.\.props\}/);
  const honey = readFileSync(new URL('../../components/honey-comb/typography.tsx', import.meta.url), 'utf8');
  assert.match(honey, /const blockquote = React\.forwardRef<HTMLQuoteElement, React\.BlockquoteHTMLAttributes<HTMLQuoteElement>>/);
  const padding = readFileSync(new URL('../../components/padding/typography.tsx', import.meta.url), 'utf8');
  assert.match(padding, /function Blockquote\(\{ className, \.\.\.props \}: React\.ComponentProps<"blockquote">\)/);
  const handler = readFileSync(new URL('../typography.tsx', import.meta.url), 'utf8');
  assert.match(handler, /return <Part ref=\{ref\} \{\.\.\.variantProps\} \{\.\.\.props\} \/>/);
  assert.match(handler, /return React\.createElement\(fallbackTag, \{ ref, \.\.\.props \}\)/);
  assert.equal(typography.getTypographyFallbackTag('Blockquote'), 'blockquote');
  assert.deepEqual(VERSIONS.filter(version => typography.getTypographySourceParts(version).includes('Blockquote')),
    ['border', 'circuit-board', 'default', 'honey-comb', 'padding']);
});
