import assert from 'node:assert/strict';
import test from 'node:test';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  SegmentedControl, SegmentedControlItem, SegmentedControlIndicator,
  type SegmentedControlProps,
} from '../segmented-control';

type Mode = 'one' | 'two' | 'three';
function sample(props: Omit<SegmentedControlProps<Mode>, 'children'>, disabled = false) {
  return renderToStaticMarkup(<form>
    <SegmentedControl<Mode> {...props} className="caller-group" id="segmented">
      <SegmentedControl.Indicator className="caller-indicator" />
      <SegmentedControl.Item value="one">One</SegmentedControl.Item>
      <SegmentedControl.Item value="two" disabled={disabled}>Two</SegmentedControl.Item>
      <SegmentedControlItem value="three" className="caller-item">Three</SegmentedControlItem>
    </SegmentedControl>
  </form>);
}
const tags = (html: string, name: string) =>
  [...html.matchAll(new RegExp('<' + name + '\\b[^>]*>', 'g'))].map(([tag]) => tag);
const checked = (html: string) => [...html.matchAll(/<button\b[^>]*aria-checked="true"[^>]*>([^<]+)<\/button>/g)]
  .map(([, label]) => label);

test('default-only compound parts are the same named components and retain vendor-native semantics', () => {
  assert.equal(SegmentedControl.Item, SegmentedControlItem);
  assert.equal(SegmentedControl.Indicator, SegmentedControlIndicator);
  const html=sample({ 'aria-label':'Mode', name:'mode', value:'two', required:true });
  assert.match(html, /<div\b[^>]*role="radiogroup"/);
  assert.match(html, /aria-label="Mode"/);
  assert.match(html, /class="arise-segmented-control caller-group"/);
  assert.match(html, /class="arise-segmented-control__indicator cyber-shape-frame caller-indicator"/);
  assert.match(html, /class="arise-segmented-control__item caller-item"/);
  assert.match(html, /role="presentation"/);
  const buttons=tags(html,'button');
  assert.equal(buttons.length,3);
  assert.ok(buttons.every(tag=>tag.includes('type="button"')&&tag.includes('role="radio"')));
  assert.equal(buttons.filter(tag=>tag.includes('tabindex="0"')).length,1);
  assert.deepEqual(checked(html),['Two']);
  const radios=tags(html,'input');
  assert.equal(radios.length,3);
  assert.ok(radios.every(tag=>tag.includes('type="radio"')&&tag.includes('name="mode"')&&tag.includes('required=""')&&tag.includes('tabindex="-1"')));
  assert.equal(radios.filter(tag=>tag.includes('checked=""')).length,1);
  assert.match(radios.find(tag=>tag.includes('checked=""'))!, /value="two"/);
});

test('uncontrolled default, explicit controlled null and disabled items remain distinguishable', () => {
  const uncontrolled=sample({'aria-label':'Mode',defaultValue:'three'});
  assert.deepEqual(checked(uncontrolled),['Three']);
  const none=sample({'aria-label':'Mode',value:null,required:true},true);
  assert.deepEqual(checked(none),[]);
  assert.equal(tags(none,'button').filter(t=>t.includes('tabindex="0"')).length,1);
  assert.match(tags(none,'button')[1], /disabled=""/);
  assert.match(tags(none,'input')[1], /disabled=""/);
});

test('root disabled and vertical readonly are passed to the real primitive without relabeling a disabled visible button as natively disabled', () => {
  const disabled=sample({'aria-label':'Mode',defaultValue:'two',disabled:true,name:'mode'});
  assert.ok(tags(disabled,'button').every(tag=>tag.includes('aria-disabled="true"')&&tag.includes('tabindex="-1"')));
  assert.ok(tags(disabled,'input').every(tag=>tag.includes('disabled=""')));
  const readonly=sample({'aria-label':'Mode',defaultValue:'one',readOnly:true,orientation:'vertical'});
  assert.match(readonly,/aria-orientation="vertical"/);
  assert.match(readonly,/aria-readonly="true"/);
  assert.deepEqual(checked(readonly),['One']);
  assert.equal(tags(readonly,'button').filter(tag=>tag.includes('tabindex="0"')).length,1);
});
