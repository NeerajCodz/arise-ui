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

const fieldExercise = await import('../../../src/pages/showcases/compositions/system-field-exercise.ts')
  .catch(error => {
    if (error.code === 'ERR_MODULE_NOT_FOUND' && error.url?.endsWith('/system-field-exercise.ts')) return undefined;
    throw error;
  });
const { summarizeSystemQuest } = await import('../../../src/ui/compositions/system/system-objectives.ts');

test('the relay exercise advances one sample at a time, then submits and resets locally', () => {
  assert.ok(fieldExercise, 'missing gallery-only relay exercise state');
  const { advanceFieldExercise, getFieldExercise } = fieldExercise;
  let step = 0;
  for (const expected of [
    { readings: 0, percent: 50, action: 'Record sample 1', submitted: false, finalStates: ['active', 'pending'] },
    { readings: 1, percent: 50, action: 'Record sample 2', submitted: false, finalStates: ['active', 'pending'] },
    { readings: 2, percent: 50, action: 'Record sample 3', submitted: false, finalStates: ['active', 'pending'] },
    { readings: 3, percent: 75, action: 'Submit sample report', submitted: false, finalStates: ['complete', 'active'] },
    { readings: 3, percent: 100, action: 'Reset exercise', submitted: true, finalStates: ['complete', 'complete'] },
  ]) {
    const scene = getFieldExercise(step);
    assert.equal(scene.readings, expected.readings);
    assert.equal(scene.action, expected.action);
    assert.equal(scene.submitted, expected.submitted);
    assert.equal(summarizeSystemQuest(scene.tasks).percent, expected.percent);
    assert.deepEqual(scene.tasks.map(item => item.id), ['route', 'equipment', 'readings', 'report']);
    assert.deepEqual(scene.tasks.map(item => item.state), ['complete', 'complete', ...expected.finalStates]);
    assert.ok(scene.submitted ? scene.status.includes('Nothing was sent') : scene.status.startsWith(expected.readings + ' of 3 readings'));
    step = advanceFieldExercise(step);
  }
  assert.equal(step, 0);
  assert.equal(summarizeSystemQuest(getFieldExercise(step).tasks).percent, 50);
});

test('the relay control changes the existing quest and uses one persistent native button', () => {
  const page = read('src/pages/showcases/compositions/SystemShowcase.tsx');
  const css = read('src/pages/showcases/compositions/system-showcase.css');
  assert.match(page, /const \{ tasks, readings, submitted, status, action \} = getFieldExercise\(exerciseStep\)/);
  assert.match(page, /<SystemQuestPanel\b[^>]*id=\{questId\}[^>]*items=\{tasks\}/);
  assert.match(page, /<p\s+role="status"\s+aria-atomic="true">\{status\}<\/p>/);
  assert.match(page, /<button\b[^>]*type="button"[^>]*aria-controls=\{questId\}[^>]*onClick=\{\(\) => setExerciseStep\(advanceFieldExercise\)\}[^>]*>\s*\{action\}\s*<\/button>/);
  assert.match(page, /className="arise-system-preview__exercise-frame cyber-shape-frame" aria-hidden="true"/);
  assert.match(css, /\.arise-system-preview__exercise\s*\{[^}]*flex-wrap:\s*wrap;/s);
  assert.match(css, /\.arise-system-preview__exercise button\s*\{[^}]*min-block-size:\s*44px;/s);
});
