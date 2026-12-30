import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { getLegacyFramePoints } from '../../../src/pages/legacy-frame-geometry.ts';
import { resolveBadgePreview } from '../../../src/pages/showcases/data-display/badge-preview.ts';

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

test('legacy previews use recovered strokes rather than clipped rectangles', () => {
  const page = read('src/pages/legacy.tsx');
  assert.match(page, /<LegacyFrame shape=\{`v\$\{version\}`\}/);
  assert.match(page, /<LegacyFrame shape="live-right"/);
  assert.match(page, /<LegacyFrame shape="tall"/);
  assert.match(page, /vectorEffect="non-scaling-stroke"/);
  assert.doesNotMatch(page, /clip-path-(?:v[1-7]|panel|tall|live-right|button)\b/);
});
test('legacy clips stay distinct and preserve notches', () => {
  const shapes = ['v1','v2','v3','v4','v5','v6','v7'];
  assert.equal(new Set(shapes.map(shape => getLegacyFramePoints(shape, 301, 201))).size, 7);
  assert.ok(getLegacyFramePoints('v1', 301, 201).includes('150.5,190.5'));
  assert.ok(getLegacyFramePoints('v7', 301, 201).includes('150.5,10.5'));
  assert.equal(getLegacyFramePoints('v3', 301, 201).split(' ')[1], '240.5,0.5');
  assert.equal(getLegacyFramePoints('live-right', 301, 101).split(' ')[0], '45.5,0.5');
});
test('legacy previews have a simple bounded polygon at narrow and wide sizes', () => {
  const cross = (a,b,c) => (b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
  const shapes = ['panel','tall','v1','v2','v3','v4','v5','v6','v7','live-right'];
  for (const width of [1.25,7,39,121.5,288,301]) for (const height of [1.25,18,44,96,192.25]) for (const shape of shapes) {
    const result = getLegacyFramePoints(shape,width,height);
    const pts = result.split(' ').map(pair => pair.split(',').map(Number));
    assert.equal(new Set(result.split(' ')).size, pts.length);
    assert.ok(pts.length >= 4);
    assert.ok(pts.every(([x,y])=> x >= .5 && x <= width-.5 && y >= .5 && y <= height-.5));
    for(let i=0;i<pts.length;i++) for(let j=i+2;j<pts.length;j++) {
      if(i===0 && j===pts.length-1) continue;
      const a=pts[i],b=pts[(i+1)%pts.length],c=pts[j],d=pts[(j+1)%pts.length];
      assert.ok(!(cross(a,b,c)*cross(a,b,d)<0 && cross(c,d,a)*cross(c,d,b)<0),shape+' crosses itself');
    }
  }
  assert.equal(getLegacyFramePoints('v2',NaN,100),'');
  assert.equal(getLegacyFramePoints('v7',0,100),'');
});

test('gallery catalog and family demos use inert continuous backing frames', () => {
  const index=read('src/pages/showcases/ShowcaseIndex.tsx');
  const grid=read('src/pages/showcases/_components/VersionGrid.tsx');
  assert.match(index,/arise-docs-index-category relative/);
  assert.match(index,/<span aria-hidden="true" className="arise-docs-index-backdrop cyber-shape-frame"/);
  assert.match(index,/arise-docs-index-link cyber-shape-frame/);
  assert.match(index,/\{VERSIONS.length\} design versions/);
  assert.match(grid,/arise-docs-version-tag cyber-shape-tag/);
  assert.match(grid,/<span aria-hidden="true" className="arise-docs-version-backdrop cyber-shape-frame"/);
  assert.match(grid,/data-showcase-family=\{version\}/);
  assert.match(grid,/ALL_VERSIONS = VERSIONS/);
  assert.match(grid,/renderComponent\(version\)/);
  assert.match(grid,/overflow-hidden/);
  assert.doesNotMatch(grid,/Corner Accents/);
  const css=read('apps/ui/src/gallery-chrome.css');
  assert.match(grid,/className="arise-docs-version-tag cyber-shape-tag inline-block mb-2 ml-4"/);
  assert.match(grid,/<div className="relative">\s*<span aria-hidden="true" className="arise-docs-version-backdrop cyber-shape-frame" \/>\s*<div className="relative z-10 [^"]*overflow-hidden">/);
  assert.match(css,/\.arise-docs-version-tag\s*\{[^}]*max-inline-size:\s*calc\(100% - 1rem\);[^}]*overflow-wrap:\s*anywhere;/);
});

test('gallery effects toggle explicitly turns effects off in each theme', () => {
  assert.match(read('src/pages/showcases/_components/ShowcaseTemplate.tsx'), /effects: effectsEnabled \? 'on' : 'off'/);
});

