'use client';

import React from 'react';
import { createHandler } from '../core/create-handler';
import { useVersion } from '../core/version-context';
import { normalizeLegacyDataTableColumns, resolveDataTableVersion, type DataTableColumns } from './data-table-columns';
import type { BaseUIProps } from '../types/common';
import type { TableProps } from '../types/components/data-display';

/** Backward-compatible source alias for the original key/render properties. */
export type LegacyDataTableProps<T = any> = TableProps<T>;

/** Native column schema varies by family; only legacy key/render arrays are adapted. */
export type DataTableProps<T = any> = Omit<TableProps<T>, 'version' | 'columns'> & BaseUIProps & {
  columns?: DataTableColumns<T>;
};

const emptyRows: never[] = [];

const DataTableHandler = createHandler<DataTableProps>({
  componentName: 'data-table',
  exportName: 'DataTable'
});

const DataTable = React.forwardRef<HTMLDivElement, DataTableProps>(({ version, variant, effects, columns, data, ...props }, ref) => {
  const { version: inheritedVersion } = useVersion();
  const selectedVersion = resolveDataTableVersion(version, inheritedVersion);
  const resolvedColumns = React.useMemo(() => normalizeLegacyDataTableColumns(columns, selectedVersion), [columns, selectedVersion]);
  return (
    <DataTableHandler
      ref={ref}
      version={selectedVersion}
      columns={resolvedColumns}
      data={data ?? emptyRows}
      variant={variant}
      effects={effects}
      {...props}
    />
  );
});

DataTable.displayName = 'DataTable';

export default DataTable;
