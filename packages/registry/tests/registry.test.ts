import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import * as registryApi from '../src/index.ts';
import * as catalogInternal from '../src/catalog.ts';
import { CATALOG, filterCatalog, getCatalogEntry, validateCatalogConsistency, type CatalogEntry } from '../src/index.ts';
import { TYPOGRAPHY_PARTS, getTypographySourceParts } from '../../../src/ui/handlers/typography-parts.ts';
import { categories } from '../../../src/pages/showcases/showcase-index-filter.ts';

const expected = {
  accordion: ['Accordion'],
  alert: ['Alert', 'AlertTitle', 'AlertDescription'],
  'alert-dialog': ['AlertDialog'],
  'analog-clock': ['AnalogClock'],
  'aspect-ratio': ['AspectRatio'],
  avatar: ['Avatar', 'AvatarImage', 'AvatarFallback'],
  badge: ['Badge'],
  breadcrumb: ['Breadcrumb'],
  button: ['Button'],
  'button-group': ['ButtonGroup'],
  calendar: ['Calendar'],
  card: ['Card', 'CardHeader', 'CardTitle', 'CardDescription', 'CardContent', 'CardFooter'],
  carousel: ['Carousel'],
  chart: ['Chart'],
  checkbox: ['Checkbox'],
  collapsible: ['Collapsible'],
  command: ['Command', 'CommandEmpty', 'CommandGroup', 'CommandInput', 'CommandItem', 'CommandList', 'CommandSeparator', 'CommandShortcut'],
  'context-menu': ['ContextMenu', 'ContextMenuCheckboxItem', 'ContextMenuContent', 'ContextMenuGroup', 'ContextMenuItem', 'ContextMenuLabel', 'ContextMenuPortal', 'ContextMenuRadioGroup', 'ContextMenuRadioItem', 'ContextMenuSeparator', 'ContextMenuShortcut', 'ContextMenuSub', 'ContextMenuSubContent', 'ContextMenuSubTrigger', 'ContextMenuTrigger'],
  'data-table': ['DataTable'],
  dialog: ['Dialog'],
  'digital-clock': ['DigitalClock'],
  drawer: ['Drawer'],
  'dropdown-menu': ['DropdownMenu'],
  'file-input': ['FileInput', 'FileInputItem', 'FileInputItemRemove', 'FileInputList', 'FileInputTrigger'],
  'hover-card': ['HoverCard', 'HoverCardContent', 'HoverCardTrigger'],
  input: ['Input'],
  label: ['Label'],
  menubar: ['Menubar'],
  meter: ['Meter', 'MeterIndicator', 'MeterLabel', 'MeterTrack', 'MeterValue'],
  'native-select': ['NativeSelect'],
  'navigation-menu': ['NavigationMenu'],
  'number-input': ['NumberInput', 'NumberInputControl', 'NumberInputDecrement', 'NumberInputGroup', 'NumberInputIncrement'],
  pagination: ['Pagination'],
  popover: ['Popover'],
  progress: ['Progress'],
  'radio-group': ['RadioGroup', 'RadioGroupItem'],
  resizable: ['ResizableHandle', 'ResizablePanel', 'ResizablePanelGroup'],
  'scroll-area': ['ScrollArea', 'ScrollBar'],
  'segmented-control': ['SegmentedControl', 'SegmentedControlItem', 'SegmentedControlIndicator'],
  select: ['Select'],
  separator: ['Separator'],
  sheet: ['Sheet'],
  skeleton: ['Skeleton'],
  slider: ['Slider'],
  sonner: ['Sonner'],
  spinner: ['Spinner'],
  switch: ['Switch'],
  'system-inventory': ['SystemInventory'],
  'system-metric-list': ['SystemMetricList'],
  'system-notification': ['SystemNotification'],
  'system-objective-list': ['SystemObjectiveList'],
  'system-panel': ['SystemPanel'],
  'system-quest-panel': ['SystemQuestPanel'],
  table: ['Table'],
  tabs: ['Tabs'],
  textarea: ['Textarea'],
  toast: ['Toast', 'ToastAction', 'ToastClose', 'ToastDescription', 'ToastProvider', 'ToastTitle', 'ToastViewport'],
  toggle: ['Toggle'],
  'toggle-group': ['ToggleGroup'],
  toolbar: ['Toolbar', 'ToolbarButton', 'ToolbarGroup', 'ToolbarInput', 'ToolbarLink', 'ToolbarSeparator'],
  tooltip: ['Tooltip', 'TooltipContent', 'TooltipProvider', 'TooltipTrigger'],
  typography: ['Typography'],
};
const defaultOnlySlugs = new Set(['chart', 'file-input', 'meter', 'native-select', 'resizable', 'segmented-control', 'toast', 'command', 'context-menu', 'hover-card', 'menubar', 'navigation-menu', 'number-input', 'slider', 'switch', 'textarea', 'toggle', 'toggle-group', 'toolbar', 'tooltip']);
const versions = ['angular-corner','border','circuit-board','compact','data-panel','default','energy-shield','ghost','glass-morphism','holo-frame','honey-comb','large','matrix-grid','neon','padding','pill','quantum-gate','raised','tactical-hud','tech-panel','terminal-window'];
const fixture = (slug: string, overrides: Partial<CatalogEntry> = {}): CatalogEntry => ({
  slug, title: slug, category: 'Inputs & Actions', description: 'Fixture', sourcePath: `src/ui/handlers/${slug}.tsx`,
  exportNames: ['Button'], sourceVersions: ['default'], verifiedVersions: [], webStatus: 'source-present', nativeStatus: 'unimplemented', registryDependencies: [], ...overrides,
});

const readSource = (path: string) => readFileSync(new URL(`../../../${path}`, import.meta.url), 'utf8');

