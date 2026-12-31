/**
 * DropdownMenu Showcase
 */

import { Button } from '@/ui/handlers/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@/ui/handlers/dropdown-menu';
import { ShowcaseTemplate } from '../_components';

const DROPDOWN_TYPES = ['default'];

export function DropdownMenuShowcase() {
  return (
    <ShowcaseTemplate
      componentName="DropdownMenu"
      availableTypes={DROPDOWN_TYPES}
      defaultType="default"
      typeNotice="Context menu has its own showcase; this previews the dropdown."
      columns={5}
      renderComponent={({ version, variant, effects }) => (
        <DropdownMenu version={version} variant={variant} effects={effects ?? 'off'}>
          <DropdownMenuTrigger asChild id={version === "honey-comb" ? "gallery-honey-action-trigger" : undefined}>
            <Button version={version} variant={variant} effects={effects ?? 'off'} uiType="outline" size="sm">
              Open Menu
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent {...(version === 'honey-comb' ? {
            collisionPadding: 12,
            style: { width: 'min(264px, calc(100vw - 88px))' },
          } : {})}>
            <DropdownMenuLabel>My Account</DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem id={version === "honey-comb" ? "gallery-honey-action-first" : undefined}>Profile</DropdownMenuItem>
            <DropdownMenuItem id={version === "honey-comb" ? "gallery-honey-action-next" : undefined}>Settings</DropdownMenuItem>
            <DropdownMenuItem {...(version === 'honey-comb' ? {
              id: 'gallery-honey-action-caller-before',
              className: "before:content-['+'] before:absolute before:right-2 before:top-1 before:bg-red-500",
            } : {})}>Logout</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      )}
    />
  );
}

export default DropdownMenuShowcase;
