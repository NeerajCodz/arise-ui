import assert from 'node:assert/strict';
import test from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { TypographyBlockquote as DefaultQuote } from '../../components/default/typography';
import { TypographyBlockquote as BorderQuote } from '../../components/border/typography';
import { TypographyBlockquote as CircuitBoardQuote } from '../../components/circuit-board/typography';
import { blockquote as HoneyCombQuote } from '../../components/honey-comb/typography';
import { Blockquote as PaddingQuote } from '../../components/padding/typography';
import { getTypographyFallbackTag } from '../typography-parts';

const citation = 'https://example.test/quotation';
const text = 'Quoted text';
function assertQuote(markup: string) {
  assert.match(markup, /^<blockquote\b[^>]*\scite="https:\/\/example\.test\/quotation"[^>]*>Quoted text<\/blockquote>$/);
}

// Direct, actual named quote components. Not public handler module-load SSR:
// the public handler loads modules in a client effect.
test('all five named family quote components render the native citation attribute', () => {
  for (const Quote of [DefaultQuote, BorderQuote, CircuitBoardQuote, HoneyCombQuote, PaddingQuote]) {
    assertQuote(renderToStaticMarkup(<Quote cite={citation}>{text}</Quote>));
  }
});

test('the existing intrinsic quote fallback tag renders a native citation attribute', () => {
  assert.equal(getTypographyFallbackTag('Blockquote'), 'blockquote');
  assertQuote(renderToStaticMarkup(createElement(getTypographyFallbackTag('Blockquote'), { cite: citation }, text)));
});
