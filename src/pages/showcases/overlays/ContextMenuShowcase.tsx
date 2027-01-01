/**
 * ContextMenu Showcase
 */

import {
  ContextMenu, ContextMenuContent, ContextMenuItem, ContextMenuPortal,
  ContextMenuSub, ContextMenuSubContent, ContextMenuSubTrigger, ContextMenuTrigger,
} from '@/ui/handlers/context-menu';
import { ShowcaseTemplate } from '../_components';

const CONTEXT_MENU_TYPES = ['default'];

export function ContextMenuShowcase() {
  return (
    <ShowcaseTemplate
      componentName="ContextMenu"
      availableTypes={CONTEXT_MENU_TYPES}
      defaultType="default"
      columns={4}
      renderComponent={({ version, variant, effects }) => (
        <ContextMenu version={version} variant={variant} effects={effects ?? 'off'}>
          <ContextMenuTrigger tabIndex={0} data-context-menu-showcase-trigger className="flex min-h-20 w-full max-w-[200px] items-center justify-center rounded-md border border-dashed px-2 text-center text-sm focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2">
            Right-click or press Shift+F10
          </ContextMenuTrigger>
          <ContextMenuContent data-context-menu-showcase-menu>
            <ContextMenuItem>Copy</ContextMenuItem>
            <ContextMenuItem>Paste</ContextMenuItem>
            <ContextMenuItem>Delete</ContextMenuItem>
            <ContextMenuSub>
              <ContextMenuSubTrigger data-context-menu-showcase-subtrigger>More actions</ContextMenuSubTrigger>
              <ContextMenuPortal>
                <ContextMenuSubContent data-context-menu-showcase-submenu>
                  <ContextMenuItem data-context-menu-showcase-subitem>Duplicate</ContextMenuItem>
                  <ContextMenuItem>Move to archive</ContextMenuItem>
                </ContextMenuSubContent>
              </ContextMenuPortal>
            </ContextMenuSub>
          </ContextMenuContent>
        </ContextMenu>
      )}
    />
  );
}

export default ContextMenuShowcase;
