import type { CatalogEntry, CatalogSourceParts, RegistryCategory, ShowcaseSource, SourceKind } from './types.ts';
import { VERSIONS } from '../../core/src/index.ts';

// Canonical named visual families, not a runtime certification list.
export const SOURCE_VERSIONS: readonly string[] = Object.freeze([...VERSIONS].sort());

interface Source {
  sourceKind?: SourceKind;
  sourcePath?: string;
  sourceVersions?: readonly string[];
  showcaseSource?: ShowcaseSource;
  sourceParts?: CatalogSourceParts;
}

export function entry(slug: string, title: string, category: RegistryCategory, description: string, exportNames: readonly string[], showcasePath: string | undefined, source: Source = {}): CatalogEntry {
  if (showcasePath === undefined && source.showcaseSource !== undefined) throw new Error('Showcase source requires a showcase path');
  return Object.freeze({
    slug, title, category, description,
    sourcePath: source.sourcePath ?? `src/ui/handlers/${slug}.tsx`,
    sourceKind: source.sourceKind ?? 'versioned-handler',
    ...(showcasePath === undefined ? {} : { showcase: Object.freeze({ path: showcasePath, source: source.showcaseSource ?? 'catalog-source' }) }),
    exportNames: Object.freeze([...exportNames]),
    sourceVersions: source.sourceVersions === undefined ? SOURCE_VERSIONS : Object.freeze([...source.sourceVersions]),
    ...(source.sourceParts ? { sourceParts: source.sourceParts } : {}),
    verifiedVersions: Object.freeze([]),
    webStatus: 'source-present', nativeStatus: 'unimplemented', registryDependencies: Object.freeze([]),
  } satisfies CatalogEntry);
}

const systemSource = {
  sourceKind: 'composition',
  sourcePath: 'src/ui/compositions/system/system-surfaces.tsx',
  sourceVersions: [],
} satisfies Source;

// Source inventory only. Registry tests compare these records against the
// public part dispatcher and actual named exports in all 21 family modules.
// Keep the offline registry/CLI independent of UI implementation imports.
const typographyNames = Object.freeze([
  'H1', 'H2', 'H3', 'H4', 'P', 'Blockquote', 'List', 'Code', 'Lead', 'Large',
  'Small', 'Muted', 'Callout', 'CodeBlock',
]);
const typographyPrefixed = Object.freeze(typographyNames.slice(0, 12));
const typographyPartial: Readonly<Record<string, readonly string[]>> = Object.freeze({
  border: typographyPrefixed,
  'circuit-board': typographyPrefixed,
  default: typographyPrefixed,
  'honey-comb': Object.freeze(['H1', 'H2', 'H3', 'H4', 'P', 'Blockquote']),
  padding: Object.freeze(['H1', 'H2', 'H3', 'H4', 'P', 'Blockquote', 'Code', 'Lead', 'Large', 'Small', 'Muted']),
});
const typographySourceParts: CatalogSourceParts = Object.freeze({
  names: typographyNames,
  byVersion: Object.freeze(Object.fromEntries(SOURCE_VERSIONS.map(version =>
    [version, typographyPartial[version] ?? Object.freeze([])]))),
});

