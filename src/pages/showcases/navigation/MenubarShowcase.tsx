/**
 * Menubar Showcase
 */

import { useState } from 'react';
import { Menubar, MenubarCheckboxItem, MenubarContent, MenubarItem, MenubarMenu, MenubarRadioGroup, MenubarRadioItem, MenubarTrigger } from '@/ui/handlers/menubar';
import { ShowcaseTemplate } from '../_components';

const MENUBAR_TYPES = ['default'];

// Real native choice items on the existing Border tile. Keep the menu open
// while a choice commits so keyboard/pointer state and markers are observable.
function keepBorderMenuOpen(event: Event) { event.preventDefault(); }
function markBorderChoiceRef(node: HTMLElement | null) {
  if (node) node.dataset.borderChoiceRef = node.tagName;
}
function BorderMenuChoices() {
  const [unchecked, setUnchecked] = useState(false);
  const [checked, setChecked] = useState(true);
  const [mixed, setMixed] = useState<boolean | 'indeterminate'>('indeterminate');
  const [radio, setRadio] = useState('a');
  return <>
    <MenubarCheckboxItem data-border-choice="unchecked" ref={markBorderChoiceRef} checked={unchecked} onCheckedChange={setUnchecked} onSelect={keepBorderMenuOpen}>Show guides</MenubarCheckboxItem>
    <MenubarCheckboxItem data-border-choice="checked" ref={markBorderChoiceRef} checked={checked} onCheckedChange={setChecked} onSelect={keepBorderMenuOpen}>Show grid</MenubarCheckboxItem>
    <MenubarCheckboxItem data-border-choice="mixed" ref={markBorderChoiceRef} checked={mixed} onCheckedChange={setMixed} onSelect={keepBorderMenuOpen}>Mixed layers</MenubarCheckboxItem>
    <MenubarCheckboxItem data-border-choice="locked" ref={markBorderChoiceRef} checked disabled onSelect={keepBorderMenuOpen}>Locked</MenubarCheckboxItem>
    <MenubarRadioGroup value={radio} onValueChange={setRadio}>
      <MenubarRadioItem data-border-choice="radio-a" ref={markBorderChoiceRef} value="a" onSelect={keepBorderMenuOpen}>View A</MenubarRadioItem>
      <MenubarRadioItem data-border-choice="radio-b" ref={markBorderChoiceRef} value="b" onSelect={keepBorderMenuOpen}>View B</MenubarRadioItem>
    </MenubarRadioGroup>
  </>;
}

export function MenubarShowcase() {
  return (
    <ShowcaseTemplate
      componentName="Menubar"
      availableTypes={MENUBAR_TYPES}
      defaultType="default"
      columns={3}
      renderComponent={({ version, variant, effects }) => (
        <Menubar version={version} variant={variant} effects={effects}>
          <MenubarMenu>
            <MenubarTrigger>File</MenubarTrigger>
            <MenubarContent>
              <MenubarItem>New</MenubarItem>
              <MenubarItem>Open</MenubarItem>
              <MenubarItem>Save</MenubarItem>
              {version === 'border' && <BorderMenuChoices />}
            </MenubarContent>
          </MenubarMenu>
          <MenubarMenu>
            <MenubarTrigger>Edit</MenubarTrigger>
            <MenubarContent>
              <MenubarItem>Cut</MenubarItem>
              <MenubarItem>Copy</MenubarItem>
              <MenubarItem>Paste</MenubarItem>
            </MenubarContent>
          </MenubarMenu>
        </Menubar>
      )}
    />
  );
}

export default MenubarShowcase;
