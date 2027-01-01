import assert from 'node:assert/strict';
import test from 'node:test';
import { renderToStaticMarkup } from 'react-dom/server';

function parts(html: string, tag: string) {
  return [...html.matchAll(new RegExp('<' + tag + ' (?:[^">]|"[^"]*")*>', 'g'))]
    .map(match => Object.fromEntries([...match[0].matchAll(/([a-z][\w-]*)="([^"]*)"/gi)].map(pair => [pair[1], pair[2]])));
}

test('Signal Channel renders a real labeled combobox and selected-ID form field', async () => {
  const { registerHooks } = await import('node:module');
  const style = new URL('../../../src/pages/showcases/inputs/signal-channel-lab.css', import.meta.url).href;
  const hooks = registerHooks({
    load(url, context, nextLoad) {
      if (url === style) return { format: 'module', source: 'export {};', shortCircuit: true };
      return nextLoad(url, context);
    },
  });
  let SignalChannelLab: typeof import('../../../src/pages/showcases/inputs/SignalChannelLab').SignalChannelLab;
  try {
    ({ SignalChannelLab } = await import('../../../src/pages/showcases/inputs/SignalChannelLab'));
  } finally {
    hooks.deregister();
  }
  const html = renderToStaticMarkup(<SignalChannelLab />);
  const [section] = parts(html, 'section');
  assert.equal(section.id, 'signal-channel-lab');
  assert.equal(section['aria-labelledby'], parts(html, 'h2')[0].id);
  const [input] = parts(html, 'input');
  assert.deepEqual([input.type,input.role,input['aria-autocomplete'],input['aria-expanded'],input.value], ['text','combobox','list','false','Aurora Relay']);
  assert.equal(input.name, undefined, 'typed query must not become the form value');
  const label = parts(html,'label').find(part => part.for === input.id);
  assert.ok(label?.id, 'native label associates by for even before the vendor binds aria-labelledby');
  if (input['aria-labelledby']) assert.equal(input['aria-labelledby'],label.id);
  assert.ok(parts(html,'p').some(hint => hint.id === input['aria-describedby']));
  const [hidden] = parts(html,'textarea');
  assert.equal(hidden.name,'channel');
  assert.equal(hidden['aria-hidden'],'true');
  assert.equal(hidden.tabindex,'-1');
  assert.equal(hidden.form,parts(html,'form')[0].id);
  assert.match(html, /<textarea [^>]*>aurora-relay<\/textarea>/);
  const buttons = parts(html,'button');
  assert.deepEqual(buttons.map(button => button.type),['button','button','submit','reset']);
  const trigger = buttons.find(button => button['aria-label'] === 'Show channels');
  assert.deepEqual([trigger?.['data-slot'],trigger?.['aria-expanded']],['combobox-trigger','false']);
  assert.ok(buttons.some(button => button['aria-label'] === 'Clear channel'));
});
