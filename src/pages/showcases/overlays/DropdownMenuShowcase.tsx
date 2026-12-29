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
          <DropdownMenuTrigger asChild>
            <Button version={version} variant={variant} effects={effects ?? 'off'} uiType="outline" size="sm">
              Open Menu
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent>
            <DropdownMenuLabel>My Account</DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem>Profile</DropdownMenuItem>
            <DropdownMenuItem>Settings</DropdownMenuItem>
            <DropdownMenuItem>Logout</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      )}
    />
  );
}

export default DropdownMenuShowcase;
