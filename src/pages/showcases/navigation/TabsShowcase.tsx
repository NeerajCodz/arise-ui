/**
 * Tabs Showcase
 */

import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/ui/handlers/tabs';
import { ShowcaseTemplate } from '../_components';
import { RelayChannelsLab } from './RelayChannelsLab';

const TABS_TYPES = ['default'];

function markTacticalTabsRef(node: HTMLElement | null) {
  if (node) node.dataset.tacticalTabsRef = node.tagName;
}

export function TabsShowcase() {
  return (
    <>
      <ShowcaseTemplate
        componentName="Tabs"
        availableTypes={TABS_TYPES}
        defaultType="default"
        columns={3}
        renderComponent={({ version, variant, effects }) => (
          <Tabs
            version={version}
            variant={variant}
            effects={effects}
            defaultValue="tab1"
            {...(version === 'tactical-hud' ? { activationMode: 'manual' as const } : {})}
            className="w-full max-w-sm"
          >
            <TabsList ref={version === 'tactical-hud' ? markTacticalTabsRef : undefined}>
              <TabsTrigger value="tab1" ref={version === 'tactical-hud' ? markTacticalTabsRef : undefined}>Tab 1</TabsTrigger>
              <TabsTrigger value="tab2" {...(version === 'tactical-hud' ? { disabled: true, ref: markTacticalTabsRef } : {})}>Tab 2</TabsTrigger>
              <TabsTrigger value="tab3" {...(version === 'tactical-hud' ? { type: 'button' as const, ref: markTacticalTabsRef } : {})}>Tab 3</TabsTrigger>
            </TabsList>
            <TabsContent value="tab1" ref={version === 'tactical-hud' ? markTacticalTabsRef : undefined}>Content 1</TabsContent>
            <TabsContent value="tab2" ref={version === 'tactical-hud' ? markTacticalTabsRef : undefined}>Content 2</TabsContent>
            <TabsContent value="tab3" ref={version === 'tactical-hud' ? markTacticalTabsRef : undefined}>Content 3</TabsContent>
          </Tabs>
        )}
      />
      <RelayChannelsLab />
    </>
  );
}

export default TabsShowcase;
