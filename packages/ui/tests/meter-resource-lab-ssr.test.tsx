import assert from 'node:assert/strict';
import test from 'node:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { MeterResourceLab } from '../../../src/pages/showcases/feedback/MeterResourceLab';

const attributes = (tag: string) => Object.fromEntries([...tag.matchAll(/([a-z][\w-]*)="([^"]*)"/gi)].map(pair => [pair[1], pair[2]]));

test('Resource Meter provides one persistent empty accessible result without changing the passive native meter', () => {
  const html=renderToStaticMarkup(<MeterResourceLab />);
  const status=[...html.matchAll(/<p\b[^>]*\brole="status"[^>]*>[\s\S]*?<\/p>/g)];
  assert.equal(status.length,1,'the live result is present before any native button action');
  const opening=status[0][0].slice(0,status[0][0].indexOf('>')+1),attrs=attributes(opening);
  assert.deepEqual([attrs.id,attrs.role,attrs['aria-live'],attrs['aria-atomic'],attrs.class],
    ['meter-resource-status','status','polite','true','sr-only']);
  assert.equal(attrs['aria-hidden'],undefined);assert.equal(attrs.hidden,undefined);assert.equal(attrs.tabindex,undefined);
  assert.equal(status[0][0].slice(opening.length,-4),'','initial passive reading is not a duplicate unsolicited result');
  const meters=[...html.matchAll(/<div\b[^>]*\brole="meter"[^>]*>/g)].map(match=>attributes(match[0]));
  assert.deepEqual(meters.map(m=>[m.id,m['aria-valuenow'],m['aria-valuemin'],m['aria-valuemax'],m['aria-valuetext'],m.tabindex]),
    [['meter-resource','40','0','100','40%',undefined],['meter-sensor','12.5','-20','45','Temperature 12,5 °C',undefined]]);
  assert.equal([...html.matchAll(/<span\b[^>]*\bdata-slot="meter-value"[^>]*>/g)].map(m=>attributes(m[0])['aria-hidden']).join(','),'true,true');
  assert.deepEqual([...html.matchAll(/<button\b[^>]*\bid="meter-set-(\d+)"[^>]*>([^<]+)<\/button>/g)].map(m=>[m[1],m[2]]),
    [['0','Deplete'],['68','Recover'],['100','Restore']]);
  // Status must be after the native control group, not hidden inside role=meter.
  assert.ok(html.indexOf(status[0][0])>html.indexOf('id="meter-set-100"')&&html.indexOf(status[0][0])<html.indexOf('id="meter-sensor"'));
});
