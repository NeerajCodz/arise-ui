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

test('docs navigation uses in-flow angular frames and retains all primary routes', () => {
  const router = read('apps/ui/src/router.tsx');
  const navigation = router.slice(router.indexOf('const Navigation'), router.indexOf('const AppContent'));
  assert.match(router, /import '\.\/gallery-chrome\.css';/);
  assert.match(navigation, /aria-label="Primary" className="arise-docs-nav"/);
  assert.match(navigation, /className="arise-docs-nav-rail cyber-shape-frame"/);
  assert.match(navigation, /className="arise-docs-nav-link"/);
  assert.match(navigation, /className="arise-docs-nav-face cyber-shape-frame"/);
  assert.match(navigation, /aria-current=\{isActive \? 'page' : undefined\}/);
  assert.ok(navigation.includes('ui|showcases'));
  assert.doesNotMatch(navigation, /clip-path-panel|border-cyber-blue|whileHover/);
  assert.deepEqual([...navigation.matchAll(/to: '([^']+)'/g)].map(match => match[1]), ['/', '/panels', '/elements', '/ui']);
  const styles = read('apps/ui/src/gallery-chrome.css');
  assert.match(styles, /\.arise-docs-nav \{[^}]*position: sticky;/s);
  assert.match(styles, /grid-template-columns: repeat\(4, minmax\(0, 1fr\)\)/);
  assert.match(styles, /\.arise-docs-nav-face \{[^}]*min-height: 44px;/s);
  assert.match(styles, /\.arise-docs-nav-link:focus-visible \{[^}]*outline:/s);
  assert.doesNotMatch(read('src/index.css'), /gallery-chrome/);
});

test('shared docs showcase controls have continuous frames and keyboard-accessible names', () => {
  const header = read('src/pages/showcases/_components/ShowcaseHeader.tsx');
  assert.match(header, /arise-docs-showcase-controls cyber-shape-frame/);
  assert.match(header, /arise-docs-showcase-tag cyber-shape-tag/);
  assert.match(header, /htmlFor=\{typeId\}[\s\S]*?<select\s+id=\{typeId\}/);
  assert.match(header, /htmlFor=\{variantId\}[\s\S]*?<select\s+id=\{variantId\}/);
  assert.match(header, /aria-pressed=\{effectsEnabled\}/);
  assert.equal([...header.matchAll(/<button\s+type="button"/g)].length, 3);
});

test('card showcase forwards its selected structural type through the public Card API', () => {
  const source=read('src/pages/showcases/layout/CardShowcase.tsx');
  assert.match(source,/defaultType="outline"/);
  assert.match(source,/type=\{type === 'outline' \|\| type === 'solid' \? type : 'default'\}/);
  assert.doesNotMatch(source,/uiType=\{type\}/);
});
