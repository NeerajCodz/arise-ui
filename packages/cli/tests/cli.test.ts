import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import { CATALOG } from '../../registry/src/index.ts';
import * as cliApi from '../src/index.ts';
const { inspectCatalog, runCli } = cliApi;

const text = (lines: readonly string[]) => lines.join('\n');
const rows = (lines: readonly string[]) => lines.filter((line) => line.includes('\tweb='));

test('help gives local commands and honest source-only scope', () => {
  for (const args of [[], ['help'], ['--help'], ['-h']]) {
    const result = runCli(args);
    assert.equal(result.exitCode, 0);
    assert.match(text(result.stdout), /Arise UI/);
    assert.match(text(result.stdout), /list/);
    assert.match(text(result.stdout), /doctor/);
    assert.match(text(result.stdout), /no install/i);
    assert.equal(result.stderr.length, 0);
  }
});

test('list reports every fixed catalog entry and separates source from verified versions', () => {
  const result = runCli(['list']);
  assert.equal(result.exitCode, 0);
  const entries = rows(result.stdout);
  assert.deepEqual(entries.map((line) => line.split('\t')[0]), ['accordion', 'alert', 'alert-dialog', 'analog-clock', 'aspect-ratio', 'avatar', 'badge', 'breadcrumb', 'button', 'button-group', 'calendar', 'card', 'carousel', 'chart', 'checkbox', 'collapsible', 'command', 'context-menu', 'data-table', 'dialog', 'digital-clock', 'drawer', 'dropdown-menu', 'file-input', 'hover-card', 'input', 'label', 'menubar', 'meter', 'native-select', 'navigation-menu', 'number-input', 'pagination', 'popover', 'progress', 'radio-group', 'resizable', 'scroll-area', 'segmented-control', 'select', 'separator', 'sheet', 'skeleton', 'slider', 'sonner', 'spinner', 'switch', 'system-inventory', 'system-metric-list', 'system-notification', 'system-objective-list', 'system-panel', 'system-quest-panel', 'table', 'tabs', 'textarea', 'toast', 'toggle', 'toggle-group', 'toolbar', 'tooltip', 'typography']);
  for (const line of entries) {
    const slug = line.split('\t')[0];
    const kind = slug === 'typography' ? 'partial-family-handler' : slug.startsWith('system-') ? 'composition' : ['chart','file-input','meter','native-select','resizable','segmented-control','toast','command','context-menu','hover-card','menubar','navigation-menu','number-input','slider','switch','textarea','toggle','toggle-group','toolbar','tooltip'].includes(slug) ? 'default-only' : 'versioned-handler';
    const count = kind === 'composition' || kind === 'partial-family-handler' ? 0 : kind === 'default-only' ? 1 : slug === 'alert-dialog' ? 20 : 21;
    const suffix = slug === 'typography' ? '\tnamed-part-families=5\tno-named-part-families=16\tnamed-part-contract=14' : '';
    assert.ok(line.endsWith(`\tsource-kind=${kind}\tweb=source-present\tnative=unimplemented\tsource-versions=${count}\tverified-versions=0${suffix}`));
  }
  assert.match(text(result.stdout), /62 components/);
  assert.match(text(result.stdout), /complete named families or a fixed default source; named-part inventories are separate/);
  assert.equal(result.stderr.length, 0);
});

test('list combines query, category and status without false verified results', () => {
  const found = runCli(['list', '--query', '  DIAlog ', '--category', 'overlays & feedback', '--status', 'source-present']);
  assert.equal(found.exitCode, 0);
  assert.deepEqual(rows(found.stdout).map((line) => line.split('\t')[0]), ['alert-dialog', 'dialog']);
  const empty = runCli(['list', '--status', 'verified']);
  assert.equal(empty.exitCode, 0);
  assert.deepEqual(rows(empty.stdout), []);
  assert.match(text(empty.stdout), /0 components/);
});

test('doctor checks actual registry metadata and does not certify SDK readiness', () => {
  const result = runCli(['doctor']);
  assert.equal(result.exitCode, 0);
  assert.match(text(result.stdout), /registry metadata valid/i);
  assert.match(text(result.stdout), /62 components/);
  assert.match(text(result.stdout), /not SDK readiness/i);
  assert.equal(result.stderr.length, 0);
});

test('doctor reports validation failure instead of blessing a duplicate catalog', () => {
  const result = inspectCatalog([CATALOG[0], CATALOG[0]]);
  assert.equal(result.exitCode, 1);
  assert.match(text(result.stderr), /duplicate slug/i);
  assert.doesNotMatch(text(result.stdout), /registry metadata valid/i);
});

