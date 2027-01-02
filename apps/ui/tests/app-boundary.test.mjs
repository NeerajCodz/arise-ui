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

const showcaseFilter = await import('../../../src/pages/showcases/showcase-index-filter.ts').catch(error => {
  if (error.code === 'ERR_MODULE_NOT_FOUND' && error.url?.endsWith('/showcase-index-filter.ts')) return undefined;
  throw error;
});

const directoryFixture = Object.freeze([
  Object.freeze({ name: 'Buttons & Actions', components: Object.freeze([
    Object.freeze({ name: 'Button', slug: 'button' }),
    Object.freeze({ name: 'Button Group', slug: 'button-group' }),
    Object.freeze({ name: 'Toggle', slug: 'toggle' }),
  ]) }),
  Object.freeze({ name: 'Data Display', components: Object.freeze([
    Object.freeze({ name: 'Table', slug: 'table' }),
    Object.freeze({ name: 'Data Table', slug: 'data-table' }),
  ]) }),
]);

test('gallery search matches names, slugs and whole categories without inventing results', () => {
  assert.ok(showcaseFilter, 'missing gallery directory filter');
  const { filterShowcaseCategories } = showcaseFilter;
  const slugs = query => filterShowcaseCategories(directoryFixture, query)
    .flatMap(category => category.components.map(component => component.slug));
  assert.deepEqual(slugs(''), ['button','button-group','toggle','table','data-table']);
  assert.deepEqual(slugs('  \t   '), slugs(''));
  assert.deepEqual(slugs('BUTTON'), ['button','button-group']);
  assert.deepEqual(slugs('  group   button  '), ['button-group']);
  assert.deepEqual(slugs('button-group'), ['button-group']);
  assert.deepEqual(slugs('buttons & actions'), ['button','button-group','toggle']);
  assert.deepEqual(slugs('data display'), ['table','data-table']);
  assert.deepEqual(slugs('data table'), ['data-table']);
  assert.deepEqual(slugs('nonexistent'), []);
  assert.deepEqual(slugs(''), ['button','button-group','toggle','table','data-table']);
  assert.equal(directoryFixture[0].components.length, 3);
});

test('gallery query decodes shared links and changes only the q parameter', () => {
  assert.ok(showcaseFilter, 'missing gallery query helper');
  const { getShowcaseQuery, withShowcaseQuery } = showcaseFilter;
  assert.equal(getShowcaseQuery(''), '');
  assert.equal(getShowcaseQuery('?mode=grid&q=BUTTON+GROUP'), 'BUTTON GROUP');
  assert.equal(getShowcaseQuery('?q=first&q=second'), 'first');
  const changed = withShowcaseQuery('?q=old&keep=1&keep=2&q=duplicate&mode=grid', 'A & / + ⊙');
  const params = new URLSearchParams(changed);
  assert.deepEqual(params.getAll('q'), ['A & / + ⊙']);
  assert.deepEqual(params.getAll('keep'), ['1','2']);
  assert.equal(params.get('mode'), 'grid');
  assert.equal(getShowcaseQuery(changed), 'A & / + ⊙');
  assert.equal(withShowcaseQuery(changed, ''), '?keep=1&keep=2&mode=grid');
  assert.equal(withShowcaseQuery('?q=button', ''), '');
  assert.equal(getShowcaseQuery(withShowcaseQuery('', '  ')), '  ');
});

