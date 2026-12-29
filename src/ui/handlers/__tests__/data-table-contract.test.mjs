import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { VERSIONS } from '../../../../packages/core/src/versions.ts';

const contract = await import('../data-table-columns.ts').catch(error => {
  if (error.code === 'ERR_MODULE_NOT_FOUND' && error.url?.endsWith('/data-table-columns.ts')) return undefined;
  throw error;
});
const source = relative => readFileSync(new URL(relative, import.meta.url), 'utf8');

test('all 21 named DataTable source families have accurately classified column inputs', () => {
  assert.ok(contract);
  assert.deepEqual(contract.DATA_TABLE_SOURCE_VERSIONS, VERSIONS);
  assert.ok(Object.isFrozen(contract.DATA_TABLE_SOURCE_VERSIONS));
  const simple = ['border', 'circuit-board', 'default'];
  for (const version of VERSIONS) {
    const code = source(`../../components/${version}/data-table.tsx`);
    assert.match(code, /export function DataTable(?:<|\()/);
    const actual = /columns\s*:\s*ColumnDef<|useReactTable\s*\(/.test(code) ? 'tanstack' : 'simple';
    assert.equal(actual, simple.includes(version) ? 'simple' : 'tanstack', version);
    assert.equal(contract.getDataTableColumnSchema(version), actual, version);
    if (actual === 'simple') {
      assert.match(code, /col\.id/);
      assert.match(code, /col\.accessorKey/);
      assert.match(code, /col\.cell/);
    }
  }
  assert.equal(contract.getDataTableColumnSchema('missing-custom-version'), undefined);
});

test('canonical versions pass through and only old nonexistent table aliases fall back to default', () => {
  assert.ok(contract);
  for (const version of VERSIONS) {
    assert.equal(contract.resolveDataTableVersion(version, 'default'), version);
    assert.equal(contract.resolveDataTableVersion(undefined, version), version);
  }
  for (const alias of ['data-grid', 'holo-display', 'circuit-matrix', 'tactical-readout', 'terminal-log', 'quantum-table', 'energy-panel', 'matrix-feed', 'neon-grid']) {
    assert.ok(!VERSIONS.includes(alias));
    assert.equal(contract.resolveDataTableVersion(alias, 'neon'), 'default');
    assert.equal(contract.resolveDataTableVersion(undefined, alias), 'default');
  }
  assert.equal(contract.resolveDataTableVersion(undefined, ''), 'default');
  assert.equal(contract.resolveDataTableVersion('missing-custom-version', 'default'), 'missing-custom-version');
});

test('unambiguous legacy columns adapt literal keys and render(value,row) to both actual family schemas', () => {
  assert.ok(contract);
  const { normalizeLegacyDataTableColumns } = contract;
  const row = { id: 'r1', 'display.name': 'Ada', score: 4 };
  const legacy = [
    { key: 'display.name', header: 'Name', align: 'right', render: (value, selected) => `[${selected.id}:${value}]` },
    { key: 'score', header: 'Score' },
  ];
  const simple = normalizeLegacyDataTableColumns(legacy, 'default');
  assert.equal(simple[0].id, 'display.name');
  assert.equal(simple[0].accessorKey, 'display.name');
  assert.equal(simple[0].align, 'right');
  assert.equal(simple[0].cell({ row, value: 'Ada' }), '[r1:Ada]');
  assert.equal(simple[1].accessorKey, 'score');
  assert.equal(simple[1].cell, undefined);

  const table = normalizeLegacyDataTableColumns(legacy, 'angular-corner');
  assert.equal(table[0].id, 'display.name');
  assert.equal(table[0].accessorFn(row), 'Ada');
  assert.equal(table[0].cell({ row: { original: row }, getValue: () => 'Ada' }), '[r1:Ada]');
  assert.equal(table[1].accessorFn(row), 4);
  assert.equal(table[1].cell, undefined);
  assert.equal(legacy[0].id, undefined);
  assert.equal(legacy[0].cell, undefined);
});

test('native or mixed column arrays preserve their exact object, callback and context identity', () => {
  assert.ok(contract);
  const { normalizeLegacyDataTableColumns } = contract;
  const simple = [{ id: 'name', accessorKey: 'name', header: 'Name', cell: ({ row }) => row.name }];
  const native = [{ id: 'name', accessorFn: row => row.name, header: ctx => ctx.column.id, cell: ctx => ctx.row.original.name }];
  const mixed = [{ key: 'name', header: 'Legacy' }, ...native];
  const ambiguous = [{ key: 'legacy', id: 'new', accessorKey: 'name', header: 'Native' }];

  assert.equal(normalizeLegacyDataTableColumns(simple, 'default'), simple);
  assert.equal(normalizeLegacyDataTableColumns(native, 'angular-corner'), native);
  assert.equal(normalizeLegacyDataTableColumns(mixed, 'angular-corner'), mixed);
  assert.equal(normalizeLegacyDataTableColumns(ambiguous, 'default'), ambiguous);
  const legacy = [{ key: 'name', header: 'Name' }];
  assert.equal(normalizeLegacyDataTableColumns(legacy, 'missing-custom-version'), legacy);
  assert.equal(normalizeLegacyDataTableColumns(undefined, 'default'), normalizeLegacyDataTableColumns(undefined, 'angular-corner'));
});

test('showcase uses the common display column subset and explicit canonical source list', () => {
  const gallery = source('../../../pages/showcases/data-display/DataTableShowcase.tsx');
  assert.match(gallery, /columns: DataTableDisplayColumn<\w+>\[\]/);
  assert.match(gallery, /id: 'name', accessorKey: 'name'/);
  assert.match(gallery, /versions=\{\[\.\.\.DATA_TABLE_SOURCE_VERSIONS\]\}/);
  assert.match(gallery, /version=\{version\}/);
  assert.doesNotMatch(gallery, /DATA_TABLE_VERSION_MAP|columns: any\[\]/);
  const handler = source('../data-table.tsx');
  assert.match(handler, /resolveDataTableVersion\(version, inheritedVersion\)/);
  assert.match(handler, /normalizeLegacyDataTableColumns\(columns, selectedVersion\)/);
  assert.match(handler, /columns=\{resolvedColumns\}/);
});

test('legacy adapter never drops footer, metadata, sorting or filtering options from native-like definitions', () => {
  assert.ok(contract);
  const { normalizeLegacyDataTableColumns } = contract;
  const footer = () => 'Total';
  const sortingFn = (a, b) => a === b ? 0 : 1;
  const filterFn = row => Boolean(row);
  const meta = { align: 'left' };
  for (const extra of [{ footer }, { meta }, { sortingFn }, { filterFn }, { enableSorting: true }]) {
    const columns = [{ key: 'name', header: 'Name', ...extra }];
    for (const version of ['default', 'angular-corner']) {
      assert.equal(normalizeLegacyDataTableColumns(columns, version), columns);
      for (const [key, value] of Object.entries(extra)) assert.equal(columns[0][key], value);
    }
  }
});

test('legacy adapter rejects inherited, symbol, accessor and invalid or duplicate legacy keys without invoking callbacks', () => {
  assert.ok(contract);
  const { normalizeLegacyDataTableColumns } = contract;
  let reads = 0;
  const getter = { key: 'name', header: 'Name' };
  Object.defineProperty(getter, 'render', { enumerable: true, get() { reads++; return () => 'getter'; } });
  const inherited = Object.assign(Object.create({ footer: () => 'Total' }), { key: 'name', header: 'Name' });
  const symbol = { key: 'name', header: 'Name', [Symbol('unrecognized')]: true };
  const hidden = { key: 'name', header: 'Name' };
  Object.defineProperty(hidden, 'width', { enumerable: false, value: '4rem' });
  const sparse = [];
  sparse.length = 1;
  for (const columns of [
    [getter], [inherited], [symbol], [hidden], sparse,
    [{ key: '', header: 'Name' }], [{ key: '  ', header: 'Name' }],
    [{ key: 42, header: 'Name' }], [{ key: 'name', header: 42 }],
    [{ key: 'name', header: 'Name', render: 'not a callback' }],
    [{ key: 'name', header: 'Name', width: 4 }],
    [{ key: 'name', header: 'Name', align: 'diagonal' }],
    [{ key: 'name', header: 'First' }, { key: 'name', header: 'Duplicate' }],
    [{ key: 'valid', header: 'Valid' }, { key: 'invalid', header: 'Invalid', meta: {} }],
  ]) for (const version of ['default', 'angular-corner']) {
    assert.equal(normalizeLegacyDataTableColumns(columns, version), columns);
  }
  assert.equal(reads, 0, 'getter must not be evaluated even while checking compatibility');
});

test('strict legitimate descriptors retain legacy width and alignment only for simple columns', () => {
  assert.ok(contract);
  const { normalizeLegacyDataTableColumns } = contract;
  const legacy = [Object.freeze({ key: 'name', header: '', width: '8rem', align: 'center', render: (value, row) => row.name + value })];
  const simple = normalizeLegacyDataTableColumns(legacy, 'default');
  assert.equal(simple[0].width, '8rem');
  assert.equal(simple[0].align, 'center');
  const native = normalizeLegacyDataTableColumns(legacy, 'angular-corner');
  assert.equal(native[0].width, undefined);
  assert.equal(native[0].align, undefined);
  assert.equal(native[0].id, 'name');
});

test('array-level metadata or accessor entries prevent conversion without invoking the accessor', () => {
  const { normalizeLegacyDataTableColumns } = contract;
  const tagged = [{ key: 'name', header: 'Name' }];
  tagged[Symbol('native-metadata')] = { source: 'caller' };
  const extended = [{ key: 'name', header: 'Name' }];
  extended.extra = true;
  let reads = 0;
  const accessor = [];
  Object.defineProperty(accessor, '0', { enumerable: true, configurable: true, get() { reads++; return { key: 'name', header: 'Name' }; } });
  for (const columns of [tagged, extended, accessor]) {
    assert.equal(normalizeLegacyDataTableColumns(columns, 'default'), columns);
  }
  assert.equal(reads, 0);
});
