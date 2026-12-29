import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';

const root = new URL('../../../', import.meta.url);
const read = relative => readFileSync(new URL(relative, root), 'utf8');

test('root browser entry and CSS remain the one Vite application, with docs compatibility exports', () => {
  assert.match(read('index.html'), /<script type="module" src="\/src\/main\.tsx"><\/script>/);
  const main = read('src/main.tsx');
  assert.match(main, /import App from '\.\/App\.tsx'/);
  assert.match(main, /import '\.\/index\.css'/);
  assert.equal([...main.matchAll(/createRoot\(/g)].length, 1);
  assert.match(read('src/App.tsx'), /export \{ default \} from '@apps\/ui\/App';/);
  assert.match(read('src/router.tsx'), /export \{ AppRouter \} from '@apps\/ui\/router';/);
  assert.doesNotMatch(read('src/router.tsx'), /BrowserRouter|showcaseRoutes|const Navigation/);
});

test('private docs app owns its real provider composition and routes while legacy pages stay reachable', () => {
  for (const file of ['apps/ui/package.json', 'apps/ui/src/App.tsx', 'apps/ui/src/router.tsx']) {
    assert.ok(existsSync(new URL(file, root)), 'missing private docs app file ' + file);
  }
  const manifest = JSON.parse(read('apps/ui/package.json'));
  assert.equal(manifest.name, '@arise-ui/docs-app');
  assert.equal(manifest.private, true);
  assert.equal(manifest.type, 'module');
  assert.equal(manifest.publishConfig, undefined);
  const app = read('apps/ui/src/App.tsx');
  assert.match(app, /import \{ ColorProvider, ThemeProvider \} from '@arise-ui\/ui';/);
  assert.match(app, /import \{ AppRouter \} from '\.\/router';/);
  assert.match(app, /<ThemeProvider>\s*<ColorProvider>\s*<AppRouter\s*\/>\s*<\/ColorProvider>\s*<\/ThemeProvider>/);
  const router = read('apps/ui/src/router.tsx');
  assert.match(router, /BrowserRouter as Router/);
  assert.match(router, /export function AppRouter\(/);
  assert.deepEqual([...router.matchAll(/from '(@\/pages[^']*)'/g)].map(match => match[1]), [
    '@/pages/legacy', '@/pages/showcases', '@/pages/showcases/ShowcaseIndex', '@/pages/showcases/compositions/SystemShowcase',
  ]);
  assert.match(router, /path=\{\x60\/ui\/\$\{slug\}\x60\}/);
  assert.match(router, /path=\{\x60\/showcases\/\$\{slug\}\x60\}/);
});

test('root Vite and TypeScript resolve docs sources without extending the SDK build into the app', () => {
  const vite = read('vite.config.ts');
  assert.match(vite, /'@apps\/ui': path\.resolve\(__dirname, '\.\/apps\/ui\/src'\)/);
  assert.match(vite, /'@': path\.resolve\(__dirname, '\.\/src'\)/);
  const paths = JSON.parse(read('tsconfig.json')).compilerOptions.paths;
  assert.deepEqual(paths['@apps/ui/*'], ['./apps/ui/src/*']);
  assert.deepEqual(paths['@arise-ui/ui'], ['./packages/ui/src/index.ts']);
  assert.deepEqual(paths['@/*'], ['./src/*']);
  assert.doesNotMatch(read('vite.sdk.config.ts'), /@apps\/ui|apps\/ui\/src/);
  assert.match(read('packages/ui/src/index.ts'), /from '\.\.\/\.\.\/\.\.\/src\/ui\/index'/);
  assert.match(read('packages/ui/src/sdk-entry.ts'), /import '\.\.\/\.\.\/\.\.\/src\/index\.css'/);
});
