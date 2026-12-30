import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const read=path=>readFileSync(new URL('../../'+path,import.meta.url),'utf8');

test('the actual public and gallery Collapsible source share only the generated native entry marker',()=>{
  assert.match(read('src/ui/index.ts'),/export \{ default as Collapsible \} from '\.\/handlers\/collapsible';/);
  assert.match(read('src/pages/showcases/layout/CollapsibleShowcase.tsx'),/from '@\/ui\/handlers\/collapsible'/);
  const handler=read('src/ui/handlers/collapsible.tsx');
  assert.match(handler,/data-arise-collapsible-motion/);
  assert.match(handler,/asChild|forceMount/);
  assert.doesNotMatch(handler.slice(handler.indexOf('export interface CollapsibleProps'),handler.indexOf('const CollapsibleHandler')), /animated/);
  const gate=read('src/ui/components/_shared/collapsible-entry.ts');
  assert.match(gate,/attributeFilter: \['data-state', 'class', 'style'\]/);
  assert.match(gate,/record\.attributeName === 'data-state'/);
  assert.doesNotMatch(gate,/setTimeout|setInterval|requestAnimationFrame|useState/);
});

test('the private measured entry stylesheet has finite native height motion and never defines a closing animation',()=>{
  const css=read('src/ui/styles/collapsible-motion.css').replace(/\/\*[\s\S]*?\*\//g,'');
  assert.match(css,/@layer components/);
  assert.match(css,/prefers-reduced-motion: no-preference/);
  assert.match(css,/forced-colors: none/);
  assert.match(css,/data-arise-collapsible-motion/);
  assert.match(css,/data-arise-collapsible-entry-active/);
  assert.match(css,/data-state="open"/);
  assert.match(css,/:not\(:focus-within\)/);
  assert.match(css,/animation:[^;}]*180ms/);
  assert.match(css,/height:\s*var\(--radix-collapsible-content-height\)/);
  assert.match(css,/overflow:\s*hidden/);
  assert.doesNotMatch(css,/data-state="closed"|animation-fill-mode:\s*(?:forwards|both)|!important/);
  assert.equal(read('src/index.css').split('@import "./ui/styles/collapsible-motion.css";').length,2);
});
