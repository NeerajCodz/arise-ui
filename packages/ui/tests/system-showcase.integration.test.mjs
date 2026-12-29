import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';

// Run from the repository root. These checks cover source wiring only;
// runtime, accessibility, and visual behavior require a verified app build.
const read = (path) => readFileSync(path, 'utf8');

test('System composition is discoverable via both existing showcase route aliases', () => {
  const router = read('src/router.tsx');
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
  const stylesheet = read('src/pages/showcases/compositions/system-showcase.css');
  assert.match(page, /<dt>Readiness<\/dt><dd>72%<\/dd>\s*<dd className="arise-system-preview__readiness-meter">[\s\S]*?<Progress\b[\s\S]*?aria-label="Readiness"[\s\S]*?\/>\s*<\/dd>/);
  assert.match(stylesheet, /\.arise-system-preview__readiness-meter\s*\{\s*grid-column:\s*1 \/ -1;\s*min-width:\s*0;\s*\}/);
});
