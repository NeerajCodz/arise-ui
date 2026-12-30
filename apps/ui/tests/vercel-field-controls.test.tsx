import assert from 'node:assert/strict';
import test from 'node:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { FieldModeControl, type FieldMode } from '../src/vercel-field-controls/FieldModeControl';

const modes: FieldMode[] = ['survey', 'trace', 'standby'];

for (const value of modes) {
  test(`actual Vercel radio group exposes only the selected ${value} mode`, () => {
    const html = renderToStaticMarkup(<FieldModeControl value={value} onChange={() => {
      assert.fail('Rendering must not dispatch a change');
    }} />);
    assert.match(html, /<div[^>]+role="radiogroup"/);
    assert.match(html, /aria-label="Field mode"/);
    const items = [...html.matchAll(/<button\b[^>]*role="radio"[^>]*>([^<]+)<\/button>/g)].map(([html, label]) => ({
      label: label.trim().toLowerCase(),
      checked: /aria-checked="true"/.test(html),
      tabStop: /tabindex="0"/i.test(html),
    }));
    assert.deepEqual(items.map(({label})=>label), modes);
    assert.deepEqual(items.filter((item)=>item.checked).map(({label})=>label), [value]);
    assert.deepEqual(items.filter((item)=>item.tabStop).map(({label})=>label), [value]);
    assert.match(html, /data-slot="segmented-control-indicator"/);
  });
}
