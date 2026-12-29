import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';

// Run from the repository root. These checks cover source wiring only;
// runtime, accessibility, and visual behavior require a verified app build.
const read = (path) => readFileSync(path, 'utf8');

test('System composition is discoverable via both existing showcase route aliases', () => {
  const router = read('apps/ui/src/router.tsx');
  const gallery = read('src/pages/showcases/ShowcaseIndex.tsx');
  const registry = read('src/pages/showcases/index.ts');

  assert.match(gallery, /name:\s*'System UI',\s*slug:\s*'system'/);
  assert.match(router, /slug:\s*'system',\s*element:\s*<SystemShowcase\s*\/>/);
  assert.match(router, /path=\{\x60\/ui\/\$\{slug\}\x60\}/);
  assert.match(router, /path=\{\x60\/showcases\/\$\{slug\}\x60\}/);
  assert.match(registry, /export \{ SystemShowcase \} from '\.\/compositions\/SystemShowcase';/);
  assert.match(registry, /'system':\s*\(\)\s*=>\s*import\('\.\/compositions\/SystemShowcase'\)/);
  assert.ok(existsSync('src/pages/showcases/compositions/SystemShowcase.tsx'));
});

test('System composition reaches the private SDK through its established source barrel', () => {
  const uiEntry = read('src/ui/index.ts');
  const sdkEntry = read('packages/ui/src/index.ts');
  assert.match(uiEntry, /export \{ SystemPanel, SystemNotification \} from '\.\/compositions\/system\/system-surfaces';/);
  assert.match(uiEntry, /export type \{ SystemPanelProps, SystemNotificationProps, SystemTone, SystemEffects, SystemAnnouncement \} from '\.\/compositions\/system\/system-surfaces';/);
  assert.match(sdkEntry, /export \* from '\.\.\/\.\.\/\.\.\/src\/ui\/index';/);
});

test('gallery app imports the separate System composition stylesheet', () => {
  const appCss = read('src/index.css');
  assert.match(appCss, /@import "\.\/ui\/compositions\/system\/system-surfaces\.css";/);
  assert.ok(existsSync('src/ui/compositions/system/system-surfaces.css'));
});

test('readiness progress stays inside a definition description and occupies a full metric row', () => {
  const page = read('src/pages/showcases/compositions/SystemShowcase.tsx');
  const surface = read('src/ui/compositions/system/system-surfaces.tsx');
  const stylesheet = read('src/ui/compositions/system/system-surfaces.css');
  assert.match(page, /label: 'Readiness', kind: 'progress', value: 72/);
  assert.match(page, /<SystemMetricList aria-label="Field metrics" items=\{fieldMetrics\}/);
  assert.match(surface, /<dd className="arise-system-metric-list__meter">[\s\S]*?<TerminalProgress\b[\s\S]*?aria-label=\{item.label\}[\s\S]*?\/>\s*<\/dd>/);
  assert.match(stylesheet, /\.arise-system-metric-list__meter\s*\{\s*grid-column:\s*1 \/ -1;\s*min-width:\s*0;\s*\}/);
});

test('primary navigation has a bounded four-column narrow layout and retains its desktop row', () => {
  const router = read('apps/ui/src/router.tsx');
  const navigation = router.slice(router.indexOf('const Navigation ='), router.indexOf('const AppContent ='));
  const styles = read('apps/ui/src/gallery-chrome.css');
  // Source contract only. Chrome smoke checks actual rendered navigation bounds.
  assert.match(navigation, /className="arise-docs-nav-rail cyber-shape-frame"/);
  assert.match(navigation, /className="arise-docs-nav-links"/);
  assert.match(navigation, /className="arise-docs-nav-face cyber-shape-frame"/);
  assert.match(styles, /\.arise-docs-nav\s*\{[^}]*position:\s*sticky;[^}]*width:\s*100%;/s);
  assert.match(styles, /\.arise-docs-nav-links\s*\{[^}]*grid-template-columns:\s*repeat\(4, minmax\(0, 1fr\)\)/s);
  assert.match(styles, /\.arise-docs-nav-link\s*\{[^}]*min-width:\s*0;/s);
  assert.match(styles, /\.arise-docs-nav-face\s*\{[^}]*min-height:\s*44px;[^}]*flex-direction:\s*column;[^}]*overflow-wrap:\s*anywhere;/s);
  assert.match(styles, /@media \(min-width: 52rem\)[\s\S]*?grid-template-columns:\s*minmax\(12rem, 1fr\)\s*minmax\(25rem, 44rem\);[\s\S]*?flex-direction:\s*row;/);
  assert.match(router, /className="min-h-screen pb-12 flex flex-col items-center arise-docs-app"/);
  assert.match(styles, /scroll-padding-block-start:\s*9rem;/);
});

test('compact primary navigation keeps the existing visible link labels and accessible names', () => {
  const router = read('apps/ui/src/router.tsx');
  const navigation = router.slice(router.indexOf('const Navigation ='), router.indexOf('const AppContent ='));
  assert.match(navigation, /<nav aria-label="Primary"/);
  assert.match(navigation, /<Link key=\{to\} to=\{to\} aria-label=\{label\} aria-current=\{isActive \? 'page' : undefined\} className="arise-docs-nav-link">/);
  assert.match(navigation, /<Icon size=\{14\} aria-hidden="true"\s*\/>/);
  assert.match(navigation, /<span>\{label\}<\/span>/);
  const styles = read('apps/ui/src/gallery-chrome.css');
  assert.match(styles, /\.arise-docs-nav-face svg\s*\{[^}]*flex:\s*none;/s);
  assert.match(styles, /\.arise-docs-nav-link:focus-visible\s*\{[^}]*outline:/s);
  assert.deepEqual([...navigation.matchAll(/to: '([^']+)', label: '([^']+)'/g)].map(([, path, name]) => [path, name]), [
    ['/', 'DASHBOARD'], ['/panels', 'PANELS'], ['/elements', 'ELEMENTS'], ['/ui', 'SHOWCASES'],
  ]);
});

test('docs palette is selected from ColorProvider channels rather than last registered component family', () => {
  const styles = read('apps/ui/src/gallery-chrome.css');
  const header = read('src/pages/showcases/_components/ShowcaseHeader.tsx');
  assert.match(styles, /\.arise-docs-app\s*\{[^}]*--docs-accent:\s*hsl\(var\(--accent-base,/s);
  assert.match(styles, /--docs-ink:\s*hsl\(var\(--surface-foreground,/);
  assert.match(styles, /--docs-surface:\s*hsl\(var\(--container-background,/);
  assert.match(styles, /--docs-background:\s*hsl\(var\(--surface-background,/);
  assert.doesNotMatch(styles, /var\(--df-/);
  assert.doesNotMatch(header, /var\(--df-/);
  const colors = JSON.parse(read('src/ui/config/colors.json'));
  for (const theme of colors.themes) {
    const palette = theme.colors[0];
    for (const value of [palette.accent.base, palette.surface.foreground, palette.container.background, palette.surface.background]) {
      assert.match(value, /^\d+(?:\.\d+)?\s+\d+(?:\.\d+)?%\s+\d+(?:\.\d+)?%$/);
    }
  }
});