function namedSourceExports(source: string): Set<string> {
  const names = new Set([...source.matchAll(/export\s+(?:const|function|class)\s+(\w+)/g)].map((match) => match[1]));
  for (const match of source.matchAll(/export\s*\{([^}]+)\}/g)) {
    for (const member of match[1].split(',')) {
      const clean = member.trim();
      if (clean && !clean.startsWith('type ')) names.add(clean.split(/\s+as\s+/).at(-1)!);
    }
  }
  return names;
}

test('catalog maps every expected public SDK entry to actual barrel exports and conservative source kinds', () => {
  const barrel = readSource('src/ui/index.ts');
  const publicExports = new Map<string, Set<string>>();
  for (const match of barrel.matchAll(/export\s*\{([^}]+)\}\s*from\s*['"]\.\/([^'"]+)['"]/g)) {
    const sourcePath = `src/ui/${match[2]}.tsx`;
    const members = publicExports.get(sourcePath) ?? new Set<string>();
    for (const member of match[1].split(',')) {
      members.add(member.trim().split(/\s+as\s+/).at(-1)!);
    }
    publicExports.set(sourcePath, members);
  }
  // RadioGroup is an imported compound root, with its Item exposed as a
  // separate alias; both are public, but only Item has a family handler.
  assert.match(barrel, /import RadioGroup from '\.\/handlers\/radio-group'/);
  assert.match(barrel, /export \{ RadioGroup \};/);
  assert.match(barrel, /export const RadioGroupItem = RadioGroup\.Item;/);
  const radioHandler = readSource('src/ui/handlers/radio-group.tsx');
  assert.match(radioHandler, /const RadioGroupExport = Object\.assign\(RadioGroup, \{\s*Item: RadioGroupItem,\s*\}\);/);
  assert.match(radioHandler, /export default RadioGroupExport;/);
  publicExports.set('src/ui/handlers/radio-group.tsx', new Set(['RadioGroup', 'RadioGroupItem']));
  // Compound default roots are assembled in the barrel rather than re-exported.
  // Verify their import binding, exact Object.assign membership and all underlying
  // named source exports before recording the root as a public SDK export.
  for (const [slug, root, members] of [
    ['toggle-group', 'ToggleGroup', ['Item']],
    ['menubar', 'Menubar', ['Menu','Trigger','Content','Item','Separator','Label','CheckboxItem','RadioGroup','RadioItem','Portal','SubContent','SubTrigger','Group','Sub','Shortcut']],
    ['navigation-menu', 'NavigationMenu', ['List','Item','Content','Trigger','Link','Indicator','Viewport']],
  ] as const) {
    const sourcePath = `src/ui/components/default/${slug}.tsx`;
    const imported = [...barrel.matchAll(new RegExp(`import\\s*\\{([^}]+)\\}\\s*from\\s*['"]\\./components/default/${slug}['"]`, 'g'))];
    assert.equal(imported.length, 1, slug);
    const bindings = new Map(imported[0][1].split(',').map(member => {
      const [source, local = source] = member.trim().split(/\s+as\s+/);
      return [local, source];
    }));
    assert.equal(bindings.get(`${root}Root`), root);
    const assignments = [...barrel.matchAll(new RegExp(`export const ${root} = Object\\.assign\\(${root}Root,\\s*\\{([^}]+)\\}\\);`, 'g'))];
    assert.equal(assignments.length, 1, slug);
    const assigned = assignments[0][1].split(',').map(pair => pair.trim()).filter(Boolean).map(pair => pair.split(/\s*:\s*/));
    assert.deepEqual(assigned, members.map(name => [name, root + name]));
    const names = namedSourceExports(readSource(sourcePath));
    assert.ok(names.has(root));
    for (const member of members) {
      assert.equal(bindings.get(root + member), root + member);
      assert.ok(names.has(root + member), `${slug}: missing ${member}`);
    }
    publicExports.set(sourcePath, new Set([root]));
  }
  // Chart is a public namespace of six direct default-source exports, not a callable root.
  const chartPath = 'src/ui/components/default/chart.tsx';
  assert.match(barrel,/import \* as DefaultChart from '\.\/components\/default\/chart';/);
  const chart = barrel.match(/export const Chart = \{([\s\S]*?)\};/);
  assert.ok(chart);
  const chartParts = chart[1].split(',').map(part=>part.trim()).filter(Boolean).map(part=>part.split(/\s*:\s*/));
  assert.deepEqual(chartParts, ['Container','Tooltip','TooltipContent','Legend','LegendContent','Style'].map(name=>[name,'DefaultChart.Chart'+name]));
  const chartSource = namedSourceExports(readSource(chartPath));
  for(const [name] of chartParts) assert.ok(chartSource.has('Chart'+name));
  publicExports.set(chartPath,new Set(['Chart']));
  assert.deepEqual(CATALOG.map((x) => x.slug).sort(), Object.keys(expected));
  for (const [slug, exports] of Object.entries(expected)) {
    const entry = getCatalogEntry(slug);
    assert.ok(entry);
    assert.deepEqual(entry.exportNames, exports);
    const kind = slug === 'typography' ? 'partial-family-handler' : slug.startsWith('system-') ? 'composition' : defaultOnlySlugs.has(slug) ? 'default-only' : 'versioned-handler';
    assert.equal(entry.sourceKind, kind);
    const path = kind === 'composition' ? 'src/ui/compositions/system/system-surfaces.tsx'
      : kind === 'default-only' ? `src/ui/components/default/${slug}.tsx` : `src/ui/handlers/${slug}.tsx`;
    assert.equal(entry.sourcePath, path);
    assert.ok(existsSync(new URL(`../../../${path}`, import.meta.url)));
    for (const name of exports) assert.ok(publicExports.get(path)?.has(name), `${path}: missing public export ${name}`);
    const expectedVersions = kind === 'composition' || kind === 'partial-family-handler' ? [] : kind === 'default-only' ? ['default']
      : slug === 'alert-dialog' ? versions.filter((version) => version !== 'padding') : versions;
    assert.deepEqual(entry.sourceVersions, expectedVersions);
    if (kind === 'versioned-handler') {
      const targets = [...readSource(path).matchAll(/exportName:\s*['"](\w+)['"]/g)].map((match) => match[1]);
      assert.ok(targets.length, `${slug}: no handler targets`);
      const sourceVersions = versions.filter((version) => {
        const path = `src/ui/components/${version}/${slug}.tsx`;
        if (!existsSync(new URL(`../../../${path}`, import.meta.url))) return false;
        const names = namedSourceExports(readSource(path));
        return targets.every((name) => names.has(name));
      });
      assert.deepEqual(entry.sourceVersions, sourceVersions);
    } else if (slug !== 'chart') {
      const names = namedSourceExports(readSource(path));
      for (const name of exports) assert.ok(names.has(name), `${path}: missing source export ${name}`);
    }
    assert.deepEqual(entry.verifiedVersions, []);
    assert.equal(entry.webStatus, 'source-present');
    assert.equal(entry.nativeStatus, 'unimplemented');
  }
  assert.equal(getCatalogEntry('not-real'), undefined);
  assert.equal(validateCatalogConsistency(CATALOG).valid, true);
});

test('search combines case-insensitive query and category without changing catalog', () => {
  assert.deepEqual(filterCatalog('  DIAlog ', 'Overlays & Feedback').map((x) => x.slug), ['alert-dialog', 'dialog']);
  assert.deepEqual(filterCatalog('dialog', 'Inputs & Actions'), []);
  assert.deepEqual(filterCatalog('system').map((x) => x.slug), ['system-inventory', 'system-metric-list', 'system-notification', 'system-objective-list', 'system-panel', 'system-quest-panel']);
  assert.equal(filterCatalog('  ').length, Object.keys(expected).length);
  assert.equal(CATALOG.length, Object.keys(expected).length);
  assert.equal(CATALOG.filter(item => item.sourceKind === 'default-only').length, defaultOnlySlugs.size);
  assert.equal(CATALOG.filter(item => item.category === 'Data Display').length, 19);
});

test('validator rejects duplicate and unsafe slugs', () => {
  assert.equal(validateCatalogConsistency([fixture('a'), fixture('a')]).valid, false);
  for (const slug of ['../bad','/bad','foo/bar','Bad','', 'foo--bar']) assert.equal(validateCatalogConsistency([fixture(slug)]).valid, false);
});

test('validator rejects blank metadata, unsafe source paths, and bad export names', () => {
  for (const overrides of [{ title: ' ' }, {description: ''}, {sourcePath: '../bad.tsx'}, {sourcePath: 'src/ui/../../bad.tsx'}, {exportNames: []}, {exportNames: ['Button', 'Button']}, {exportNames: ['A;bad']}]) {
    assert.equal(validateCatalogConsistency([fixture('a', overrides)]).valid, false);
  }
});

test('validator rejects unknown, duplicate, and cyclic dependencies but permits a shared dependency', () => {
  assert.equal(validateCatalogConsistency([fixture('a', { registryDependencies: ['missing'] })]).valid, false);
  assert.equal(validateCatalogConsistency([fixture('a', { registryDependencies: ['b','b'] }), fixture('b')]).valid, false);
  assert.equal(validateCatalogConsistency([fixture('a', { registryDependencies: ['a'] })]).valid, false);
  assert.equal(validateCatalogConsistency([fixture('a', { registryDependencies: ['b'] }), fixture('b', { registryDependencies: ['a'] })]).valid, false);
  assert.equal(validateCatalogConsistency([fixture('a', { registryDependencies: ['c'] }), fixture('b', { registryDependencies: ['c'] }), fixture('c')]).valid, true);
});

test('validator rejects ungrounded variant verification', () => {
  assert.equal(validateCatalogConsistency([fixture('a', { verifiedVersions: ['missing'] })]).valid, false);
  assert.equal(validateCatalogConsistency([fixture('a', { webStatus: 'verified' })]).valid, false);
  assert.equal(validateCatalogConsistency([fixture('a', { verifiedVersions: ['default'], webStatus: 'verified' })]).valid, true);
  assert.equal(validateCatalogConsistency([fixture('a', { verifiedVersions: ['default'] })]).valid, false);
  assert.equal(validateCatalogConsistency([fixture('a', { sourceVersions: ['default','default'] })]).valid, false);
});

test('validator refuses arbitrary enum values from a JavaScript caller', () => {
  for (const override of [{ category: 'Other' }, { webStatus: 'shipped' }, { nativeStatus: 'stable' }]) {
    const invalid = fixture('a', override as unknown as Partial<CatalogEntry>);
    assert.equal(validateCatalogConsistency([invalid]).valid, false);
  }
});

test('validator refuses invented source versions even if slug syntax is valid', () => {
  assert.equal(validateCatalogConsistency([fixture('a', { sourceVersions: ['imaginary'] })]).valid, false);
});

test('validator distinguishes default-only and nonversioned compositions from legacy handlers', () => {
  const composition = fixture('sample', {
    sourceKind: 'composition', sourcePath: 'src/ui/compositions/system/system-surfaces.tsx', sourceVersions: [],
  });
  const fixed = fixture('sample', {
    sourceKind: 'default-only', sourcePath: 'src/ui/components/default/tooltip.tsx', sourceVersions: ['default'],
  });
  assert.equal(validateCatalogConsistency([composition]).valid, true);
  assert.equal(validateCatalogConsistency([fixed]).valid, true);
  for (const invalid of [
    { ...composition, sourceVersions: ['default'] },
    { ...composition, webStatus: 'verified' },
    { ...composition, verifiedVersions: ['default'] },
    { ...composition, sourcePath: 'src/ui/handlers/sample.tsx' },
    { ...fixed, sourceVersions: [] },
    { ...fixed, sourceVersions: ['default', 'neon'] },
    { ...fixed, sourcePath: 'src/ui/components/neon/tooltip.tsx' },
    fixture('sample', { sourceVersions: [] }),
    fixture('sample', { sourceKind: 'invented' } as unknown as Partial<CatalogEntry>),
  ]) assert.equal(validateCatalogConsistency([invalid as CatalogEntry]).valid, false);
});

test('catalog entries and nested arrays cannot be modified by JS consumers', () => {
  const item = getCatalogEntry('button');
  assert.ok(item);
  // Assert frozen before any mutation attempt so RED does not corrupt shared test state.
  assert.ok(Object.isFrozen(CATALOG));
  assert.ok(Object.isFrozen(item));
  for (const array of [item.exportNames, item.sourceVersions, item.verifiedVersions, item.registryDependencies]) {
    assert.ok(Object.isFrozen(array));
    assert.equal(Reflect.set(array, 0, 'corrupted'), false);
  }
  for (const slug of ['alert-dialog', 'tooltip', 'system-panel', 'system-objective-list', 'radio-group', 'select', 'spinner']) {
    const entry = getCatalogEntry(slug)!;
    assert.ok(Object.isFrozen(entry));
    assert.ok(Object.isFrozen(entry.sourceVersions));
    assert.equal(Reflect.set(entry.sourceVersions, 0, 'corrupted'), false);
  }
  assert.equal(Reflect.set(item, 'title', 'corrupted'), false);
  assert.equal(Reflect.set(CATALOG, 0, item), false);
  assert.equal(getCatalogEntry('button')?.title, 'Button');
});

test('catalog links explicitly to existing local showcase routes without implying public API parity', () => {
  const router = readSource('apps/ui/src/router.tsx');
  const nav = readSource('src/pages/showcases/ShowcaseIndex.tsx');
  const routeElements = new Map([...router.matchAll(/\{ slug: '([^']+)', element: <(\w+) \/> \}/g)].map(match => [match[1], match[2]]));
  const directorySlugs = categories.flatMap(category => category.components.map(component => component.slug));
  const navSlugs = new Set(directorySlugs);
  assert.equal(directorySlugs.length, navSlugs.size, 'gallery directory slugs must remain unique');
  assert.match(router, /path=\{\x60\/ui\/\$\{slug\}\x60\}/);
  assert.match(nav, /to=\{\x60\/ui\/\$\{component\.slug\}\x60\}/);
  const examples = {
    accordion: ['/ui/accordion', 'layout/AccordionShowcase'],
    alert: ['/ui/alert', 'feedback/AlertShowcase'],
    'alert-dialog': ['/ui/alert-dialog', 'overlays/AlertDialogShowcase'],
    'analog-clock': ['/ui/analog-clock', 'data-display/AnalogClockShowcase'],
    'aspect-ratio': ['/ui/aspect-ratio', 'data-display/AspectRatioShowcase'],
    avatar: ['/ui/avatar', 'data-display/AvatarShowcase'],
    badge: ['/ui/badge', 'data-display/BadgeShowcase'],
    breadcrumb: ['/ui/breadcrumb', 'navigation/BreadcrumbShowcase'],
    button: ['/ui/button', 'buttons/ButtonShowcase'],
    'button-group': ['/ui/button-group', 'buttons/ButtonGroupShowcase'],
    calendar: ['/ui/calendar', 'data-display/CalendarShowcase'],
    carousel: ['/ui/carousel', 'data-display/CarouselShowcase'],
    card: ['/ui/card', 'layout/CardShowcase'],
    checkbox: ['/ui/checkbox', 'inputs/CheckboxShowcase'],
    collapsible: ['/ui/collapsible', 'layout/CollapsibleShowcase'],
    command: ['/ui/command', 'navigation/CommandShowcase'],
    'context-menu': ['/ui/context-menu', 'overlays/ContextMenuShowcase'],
    'data-table': ['/ui/data-table', 'data-display/DataTableShowcase'],
    dialog: ['/ui/dialog', 'overlays/DialogShowcase'],
    'digital-clock': ['/ui/digital-clock', 'data-display/DigitalClockShowcase'],
    drawer: ['/ui/drawer', 'overlays/DrawerShowcase'],
    'dropdown-menu': ['/ui/dropdown-menu', 'overlays/DropdownMenuShowcase'],
    'hover-card': ['/ui/hover-card', 'overlays/HoverCardShowcase'],
    'file-input': ['/ui/input', 'inputs/InputShowcase'],
    input: ['/ui/input', 'inputs/InputShowcase'],
    label: ['/ui/label', 'inputs/LabelShowcase'],
    menubar: ['/ui/menubar', 'navigation/MenubarShowcase'],
    'navigation-menu': ['/ui/navigation-menu', 'navigation/NavigationMenuShowcase'],
    'number-input': ['/ui/input', 'inputs/InputShowcase'],
    pagination: ['/ui/pagination', 'navigation/PaginationShowcase'],
    popover: ['/ui/popover', 'overlays/PopoverShowcase'],
    progress: ['/ui/progress', 'feedback/ProgressShowcase'],
    'radio-group': ['/ui/radio-group', 'inputs/RadioGroupShowcase'],
    'scroll-area': ['/ui/scroll-area', 'layout/ScrollAreaShowcase'],
    select: ['/ui/select', 'inputs/SelectShowcase'],
    separator: ['/ui/separator', 'layout/SeparatorShowcase'],
    sheet: ['/ui/sheet', 'overlays/SheetShowcase'],
    skeleton: ['/ui/skeleton', 'data-display/SkeletonShowcase'],
    slider: ['/ui/slider', 'inputs/SliderShowcase'],
    sonner: ['/ui/sonner', 'feedback/SonnerShowcase'],
    spinner: ['/ui/spinner', 'data-display/SpinnerShowcase'],
    switch: ['/ui/switch', 'inputs/SwitchShowcase'],
    'system-inventory': ['/ui/system', 'compositions/SystemShowcase'],
    'system-metric-list': ['/ui/system', 'compositions/SystemShowcase'],
    'system-notification': ['/ui/system', 'compositions/SystemShowcase'],
    'system-objective-list': ['/ui/system', 'compositions/SystemShowcase'],
    'system-panel': ['/ui/system', 'compositions/SystemShowcase'],
    'system-quest-panel': ['/ui/system', 'compositions/SystemShowcase'],
    table: ['/ui/table', 'data-display/TableShowcase'],
    tabs: ['/ui/tabs', 'navigation/TabsShowcase'],
    textarea: ['/ui/textarea', 'inputs/TextareaShowcase'],
    toggle: ['/ui/toggle', 'buttons/ToggleShowcase'],
    'toggle-group': ['/ui/toggle-group', 'buttons/ToggleGroupShowcase'],
    toolbar: ['/ui/button-group', 'buttons/ButtonGroupShowcase'],
    tooltip: ['/ui/tooltip', 'overlays/TooltipShowcase'],
    typography: ['/ui/typography', 'data-display/TypographyShowcase'],
  };
  assert.deepEqual(Object.keys(examples).sort(), CATALOG.filter(item => item.showcase !== undefined).map(item => item.slug).sort());
  for (const [slug, [path, example]] of Object.entries(examples)) {
    const item = getCatalogEntry(slug)!;
    assert.deepEqual(item.showcase, {
      path, source: defaultOnlySlugs.has(slug) && slug !== 'toolbar' && slug !== 'number-input' && slug !== 'file-input' ? 'alternate-handler' : 'catalog-source',
    });
    const routeSlug = path.slice('/ui/'.length);
    const element = example.split('/').at(-1);
    assert.equal(routeElements.get(routeSlug), element, `${slug}: unexpected router element`);
    assert.ok(navSlugs.has(routeSlug), `${slug}: showcase not linked in the index`);
    const source = readSource(`src/pages/showcases/${example}.tsx`);
    if (item.sourceKind === 'versioned-handler' || item.sourceKind === 'partial-family-handler') {
      const module = item.sourcePath.replace(/^src\//, '@/').replace(/\.tsx$/, '');
      assert.ok(source.includes(`from '${module}'`) || source.includes(`from "${module}"`), `${slug}: example no longer imports the cataloged handler`);
    } else if (slug === 'file-input') {
      assert.match(source, /from '\.\/FileInputResourceLab'/);
      assert.match(source, /<FileInputResourceLab\s*\/>/);
      const lab = readSource('src/pages/showcases/inputs/FileInputResourceLab.tsx');
      assert.match(lab, /import \{\s*FileInput\s*\} from '@arise-ui\/ui'/);
      assert.match(lab, /<FileInput\.Trigger\b/);
    } else if (slug === 'number-input') {
      assert.match(source, /from '\.\/NumberInputResourceLab'/);
      assert.match(source, /<NumberInputResourceLab\s*\/>/);
      const lab = readSource('src/pages/showcases/inputs/NumberInputResourceLab.tsx');
      assert.match(lab, /import \{\s*NumberInput\s*\} from '@arise-ui\/ui'/);
      assert.match(lab, /<NumberInput\b/);
      assert.match(lab, /<NumberInput\.Control\b/);
    } else if (slug === 'toolbar') {
      assert.match(source, /import \{[^}]*\bToolbar\b[^}]*\} from '@arise-ui\/ui'/);
      assert.match(source, /<OperationsToolbarLab\s*\/>/);
      assert.match(source, /<Toolbar\b/);
    } else if (defaultOnlySlugs.has(slug)) {
      const module = `@/ui/handlers/${slug}`;
      assert.ok(source.includes(`from '${module}'`) || source.includes(`from "${module}"`), `${slug}: alternate showcase path changed`);
    }
  }
  // The same System showcase uses the public compositions, including the objective list nested inside the quest panel.
  const system = readSource('src/pages/showcases/compositions/SystemShowcase.tsx');
  assert.match(system, /import \{[^}]*\bSystemPanel\b[^}]*\} from '@arise-ui\/ui'/);
  assert.match(system, /<SystemPanel\b/);
  assert.match(system, /<SystemNotification\b/);
  assert.match(system, /import \{[^}]*\bSystemQuestPanel\b[^}]*\} from '@arise-ui\/ui'/);
  assert.match(system, /<SystemQuestPanel\b[^>]*items=\{tasks\}/);
  const objective = getCatalogEntry('system-objective-list')!;
  assert.equal(objective.sourcePath, 'src/ui/compositions/system/system-surfaces.tsx');
  const composition = readSource(objective.sourcePath);
  const quest = composition.slice(composition.indexOf('export const SystemQuestPanel ='));
  assert.match(quest, /<SystemObjectiveList\b[^>]*items=\{items\}/);
  assert.match(system, /<SystemMetricList\b/);
  assert.match(system, /import \{[^}]*\bSystemInventory\b[^}]*\} from '@arise-ui\/ui'/);
  assert.match(system, /<SystemInventory\b[^>]*items=\{rewards\}[^>]*selectedId=\{selectedReward\}[^>]*onSelectionChange=\{setSelectedReward\}/);
  // The existing web demo deliberately imports a different Tooltip implementation.
  const tooltip = readSource('src/pages/showcases/overlays/TooltipShowcase.tsx');
  assert.match(tooltip, /import \{[^}]*\bTooltip\b[^}]*\} from '@\/ui\/handlers\/tooltip'/);
  assert.equal(getCatalogEntry('tooltip')?.sourceKind, 'default-only');
  assert.equal(getCatalogEntry('tooltip')?.sourcePath, 'src/ui/components/default/tooltip.tsx');
});