test('gallery search is a local URL-controlled native field with stable focus and responsive targets', () => {
  const page = read('src/pages/showcases/ShowcaseIndex.tsx');
  const css = read('src/pages/showcases/showcase-index-search.css');
  assert.match(page, /const \[query, setQuery\] = useState\(\(\) => getShowcaseQuery\(location\.search\)\)/);
  assert.match(page, /function changeQuery\(value: string\)\s*\{\s*setQuery\(value\);/);
  assert.match(page, /shouldSyncShowcaseQuery\(location\.search, pendingSearch\.current, navigationType\)/);
  assert.match(page, /filterShowcaseCategories\(categories, query, showcaseSearchAliases\)/);
  assert.match(page, /navigate\(\{ pathname: location\.pathname, search, hash: location\.hash \},\s*\{ replace: true, state: location\.state, preventScrollReset: true \}\)/);
  assert.match(page, /role="search" aria-label="Filter component showcases"/);
  assert.match(page, /<label htmlFor=\{searchId\}>Find a showcase<\/label>/);
  assert.match(page, /<input\b[^>]*id=\{searchId\}[^>]*type="search"[^>]*value=\{query\}[^>]*aria-controls=\{resultsId\}[^>]*onChange=\{event => changeQuery\(event\.currentTarget\.value\)\}/);
  assert.match(page, /<button type="button" disabled=\{!query\} onClick=\{clearQuery\}>Clear filter<\/button>/);
  assert.match(page, /function clearQuery\(\)\s*\{\s*changeQuery\(''\);\s*searchRef\.current\?\.focus\(\);/);
  assert.match(page, /<p role="status" aria-atomic="true">/);
  assert.match(page, /<div id=\{resultsId\}[^>]*>[\s\S]*?visibleCategories\.map\(/);
  assert.match(page, /No showcases match your filter/);
  assert.match(page, /to=\{\x60\/ui\/\$\{component\.slug\}\x60\}/);
  assert.match(page, /aria-hidden="true" className="arise-docs-search-frame cyber-shape-frame"/);
  assert.match(css, /\.arise-docs-search-controls\s*\{[^}]*grid-template-columns:\s*minmax\(0, 1fr\) auto;/s);
  assert.match(css, /\.arise-docs-search-controls\s*:\s*is\(input, button\)\s*\{[^}]*min-block-size:\s*44px;/s);
  assert.match(css, /\.arise-docs-search-controls\s*:\s*is\(input, button\):focus-visible\s*\{[^}]*outline:/s);
  assert.doesNotMatch(css, /clip-path:/);
});

test('gallery query does not let a delayed router replace erase a newer edit', () => {
  assert.ok(showcaseFilter);
  const { shouldSyncShowcaseQuery } = showcaseFilter;
  assert.equal(typeof shouldSyncShowcaseQuery, 'function');
  assert.equal(shouldSyncShowcaseQuery('?q=a', '?q=abc', 'REPLACE'), false);
  assert.equal(shouldSyncShowcaseQuery('?q=abc', '?q=abc', 'REPLACE'), true);
  assert.equal(shouldSyncShowcaseQuery('?q=a', '', 'REPLACE'), false);
  assert.equal(shouldSyncShowcaseQuery('', '', 'REPLACE'), true);
  assert.equal(shouldSyncShowcaseQuery('?q=external', null, 'REPLACE'), true);
  assert.equal(shouldSyncShowcaseQuery('?q=back', '?q=abc', 'POP'), true);
  assert.equal(shouldSyncShowcaseQuery('?q=link', '?q=abc', 'PUSH'), true);
});

test('gallery search results do not restart entrance motion while editing or clearing, and honor reduced motion', () => {
  const page = read('src/pages/showcases/ShowcaseIndex.tsx');
  assert.match(page, /const reducedMotion = useReducedMotion\(\)/);
  assert.match(page, /const \[hasFiltered, setHasFiltered\] = useState\(false\)/);
  assert.match(page, /const skipEntryMotion = hasFiltered \|\| Boolean\(query\) \|\| Boolean\(reducedMotion\)/);
  assert.match(page, /function changeQuery\(value: string\)\s*\{\s*setQuery\(value\);\s*setHasFiltered\(true\);/);
  assert.match(page, /initial=\{skipEntryMotion \? false : \{ opacity: 0, y: 20 \}\}/);
  assert.match(page, /transition=\{skipEntryMotion \? \{ duration: 0 \} : \{ duration: 0\.3, delay: idx \* 0\.1 \}\}/);
});

test('gallery aliases discover the real Toggle Group lab without creating a new route or duplicate results', () => {
  assert.ok(showcaseFilter);
  const labDirectory = [{ name: 'Buttons & Actions', components: [
    { name: 'Toggle', slug: 'toggle' },
    { name: 'Toggle Group', slug: 'toggle-group' },
    { name: 'Button Group', slug: 'button-group' },
  ] }];
  const aliases = new Map([
    ['toggle-group', ['Vercel UI SDK', 'Field Controls Lab']],
    ['not-a-real-route', ['Vercel UI SDK']],
  ]);
  const slugs = query => showcaseFilter.filterShowcaseCategories(labDirectory, query, aliases)
    .flatMap(category => category.components.map(component => component.slug));
  for (const query of ['Vercel', 'VERCEL UI SDK', 'Field Controls', 'field controls lab', 'Vercel field', 'Toggle Group']) {
    assert.deepEqual(slugs(query), ['toggle-group']);
  }
  assert.deepEqual(slugs('not-a-real-route'), []);
  assert.deepEqual(slugs(''), ['toggle','toggle-group','button-group']);
  assert.deepEqual(slugs('buttons & actions'), ['toggle','toggle-group','button-group']);
  assert.deepEqual(labDirectory[0].components.map(item => item.slug), ['toggle','toggle-group','button-group']);
});

test('Vercel discovery uses the original canonical directory and preserves the existing Field Controls jump', () => {
  const index = read('src/pages/showcases/ShowcaseIndex.tsx');
  const router = read('apps/ui/src/router.tsx');
  const togglePage = read('src/pages/showcases/buttons/ToggleGroupShowcase.tsx');
  const lab = read('apps/ui/src/vercel-field-controls/FieldControlsShowcase.tsx');
  const control = read('apps/ui/src/vercel-field-controls/FieldModeControl.tsx');
  assert.ok(showcaseFilter, 'missing gallery directory filter');
  const { categories, showcaseSearchAliases, filterShowcaseCategories } = showcaseFilter;
  const slugs = categories.flatMap(category => category.components.map(component => component.slug));
  const routed = [...router.matchAll(/\{ slug: '([^']+)', element: <[A-Za-z]+\s*\/>/g)].map(row => row[1]);
  assert.equal(slugs.length, 48);
  assert.equal(new Set(slugs).size, slugs.length);
  assert.deepEqual([...slugs].sort(), [...routed].sort());
  assert.deepEqual([...showcaseSearchAliases.keys()], ['button-group', 'toggle-group', 'input', 'slider', 'select', 'tabs', 'pagination', 'navigation-menu', 'scroll-area', 'progress']);
  assert.deepEqual(showcaseSearchAliases.get('toggle-group'), ['Vercel UI SDK', 'Field Controls Lab']);
  assert.deepEqual(showcaseSearchAliases.get('slider'), ['Vercel UI SDK', 'Resonance Range Lab', 'Vercel Slider']);
  assert.deepEqual(showcaseSearchAliases.get('select'), ['Vercel UI SDK', 'Signal Channel Lab', 'Vercel Combobox']);
  assert.deepEqual(showcaseSearchAliases.get('tabs'), ['Vercel UI SDK', 'Relay Channels Lab', 'Vercel Tabs']);
  assert.deepEqual(showcaseSearchAliases.get('pagination'), ['Vercel UI SDK', 'Archive Index Lab', 'Vercel Pagination']);
  assert.deepEqual(showcaseSearchAliases.get('navigation-menu'), ['Vercel UI SDK', 'Dossier Tree Lab', 'Vercel Tree']);
  assert.deepEqual(showcaseSearchAliases.get('scroll-area'), ['Vercel UI SDK', 'Dossier Split View Lab', 'Vercel Resizable']);
  const matched = query => filterShowcaseCategories(categories, query, showcaseSearchAliases)
    .flatMap(category => category.components.map(component => component.slug));
  assert.deepEqual(matched('Vercel'), ['button-group', 'toggle-group', 'input', 'slider', 'select', 'tabs', 'pagination', 'navigation-menu', 'scroll-area', 'progress']);
  assert.deepEqual(matched(' VERCEL UI SDK '), matched('Vercel'));
  for (const [name, slug] of [
    ['Operations Toolbar', 'button-group'], ['Field Controls Lab', 'toggle-group'],
    ['Field Controls', 'toggle-group'], ['Resource Quantity Lab', 'input'],
    ['Local Manifest Picker', 'input'], ['Resource Meter Lab', 'progress'],
    ['Dossier Tree Lab', 'navigation-menu'], ['Vercel Tree', 'navigation-menu'],
    ['Resonance Range Lab', 'slider'], ['Vercel Slider', 'slider'],
    ['Signal Channel Lab', 'select'], ['Vercel Combobox', 'select'],
    ['Relay Channels Lab', 'tabs'], ['Vercel Tabs', 'tabs'],
    ['Archive Index Lab', 'pagination'], ['Vercel Pagination', 'pagination'],
    ['Dossier Split View Lab', 'scroll-area'], ['Vercel Resizable', 'scroll-area'],
  ]) assert.deepEqual(matched(name), [slug], name);
  assert.deepEqual(matched('not-a-real-route'), []);
  assert.match(index, /filterShowcaseCategories\(categories, query, showcaseSearchAliases\)/);
  assert.match(index, /showcaseSearchAliases\.get\(component\.slug\)/);
  assert.match(index, /Includes \{aliases\.join\(' · '\)\}/);
  assert.match(togglePage, /<a href="#field-controls-lab">Jump to Vercel UI SDK Field Controls<\/a>/);
  assert.match(togglePage, /<div id="field-controls-lab"[^>]*>[\s\S]*?<FieldControlsLab\s*\/>/);
  assert.match(lab, /<SystemPanel title="Field Controls Lab"/);
  // Follow the actual public Arise boundary instead of requiring the
  // private gallery to bypass it and import the beta vendor directly.
  const sourceEntry = read('packages/ui/src/index.ts');
  const publicBarrel = read('src/ui/index.ts');
  const adapter = read('src/ui/components/default/segmented-control.tsx');
  assert.match(control, /import \{[\s\S]*?\bSegmentedControl\b[\s\S]*?\} from '@arise-ui\/ui'/);
  assert.match(control, /<SegmentedControl<FieldMode>/);
  assert.match(sourceEntry, /export \* from '\.\.\/\.\.\/\.\.\/src\/ui\/index'/);
  assert.match(publicBarrel, /export \{\s*SegmentedControl, SegmentedControlItem, SegmentedControlIndicator,[\s\S]*?\} from '\.\/components\/default\/segmented-control'/);
  assert.match(adapter, /import \{[\s\S]*?SegmentedControl as VendorSegmentedControl[\s\S]*?\} from '@ui-sdk\/react\/segmented-control'/);
  assert.match(adapter, /<VendorSegmentedControl<Value>/);
  const readme = read('README.md');
  const start = readme.indexOf('### Vercel UI SDK in Arise');
  const end = readme.indexOf('### Resource measurements', start);
  assert.ok(start >= 0 && end > start, 'missing the Vercel UI SDK gallery directions');
  const instructions = readme.slice(start, end);
  assert.match(instructions, /search for \x60Vercel\x60 to find ten existing showcase/);
  assert.ok(instructions.includes('(http://localhost:3000/ui?q=Vercel)'));
  assert.ok(instructions.includes('(http://127.0.0.1:4173/ui?q=Vercel)'));
  for (const [labName, slug, anchor, exportName] of [
    ['Operations Toolbar', 'button-group', 'op-toolbar-lab', 'Toolbar'],
    ['Field Controls Lab', 'toggle-group', 'field-controls-lab', 'SegmentedControl'],
    ['Resource Quantity Lab', 'input', 'number-input-resource-lab', 'NumberInput'],
    ['Local Manifest Picker', 'input', 'file-input-resource-lab', 'FileInput'],
    ['Resource Meter Lab', 'progress', 'meter-resource-lab', 'Meter'],
  ]) assert.ok(instructions.includes(
    '[' + labName + '](http://localhost:3000/ui/' + slug + '#' + anchor + ') | \x60' + exportName + '\x60',
  ), labName + ' must document its original local route and source export');
  assert.ok(instructions.includes('[Dossier Tree Lab](http://localhost:3000/ui/navigation-menu#dossier-tree-lab) | `Tree` (gallery-only; not an Arise SDK export)'));
  assert.ok(instructions.includes('[Resonance Range Lab](http://localhost:3000/ui/slider#resonance-range-lab) | `Slider` (gallery-only Vercel range; distinct from the Arise Slider export)'));
  assert.ok(instructions.includes('[Relay Channels Lab](http://localhost:3000/ui/tabs#relay-channels-lab) | `Tabs` (gallery-only Vercel tabs; distinct from the Arise Tabs export)'));
  const tabsPage = read('src/pages/showcases/navigation/TabsShowcase.tsx');
  const relayLab = read('src/pages/showcases/navigation/RelayChannelsLab.tsx');
  assert.match(tabsPage, /from '@\/ui\/handlers\/tabs'/);
  assert.match(tabsPage, /<ShowcaseTemplate[\s\S]*?<RelayChannelsLab\s*\/>/);
  assert.match(relayLab, /<section id="relay-channels-lab"/);
  assert.match(relayLab, /<h2 id=\{title\}>Relay Channels Lab<\/h2>/);
  assert.match(relayLab, /from '@ui-sdk\/react\/tabs'/);
  assert.doesNotMatch(publicBarrel, /RelayChannelsLab|@ui-sdk\/react\/tabs/);
  assert.ok(instructions.includes('[Archive Index Lab](http://localhost:3000/ui/pagination#archive-index-lab) | `Pagination` (gallery-only Vercel pagination; distinct from the Arise Pagination export)'));
  const paginationPage = read('src/pages/showcases/navigation/PaginationShowcase.tsx');
  const archiveLab = read('src/pages/showcases/navigation/ArchiveIndexLab.tsx');
  assert.match(paginationPage, /from '@\/ui\/handlers\/pagination'/);
  assert.match(paginationPage, /<ShowcaseTemplate[\s\S]*?<ArchiveIndexLab\s*\/>/);
  assert.match(archiveLab, /<section id="archive-index-lab"/);
  assert.match(archiveLab, /<h2 id=\{title\}>Archive Index Lab<\/h2>/);
  assert.match(archiveLab, /from '@ui-sdk\/react\/pagination'/);
  assert.doesNotMatch(publicBarrel, /ArchiveIndexLab|@ui-sdk\/react\/pagination/);
  assert.ok(instructions.includes('[Dossier Split View Lab](http://localhost:3000/ui/scroll-area#dossier-split-view-lab) | `Resizable` (gallery-only; no Arise SDK export)'));
  const splitPage = read('src/pages/showcases/layout/ScrollAreaShowcase.tsx');
  const splitLab = read('src/pages/showcases/layout/DossierSplitViewLab.tsx');
  assert.match(splitPage, /from '@\/ui\/handlers\/scroll-area'/);
  assert.match(splitPage, /<ShowcaseTemplate[\s\S]*?<DossierSplitViewLab\s*\/>/);
  assert.match(splitLab, /<section id="dossier-split-view-lab"/);
  assert.match(splitLab, /<h2 id=\{title\}>Dossier Split View Lab<\/h2>/);
  assert.match(splitLab, /from '@ui-sdk\/react\/resizable'/);
  assert.doesNotMatch(splitLab, /autoSaveId|localStorage|sessionStorage|layer\.css|web\.css/);
  assert.doesNotMatch(publicBarrel, /DossierSplitViewLab|@ui-sdk\/react\/resizable/);
  const sliderPage = read('src/pages/showcases/inputs/SliderShowcase.tsx');
  assert.match(sliderPage, /from '@\/ui\/handlers\/slider'/);
  assert.match(sliderPage, /<ShowcaseTemplate[\s\S]*?<ResonanceRangeLab\s*\/>/);
  assert.doesNotMatch(publicBarrel, /ResonanceRangeLab|@ui-sdk\/react\/slider/);
  assert.ok(instructions.includes('[Signal Channel Lab](http://localhost:3000/ui/select#signal-channel-lab) | Vercel `Combobox` (gallery-only; not re-exported)'));
  const selectPage = read('src/pages/showcases/inputs/SelectShowcase.tsx');
  const signalLab = read('src/pages/showcases/inputs/SignalChannelLab.tsx');
  assert.match(selectPage, /from '@\/ui\/handlers\/select'/);
  assert.match(selectPage, /<ShowcaseTemplate[\s\S]*?<SignalChannelLab\s*\/>/);
  assert.match(signalLab, /<section id="signal-channel-lab"/);
  assert.match(signalLab, /from '@ui-sdk\/react\/combobox'/);
  assert.doesNotMatch(publicBarrel, /\bSignalChannelLab\b|@ui-sdk\/react\/combobox/);
  const dossierPage = read('src/pages/showcases/navigation/NavigationMenuShowcase.tsx');
  const dossierLab = read('src/pages/showcases/navigation/DossierTreeLab.tsx');
  assert.match(dossierPage, /<DossierTreeLab\s*\/>/);
  assert.match(dossierLab, /<section id="dossier-tree-lab"/);
  assert.match(dossierLab, /<h2 id=\{title\}>Dossier Tree Lab<\/h2>/);
  assert.match(dossierLab, /from '@ui-sdk\/react\/tree'/);
  assert.doesNotMatch(publicBarrel, /\b(?:Tree|TreeItem|TreeGroup|TreeItemLabel|TreeItemIndicator|DossierTreeLab)\b|@ui-sdk\/react\/tree/);
  assert.match(instructions, /If the page has not scrolled to a\s+fragment, scroll to the named lab heading/);
  assert.match(instructions, /\*\*Jump to\s+Vercel UI SDK Field Controls\*\*/);
  assert.match(instructions, /\x60@ui-sdk\/react\x60 and its required \x60@ui-sdk\/core\x60 peer, both locked at\s+\x600\.1\.0-beta\.26\x60/);
  assert.match(instructions, /not AI SDK UI or\s+a model\/provider integration/);
  assert.match(instructions, /default-only source exports target the unpublished/);
  assert.match(instructions, /unpublished\s+\x60@arise-ui\/sdk-preview\x60/);
  assert.match(instructions, /private artifact only after its full\s+isolated consumer and browser verification passes/);
  assert.match(instructions, /does not establish a\s+published package or general SDK component\/family parity/);
});

test('the Progress gallery mounts a distinct public Vercel Meter resource lab without a new family or route', () => {
  const page=read('src/pages/showcases/feedback/ProgressShowcase.tsx');
  const lab=read('src/pages/showcases/feedback/MeterResourceLab.tsx');
  const adapter=read('src/ui/components/default/meter.tsx');
  const barrel=read('src/ui/index.ts');
  assert.match(page,/<MeterResourceLab\s*\/>/);
  assert.match(page,/<Progress\b/);
  assert.match(lab,/import \{[^}]*\bMeter\b[^}]*\} from '@arise-ui\/ui'/);
  assert.match(lab,/<Meter\s/);
  assert.match(adapter,/Meter as VendorMeter[\s\S]*?from '@ui-sdk\/react\/meter'/);
  assert.match(barrel,/export \{\s*Meter, MeterIndicator, MeterLabel, MeterTrack, MeterValue,[\s\S]*?\} from '\.\/components\/default\/meter'/);
  assert.doesNotMatch(read('apps/ui/src/router.tsx'),/slug: 'meter'/);
});
