import { VERSIONS, type Version } from '../../../packages/core/src/index.ts';
import type { CellContext, ColumnDef } from '@tanstack/react-table';
import type { DataTableColumn } from '../components/_base/data-table';
import type { TableColumn } from '../types/components/data-display';

/** Named source inventory only; it does not promise equal features or runtime behavior. */
export const DATA_TABLE_SOURCE_VERSIONS = VERSIONS;

export type DataTableSimpleColumn<T = unknown> = DataTableColumn<T>;
export type DataTableTanStackColumn<T = unknown, TValue = unknown> = ColumnDef<T, TValue>;

/** Common display-only shape accepted by both existing native column contracts. */
export interface DataTableDisplayColumn<T> {
  id: string;
  accessorKey: keyof T & string;
  header: string;
}

/** Each array uses one native family contract or the older key/render contract. */
export type DataTableColumns<T> =
  | TableColumn<T>[]
  | DataTableSimpleColumn<T>[]
  | DataTableTanStackColumn<T, any>[];

export type DataTableColumnSchema = 'simple' | 'tanstack';
const simpleFamilies = new Set<string>(['default', 'border', 'circuit-board']);
const legacyVersions = new Set<string>([
  'data-grid', 'holo-display', 'circuit-matrix', 'tactical-readout', 'terminal-log',
  'quantum-table', 'energy-panel', 'matrix-feed', 'neon-grid',
]);
const emptyColumns: never[] = [];

/** Exact canonical source names only; fallback aliases are not source families. */
export function getDataTableColumnSchema(version: string): DataTableColumnSchema | undefined {
  if (!(DATA_TABLE_SOURCE_VERSIONS as readonly string[]).includes(version)) return undefined;
  return simpleFamilies.has(version) ? 'simple' : 'tanstack';
}

/** The nine old aliases have no source directory; use the default family's native contract. */
export function resolveDataTableVersion(version: Version | undefined, inheritedVersion: Version | undefined): Version {
  const selected = version ?? (inheritedVersion || 'default');
  return legacyVersions.has(selected) ? 'default' : selected;
}

const legacyFields = new Set(['key', 'header', 'render', 'width', 'align']);

/** Snapshot only plain own data properties; never invoke getters or discard extras. */
function legacyColumnSnapshot<T>(column: unknown): TableColumn<T> | undefined {
  if (!column || typeof column !== 'object') return undefined;
  try {
    const prototype = Object.getPrototypeOf(column);
    if (prototype !== Object.prototype && prototype !== null) return undefined;
    for (const field in column) if (!Object.hasOwn(column, field)) return undefined;
    const values: Record<string, unknown> = Object.create(null);
    for (const field of Reflect.ownKeys(column)) {
      if (typeof field !== 'string' || !legacyFields.has(field)) return undefined;
      const descriptor = Object.getOwnPropertyDescriptor(column, field);
      if (!descriptor?.enumerable || !Object.hasOwn(descriptor, 'value')) return undefined;
      values[field] = descriptor.value;
    }
    const { key, header, render, width, align } = values;
    if (typeof key !== 'string' || !key.trim() || typeof header !== 'string'
        || (render !== undefined && typeof render !== 'function')
        || (width !== undefined && typeof width !== 'string')
        || (align !== undefined && align !== 'left' && align !== 'center' && align !== 'right')) return undefined;
    return {
      key, header, render: render as TableColumn<T>['render'], width: width as string | undefined,
      align: align as TableColumn<T>['align'],
    };
  } catch {
    // Uninspectable/proxied descriptors must stay untouched, never partially converted.
    return undefined;
  }
}

function legacyArraySnapshot<T>(columns: DataTableColumns<T>): TableColumn<T>[] | undefined {
  try {
    if (!Array.isArray(columns) || Object.getPrototypeOf(columns) !== Array.prototype) return undefined;
    for (const field in columns) if (!Object.hasOwn(columns, field)) return undefined;
    const length = Object.getOwnPropertyDescriptor(columns, 'length')?.value;
    const ownKeys = Reflect.ownKeys(columns);
    if (!Number.isSafeInteger(length) || length < 0 || ownKeys.length !== length + 1) return undefined;
    const result: TableColumn<T>[] = [];
    const keys = new Set<string>();
    for (let index = 0; index < length; index++) {
      const entry = Object.getOwnPropertyDescriptor(columns, String(index));
      if (!entry?.enumerable || !Object.hasOwn(entry, 'value')) return undefined;
      const snapshot = legacyColumnSnapshot<T>(entry.value);
      if (!snapshot || keys.has(snapshot.key)) return undefined;
      keys.add(snapshot.key);
      result.push(snapshot);
    }
    return result;
  } catch {
    return undefined;
  }
}

function literalValue<T>(row: T, key: string): unknown {
  return row == null ? undefined : (row as unknown as Record<string, unknown>)[key];
}

/**
 * Adapt only an entirely unambiguous legacy key/render array. Native and mixed
 * arrays are passed through by identity; simple and TanStack cell callbacks are
 * different contracts and must never be silently reinterpreted.
 */
export function normalizeLegacyDataTableColumns<T>(columns: DataTableColumns<T> | undefined, version: Version): DataTableColumns<T> {
  if (!columns) return emptyColumns;
  const schema = getDataTableColumnSchema(version);
  if (!schema) return columns;
  const entries = legacyArraySnapshot<T>(columns);
  if (!entries?.length) return columns;

  if (schema === 'simple') {
    return entries.map(({ key, header, render, align, width }): DataTableSimpleColumn<T> => ({
      id: key, header, accessorKey: key as keyof T, align, width,
      ...(render ? { cell: ({ row, value }: { row: T; value: unknown }) => render(value, row) } : {}),
    }));
  }

  return entries.map(({ key, header, render }): DataTableTanStackColumn<T> => ({
    id: key, header,
    // Legacy key means a literal property, including keys containing a dot.
    accessorFn: (row: T) => literalValue(row, key),
    ...(render ? { cell: (context: CellContext<T, unknown>) => render(context.getValue(), context.row.original) } : {}),
  }));
}