test('validator rejects unsafe or malformed showcase metadata', () => {
  const valid = { path: '/ui/button', source: 'catalog-source' } as const;
  assert.equal(validateCatalogConsistency([fixture('sample', { showcase: valid })]).valid, true);
  assert.equal(validateCatalogConsistency([fixture('a', { showcase: { path: '/ui/system', source: 'catalog-source' } }), fixture('b', { showcase: { path: '/ui/system', source: 'catalog-source' } })]).valid, true);
  for (const path of ['https://example.com/ui/button', '//example.com/ui/button', '/ui/../button', '/ui/%2e%2e', '/ui/abc?x=y', '/ui/abc#x', '/ui/BUTTON', '/ui/foo/bar', '/ui/foo--bar', '/ui/foo/', '/showcases/foo', 'ui/foo', '/ui/', '', '/ui/foo\n', '/ui/foo\\bar']) {
    const result = validateCatalogConsistency([fixture('sample', { showcase: { ...valid, path } })]);
    assert.equal(result.valid, false, JSON.stringify(path));
    assert.ok(result.errors.some(error => error.includes('showcase')), JSON.stringify(path));
  }
  for (const showcase of [null, 'route', {}, { path: '/ui/button' }, { ...valid, source: 'verified' }, { ...valid, path: 7 }]) {
    assert.equal(validateCatalogConsistency([fixture('sample', { showcase } as unknown as Partial<CatalogEntry>)]).valid, false, JSON.stringify(showcase));
  }
});

