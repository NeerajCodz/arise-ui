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
  // Source contract only. The Chrome smoke separately checks actual rendered
  // navigation bounds at 320, 768, and 1440px.
  const panel = navigation.match(/<div className="([^"]*clip-path-panel[^"]*)">/)?.[1].split(/\s+/);
  const item = navigation.match(/<motion.div\s+className=\{\x60([^$]+)\$\{/)?.[1].trim().split(/\s+/);
  assert.ok(panel, 'missing navigation panel');
  assert.ok(item, 'missing navigation link content');
  for (const token of ['grid', 'grid-cols-4', 'w-full', 'min-w-0', 'sm:flex', 'sm:w-auto', 'sm:gap-2']) {
    assert.ok(panel.includes(token), 'navigation panel must include ' + token);
  }
  for (const token of ['flex-col', 'min-h-11', 'min-w-0', 'px-1', 'gap-1', 'tracking-normal', 'text-center',
    'sm:flex-row', 'sm:min-h-0', 'sm:px-4', 'sm:py-2', 'sm:gap-2', 'sm:tracking-widest', 'sm:text-start']) {
    assert.ok(item.includes(token), 'navigation item must include ' + token);
  }
  assert.match(router, /className="min-h-screen pt-32 sm:pt-24 pb-12/);
});

test('compact primary navigation keeps the existing visible link labels and accessible names', () => {
  const router = read('apps/ui/src/router.tsx');
  const navigation = router.slice(router.indexOf('const Navigation ='), router.indexOf('const AppContent ='));
  assert.match(navigation, /<nav aria-label="Primary"/);
  assert.match(navigation, /<Link key=\{to\} to=\{to\} aria-label=\{label\} className="min-w-0">/);
  assert.match(navigation, /<Icon size=\{14\} aria-hidden="true" className="shrink-0"\s*\/>/);
  assert.match(navigation, /<span className="min-w-0 \[overflow-wrap:anywhere\]">\{label\}<\/span>/);
  assert.deepEqual([...navigation.matchAll(/to: '([^']+)', label: '([^']+)'/g)].map(([, path, name]) => [path, name]), [
    ['/', 'DASHBOARD'], ['/panels', 'PANELS'], ['/elements', 'ELEMENTS'], ['/ui', 'SHOWCASES'],
  ]);
});
