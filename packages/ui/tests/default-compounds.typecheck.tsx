// Compile-only public consumer for the default named component surfaces.
import { createRef, type ComponentProps } from 'react';
import {
  Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList,
  CommandSeparator, CommandShortcut, ContextMenu, ContextMenuCheckboxItem,
  ContextMenuContent, ContextMenuGroup, ContextMenuItem, ContextMenuLabel,
  ContextMenuPortal, ContextMenuRadioGroup, ContextMenuRadioItem, ContextMenuSeparator,
  ContextMenuShortcut, ContextMenuSub, ContextMenuSubContent, ContextMenuSubTrigger,
  ContextMenuTrigger,
} from '@arise-ui/ui';

type IsAny<T> = 0 extends (1 & T) ? true : false;
type Assert<T extends true> = T;
type Same<A, B> = [A] extends [B] ? [B] extends [A] ? true : false : false;

export type InputIsTyped = Assert<IsAny<typeof CommandInput> extends false ? true : false>;
export type ItemIsTyped = Assert<IsAny<typeof ContextMenuItem> extends false ? true : false>;
export type ItemValue = Assert<Same<NonNullable<ComponentProps<typeof CommandItem>['value']>, string>>;
export type RadioValue = Assert<Same<ComponentProps<typeof ContextMenuRadioItem>['value'], string>>;

const useString = (value: string) => value.toUpperCase();
const useSelectEvent = (event: Event) => event.preventDefault();
export const command = <Command label="Commands">
  <CommandInput ref={createRef<HTMLInputElement>()} onValueChange={useString} />
  <CommandList>
    <CommandEmpty>No commands</CommandEmpty>
    <CommandGroup heading="Actions">
      <CommandItem value="scan" onSelect={useString}>Scan <CommandShortcut>S</CommandShortcut></CommandItem>
      <CommandItem disabled value="locked">Locked</CommandItem>
    </CommandGroup>
    <CommandSeparator />
  </CommandList>
</Command>;

export const contextMenu = <ContextMenu>
  <ContextMenuTrigger asChild><button type="button">Actions</button></ContextMenuTrigger>
  <ContextMenuContent>
    <ContextMenuLabel>Controls</ContextMenuLabel>
    <ContextMenuGroup>
      <ContextMenuItem onSelect={useSelectEvent}>Scan <ContextMenuShortcut>S</ContextMenuShortcut></ContextMenuItem>
      <ContextMenuCheckboxItem checked="indeterminate">Track</ContextMenuCheckboxItem>
      <ContextMenuRadioGroup value="one" onValueChange={useString}>
        <ContextMenuRadioItem value="one">One</ContextMenuRadioItem>
      </ContextMenuRadioGroup>
    </ContextMenuGroup>
    <ContextMenuSeparator />
    <ContextMenuSub>
      <ContextMenuSubTrigger>More</ContextMenuSubTrigger>
      <ContextMenuPortal><ContextMenuSubContent><ContextMenuItem>Open</ContextMenuItem></ContextMenuSubContent></ContextMenuPortal>
    </ContextMenuSub>
  </ContextMenuContent>
</ContextMenu>;

// @ts-expect-error cmdk values are strings.
export const badCommand = <CommandItem value={2} />;
// @ts-expect-error native CommandInput ref is an input not a div.
export const badInput = <CommandInput ref={createRef<HTMLDivElement>()} />;
// @ts-expect-error checked accepts boolean or "indeterminate", not other strings.
export const badCheckbox = <ContextMenuCheckboxItem checked="yes" />;
// @ts-expect-error Radix radio item requires a string value.
export const badRadio = <ContextMenuRadioItem value={2} />;