test('catalog showcase records are immutable and cannot be redirected by a JS caller', () => {
  const button = getCatalogEntry('button')!;
  assert.ok(button.showcase);
  assert.ok(Object.isFrozen(button.showcase));
  assert.equal(Reflect.set(button.showcase, 'path', '/ui/card'), false);
  assert.equal(getCatalogEntry('button')?.showcase?.path, '/ui/button');
});


test('new compound catalog entries expose the public roots, not private handler aliases', () => {
  const compounds = {
    breadcrumb: ['List', 'Item', 'Link', 'Page', 'Separator', 'Ellipsis'],
    collapsible: ['Trigger', 'Content'],
    pagination: ['Content', 'Item', 'Link', 'Previous', 'Next', 'Ellipsis'],
    table: ['Header', 'Body', 'Footer', 'Head', 'Row', 'Cell', 'Caption'],
    tabs: ['List', 'Trigger', 'Content'],
  };
  for (const [slug, members] of Object.entries(compounds)) {
    const item = getCatalogEntry(slug);
    assert.ok(item, slug);
    assert.equal(item.exportNames.length, 1, slug);
    const root = item.exportNames[0];
    const source = readSource(item.sourcePath);
    const assignment = source.match(new RegExp('const ' + root + 'Export = Object\\.assign\\(' + root + ', \\{([^}]+)\\}\\);'));
    assert.ok(assignment, slug + ': missing compound root');
    const actual = [...assignment[1].matchAll(/(\w+):\s*(\w+)/g)].map(match => [match[1], match[2]]);
    assert.deepEqual(actual, members.map(name => [name, root + name]), slug);
    assert.match(source, new RegExp('export default ' + root + 'Export;'));
  }
});