test('unknown commands, unsupported mutations, bad options and extra arguments fail closed', () => {
  for (const args of [['wat'], ['init'], ['add', 'button'], ['list', '--bogus'], ['list', '--category'], ['list', '--category', 'unknown'], ['list', '--status', 'stable'], ['list', '--query', '--status'], ['list', '--query', ''], ['list', 'button'], ['list', '--query', 'a', '--query', 'b'], ['doctor', 'anything'], ['help', '--no']]) {
    const result = runCli(args);
    assert.equal(result.exitCode, 1, JSON.stringify(args));
    assert.ok(result.stderr.length > 0, JSON.stringify(args));
    assert.equal(result.stdout.length, 0, JSON.stringify(args));
  }
});

test('actual private executable returns stdout and process status', () => {
  const cli = fileURLToPath(new URL('../src/cli.ts', import.meta.url));
  const good = spawnSync(process.execPath, [cli, 'list', '--category', 'Data Display'], { encoding: 'utf8' });
  assert.equal(good.status, 0, good.stderr);
  assert.match(good.stdout, /19 components/);
  assert.match(good.stdout, /^analog-clock\t/m);
  assert.match(good.stdout, /^aspect-ratio\t/m);
  assert.match(good.stdout, /^digital-clock\t/m);
  assert.match(good.stdout, /^data-table\t/m);
  assert.match(good.stdout, /^avatar\t/m);
  assert.match(good.stdout, /^badge\t/m);
  assert.match(good.stdout, /^meter\t/m);
  assert.match(good.stdout, /^progress\t/m);
  assert.match(good.stdout, /^skeleton\t/m);
  assert.match(good.stdout, /^spinner\t/m);
  assert.match(good.stdout, /^system-inventory\t/m);
  assert.match(good.stdout, /^system-metric-list\t/m);
  assert.match(good.stdout, /^system-objective-list\t/m);
  assert.match(good.stdout, /^system-quest-panel\t/m);
  assert.match(good.stdout, /^calendar\t/m);
  assert.match(good.stdout, /^carousel\t/m);
  assert.match(good.stdout, /^chart\t/m);
  assert.match(good.stdout, /^table\t/m);
  assert.match(good.stdout, /^typography\t/m);
  assert.equal(good.stderr, '');
  const bad = spawnSync(process.execPath, [cli, 'add', 'button'], { encoding: 'utf8' });
  assert.equal(bad.status, 1);
  assert.equal(bad.stdout, '');
  assert.match(bad.stderr, /unknown or unsupported command/i);
});


test('plan is advertised as a read-only source inspection command, not an installer', () => {
  const result = runCli(['help']);
  assert.match(text(result.stdout), /plan <slug> --target <relative-file\.tsx>/);
  assert.match(text(result.stdout), /inspection.only/i);
  assert.match(text(result.stdout), /no install/i);
});

test('a pure source plan identifies only existing catalog metadata and an exact hypothetical target', () => {
  assert.equal(typeof cliApi.planSourceInspection, 'function');
  const result = cliApi.planSourceInspection({ slug: 'button', targetPath: 'src/components/Button.tsx', version: 'angular-corner' });
  assert.equal(result.ok, true);
  const plan = result.plan;
  assert.equal(plan.slug, 'button');
  assert.equal(plan.sourcePath, 'src/ui/handlers/button.tsx');
  assert.deepEqual(plan.exportNames, ['Button']);
  assert.equal(plan.requestedVersion, 'angular-corner');
  assert.equal(plan.sourceKind, 'versioned-handler');
  assert.equal(plan.targetPath, 'src/components/Button.tsx');
  assert.equal(plan.platform, 'web');
  assert.equal(plan.mode, 'source-inspection-only');
  assert.equal(plan.webStatus, 'source-present');
  assert.deepEqual(plan.verifiedVersions, []);
  assert.equal(plan.templateStatus, 'not-established');
  assert.equal(plan.targetAssessment, 'lexical-only');
  assert.deepEqual(plan.writes, []);
  assert.ok(Object.isFrozen(plan));
  assert.ok(Object.isFrozen(plan.writes));
});

