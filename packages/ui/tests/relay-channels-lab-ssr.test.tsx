import assert from 'node:assert/strict';
import test from 'node:test';
import { registerHooks } from 'node:module';
import { renderToStaticMarkup } from 'react-dom/server';

const elements = (html: string, tag: string) => [...html.matchAll(new RegExp('<' + tag + ' (?:[^">]|"[^"]*")*>', 'g'))]
  .map(match => Object.fromEntries([...match[0].matchAll(/([a-z][\w-]*)="([^"]*)"/gi)].map(pair => [pair[1], pair[2]])));

test('Relay Channels renders native named manual tabs, a focusable locked tab and linked panels', async () => {
  const labStyle = new URL('../../../src/pages/showcases/navigation/relay-channels-lab.css', import.meta.url).href;
  const hooks = registerHooks({
    load(url, context, nextLoad) {
      if (url === labStyle) return { format: 'module', source: 'export {};', shortCircuit: true };
      return nextLoad(url, context);
    },
  });
  let RelayChannelsLab: typeof import('../../../src/pages/showcases/navigation/RelayChannelsLab').RelayChannelsLab;
  try {
    ({ RelayChannelsLab } = await import('../../../src/pages/showcases/navigation/RelayChannelsLab'));
  } finally {
    hooks.deregister();
  }
  const html = renderToStaticMarkup(<RelayChannelsLab />);
  const [section] = elements(html, 'section');
  const [title] = elements(html, 'h2');
  assert.equal(section.id, 'relay-channels-lab');
  assert.equal(section['aria-labelledby'], title.id);
  assert.match(html, />Relay Channels Lab<\/h2>/);
  const [list] = elements(html, 'div').filter(el => el.role === 'tablist');
  assert.equal(list['aria-label'], 'Relay channels');
  assert.ok(elements(html, 'p').some(el => el.id === list['aria-describedby']));
  const tabs = elements(html, 'button').filter(el => el.role === 'tab');
  assert.deepEqual(tabs.map(tab => [tab['data-relay-tab'], tab.type, tab['aria-selected'], tab.tabindex, tab['aria-disabled'], tab.disabled]), [
    ['core','button','true','0',undefined,undefined],
    ['locked','button','false','-1','true',undefined],
    ['log','button','false','-1',undefined,undefined],
  ]);
  const panels = elements(html, 'div').filter(el => el.role === 'tabpanel');
  assert.deepEqual(panels.map(panel => [panel['data-relay-panel'], panel.hidden]), [
    ['core',undefined], ['locked',''], ['log',''],
  ]);
  assert.equal(new Set([...tabs,...panels].map(el => el.id)).size, 6);
  for (const [i,panel] of panels.entries()) {
    assert.equal(panel['aria-labelledby'], tabs[i].id);
    // The vendor binds aria-controls after the kept panel registers on mount.
    if (tabs[i]['aria-controls']) assert.equal(tabs[i]['aria-controls'], panel.id);
  }
  const indicator = elements(html, 'span').find(el => el['data-slot'] === 'tabs-indicator');
  assert.equal(indicator?.role, 'presentation');
  assert.equal(indicator?.['aria-hidden'], 'true');
  assert.match(html, /Arrow keys move focus; Enter or Space opens a channel\./);
  assert.deepEqual(elements(html, 'button').filter(el => !el.role).map(el => [el.type,el['aria-pressed']]), [['button','false']]);
});
