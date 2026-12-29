import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const root = new URL('../../../', import.meta.url);
const read = (file) => readFileSync(new URL(file, root), 'utf8');
const source = read('src/ui/index.ts');

const families = {
  command: [
    'Command', 'CommandEmpty', 'CommandGroup', 'CommandInput', 'CommandItem',
    'CommandList', 'CommandSeparator', 'CommandShortcut',
  ],
  'context-menu': [
    'ContextMenu', 'ContextMenuCheckboxItem', 'ContextMenuContent', 'ContextMenuGroup',
    'ContextMenuItem', 'ContextMenuLabel', 'ContextMenuPortal', 'ContextMenuRadioGroup',
    'ContextMenuRadioItem', 'ContextMenuSeparator', 'ContextMenuShortcut', 'ContextMenuSub',
    'ContextMenuSubContent', 'ContextMenuSubTrigger', 'ContextMenuTrigger',
  ],
};

for (const [family, names] of Object.entries(families)) {
  test(`default ${family} exposes exact named components without switching its root`, () => {
    const entry = [...source.matchAll(/export\s*\{([^}]+)\}\s*from\s*['"]\.\/components\/default\/([^'"]+)['"]/g)]
      .filter((match) => match[2] === family)
      .flatMap((match) => match[1].split(',').map((part) => part.trim()).filter(Boolean));
    assert.deepEqual(entry.sort(), [...names].sort());
    const module = read(`src/ui/components/default/${family}.tsx`);
    const declared = [...module.matchAll(/export\s*\{([^}]+)\}/g)]
      .flatMap((match) => match[1].split(',').map((part) => part.trim()).filter(Boolean));
    for (const name of names) assert.ok(declared.includes(name), `${name} is a named default export`);
  });
}