test('plan CLI output is deterministic, honest and carries no implied default version or copy actions', () => {
  const args = ['plan', 'button', '--target', 'src/components/button.tsx'];
  const result = runCli(args);
  assert.equal(result.exitCode, 0, text(result.stderr));
  assert.deepEqual(result, runCli(args));
  assert.deepEqual(result, runCli([...args, '--dry-run']));
  assert.deepEqual(result, runCli([...args, '--platform', 'web']));
  assert.deepEqual(result.stderr, []);
  assert.match(text(result.stdout), /^Arise UI source inspection plan — button/m);
  assert.match(text(result.stdout), /^catalog-source=src\/ui\/handlers\/button\.tsx$/m);
  assert.match(text(result.stdout), /^hypothetical-target=src\/components\/button\.tsx$/m);
  assert.match(text(result.stdout), /^requested-version=none$/m);
  assert.match(text(result.stdout), /^template-status=not-established$/m);
  assert.match(text(result.stdout), /^writes=0$/m);
  assert.match(text(result.stdout), /symlinks and collisions not checked/i);
  assert.match(text(result.stdout), /not a copy-in template/i);
  assert.match(text(result.stdout), /not.*dependency closure/i);
});

test('plan handles default-only and composition sources without inventing family availability', () => {
  const target = ['--target', 'components/example.tsx'];
  const tooltip = runCli(['plan', 'tooltip', ...target, '--version', 'default']);
  assert.equal(tooltip.exitCode, 0, text(tooltip.stderr));
  assert.match(text(tooltip.stdout), /^source-kind=default-only$/m);
  assert.match(text(tooltip.stdout), /^catalog-source=src\/ui\/components\/default\/tooltip\.tsx$/m);
  assert.match(text(tooltip.stdout), /^requested-version=default$/m);
  for (const slug of ['system-panel', 'system-objective-list', 'system-metric-list', 'system-quest-panel', 'system-inventory']) {
    const system = runCli(['plan', slug, ...target]);
    assert.equal(system.exitCode, 0, text(system.stderr));
    assert.match(text(system.stdout), /^source-kind=composition$/m);
    assert.match(text(system.stdout), /^catalog-source=src\/ui\/compositions\/system\/system-surfaces\.tsx$/m);
    assert.match(text(system.stdout), /^source-versions=none$/m);
  }
});

test('unknown slugs, unavailable source families and unsupported platforms refuse planning', () => {
  const target = ['--target', 'components/example.tsx'];
  const cases = [
    { args: ['plan', 'Button', ...target], error: /unknown component slug/i },
    { args: ['plan', 'button ', ...target], error: /unknown component slug/i },
    { args: ['plan', 'not-real-control', ...target], error: /unknown component slug/i },
    { args: ['plan', '../button', ...target], error: /unknown component slug/i },
    { args: ['plan', 'button', ...target, '--version', 'unknown'], error: /not listed.*source versions/i },
    { args: ['plan', 'alert-dialog', ...target, '--version', 'padding'], error: /not listed.*source versions/i },
    { args: ['plan', 'tooltip', ...target, '--version', 'neon'], error: /not listed.*source versions/i },
    { args: ['plan', 'system-panel', ...target, '--version', 'default'], error: /no family version dispatch/i },
    { args: ['plan', 'system-objective-list', ...target, '--version', 'default'], error: /no family version dispatch/i },
    { args: ['plan', 'button', ...target, '--platform', 'native'], error: /unsupported platform/i },
  ];
  for (const { args, error } of cases) {
    const result = runCli(args);
    assert.equal(result.exitCode, 1, JSON.stringify(args));
    assert.deepEqual(result.stdout, []);
    assert.match(text(result.stderr), error, JSON.stringify(args));
  }
});

test('planner rejects unsafe, ambiguous and non-portable target files without normalizing them', () => {
  const backslash = String.fromCharCode(92);
  for (const target of [
    '', '/x.tsx', '../x.tsx', './x.tsx', 'src/../x.tsx', 'src/./x.tsx', 'src//x.tsx', 'src/x.tsx/',
    backslash + backslash + 'server' + backslash + 'share' + backslash + 'x.tsx', 'src' + backslash + 'x.tsx', 'C:' + backslash + 'src' + backslash + 'x.tsx', 'C:/src/x.tsx', 'C:x.tsx',
    'src/%2e%2e/x.tsx', 'src' + String.fromCharCode(10) + '/x.tsx', 'src/x.tsx' + String.fromCharCode(10), 'src/x.tsx' + String.fromCharCode(0), 'src/x.tsx ', ' src/x.tsx', 'src/x y.tsx',
    'src/$x.tsx', 'src/x;foo.tsx', 'src/x.ts', 'src/.hidden.tsx', '.git/x.tsx',
    'src/CON.tsx', 'src/com1/x.tsx', 'LPT9.tsx', 'src/AUX/x.tsx', 'src/x..tsx', 'src/x.TSX',
  ]) {
    const path = target;
    const result = runCli(['plan', 'button', '--target', path]);
    assert.equal(result.exitCode, 1, JSON.stringify(path));
    assert.deepEqual(result.stdout, [], JSON.stringify(path));
    assert.match(text(result.stderr), path ? /unsafe target/i : /missing value/i, JSON.stringify(path));
  }
});

