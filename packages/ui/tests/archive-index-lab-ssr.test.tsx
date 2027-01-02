import assert from 'node:assert/strict';
import test from 'node:test';
import { registerHooks } from 'node:module';
import { renderToStaticMarkup } from 'react-dom/server';
import { paginationRange } from '@ui-sdk/react/pagination';

const elements = (html: string, tag: string) => [...html.matchAll(new RegExp('<' + tag + ' (?:[^">]|"[^"]*")*>', 'g'))]
  .map(match => Object.fromEntries([...match[0].matchAll(/([a-z][\w-]*)="([^"]*)"/gi)].map(pair => [pair[1], pair[2]])));

test('Archive Index exposes the native button pagination, current record and unavailable endpoints', async () => {
  const labStyle = new URL('../../../src/pages/showcases/navigation/archive-index-lab.css', import.meta.url).href;
  const hooks = registerHooks({
    load(url, context, nextLoad) {
      if (url === labStyle) return { format: 'module', source: 'export {};', shortCircuit: true };
      return nextLoad(url, context);
    },
  });
  let ArchiveIndexLab: typeof import('../../../src/pages/showcases/navigation/ArchiveIndexLab').ArchiveIndexLab;
  try {
    ({ ArchiveIndexLab } = await import('../../../src/pages/showcases/navigation/ArchiveIndexLab'));
  } finally {
    hooks.deregister();
  }
  const html = renderToStaticMarkup(<ArchiveIndexLab />);
  const [section] = elements(html, 'section');
  const [title] = elements(html, 'h2');
  const [nav] = elements(html, 'nav');
  const [list] = elements(html, 'ul');
  assert.equal(section.id, 'archive-index-lab');
  assert.equal(section['aria-labelledby'], title.id);
  assert.match(html, />Archive Index Lab<\/h2>/);
  assert.deepEqual([nav['data-slot'], nav.role, nav['aria-label']], ['pagination', 'navigation', 'Archive record pages']);
  assert.ok(elements(html, 'p').some(el => el.id === nav['aria-describedby']));
  assert.deepEqual([list['data-slot'], list.role], ['pagination-list', 'list']);
  assert.equal(elements(html, 'li').length, 11);
  assert.ok(elements(html, 'li').every(el => el.role === 'listitem' && el['data-slot'] === 'pagination-item'));
  const buttons = elements(html, 'button');
  const pageButtons = buttons.filter(el => el['data-slot']?.startsWith('pagination-'));
  assert.deepEqual(pageButtons.map(el => [el['data-archive-control'], el['aria-current'], el['aria-disabled']]),
    [['first',undefined,'true'], ['previous',undefined,'true'], ['1','page',undefined], ['2',undefined,undefined],
      ['3',undefined,undefined], ['4',undefined,undefined], ['5',undefined,undefined], ['9',undefined,undefined],
      ['next',undefined,undefined], ['last',undefined,undefined]]);
  assert.ok(pageButtons.every(el => el.type === 'button' && el.disabled === undefined && el.tabindex === undefined && el.href === undefined));
  assert.deepEqual(pageButtons.filter(el => el['data-slot'] === 'pagination-link').map(el => el['aria-label']),
    ['Page 1','Page 2','Page 3','Page 4','Page 5','Page 9']);
  assert.equal(elements(html, 'a').length, 0, 'local record pagination is not navigation to an invented URL');
  assert.deepEqual(elements(html, 'span').filter(el => el['data-slot'] === 'pagination-ellipsis').map(el=>[el['data-archive-gap'], el['aria-hidden']]),
    [['ellipsis-end','true']]);
  assert.equal(elements(html, 'span').filter(el => el.class === 'arise-archive-index__mark' && el['aria-hidden'] === 'true').length, 6);
  const status = elements(html, 'div').find(el => el.role === 'status');
  assert.equal(status?.['aria-live'], 'polite');
  assert.equal(status?.['aria-atomic'], 'true');
  assert.match(html, />Record 1 of 9<\/p>/);
  assert.match(html, />Archive opened<\/h3>/);
  assert.deepEqual(buttons.filter(el => !el['data-slot']).map(el => [el.type,el['aria-pressed']]), [['button','false']]);
});

test('locked beta26 range yields distinct beginning, middle and end ellipses', () => {
  assert.deepEqual([1,5,9].map(page => paginationRange({ page, pageCount:9 })), [
    [1,2,3,4,5,'ellipsis-end',9],
    [1,'ellipsis-start',4,5,6,'ellipsis-end',9],
    [1,'ellipsis-start',5,6,7,8,9],
  ]);
});
