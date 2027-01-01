import assert from 'node:assert/strict';
import test from 'node:test';
import { registerHooks } from 'node:module';
import { renderToStaticMarkup } from 'react-dom/server';

const elements = (html: string, tag: string) => [...html.matchAll(new RegExp('<' + tag + ' (?:[^">]|"[^"]*")*>', 'g'))]
  .map(match => Object.fromEntries([...match[0].matchAll(/([a-z][\w-]*)="([^"]*)"/gi)].map(pair => [pair[1], pair[2]])));

test('resonance range links the actual named range inputs, local form field and formatted readout', async () => {
  const labStyle = new URL('../../../src/pages/showcases/inputs/resonance-range-lab.css', import.meta.url).href;
  const hooks = registerHooks({
    load(url, context, nextLoad) {
      if (url === labStyle) return { format: 'module', source: 'export {};', shortCircuit: true };
      return nextLoad(url, context);
    },
  });
  let ResonanceRangeLab: typeof import('../../../src/pages/showcases/inputs/ResonanceRangeLab').ResonanceRangeLab;
  try {
    ({ ResonanceRangeLab } = await import('../../../src/pages/showcases/inputs/ResonanceRangeLab'));
  } finally {
    hooks.deregister();
  }
  const html = renderToStaticMarkup(<ResonanceRangeLab />);
  const [section] = elements(html, 'section');
  assert.equal(section.id, 'resonance-range-lab');
  const [title] = elements(html, 'h2');
  assert.equal(section['aria-labelledby'], title.id);
  assert.match(html, />Resonance Range Lab<\/h2>/);
  const group = elements(html, 'div').find(el => el.role === 'group' && el['data-slot'] === 'slider');
  assert.ok(group?.['aria-labelledby'] && group['aria-describedby']);
  assert.match(html, /<span [^>]*>Resonance band<\/span>/);
  assert.ok(elements(html, 'span').some(el => el.id === group['aria-labelledby']));
  assert.ok(elements(html, 'p').some(el => el.id === group['aria-describedby']));
  const inputs = elements(html, 'input');
  const thumbs = inputs.filter(el => el.type === 'range');
  assert.deepEqual(thumbs.map(el => [el['aria-label'], el.min, el.max, el.step, el.value, el['aria-valuetext']]), [
    ['Minimum resonance', '0', '50', '5', '25', '25%'],
    ['Maximum resonance', '45', '100', '5', '70', '70%'],
  ]);
  assert.equal(new Set(thumbs.map(el => el.id)).size, 2);
  assert.ok(thumbs.every(el => el['aria-describedby'] === group['aria-describedby'] && !el.name && !el.disabled));
  const hidden = inputs.filter(el => el.type === 'hidden');
  assert.equal(hidden.length, 1);
  assert.deepEqual([hidden[0].name, hidden[0].value], ['resonance', '25/70']);
  assert.equal(inputs.filter(el => el.name).length, 1);
  const [form] = elements(html, 'form');
  assert.equal(hidden[0].form, form.id);
  const status = elements(html, 'output').find(el => el['data-slot'] === 'slider-value');
  assert.deepEqual([status?.for,status?.['aria-live']], [thumbs.map(el => el.id).join(' '), 'off']);
  assert.match(html, />25% – 70%<\/output>/);
  assert.deepEqual(elements(html, 'button').map(el => el.type), ['button','submit','reset']);
});
