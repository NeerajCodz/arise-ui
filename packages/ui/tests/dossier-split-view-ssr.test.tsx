import assert from 'node:assert/strict';
import test from 'node:test';
import { registerHooks } from 'node:module';
import { renderToStaticMarkup } from 'react-dom/server';
import { resizable } from '@ui-sdk/core/resizable';

const elements = (html: string, tag: string) => [...html.matchAll(new RegExp('<' + tag + ' (?:[^">]|"[^"]*")*>', 'g'))]
  .map(match => Object.fromEntries([...match[0].matchAll(/([a-z][\w-]*)="([^"]*)"/gi)].map(pair => [pair[1], pair[2]])));

test('Dossier Split View uses the real server-rendered Vercel pane sizes and its native separator', async () => {
  const css = new URL('../../../src/pages/showcases/layout/dossier-split-view-lab.css', import.meta.url).href;
  const hooks = registerHooks({
    load(url, context, nextLoad) {
      if (url === css) return {format:'module', source:'export {};', shortCircuit:true};
      return nextLoad(url, context);
    },
  });
  let DossierSplitViewLab: typeof import('../../../src/pages/showcases/layout/DossierSplitViewLab').DossierSplitViewLab;
  try {
    ({ DossierSplitViewLab } = await import('../../../src/pages/showcases/layout/DossierSplitViewLab'));
  } finally { hooks.deregister(); }
  const html = renderToStaticMarkup(<DossierSplitViewLab />);
  const [section] = elements(html, 'section');
  const [heading] = elements(html, 'h2');
  assert.equal(section.id, 'dossier-split-view-lab');
  assert.equal(section['aria-labelledby'],heading.id);
  assert.match(html, />Dossier Split View Lab<\/h2>/);
  const parts = elements(html, 'div').filter(el => el['data-slot']?.startsWith('resizable'));
  assert.deepEqual(parts.map(el => el['data-slot']),['resizable','resizable-panel','resizable-handle','resizable-panel']);
  const [root,first,handle,last] = parts;
  assert.deepEqual([root['data-orientation'],root.dir,root.style],['horizontal','ltr','display:flex;flex-direction:row']);
  assert.ok([first.id,handle.id,last.id].every(Boolean));
  assert.equal(new Set([first.id,handle.id,last.id]).size,3);
  for (const [part,value] of [[first,'records'],[last,'detail']] as const) {
    assert.equal(part['data-split-panel'],value);
    assert.equal(part.style,'flex:0 1 var(--resizable-panel-size, 50%);min-width:0;min-height:0');
    assert.equal(part['data-orientation'],'horizontal');
  }
  assert.deepEqual([handle.role,handle['aria-label'],handle['aria-orientation'],handle.style],['separator','Resize dossier records','vertical','flex:none;touch-action:none;user-select:none']);
  assert.ok(elements(html,'p').some(el=>el.id===handle['aria-describedby']));
  // The locked native separator becomes a tab stop only after real panel layout.
  for (const key of ['tabindex','aria-valuenow','aria-valuemin','aria-valuemax','aria-controls']) assert.equal(handle[key],undefined);
  assert.equal(elements(html,'span').filter(el=>el.class==='arise-dossier-split__grip'&&el['aria-hidden']==='true').length,1);
  assert.deepEqual(elements(html,'button').map(el=>[el.type,el['data-split-control'],el['aria-pressed']]),
    [['button','stack','false'],['button','mirror','false'],['button','lock','false']]);
  assert.match(html, /data-split-receipt=""[^>]*>50% \/ 50%<\/output>/);
  assert.doesNotMatch(html, /<(input|a)\b/);
});

test('locked beta26 native model keeps the split bounded and exposes its real linked handle', () => {
  const primitive = resizable({ id:'split-model',orientation:'horizontal',step:5,largeStep:15,defaultLayout:[50,50] });
  const size = {defaultSize:50,minSize:30,maxSize:70};
  primitive.api.internal.setPanels(['records','detail'],[size,size],216);
  primitive.api.internal.setHandles({divider:0});
  assert.deepEqual(primitive.api.getLayout(),[50,50]);
  assert.deepEqual(primitive.api.internal.handleValue('divider'),{panel:'records',now:50,min:30,max:70,disabled:false});
  assert.equal(primitive.api.setLayout([95,5]),true);
  assert.deepEqual(primitive.api.getLayout(),[70,30]);
  assert.equal(primitive.api.setLayout([99,1]),false);
  assert.equal(primitive.api.setLayout([5,95]),true);
  assert.deepEqual(primitive.api.getLayout(),[30,70]);
});
