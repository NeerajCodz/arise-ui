/**
 * Tabs Showcase
 */

import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/ui/handlers/tabs';
import { ShowcaseTemplate } from '../_components';
import { RelayChannelsLab } from './RelayChannelsLab';

const TABS_TYPES = ['default'];

function HoneyNativeTabs({ variant, effects }: { variant: string; effects?: string }) {
  const mark = (node: HTMLElement | null) => { if (node) node.dataset.honeyNativeRef = node.tagName; };
  return (
    <form data-honey-tabs-form className="w-full max-w-sm"
      onSubmit={e => { e.preventDefault(); e.currentTarget.dataset.honeySubmitted = 'true'; }}
      onReset={e => { e.currentTarget.dataset.honeyReset = 'true'; }}>
      <Tabs version="honey-comb" variant={variant} effects={effects} activationMode="manual" defaultValue="tab1" className="w-full max-w-sm">
        <TabsList ref={mark} data-honey-tabs-list>
          <TabsTrigger ref={mark} data-honey-tab="a" value="tab1">Tab 1</TabsTrigger>
          <TabsTrigger ref={mark} data-honey-tab="disabled" value="tab2" disabled>Tab 2</TabsTrigger>
          <TabsTrigger ref={mark} data-honey-tab="b" value="tab3" type="button">Tab 3</TabsTrigger>
        </TabsList>
        <TabsContent ref={mark} data-honey-panel="a" value="tab1">Content 1</TabsContent>
        <TabsContent ref={mark} data-honey-panel="disabled" value="tab2">Content 2</TabsContent>
        <TabsContent ref={mark} data-honey-panel="b" value="tab3">Content 3</TabsContent>
      </Tabs>
    </form>
  );
}

export function TabsShowcase() {
  return (
    <>
      <ShowcaseTemplate
        componentName="Tabs"
        availableTypes={TABS_TYPES}
        defaultType="default"
        columns={3}
        renderComponent={({ version, variant, effects }) => version === 'honey-comb' ? (
          <HoneyNativeTabs variant={variant} effects={effects} />
        ) : (
          <Tabs
            version={version}
            variant={variant}
            effects={effects}
            defaultValue="tab1"
            className="w-full max-w-sm"
          >
            <TabsList>
              <TabsTrigger value="tab1">Tab 1</TabsTrigger>
              <TabsTrigger value="tab2">Tab 2</TabsTrigger>
              <TabsTrigger value="tab3">Tab 3</TabsTrigger>
            </TabsList>
            <TabsContent value="tab1">Content 1</TabsContent>
            <TabsContent value="tab2">Content 2</TabsContent>
            <TabsContent value="tab3">Content 3</TabsContent>
          </Tabs>
        )}
      />
      <RelayChannelsLab />
    </>
  );
}

export default TabsShowcase;
