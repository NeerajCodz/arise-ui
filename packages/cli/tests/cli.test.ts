import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import { CATALOG } from '../../registry/src/index.ts';
import { inspectCatalog, runCli } from '../src/index.ts';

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

test('list reports twenty-six entries and separates source from verified versions', () => {
  const result = runCli(['list']);
  assert.equal(result.exitCode, 0);
  const entries = rows(result.stdout);
  assert.deepEqual(entries.map((line) => line.split('\t')[0]), ['accordion', 'alert', 'alert-dialog', 'avatar', 'badge', 'breadcrumb', 'button', 'button-group', 'calendar', 'card', 'checkbox', 'collapsible', 'dialog', 'input', 'label', 'progress', 'radio-group', 'select', 'separator', 'skeleton', 'spinner', 'system-notification', 'system-panel', 'table', 'tabs', 'tooltip']);
  for (const line of entries) {
    const slug = line.split('\t')[0];
    const kind = slug.startsWith('system-') ? 'composition' : slug === 'tooltip' ? 'default-only' : 'versioned-handler';
    const count = kind === 'composition' ? 0 : kind === 'default-only' ? 1 : slug === 'alert-dialog' ? 20 : 21;
    assert.ok(line.endsWith(`\tsource-kind=${kind}\tweb=source-present\tnative=unimplemented\tsource-versions=${count}\tverified-versions=0`));
  }
  assert.match(text(result.stdout), /26 components/);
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
  assert.match(text(result.stdout), /26 components/);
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
  assert.match(good.stdout, /7 components/);
  assert.match(good.stdout, /^avatar\t/m);
  assert.match(good.stdout, /^badge\t/m);
  assert.match(good.stdout, /^progress\t/m);
  assert.match(good.stdout, /^skeleton\t/m);
  assert.match(good.stdout, /^spinner\t/m);
  assert.match(good.stdout, /^calendar\t/m);
  assert.match(good.stdout, /^table\t/m);
  assert.equal(good.stderr, '');
  const bad = spawnSync(process.execPath, [cli, 'add', 'button'], { encoding: 'utf8' });
  assert.equal(bad.status, 1);
  assert.equal(bad.stdout, '');
  assert.match(bad.stderr, /unknown or unsupported command/i);
});
