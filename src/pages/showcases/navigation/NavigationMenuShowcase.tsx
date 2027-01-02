/**
 * NavigationMenu Showcase
 */

import { useState, type ComponentProps } from 'react';
import { NavigationMenu, NavigationMenuContent, NavigationMenuItem, NavigationMenuLink, NavigationMenuList, NavigationMenuTrigger } from '@/ui/handlers/navigation-menu';
import { ShowcaseTemplate } from '../_components';
import { DossierTreeLab } from './DossierTreeLab';

const NAV_MENU_TYPES = ['default'];
const holoNavigationRef = (node: HTMLButtonElement | null) => {
  if (node) node.dataset.holoNavigationRef = node.tagName;
};

function HoloNavigationPreview({ variant, effects }: Pick<ComponentProps<typeof NavigationMenu>, 'variant' | 'effects'>) {
  const [explicit, setExplicit] = useState(false);
  return (
    <div className="w-full min-w-0 flex flex-col items-center gap-2">
      <button type="button" data-holo-navigation-type-toggle="" aria-pressed={explicit}
        className="arise-docs-showcase-field px-2 py-1 text-xs" onClick={() => setExplicit(value => !value)}>
        Native type: {explicit ? 'button' : 'implicit'}
      </button>
      <NavigationMenu version="holo-frame" variant={variant} effects={effects}>
        <NavigationMenuList>
          <NavigationMenuItem>
            <NavigationMenuTrigger ref={holoNavigationRef} type={explicit ? 'button' : undefined}>Products</NavigationMenuTrigger>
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
    </div>
  );
}

export function NavigationMenuShowcase() {
  return (
    <>
      <ShowcaseTemplate
        componentName="NavigationMenu"
        availableTypes={NAV_MENU_TYPES}
        defaultType="default"
        typeNotice="Horizontal navigation is already the default preview."
        columns={3}
        renderComponent={({ version, variant, effects }) => version === 'holo-frame' ? (
          <HoloNavigationPreview variant={variant} effects={effects} />
        ) : (
          <NavigationMenu version={version} variant={variant} effects={effects}>
            <NavigationMenuList>
              <NavigationMenuItem>
                <NavigationMenuTrigger>Products</NavigationMenuTrigger>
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