test('planner options fail closed: target required; no writes, installs or overwrite options', () => {
  for (const args of [
    ['plan'], ['plan', 'button'], ['plan', 'button', '--target'],
    ['plan', 'button', '--target', '--version'], ['plan', 'button', '--target', 'ok.tsx', 'stray'],
    ['plan', 'button', '--target', 'ok.tsx', '--target', 'again.tsx'],
    ['plan', 'button', '--target', 'ok.tsx', '--version'],
    ['plan', 'button', '--target', 'ok.tsx', '--version', 'default', '--version', 'default'],
    ['plan', 'button', '--target', 'ok.tsx', '--dry-run', '--dry-run'],
    ['plan', 'button', '--target', 'ok.tsx', '--dry-run', 'true'],
    ['plan', 'button', '--target', 'ok.tsx', '--overwrite'],
    ['plan', 'button', '--target', 'ok.tsx', '--install'],
    ['add', 'button', '--dry-run'], ['init'],
  ]) {
    const result = runCli(args);
    assert.equal(result.exitCode, 1, JSON.stringify(args));
    assert.deepEqual(result.stdout, []);
  }
});

test('actual CLI planning does not modify existing files, symlink destinations or create proposed files', () => {
  const fixture = mkdtempSync(path.join(tmpdir(), 'arise-plan-'));
  try {
    const root = path.join(fixture, 'project');
    const outside = path.join(fixture, 'outside');
    mkdirSync(path.join(root, 'components'), { recursive: true });
    mkdirSync(outside);
    const existing = path.join(root, 'components', 'button.tsx');
    const outsideFile = path.join(outside, 'button.tsx');
    writeFileSync(existing, 'keep existing\n');
    writeFileSync(outsideFile, 'keep outside\n');
    symlinkSync(outside, path.join(root, 'linked'), process.platform === 'win32' ? 'junction' : 'dir');
    const cli = fileURLToPath(new URL('../src/cli.ts', import.meta.url));
    for (const target of ['components/button.tsx', 'components/new.tsx', 'linked/button.tsx']) {
      const result = spawnSync(process.execPath, [cli, 'plan', 'button', '--target', target], { cwd: root, encoding: 'utf8' });
      assert.equal(result.status, 0, result.stderr);
      assert.match(result.stdout, /^writes=0$/m);
      assert.match(result.stdout, /symlinks and collisions not checked/i);
    }
    assert.deepEqual(readdirSync(path.join(root, 'components')), ['button.tsx']);
    assert.deepEqual(readdirSync(root).sort(), ['components', 'linked']);
    assert.deepEqual(readdirSync(outside), ['button.tsx']);
    assert.equal(readFileSync(existing, 'utf8'), 'keep existing\n');
    assert.equal(readFileSync(outsideFile, 'utf8'), 'keep outside\n');
  } finally {
    rmSync(fixture, { recursive: true, force: true });
  }
});

// The versioned gallery handlers for these entries are not the public SDK default exports.
test('default-only public entries refuse every alternate canonical source version', () => {
  const defaultOnly = ['chart', 'file-input', 'meter', 'native-select', 'resizable', 'segmented-control', 'toast', 'command', 'context-menu', 'hover-card', 'menubar', 'native-select', 'navigation-menu', 'number-input', 'slider', 'switch', 'textarea', 'toast', 'toggle', 'toggle-group', 'toolbar', 'tooltip'];
  const canonical = getCatalogEntryForPlanTest();
  for (const slug of defaultOnly) {
    const args = ['plan', slug, '--target', 'components/control.tsx'];
    const result = runCli([...args, '--version', 'default']);
    assert.equal(result.exitCode, 0, text(result.stderr));
    assert.ok(result.stdout.includes(`catalog-source=src/ui/components/default/${slug}.tsx`));
    assert.ok(result.stdout.includes('source-versions=default'));
    assert.ok(result.stdout.includes('verified-versions=none'));
    assert.ok(result.stdout.includes('writes=0'));
    for (const version of canonical) {
      if (version === 'default') continue;
      const refused = runCli([...args, '--version', version]);
      assert.equal(refused.exitCode, 1, `${slug}:${version}`);
      assert.deepEqual(refused.stdout, []);
      assert.match(text(refused.stderr), /not listed.*source versions/i);
    }
  }
});
function getCatalogEntryForPlanTest() { return CATALOG.find(item => item.slug === 'button')!.sourceVersions; }