export const CATALOG: readonly CatalogEntry[] = Object.freeze([
  entry('accordion', 'Accordion', 'Navigation & Layout', 'Expandable sections with Item, Trigger and Content on the compound root.', ['Accordion'], '/ui/accordion'),
  entry('alert', 'Alert', 'Overlays & Feedback', 'Contextual status notices with title and description.', ['Alert', 'AlertTitle', 'AlertDescription'], '/ui/alert'),
  // The padding family has an alert-dialog source file but lacks the Overlay target used by its compound handler.
  entry('alert-dialog', 'Alert Dialog', 'Overlays & Feedback', 'Compound confirmation overlay with action, cancel and named content parts.', ['AlertDialog'], '/ui/alert-dialog', {
    sourceVersions: SOURCE_VERSIONS.filter((version) => version !== 'padding'),
  }),
  // The legacy clock version names are aliases of default, not source families.
  entry('analog-clock', 'Analog Clock', 'Data Display', 'Analog clock display with canonical visual family sources; legacy minimal and technical aliases map to default.', ['AnalogClock'], '/ui/analog-clock'),
  entry('aspect-ratio', 'Aspect Ratio', 'Data Display', 'Ratio-constrained content frame with canonical visual family sources.', ['AspectRatio'], '/ui/aspect-ratio'),
  entry('avatar', 'Avatar', 'Data Display', 'Identity image and fallback.', ['Avatar', 'AvatarImage', 'AvatarFallback'], '/ui/avatar'),
  entry('badge', 'Badge', 'Data Display', 'Compact labels for semantic status.', ['Badge'], '/ui/badge'),
  entry('breadcrumb', 'Breadcrumb', 'Navigation & Layout', 'Compound path navigation with List, Item, Link and Page on the root.', ['Breadcrumb'], '/ui/breadcrumb'),
  entry('button', 'Button', 'Inputs & Actions', 'Action control with a selectable visual version.', ['Button'], '/ui/button'),
  entry('button-group', 'Button Group', 'Inputs & Actions', 'Layout for grouped controls with horizontal or vertical orientation.', ['ButtonGroup'], '/ui/button-group'),
  entry('calendar', 'Calendar', 'Data Display', 'Date-selection calendar with a versioned source component.', ['Calendar'], '/ui/calendar'),
  entry('card', 'Card', 'Navigation & Layout', 'Framed content with header, title, description, body and footer.', ['Card', 'CardHeader', 'CardTitle', 'CardDescription', 'CardContent', 'CardFooter'], '/ui/card'),
  entry('carousel', 'Carousel', 'Data Display', 'Compound carousel with Content, Item, Previous and Next on the public root.', ['Carousel'], '/ui/carousel'),
  entry('chart', 'Chart', 'Data Display', 'Default public chart namespace with container, tooltip, legend and style members; not a callable root and no routed showcase.', ['Chart'], undefined, { sourceKind: 'default-only', sourcePath: 'src/ui/components/default/chart.tsx', sourceVersions: ['default'] }),
  entry('checkbox', 'Checkbox', 'Inputs & Actions', 'Checkbox control with a state indicator.', ['Checkbox'], '/ui/checkbox'),
  entry('collapsible', 'Collapsible', 'Navigation & Layout', 'Expandable content with Trigger and Content on the compound root.', ['Collapsible'], '/ui/collapsible'),
  entry('command', 'Command', 'Navigation & Layout', 'Default public command palette with named input, list, empty, group, item, separator and shortcut components.', ['Command', 'CommandEmpty', 'CommandGroup', 'CommandInput', 'CommandItem', 'CommandList', 'CommandSeparator', 'CommandShortcut'], '/ui/command', { sourceKind: 'default-only', sourcePath: 'src/ui/components/default/command.tsx', sourceVersions: ['default'], showcaseSource: 'alternate-handler' }),
  entry('context-menu', 'Context Menu', 'Overlays & Feedback', 'Default public right-click menu with named trigger, content, item, checkbox, radio and submenu components.', ['ContextMenu', 'ContextMenuCheckboxItem', 'ContextMenuContent', 'ContextMenuGroup', 'ContextMenuItem', 'ContextMenuLabel', 'ContextMenuPortal', 'ContextMenuRadioGroup', 'ContextMenuRadioItem', 'ContextMenuSeparator', 'ContextMenuShortcut', 'ContextMenuSub', 'ContextMenuSubContent', 'ContextMenuSubTrigger', 'ContextMenuTrigger'], '/ui/context-menu', { sourceKind: 'default-only', sourcePath: 'src/ui/components/default/context-menu.tsx', sourceVersions: ['default'], showcaseSource: 'alternate-handler' }),
  entry('data-table', 'Data Table', 'Data Display', 'Versioned data table with simple column contracts in default, border and circuit-board and TanStack column contracts in the other 18 families.', ['DataTable'], '/ui/data-table'),
  entry('dialog', 'Dialog', 'Overlays & Feedback', 'Compound overlay with trigger, content, title and close controls.', ['Dialog'], '/ui/dialog'),
  entry('digital-clock', 'Digital Clock', 'Data Display', 'Digital clock display with canonical visual family sources; legacy minimal and technical aliases map to default.', ['DigitalClock'], '/ui/digital-clock'),
  entry('drawer', 'Drawer', 'Overlays & Feedback', 'Compound overlay with Trigger, Content, Header, Footer and Close on the root.', ['Drawer'], '/ui/drawer'),
  entry('dropdown-menu', 'Dropdown Menu', 'Overlays & Feedback', 'Compound action menu with Trigger, Content, Item and nested, checkbox and radio controls.', ['DropdownMenu'], '/ui/dropdown-menu'),
  entry('file-input', 'File Input', 'Inputs & Actions', 'Default public local single-file chooser with native form association and validation; no uploads or document-level drop/paste handling.', ['FileInput', 'FileInputItem', 'FileInputItemRemove', 'FileInputList', 'FileInputTrigger'], '/ui/input', { sourceKind: 'default-only', sourcePath: 'src/ui/components/default/file-input.tsx', sourceVersions: ['default'] }),
  entry('hover-card', 'Hover Card', 'Overlays & Feedback', 'Hover preview with content and trigger on the default public source.', ['HoverCard', 'HoverCardContent', 'HoverCardTrigger'], '/ui/hover-card', { sourceKind: 'default-only', sourcePath: 'src/ui/components/default/hover-card.tsx', sourceVersions: ['default'], showcaseSource: 'alternate-handler' }),
  entry('input', 'Input', 'Inputs & Actions', 'Text input with selectable visual versions.', ['Input'], '/ui/input'),
  entry('label', 'Label', 'Inputs & Actions', 'Control label with a selectable visual version.', ['Label'], '/ui/label'),
  entry('menubar', 'Menubar', 'Navigation & Layout', 'Default public compound menu with assembled root members.', ['Menubar'], '/ui/menubar', { sourceKind: 'default-only', sourcePath: 'src/ui/components/default/menubar.tsx', sourceVersions: ['default'], showcaseSource: 'alternate-handler' }),
  entry('meter', 'Meter', 'Data Display', 'Default public read-only finite range measurement with a linked label, formatted value and decorative fill; distinct from task progress, no dedicated routed showcase.', ['Meter', 'MeterIndicator', 'MeterLabel', 'MeterTrack', 'MeterValue'], undefined, { sourceKind: 'default-only', sourcePath: 'src/ui/components/default/meter.tsx', sourceVersions: ['default'] }),
  entry('native-select', 'Native Select', 'Inputs & Actions', 'Default public native select wrapper accepting native option and optgroup children; no routed showcase.', ['NativeSelect'], undefined, { sourceKind: 'default-only', sourcePath: 'src/ui/components/default/native-select.tsx', sourceVersions: ['default'] }),
  entry('navigation-menu', 'Navigation Menu', 'Navigation & Layout', 'Default public compound navigation with List, Item, Content, Trigger and other attached parts. Alternate handler coverage is incomplete.', ['NavigationMenu'], '/ui/navigation-menu', { sourceKind: 'default-only', sourcePath: 'src/ui/components/default/navigation-menu.tsx', sourceVersions: ['default'], showcaseSource: 'alternate-handler' }),
  entry('number-input', 'Number Input', 'Inputs & Actions', 'Default public locale-formatted quantity with a native text control, step buttons and one raw form value; demonstrated in the existing Input showcase.', ['NumberInput', 'NumberInputControl', 'NumberInputDecrement', 'NumberInputGroup', 'NumberInputIncrement'], '/ui/input', { sourceKind: 'default-only', sourcePath: 'src/ui/components/default/number-input.tsx', sourceVersions: ['default'] }),
  entry('pagination', 'Pagination', 'Navigation & Layout', 'Compound page navigation with Content, Item, Link, Previous, Next and Ellipsis on the public root; ordinary hrefs with native or Router-aware navigation by family.', ['Pagination'], '/ui/pagination'),
  entry('popover', 'Popover', 'Overlays & Feedback', 'Compound anchored overlay with Trigger, Content and Anchor on the root.', ['Popover'], '/ui/popover'),
  entry('progress', 'Progress', 'Data Display', 'Progress indicator for task completion.', ['Progress'], '/ui/progress'),
  // The public compound root and Item alias both reach the handler's versioned option.
  entry('radio-group', 'Radio Group', 'Inputs & Actions', 'Single-choice group with versioned radio items.', ['RadioGroup', 'RadioGroupItem'], '/ui/radio-group'),
  entry('resizable', 'Resizable', 'Navigation & Layout', 'Default public resizable panel group, panel and handle composition; no routed showcase.', ['ResizableHandle', 'ResizablePanel', 'ResizablePanelGroup'], undefined, { sourceKind: 'default-only', sourcePath: 'src/ui/components/default/resizable.tsx', sourceVersions: ['default'] }),
  entry('scroll-area', 'Scroll Area', 'Navigation & Layout', 'Versioned scrollable viewport; the public ScrollBar is a primitive alias, not separately version-dispatched.', ['ScrollArea', 'ScrollBar'], '/ui/scroll-area'),
  entry('segmented-control', 'Segmented Control', 'Inputs & Actions', 'Default public single-choice segmented control with native form-associated radio inputs, optional decorative indicator and horizontal or vertical keyboard navigation; no dedicated routed showcase.', ['SegmentedControl', 'SegmentedControlItem', 'SegmentedControlIndicator'], undefined, { sourceKind: 'default-only', sourcePath: 'src/ui/components/default/segmented-control.tsx', sourceVersions: ['default'] }),
  entry('select', 'Select', 'Inputs & Actions', 'Compound option selector with Trigger, Content, Item and Value on the root.', ['Select'], '/ui/select'),
  entry('separator', 'Separator', 'Navigation & Layout', 'Divider with selectable orientation and visual version.', ['Separator'], '/ui/separator'),
  entry('sheet', 'Sheet', 'Overlays & Feedback', 'Compound side panel with Overlay, Content, Title, Description, Header and Footer on the root.', ['Sheet'], '/ui/sheet'),
  entry('skeleton', 'Skeleton', 'Data Display', 'Placeholder for content while loading.', ['Skeleton'], '/ui/skeleton'),
  entry('slider', 'Slider', 'Inputs & Actions', 'Range input from the default public source.', ['Slider'], '/ui/slider', { sourceKind: 'default-only', sourcePath: 'src/ui/components/default/slider.tsx', sourceVersions: ['default'], showcaseSource: 'alternate-handler' }),
  entry('sonner', 'Sonner', 'Overlays & Feedback', 'Versioned toast notification host; historical descriptive names without family sources are not source versions.', ['Sonner'], '/ui/sonner'),
  entry('spinner', 'Spinner', 'Data Display', 'Loading indicator with selectable visual versions.', ['Spinner'], '/ui/spinner'),
  entry('switch', 'Switch', 'Inputs & Actions', 'Binary switch from the default public source.', ['Switch'], '/ui/switch', { sourceKind: 'default-only', sourcePath: 'src/ui/components/default/switch.tsx', sourceVersions: ['default'], showcaseSource: 'alternate-handler' }),
  entry('system-inventory', 'System Inventory', 'Data Display', 'Controlled item inspection with native radio selection and caller-supplied details and optional quantities.', ['SystemInventory'], '/ui/system', systemSource),
  entry('system-metric-list', 'System Metric List', 'Data Display', 'Labeled field metrics with explicit text, ratio and percentage progress.', ['SystemMetricList'], '/ui/system', systemSource),
  entry('system-notification', 'System Notification', 'Overlays & Feedback', 'Original framed status notice with tone, announcement and dismissal options.', ['SystemNotification'], '/ui/system', systemSource),
  entry('system-objective-list', 'System Objective List', 'Data Display', 'Read-only objective task list with explicit completion states.', ['SystemObjectiveList'], '/ui/system', systemSource),
  entry('system-panel', 'System Panel', 'Navigation & Layout', 'Original framed content section with heading and status slots.', ['SystemPanel'], '/ui/system', systemSource),
  entry('system-quest-panel', 'System Quest Panel', 'Data Display', 'Read-only quest summary with derived status, progress, remaining tasks and objective list.', ['SystemQuestPanel'], '/ui/system', systemSource),
  entry('table', 'Table', 'Data Display', 'Compound table with header, row, cell and caption parts.', ['Table'], '/ui/table'),
  entry('tabs', 'Tabs', 'Navigation & Layout', 'Compound tab navigation with List, Trigger and Content parts.', ['Tabs'], '/ui/tabs'),
  entry('textarea', 'Textarea', 'Inputs & Actions', 'Multiline input from the default public source.', ['Textarea'], '/ui/textarea', { sourceKind: 'default-only', sourcePath: 'src/ui/components/default/textarea.tsx', sourceVersions: ['default'], showcaseSource: 'alternate-handler' }),
  entry('toast', 'Toast', 'Overlays & Feedback', 'Default public standalone toast root, title, description, action, close, provider and viewport; separate from Sonner and without a routed showcase.', ['Toast', 'ToastAction', 'ToastClose', 'ToastDescription', 'ToastProvider', 'ToastTitle', 'ToastViewport'], undefined, { sourceKind: 'default-only', sourcePath: 'src/ui/components/default/toast.tsx', sourceVersions: ['default'] }),
  entry('toggle', 'Toggle', 'Inputs & Actions', 'Pressed-state control from the default public source.', ['Toggle'], '/ui/toggle', { sourceKind: 'default-only', sourcePath: 'src/ui/components/default/toggle.tsx', sourceVersions: ['default'], showcaseSource: 'alternate-handler' }),
  entry('toggle-group', 'Toggle Group', 'Inputs & Actions', 'Default public compound toggle selection with Item attached to the root.', ['ToggleGroup'], '/ui/toggle-group', { sourceKind: 'default-only', sourcePath: 'src/ui/components/default/toggle-group.tsx', sourceVersions: ['default'], showcaseSource: 'alternate-handler' }),
  // The public barrel directly exports the default Tooltip source, not its version handler.
  entry('toolbar', 'Toolbar', 'Inputs & Actions', 'Default public Operations toolbar with fixed native button, group, input, link and separator parts backed by Vercel roving focus.', ['Toolbar', 'ToolbarButton', 'ToolbarGroup', 'ToolbarInput', 'ToolbarLink', 'ToolbarSeparator'], '/ui/button-group', { sourceKind: 'default-only', sourcePath: 'src/ui/components/default/toolbar.tsx', sourceVersions: ['default'] }),
  entry('tooltip', 'Tooltip', 'Overlays & Feedback', 'Default tooltip trigger, content and provider.', ['Tooltip', 'TooltipContent', 'TooltipProvider', 'TooltipTrigger'], '/ui/tooltip', {
    sourceKind: 'default-only',
    showcaseSource: 'alternate-handler',
    sourcePath: 'src/ui/components/default/tooltip.tsx',
    sourceVersions: ['default'],
  }),
  entry('typography', 'Typography', 'Data Display', 'Named typography parts in five partial families; other parts may use fallback, but fallback does not count as named source. No complete named-part source family.', ['Typography'], '/ui/typography', {
    sourceKind: 'partial-family-handler', sourceVersions: [], sourceParts: typographySourceParts,
  }),
]);

export function getCatalogEntry(slug: string): CatalogEntry | undefined {
  return CATALOG.find((item) => item.slug === slug);
}

export function filterCatalog(query: string, category?: RegistryCategory): CatalogEntry[] {
  const term = query.trim().toLowerCase();
  return CATALOG.filter((item) => (!category || item.category === category) &&
    (!term || [item.slug, item.title, item.description, item.category, ...item.exportNames]
      .some((value) => value.toLowerCase().includes(term))));
}