test('real calendar table and slider controls forward supported choices',()=>{
 const calendar=read('src/pages/showcases/data-display/CalendarShowcase.tsx');
 assert.match(calendar,/useState<DateRange>\(\)/);
 assert.match(calendar,/type === 'range' \? \([\s\S]*?mode="range"\s+selected=\{range\}\s+onSelect=\{setRange\}[\s\S]*?\) : \([\s\S]*?mode="single"\s+selected=\{date\}\s+onSelect=\{setDate\}/);
 assert.match(read('src/pages/showcases/data-display/TableShowcase.tsx'),/<Table[^>]*type=\{type === 'striped' && version === 'default' \? 'striped' : 'default'\}/);
 const slider=read('src/pages/showcases/inputs/SliderShowcase.tsx');assert.match(slider,/SLIDER_TYPES = \['default', 'vertical'\]/);assert.match(slider,/orientation=\{type === 'vertical' \? 'vertical' : 'horizontal'\}/);
 for(const [part,label] of [['Input','text input'],['Textarea','multi-line text input'],['RadioGroup','preview choices'],['Select','preview option']])assert.ok(read('src/pages/showcases/inputs/'+part+'Showcase.tsx').includes('aria-label={`'+'$'+'{version} '+label+'`}'));
});
test('badge gallery faithfully routes supported types and discloses unavailable named variants',()=>{
 const legacy=['ghost','glass-morphism','honey-comb','matrix-grid','neon','padding','terminal-window'];
 const structural=['angular-corner','border','circuit-board','compact','data-panel','default','energy-shield','holo-frame','large','pill','quantum-gate','raised','tactical-hud','tech-panel'];
 const variants=['default','primary','secondary','neutral','destructive','success','warning','info'];
 for(const v of legacy) for(const type of ['default','solid','outline','soft']) for(const variant of variants) {
  const p=resolveBadgePreview(v,type,variant);
  assert.equal(p.type,undefined);
  assert.ok(['default','secondary','destructive','outline'].includes(p.variant));
  assert.match(p.notice,/Legacy combined style\/color variant/);
 }
 for(const v of structural) for(const type of ['default','solid','outline','soft']) for(const variant of variants) {
  const p=resolveBadgePreview(v,type,variant);
  assert.equal(p.type,type);
  assert.ok(['default','secondary','destructive','outline'].includes(p.variant));
  if(['border','circuit-board'].includes(v)&&variant==='secondary')assert.equal(p.variant,'default');
 }
 assert.deepEqual(resolveBadgePreview('honey-comb','outline','success'),{variant:'outline',notice:'Legacy combined style/color variant: outline (named color unavailable; gallery palette only)'});
 assert.deepEqual(resolveBadgePreview('padding','soft','primary'),{variant:'default',notice:'Legacy combined style/color variant: default (selected structural style unavailable; gallery palette only)'});
 assert.deepEqual(resolveBadgePreview('angular-corner','outline','success'),{type:'outline',variant:'default',notice:'Named variant unavailable; gallery palette only'});
 const source=read('src/pages/showcases/data-display/BadgeShowcase.tsx');
 assert.match(source,/<Badge[^>]*type=\{preview.type\} variant=\{preview.variant\} effects=\{effects\}>/);
 assert.match(source,/preview.notice &&/);
 assert.match(read('src/ui/handlers/badge.tsx'),/type\?: BadgeType \| "soft"/);
 assert.match(read('src/ui/handlers/badge.tsx'),/variant\?: "default" \| "secondary" \| "destructive" \| "outline"/);
});

test('preview options disclose unavailable modes and disable singleton choices', () => {
  for(const part of ['data-display/AnalogClock','data-display/Carousel','data-display/DataTable','data-display/DigitalClock','data-display/Spinner','inputs/Checkbox','inputs/Select','layout/ScrollArea','navigation/Command','navigation/NavigationMenu','overlays/Dialog','overlays/Drawer','overlays/DropdownMenu','overlays/Popover','overlays/Sheet']){
    const s=read('src/pages/showcases/'+part+'Showcase.tsx');assert.match(s,/_TYPES\s*=\s*\['default'\];/,part);assert.match(s,/defaultType="default"/,part);assert.match(s,/typeNotice="[^"]+"/,part);
  }
  const header=read('src/pages/showcases/_components/ShowcaseHeader.tsx');
  assert.match(header,/disabled=\{availableTypes.length < 2\}/);
  assert.match(header,/disabled=\{availableVariants.length < 2\}/);
  assert.match(header,/aria-describedby=\{typeNotice \?/);
  assert.match(header,/showEffectsControl && <div/);
});
test('family-specific gallery choices map only to real existing implementations', () => {
  for(const part of ['RadioGroup','Switch']){
    const s=read('src/pages/showcases/inputs/'+part+'Showcase.tsx');
    assert.match(s,/OUTLINE_FAMILIES = new Set\(\['border','circuit-board'\]\)/);
    assert.match(s,/uiType=\{type === 'outline' && OUTLINE_FAMILIES.has\(version\) \? 'outline' : 'default'\}/);
    assert.match(s,/typeNotice=/);
  }
  assert.match(read('src/pages/showcases/inputs/TextareaShowcase.tsx'),/uiType=\{version === 'angular-corner' \? \(type === 'filled' \? 'solid' : type === 'outline' \? 'outline' : 'default'\) : undefined\}/);
  const sonner=read('src/pages/showcases/feedback/SonnerShowcase.tsx');
  assert.match(sonner,/availableVariants=\{\['default'\]\}/);
  assert.match(sonner,/showEffectsControl=\{false\}/);
});
