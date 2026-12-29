import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createCandidateOptions, filterCandidateCss } from '../sdk-candidate-contract.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const pkg = JSON.parse(readFileSync(path.join(root, 'package.json'), 'utf8'));

test('candidate uses an isolated ESM library entry, output, and source aliases', () => {
  const options = createCandidateOptions(root, pkg);
  assert.equal(options.publicDir, false);
  assert.equal(options.build.outDir, path.join(root, 'build/arise-sdk-preview/dist'));
  assert.equal(options.build.lib.entry, path.join(root, 'packages/ui/src/sdk-entry.ts'));
  assert.deepEqual(options.build.lib.formats, ['es']);
  assert.equal(options.build.lib.fileName, 'index');
  assert.equal(options.build.lib.cssFileName, 'styles');
  assert.equal(options.resolve.alias['@'], path.join(root, 'src'));
  assert.equal(options.resolve.alias['@arise-ui/ui'], path.join(root, 'packages/ui/src/index.ts'));
});

test('candidate externalizes peers and actual declared runtime imports but not source aliases or server packages', () => {
  const { external } = createCandidateOptions(root, pkg).build.rollupOptions;
  for (const id of ['react','react/jsx-runtime','react-dom','react-dom/client','@radix-ui/react-slot','@radix-ui/react-direction','lucide-react']) assert.equal(external(id), true, id);
  for (const id of ['@/lib/utils','@arise-ui/ui','./components/default/button.tsx','@google/genai','express','vite','@radix-ui/react-slot-other']) assert.equal(external(id), false, id);
});

test('candidate CSS removes only the exact remote font import from its real app stylesheet', () => {
  const source = readFileSync(path.join(root, 'src/index.css'), 'utf8');
  const filtered = filterCandidateCss(source);
  assert.equal(filtered.includes('fonts.googleapis.com'), false);
  assert.equal(filtered, source.slice(source.indexOf('\n') + 1));
  assert.match(filtered, /system-surfaces\.css/);
  assert.throws(() => filterCandidateCss(filtered));
});

test('Vite config explicitly preserves the literal false publicDir type after the JS options spread', () => {
  const source = readFileSync(path.join(root, 'vite.sdk.config.ts'), 'utf8');
  // createCandidateOptions returns a JS object, whose mutable property is
  // inferred as boolean. Vite accepts only string | false, not boolean.
  assert.match(source, /\.\.\.candidate,\s*publicDir:\s*false,/);
});