test('Typography plan reports per-family named parts and refuses claiming incomplete versions', () => {
  const target = ['plan','typography','--target','components/typography.tsx'];
  const planned = runCli(target);
  assert.equal(planned.exitCode, 0, text(planned.stderr));
  assert.match(text(planned.stdout), /^source-kind=partial-family-handler$/m);
  assert.match(text(planned.stdout), /^source-versions=none$/m);
  assert.match(text(planned.stdout), /^named-parts=H1,H2,H3,H4,P,Blockquote,List,Code,Lead,Large,Small,Muted,Callout,CodeBlock$/m);
  assert.match(text(planned.stdout), /^source-parts\.border=H1,H2,H3,H4,P,Blockquote,List,Code,Lead,Large,Small,Muted$/m);
  assert.match(text(planned.stdout), /^source-parts\.angular-corner=none$/m);
  assert.match(text(planned.stdout), /^source-parts\.honey-comb=H1,H2,H3,H4,P,Blockquote$/m);
  assert.match(text(planned.stdout), /^writes=0$/m);
  const typography = CATALOG.find(entry => entry.slug === 'typography')!;
  for (const version of [...Object.keys(typography.sourceParts!.byVersion), 'custom']) {
    const refused = runCli([...target, '--version', version]);
    assert.equal(refused.exitCode, 1, version);
    assert.match(text(refused.stderr), /complete named-part source family/);
    assert.deepEqual(refused.stdout, []);
  }
  const result = cliApi.planSourceInspection({ slug: 'typography', targetPath: 'components/typography.tsx' });
  assert.equal(result.ok, true);
  if (result.ok) assert.equal(result.plan.sourceParts, typography.sourceParts);
});


test('Pagination source-only plan accepts all canonical named families and no invented ones', () => {
  const target = ['--target', 'components/pagination.tsx'];
  for (const version of getCatalogEntryForPlanTest()) {
    const result = runCli(['plan','pagination',...target,'--version',version]);
    assert.equal(result.exitCode,0,text(result.stderr));
    assert.match(text(result.stdout),/^source-kind=versioned-handler$/m);
    assert.match(text(result.stdout),/^catalog-source=src\/ui\/handlers\/pagination\.tsx$/m);
    assert.match(text(result.stdout),/^verified-versions=none$/m);
    assert.match(text(result.stdout),/^writes=0$/m);
  }
  const absent = runCli(['plan','pagination',...target]);
  assert.equal(absent.exitCode,0);
  assert.match(text(absent.stdout),/^requested-version=none$/m);
  assert.equal(runCli(['plan','pagination',...target,'--version','other']).exitCode,1);
});


test('QuestPanel is a nonversioned public composition, never a family template', () => {
  const target=['--target','components/quest.tsx'];
  const plan=runCli(['plan','system-quest-panel',...target]);
  assert.equal(plan.exitCode,0,text(plan.stderr));
  assert.match(text(plan.stdout),/^source-kind=composition$/m);
  assert.match(text(plan.stdout),/^source-versions=none$/m);
  assert.match(text(plan.stdout),/^verified-versions=none$/m);
  assert.match(text(plan.stdout),/^writes=0$/m);
  for (const version of getCatalogEntryForPlanTest()) {
    const result=runCli(['plan','system-quest-panel',...target,'--version',version]);
    assert.equal(result.exitCode,1);
    assert.match(text(result.stderr),/no family version dispatch/i);
  }
});


test('Inventory is a nonversioned source composition with no family template', () => {
  const target=['--target','components/inventory.tsx'];
  const plan=runCli(['plan','system-inventory',...target]);
  assert.equal(plan.exitCode,0,text(plan.stderr));
  assert.match(text(plan.stdout),/^source-kind=composition$/m);
  assert.match(text(plan.stdout),/^source-versions=none$/m);
  assert.match(text(plan.stdout),/^verified-versions=none$/m);
  assert.match(text(plan.stdout),/^writes=0$/m);
  for(const version of getCatalogEntryForPlanTest()) {
    const result=runCli(['plan','system-inventory',...target,'--version',version]);
    assert.equal(result.exitCode,1);
    assert.match(text(result.stderr),/no family version dispatch/i);
  }
});
