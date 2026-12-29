// Compile-only consumer of the public source entrypoint.
import type { ComponentProps } from 'react';
import {
  DataTable, DATA_TABLE_SOURCE_VERSIONS, getDataTableColumnSchema,
  type DataTableProps, type LegacyDataTableProps,
  type DataTableDisplayColumn, type DataTableSimpleColumn, type DataTableTanStackColumn,
  type Version,
} from '@arise-ui/ui';

interface Row { id: string; name: string; score: number }
const rows: Row[] = [{ id: 'r1', name: 'Ada', score: 5 }];
const display: DataTableDisplayColumn<Row>[] = [
  { id: 'name', accessorKey: 'name', header: 'Name' },
  { id: 'score', accessorKey: 'score', header: 'Score' },
];
export const sourceFamilies = DATA_TABLE_SOURCE_VERSIONS.map(version => getDataTableColumnSchema(version));
export function family(version: Version): DataTableProps<Row> {
  return { version, columns: display, data: rows };
}
export const publicProps: ComponentProps<typeof DataTable> = family('raised');

const simple: DataTableSimpleColumn<Row>[] = [
  { id: 'score', accessorKey: 'score', header: 'Score', cell: ({ row, value }) => row.name + ':' + String(value) },
];
export const simpleProps: DataTableProps<Row> = { version: 'default', columns: simple, data: rows };

const tanstack: DataTableTanStackColumn<Row, string>[] = [
  { id: 'name', accessorKey: 'name', header: 'Name', cell: ctx => ctx.row.original.name },
];
export const tanstackProps: DataTableProps<Row> = { version: 'angular-corner', columns: tanstack, data: rows };

const legacy: LegacyDataTableProps<Row> = {
  version: 'data-grid', data: rows,
  columns: [{ key: 'name', header: 'Name', render: (value, row) => row.id + ':' + String(value) }],
};
export const acceptedLegacy: DataTableProps<Row> = legacy;

// @ts-expect-error A display column accessor must be a row key.
const invalidAccessor: DataTableDisplayColumn<Row> = { id: 'missing', header: 'Missing', accessorKey: 'unknown-key' };
// @ts-expect-error A version must be a string.
export const invalidVersion: ComponentProps<typeof DataTable> = { version: 42 };
export const rejectedDefinition = invalidAccessor;