test('compound source descriptions match named root parts, and ScrollBar is not a separate family dispatch', () => {
  const parts = {
    carousel: ['Content', 'Item', 'Previous', 'Next'],
    drawer: ['Trigger', 'Portal', 'Close', 'Overlay', 'Content', 'Header', 'Footer', 'Title', 'Description'],
    'dropdown-menu': ['Trigger', 'Content', 'Item', 'CheckboxItem', 'RadioItem', 'Label', 'Separator', 'Shortcut', 'SubContent', 'SubTrigger'],
    popover: ['Trigger', 'Content', 'Anchor'],
    'scroll-area': ['ScrollBar'],
    sheet: ['Trigger', 'Close', 'Portal', 'Content', 'Header', 'Footer', 'Title', 'Description', 'Overlay'],
  };
  for (const [slug, members] of Object.entries(parts)) {
    const item = getCatalogEntry(slug);
    assert.ok(item, slug);
    const source = readSource(item.sourcePath);
    const root = source.match(/const \w+Export = Object\.assign\(\w+, \{([\s\S]*?)\}\);/);
    assert.ok(root, slug);
    for (const member of members) assert.match(root[1], new RegExp(`\\b${member}(?:\\s*:|\\s*,|\\s*$)`), `${slug}.${member}`);
  }
  const scrollArea = getCatalogEntry('scroll-area')!;
  assert.match(scrollArea.description, /ScrollBar.*not.*version.dispatch/i);
  assert.doesNotMatch(readSource(scrollArea.sourcePath), /exportName:\s*['"]ScrollBar['"]/);
});

test('clock and AspectRatio entries describe canonical public family sources, not legacy aliases or runtime verification', () => {
  const dataTypes = readSource('src/ui/types/components/data-display.ts');
  const barrel = readSource('src/ui/index.ts');
  assert.match(dataTypes, /export type AspectRatioVersion = Version;/);
  assert.match(dataTypes, /export interface AspectRatioProps\s*\{[\s\S]*?version\?: AspectRatioVersion;/);
  assert.match(dataTypes, /export interface AnalogClockProps extends React\.SVGProps<SVGSVGElement>\s*\{[\s\S]*?version\?: Version;/);
  assert.match(dataTypes, /export interface DigitalClockProps extends React\.HTMLAttributes<HTMLDivElement>\s*\{[\s\S]*?version\?: Version;/);
  const controls = [
    ['analog-clock', 'AnalogClock', 'SVGSVGElement', 'CLOCK_SOURCE_VERSIONS'],
    ['digital-clock', 'DigitalClock', 'HTMLDivElement', 'CLOCK_SOURCE_VERSIONS'],
    ['aspect-ratio', 'AspectRatio', 'HTMLDivElement', 'ASPECT_RATIO_SOURCE_VERSIONS'],
  ];
  for (const [slug, root, element, inventory] of controls) {
    const item = getCatalogEntry(slug);
    assert.ok(item, slug);
    assert.deepEqual(item.exportNames, [root]);
    assert.match(barrel, new RegExp(`export \\{ default as ${root} \\} from '\\./handlers/${slug}';`));
    const handler = readSource(item.sourcePath);
    assert.match(handler, new RegExp(`React\\.forwardRef<${element}, ${root}Props & BaseUIProps>`));
    assert.match(handler, new RegExp(`export default ${root};`));
    if (slug.endsWith('-clock')) assert.match(handler, /version=\{resolveClockVersion\(version, inheritedVersion\)\}/);
    else assert.match(handler, /version=\{version\}/);
    const gallery = readSource(`src/pages/showcases/data-display/${root}Showcase.tsx`);
    assert.match(gallery, new RegExp(`versions=\\{\\[\\.\\.\\.${inventory}\\]\\}`));
    assert.match(gallery, /version=\{version\}/);
    assert.equal(item.category, 'Data Display');
    assert.deepEqual(item.sourceVersions, versions);
    assert.ok(!item.sourceVersions.includes('minimal') && !item.sourceVersions.includes('technical'));
    assert.deepEqual(item.verifiedVersions, []);
    assert.equal(item.webStatus, 'source-present');
    assert.equal(item.nativeStatus, 'unimplemented');
  }
});

// Source availability is independent of the two DataTable callback schemas and
// the historical Sonner metadata labels. The linked examples use actual public roots.
test('canonical DataTable and Sonner catalog roots remain source-only', () => {
  const table = getCatalogEntry('data-table');
  const sonner = getCatalogEntry('sonner');
  assert.ok(table); assert.ok(sonner);
  assert.deepEqual(table.sourceVersions, versions);
  assert.deepEqual(sonner.sourceVersions, versions);
  assert.match(table.description, /default, border and circuit-board/);
  assert.match(table.description, /TanStack/);
  assert.equal(sonner.webStatus, 'source-present');
  assert.equal(sonner.nativeStatus, 'unimplemented');
  assert.deepEqual(table.verifiedVersions, []);
  assert.deepEqual(sonner.verifiedVersions, []);
  assert.match(readSource('src/pages/showcases/data-display/DataTableShowcase.tsx'), /versions=\{\[\.\.\.DATA_TABLE_SOURCE_VERSIONS\]\}/);
  const gallery = readSource('src/pages/showcases/feedback/SonnerShowcase.tsx');
  assert.match(gallery, /versions=\{\[\.\.\.SONNER_SOURCE_VERSIONS\]\}/);
  assert.match(gallery, /<Sonner key=\{previewVersion\} version=\{previewVersion\}/);
});


test('Typography records exactly 14 named parts, five partial families and sixteen with no named parts', () => {
  const entry = getCatalogEntry('typography');
  assert.ok(entry, 'missing Typography partial source record');
  assert.equal(entry.sourceKind, 'partial-family-handler');
  assert.match(entry.description, /may use fallback/);
  assert.match(entry.description, /fallback does not count as named source/);
  assert.deepEqual(entry.sourceVersions, []);
  assert.deepEqual(entry.verifiedVersions, []);
  assert.ok(entry.sourceParts);
  assert.deepEqual(entry.sourceParts.names, TYPOGRAPHY_PARTS);
  assert.deepEqual(Object.keys(entry.sourceParts.byVersion).sort(), versions);
  const handler = readSource(entry.sourcePath);
  assert.deepEqual([...handler.matchAll(/(\w+): createTypographyPart\('(\w+)'\)/g)].map(m => [m[1], m[2]]), TYPOGRAPHY_PARTS.map(part => [part, part]));
  for (const version of versions) {
    const exports = namedSourceExports(readSource(`src/ui/components/${version}/typography.tsx`));
    const supported = TYPOGRAPHY_PARTS.filter(part => [part, 'Typography' + part, part.toLowerCase()].some(name => exports.has(name)));
    assert.deepEqual(entry.sourceParts.byVersion[version], supported, version);
    assert.deepEqual(entry.sourceParts.byVersion[version], getTypographySourceParts(version), version);
    assert.ok(Object.isFrozen(entry.sourceParts.byVersion[version]));
  }
  assert.ok(Object.isFrozen(entry.sourceParts) && Object.isFrozen(entry.sourceParts.names) && Object.isFrozen(entry.sourceParts.byVersion));
  const partial = Object.values(entry.sourceParts.byVersion).filter(parts => parts.length > 0);
  assert.equal(partial.length, 5);
  assert.equal(versions.length - partial.length, 16);
  assert.ok(partial.every(parts => parts.length < entry.sourceParts.names.length));
});

test('partial named-part schema rejects missing/extra families, duplicate/unknown parts and false complete-family claims', () => {
  const partData = { names: ['A','B'], byVersion: Object.fromEntries(versions.map(v => [v, v === 'border' ? ['A'] : []])) };
  const partial = fixture('sample', { sourceKind: 'partial-family-handler', sourceVersions: [], sourceParts: partData });
  assert.equal(validateCatalogConsistency([partial]).valid, true);
  const invalid = [
    { ...partial, sourceParts: undefined },
    { ...partial, sourceParts: { ...partData, names: ['A','A'] } },
    { ...partial, sourceParts: { ...partData, byVersion: { ...partData.byVersion, imaginary: ['A'] } } },
    { ...partial, sourceParts: { ...partData, byVersion: Object.fromEntries(Object.entries(partData.byVersion).slice(1)) } },
    { ...partial, sourceParts: { ...partData, byVersion: { ...partData.byVersion, border: ['A','A'] } } },
    { ...partial, sourceParts: { ...partData, byVersion: { ...partData.byVersion, border: ['Z'] } } },
    { ...partial, sourceParts: { ...partData, byVersion: { ...partData.byVersion, border: 'A' } } },
    { ...partial, sourceParts: { ...partData, byVersion: { ...partData.byVersion, border: [] } } },
    { ...partial, sourceVersions: ['border'] },
    { ...partial, verifiedVersions: ['border'], webStatus: 'verified' },
    { ...partial, sourcePath: 'src/ui/components/default/sample.tsx' },
    { ...partial, sourceKind: 'versioned-handler', sourceVersions: ['default'] },
  ];
  for (const item of invalid) assert.equal(validateCatalogConsistency([item as CatalogEntry]).valid, false, JSON.stringify(item));
  const withComplete = { ...partial, sourceParts: { ...partData, byVersion: { ...partData.byVersion, default: ['A','B'] } } };
  assert.equal(validateCatalogConsistency([withComplete]).valid, false);
  assert.equal(validateCatalogConsistency([{ ...withComplete, sourceVersions: ['default'] }]).valid, true);
});


test('partial named-part schema rejects sparse arrays without counting missing slots as names or complete sources', async t => {
  const partData = { names: ['A', 'B'], byVersion: Object.fromEntries(versions.map(v => [v, v === 'border' ? ['A'] : []])) };
  const partial = fixture('sample', { sourceKind: 'partial-family-handler', sourceVersions: [], sourceParts: partData });
  const sparse = Array<string>(2);
  sparse[0] = 'A';
  const inherited = Array<string>(2);
  inherited[0] = 'A';
  const inheritedPrototype = Object.create(Array.prototype);
  Object.defineProperty(inheritedPrototype, '1', { value: 'B' });
  Object.setPrototypeOf(inherited, inheritedPrototype);
  const cases: [string, CatalogEntry][] = [
    ['sparse contract names', { ...partial, sourceParts: { ...partData, names: sparse } }],
    ['sparse family names', { ...partial, sourceParts: { ...partData, byVersion: { ...partData.byVersion, border: Array<string>(1) } } }],
    ['false complete family from a sparse slot', { ...partial, sourceVersions: ['default'], sourceParts: { ...partData, byVersion: { ...partData.byVersion, default: sparse } } }],
    ['false complete family from an inherited slot', { ...partial, sourceVersions: ['default'], sourceParts: { ...partData, byVersion: { ...partData.byVersion, default: inherited } } }],
    ['sparse complete source versions', { ...partial, sourceVersions: Array<string>(1) }],
    ['sparse verified versions', { ...partial, webStatus: 'verified', verifiedVersions: Array<string>(1) }],
  ];
  for (const [label, item] of cases) await t.test(label, () => {
    assert.equal(validateCatalogConsistency([item]).valid, false, label);
  });
});


test('source-only entries deliberately omit showcase without inventing routes or exposing the factory', () => {
  const entry=catalogInternal.entry;
  assert.equal(typeof entry,'function');
  assert.equal(Object.hasOwn(registryApi,'entry'),false);
  const source={sourceKind:'default-only',sourcePath:'src/ui/components/default/sample.tsx',sourceVersions:['default']} as const;
  const item=entry('sample','Sample','Data Display','Source-only example',['Sample'],undefined,source);
  assert.equal(Object.hasOwn(item,'showcase'),false);
  assert.equal(validateCatalogConsistency([item]).valid,true);
  assert.ok(Object.isFrozen(item)&&Object.isFrozen(item.exportNames)&&Object.isFrozen(item.sourceVersions));
  assert.deepEqual(item.verifiedVersions,[]);
  assert.equal(item.nativeStatus,'unimplemented');
  const linked=entry('sample','Sample','Data Display','Source-only example',['Sample'],'/ui/sample',source);
  assert.deepEqual(linked.showcase,{path:'/ui/sample',source:'catalog-source'});
  assert.ok(Object.isFrozen(linked.showcase));
  assert.throws(()=>entry('sample','Sample','Data Display','Source-only example',['Sample'],undefined,{...source,showcaseSource:'alternate-handler'}),/showcase path/i);
  for(const path of ['',null] as const) {
    const invalid=entry('sample','Sample','Data Display','Source-only example',['Sample'],path as string,source);
    assert.equal(validateCatalogConsistency([invalid]).valid,false);
  }
  const typography=getCatalogEntry('typography')!;
  const partial=entry('sample','Sample','Data Display','Source-only partial example',['Sample'],undefined,{
    sourceKind:'partial-family-handler', sourcePath:'src/ui/handlers/sample.tsx',
    sourceVersions:[], sourceParts:typography.sourceParts,
  });
  assert.equal(partial.sourceParts,typography.sourceParts);
  assert.equal(validateCatalogConsistency([partial]).valid,true);
});


test('unrouted default public source entries have no invented showcase or handler path', () => {
  const router=readSource('apps/ui/src/router.tsx');
  const navSlugs=new Set(categories.flatMap(category=>category.components.map(component=>component.slug)));
  const unrouted=['chart','meter','native-select','resizable','segmented-control','toast'];
  assert.deepEqual(CATALOG.filter(item=>!item.showcase).map(item=>item.slug).sort(),unrouted);
  for(const slug of unrouted) {
    const item=getCatalogEntry(slug)!;
    assert.equal(Object.hasOwn(item,'showcase'),false);
    assert.equal(item.sourceKind,'default-only');
    assert.deepEqual(item.sourceVersions,['default']);
    assert.equal(item.sourcePath,'src/ui/components/default/'+slug+'.tsx');
    assert.ok(!existsSync(new URL('../../../src/ui/handlers/'+slug+'.tsx',import.meta.url)));
    assert.ok(!router.includes("slug: '"+slug+"'"));
    assert.ok(!navSlugs.has(slug));
  }
  const native=readSource('src/ui/components/default/native-select.tsx');
  assert.match(native,/<NativeSelectBase\b/);
  assert.match(readSource('src/ui/components/_base/native-select.tsx'),/<select\b/);
  assert.deepEqual(getCatalogEntry('native-select')!.exportNames,['NativeSelect']);
});
