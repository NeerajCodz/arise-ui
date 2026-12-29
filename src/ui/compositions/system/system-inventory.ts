/** Caller-supplied inventory entries. Absence of a quantity is not an inferred number. */
export interface SystemInventoryItem {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly quantity?: number;
}

export function selectSystemInventoryItem(
  label: string, items: readonly SystemInventoryItem[], selectedId: string | null,
): SystemInventoryItem | undefined {
  if (typeof label !== 'string' || !label.trim()) throw new RangeError('Inventory label must be nonblank');
  if (!Array.isArray(items)) throw new RangeError('Inventory items require an array');
  const ids = new Set<string>();
  let selected: SystemInventoryItem | undefined;
  for (let index = 0; index < items.length; index++) {
    if (!Object.hasOwn(items, index)) throw new RangeError('Inventory items must be a dense array');
    const item = items[index];
    if (!item || typeof item.id !== 'string' || !item.id.trim() || ids.has(item.id)) throw new RangeError('Inventory IDs must be nonblank and unique');
    if (typeof item.name !== 'string' || !item.name.trim() || typeof item.description !== 'string' || !item.description.trim()) {
      throw new RangeError('Inventory item name and description must be nonblank');
    }
    if (item.quantity !== undefined && (!Number.isSafeInteger(item.quantity) || item.quantity < 0)) throw new RangeError('Inventory quantity must be a nonnegative safe integer');
    ids.add(item.id);
    if (item.id === selectedId) selected = item;
  }
  if (selectedId !== null && (typeof selectedId !== 'string' || !selected)) throw new RangeError('Unknown selected inventory item');
  return selected;
}

export function systemInventoryItemText(item: SystemInventoryItem): string {
  return item.quantity === undefined ? item.name : String(item.quantity) + ' ' + item.name;
}
