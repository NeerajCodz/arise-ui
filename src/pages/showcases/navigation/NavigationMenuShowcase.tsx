/**
 * NavigationMenu Showcase
 */

import { NavigationMenu, NavigationMenuContent, NavigationMenuItem, NavigationMenuLink, NavigationMenuList, NavigationMenuTrigger } from '@/ui/handlers/navigation-menu';
import { ShowcaseTemplate } from '../_components';
import { DossierTreeLab } from './DossierTreeLab';

const NAV_MENU_TYPES = ['default'];
const holoNavigationRef = (node: HTMLButtonElement | null) => {
  if (node) node.dataset.holoNavigationRef = node.tagName;
};

export function NavigationMenuShowcase() {
  return (
    <>
      <ShowcaseTemplate
        componentName="NavigationMenu"
        availableTypes={NAV_MENU_TYPES}
        defaultType="default"
        typeNotice="Horizontal navigation is already the default preview."
        columns={3}
        renderComponent={({ version, variant, effects }) => (
          <NavigationMenu version={version} variant={variant} effects={effects}>
            <NavigationMenuList>
              <NavigationMenuItem>
                <NavigationMenuTrigger ref={version === 'holo-frame' ? holoNavigationRef : undefined}>Products</NavigationMenuTrigger>
                <NavigationMenuContent>
                  <NavigationMenuLink href="/products">All Products</NavigationMenuLink>
                  <NavigationMenuLink href="/featured">Featured</NavigationMenuLink>
                </NavigationMenuContent>
              </NavigationMenuItem>
              <NavigationMenuItem>
                <NavigationMenuLink href="/about">About</NavigationMenuLink>
              </NavigationMenuItem>
            </NavigationMenuList>
          </NavigationMenu>
        )}
      />
      <DossierTreeLab />
    </>
  );
}

export default NavigationMenuShowcase;
