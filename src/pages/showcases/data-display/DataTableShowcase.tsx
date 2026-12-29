/**
 * DataTable Showcase
 */

import DataTable from '@/ui/handlers/data-table';
import { DATA_TABLE_SOURCE_VERSIONS, type DataTableDisplayColumn } from '@/ui/handlers/data-table-columns';
import { ShowcaseTemplate } from '../_components';

const DATA_TABLE_TYPES = ['default'];

// Map generic Variant to DataTableVariant
const DATA_TABLE_VARIANT_MAP: Record<string, 'primary' | 'neutral' | 'destructive' | 'success' | 'warning' | 'info'> = {
  'primary': 'primary',
  'secondary': 'neutral',
  'destructive': 'destructive',
  'outline': 'neutral',
  'ghost': 'neutral',
  'success': 'success',
  'warning': 'warning',
  'info': 'info',
  'default': 'neutral',
};

interface ExampleRow {
  name: string;
  email: string;
  role: string;
}

const columns: DataTableDisplayColumn<ExampleRow>[] = [
  { id: 'name', accessorKey: 'name', header: 'Name' },
  { id: 'email', accessorKey: 'email', header: 'Email' },
  { id: 'role', accessorKey: 'role', header: 'Role' },
];

const data: ExampleRow[] = [
  { name: 'John Doe', email: 'john@example.com', role: 'Admin' },
  { name: 'Jane Smith', email: 'jane@example.com', role: 'User' },
];

export function DataTableShowcase() {
  return (
    <ShowcaseTemplate
      componentName="DataTable"
      availableTypes={DATA_TABLE_TYPES}
      defaultType="default"
      typeNotice="Advanced table preview is not currently available."
      columns={3}
      versions={[...DATA_TABLE_SOURCE_VERSIONS]}
      renderComponent={({ version, variant, effects }) => (
        <DataTable
          version={version}
          variant={DATA_TABLE_VARIANT_MAP[variant] || 'neutral'}
          effects={effects}
          columns={columns}
          data={data}
        />
      )}
    />
  );
}

export default DataTableShowcase;
