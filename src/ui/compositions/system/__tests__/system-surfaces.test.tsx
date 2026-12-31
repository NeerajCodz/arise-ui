import test from 'node:test';
import { registerHooks } from 'node:module';
import assert from 'node:assert/strict';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { SystemInventory, SystemMetricList, SystemNotification, SystemObjectiveList, SystemPanel, SystemQuestPanel } from '../system-surfaces';
import { getClipPath } from '../../../utils/clip-paths';

test('SystemPanel is a named section with unclipped content and optional slots', () => {
  const markup = renderToStaticMarkup(
    <SystemPanel title="Diagnostics" description="Current state" eyebrow="Monitor" status="Ready" footer={<button>Refresh</button>} effects="off">
      <input aria-label="Filter diagnostics" />
    </SystemPanel>
  );
  const labelledBy = markup.match(/<section[^>]*aria-labelledby="([^"]+)"/)?.[1];
  assert.ok(labelledBy);
  assert.ok(markup.includes('id="' + labelledBy + '"'));
  assert.match(markup, /Diagnostics/);
  assert.match(markup, /Current state/);
  assert.match(markup, /Monitor/);
  assert.match(markup, /Ready/);
  assert.match(markup, /<button>Refresh<\/button>/);
  assert.match(markup, /<input[^>]*aria-label="Filter diagnostics"/);
  assert.match(markup, /data-effects="off"/);
  assert.ok(markup.includes(getClipPath('angular-corner', 'card')));
  assert.match(markup, /aria-hidden="true"[^>]*class="arise-system-frame"|class="arise-system-frame"[^>]*aria-hidden="true"/);
});

test('SystemNotification uses a polite atomic status by default, and keeps dismissal outside it', () => {
  const markup = renderToStaticMarkup(
    <SystemNotification title="Update complete" tone="success" onDismiss={() => {}}>
      Settings saved.
    </SystemNotification>
  );
  assert.match(markup, /data-tone="success"/);
  assert.match(markup, /role="status"/);
  assert.match(markup, /aria-atomic="true"/);
  assert.match(markup, /<div[^>]*role="status"[^>]*>.*Settings saved\.<\/div><\/div><\/div><button[^>]*aria-label="Dismiss notification"/);
  assert.doesNotMatch(markup, /role="alert"/);
  assert.match(markup, /<button[^>]*type="button"/);
});

test('SystemNotification can request assertive or no live announcement explicitly', () => {
  const urgent = renderToStaticMarkup(<SystemNotification tone="destructive" title="Unable to save">Try again.</SystemNotification>);
  assert.match(urgent, /role="alert"/);
  assert.match(urgent, /aria-atomic="true"/);
  assert.doesNotMatch(urgent, /aria-label="Dismiss notification"/);

  const silent = renderToStaticMarkup(<SystemNotification tone="warning" announce="off" title="Sample notification">Preview only.</SystemNotification>);
  assert.match(silent, /role="group"/);
  assert.doesNotMatch(silent, /role="alert"|role="status"|aria-atomic="true"/);
});

test('repeated panel and notification instances receive independent accessible labels', () => {
  const markup = renderToStaticMarkup(<>
    <SystemPanel title="One">First</SystemPanel>
    <SystemPanel title="Two">Second</SystemPanel>
    <SystemNotification announce="off" title="Three">Third</SystemNotification>
  </>);
  const ids = [...markup.matchAll(/aria-labelledby="([^"]+)"/g)].map(([,id]) => id);
  assert.equal(ids.length, 3);
  assert.equal(new Set(ids).size, 3);
  for (const id of ids) assert.ok(markup.includes('id="' + id + '"'));
});

test('SystemPanel description supports a block without invalid paragraph nesting', () => {
  const markup = renderToStaticMarkup(
    <SystemPanel title="Diagnostics" description={<div><p>Current state</p><ul><li>Ready</li></ul></div>} />
  );
  const descriptionId = markup.match(/<section[^>]*aria-describedby="([^"]+)"/)?.[1];
  assert.ok(descriptionId);
  assert.ok(markup.includes('<div id="' + descriptionId + '"'));
  assert.match(markup, /<div><p>Current state<\/p><ul><li>Ready<\/li><\/ul><\/div>/);
  assert.doesNotMatch(markup, /<p[^>]*><div>/);
});


test('SystemObjectiveList renders ordered semantic list items with explicit state text', () => {
  const markup = renderToStaticMarkup(
    <SystemObjectiveList aria-label="Quest tasks" className="custom-list" items={[
      { id: 'one', title: 'Check supply', state: 'complete' },
      { id: 'two', title: 'Review notes', state: 'active' },
      { id: 'three', title: 'Submit report', state: 'pending' },
    ]} />
  );
  const list = markup.match(/^<ul\b[^>]*>/)?.[0];
  assert.ok(list);
  assert.match(list, /\saria-label="Quest tasks"/);
  assert.match(list, /\srole="list"/);
  assert.match(list, /\sclass="arise-system-objective-list custom-list"/);
  const items = [...markup.matchAll(/<li[^>]*data-state="([^"]+)"[^>]*>(.*?)<\/li>/g)];
  assert.deepEqual(items.map(([, state]) => state), ['complete', 'active', 'pending']);
  for (const [index, title, label] of [[0, 'Check supply', 'Complete'], [1, 'Review notes', 'In progress'], [2, 'Submit report', 'Pending']] as const) {
    const icon = items[index][2].match(/<svg\b[^>]*>/)?.[0];
    assert.ok(icon);
    assert.match(icon, /\saria-hidden="true"/);
    assert.match(icon, /\sfocusable="false"/);
    assert.ok(items[index][2].includes('<span class="arise-system-objective-list__title">' + title + '</span>'));
    assert.ok(items[index][2].includes('<strong class="arise-system-objective-list__state">' + label + '</strong>'));
  }
  assert.doesNotMatch(markup, /aria-live=|role="alert"|role="status"|tabindex=/i);
});

test('SystemObjectiveList does not invent placeholder objectives for an empty list', () => {
  const markup = renderToStaticMarkup(<SystemObjectiveList aria-label="Quest tasks" items={[]} />);
  assert.match(markup, /^<ul[^>]*role="list"[^>]*><\/ul>$/);
  assert.doesNotMatch(markup, /<li\b/);
});


test('SystemObjectiveList refuses duplicate IDs or blank visible titles before rendering', () => {
  const item = { id: 'one', title: 'Objective one', state: 'pending' } as const;
  assert.throws(() => renderToStaticMarkup(<SystemObjectiveList items={[item, item]} />), /unique/);
  assert.throws(() => renderToStaticMarkup(<SystemObjectiveList items={[{ ...item, title: ' ' }]} />), /nonblank.*title/);
});


test('SystemMetricList exposes exact semantic terms and bounded progress values', () => {
  const markup = renderToStaticMarkup(<SystemMetricList aria-label="Field state" items={[
    { id: 'tier', label: 'Tier', kind: 'text', value: '02' },
    { id: 'size', label: 'Capacity', kind: 'ratio', value: 8, max: 12 },
    { id: 'readiness', label: 'Readiness', kind: 'progress', value: 72 },
  ]} />);
  assert.match(markup, /^<dl[^>]*aria-label="Field state"/);
  assert.match(markup, /<dt>Tier<\/dt><dd>02<\/dd>/);
  assert.match(markup, /<dt>Capacity<\/dt><dd>8 \/ 12<\/dd>/);
  assert.match(markup, /<dt>Readiness<\/dt><dd>72%<\/dd><dd[^>]*arise-system-metric-list__meter/);
  const progress = markup.match(/<div[^>]*role="progressbar"[^>]*>/)?.[0];
  assert.ok(progress);
  for (const [key, value] of [['aria-label','Readiness'],['aria-valuemin','0'],['aria-valuemax','100'],['aria-valuenow','72']]) assert.match(progress, new RegExp(`\\s${key}="${value}"`));
  assert.equal((markup.match(/role="progressbar"/g) ?? []).length, 1);
  assert.match(renderToStaticMarkup(<SystemMetricList items={[]} />), /^<dl[^>]*><\/dl>$/);
  assert.throws(() => renderToStaticMarkup(<SystemMetricList items={[{id:'bad',label:'Bad',kind:'progress',value:101}]} />), /0–100/);
});


test('SystemQuestPanel derives accessible completion and status from supplied objectives', () => {
  const items = [{id:'one',title:'Review notes',state:'complete'}, {id:'two',title:'Submit report',state:'pending'}] as const;
  const markup = renderToStaticMarkup(<SystemQuestPanel title="Quest" items={items} className="custom-quest" />);
  const labelledBy = markup.match(/<section[^>]*aria-labelledby="([^"]+)"/)?.[1];
  assert.ok(labelledBy);
  assert.ok(markup.includes('id="' + labelledBy + '"'));
  assert.match(markup, /class="arise-system-shell arise-system-panel arise-system-quest custom-quest"/);
  assert.match(markup, /data-state="active"[^>]*>In progress<\/span>/);
  assert.match(markup, /1 \/ 2 tasks complete/);
  assert.match(markup, /1 task remaining/);
  assert.match(markup, /role="list"/);
  assert.ok(markup.indexOf('Review notes') < markup.indexOf('Submit report'));
  const progress = markup.match(/<[^>]*role="progressbar"[^>]*>/)?.[0];
  assert.ok(progress);
  for (const [name,value] of [['aria-label','Objective completion'],['aria-valuemin','0'],['aria-valuemax','100'],['aria-valuenow','50'],['aria-valuetext','1 of 2 tasks complete']]) {
    assert.ok(progress.includes(name + '="' + value + '"'),progress);
  }
  const empty = renderToStaticMarkup(<SystemQuestPanel title="Unassigned" items={[]} />);
  assert.match(empty, /data-state="empty"[^>]*>No objectives<\/span>/);
  assert.match(empty, /No objectives to track/);
  assert.doesNotMatch(empty, /role="progressbar"|tasks complete|tasks remaining/);
  const done = renderToStaticMarkup(<SystemQuestPanel title="Finished" items={[items[0]]} />);
  assert.match(done, /data-state="complete"[^>]*>Complete<\/span>/);
  assert.match(done, /aria-valuenow="100"/);
  assert.match(done, /0 tasks remaining/);
  assert.throws(() => renderToStaticMarkup(<SystemQuestPanel title="Duplicate" items={[items[0],items[0]]}/>), /unique/);
});


test('SystemInventory renders native grouped radios and one supplied detail', () => {
  const items = [
    {id:'merit',name:'merit points',quantity:25,description:'Preview only'},
    {id:'token',name:'Archive access token',description:'Not issued'},
  ] as const;
  const onSelectionChange = () => { throw Error('SSR invoked callback'); };
  const markup = renderToStaticMarkup(<SystemInventory label="Grant items" items={items} selectedId="token" onSelectionChange={onSelectionChange} />);
  assert.match(markup, /<fieldset[^>]*><legend[^>]*>Grant items<\/legend>/);
  const radios = [...markup.matchAll(/<input\b[^>]*type="radio"[^>]*>/g)].map(match=>match[0]);
  assert.equal(radios.length,2);
  const groupName=radios[0].match(/\sname="([^"]+)"/)?.[1];
  assert.ok(groupName);
  assert.ok(radios[1].includes('name="'+groupName+'"'));
  assert.match(radios[0],/\svalue="merit"/);
  assert.match(radios[1],/\svalue="token"/);
  assert.doesNotMatch(radios[0],/\schecked=/);
  assert.match(radios[1],/\schecked=""/);
  const detailId=radios[1].match(/aria-controls="([^"]+)"/)?.[1];
  assert.ok(detailId && markup.includes('<section id="'+detailId+'"'));
  assert.ok(radios[0].includes('aria-controls="'+detailId+'"'));
  assert.match(markup, /<label[^>]*>[^<]*<input[^>]*data-item-id="merit"[^>]*\/><span>25 merit points<\/span>/);
  assert.match(markup,/Archive access token/);
  assert.match(markup,/Not issued/);
  assert.doesNotMatch(markup,/Preview only/);
  const none=renderToStaticMarkup(<SystemInventory label="Grant items" items={items} selectedId={null} onSelectionChange={onSelectionChange} />);
  assert.doesNotMatch(none,/\schecked=|Not issued|Preview only/);
  assert.match(none,/Select an item to view details/);
  const empty=renderToStaticMarkup(<SystemInventory label="Grant items" items={[]} selectedId={null} onSelectionChange={onSelectionChange} />);
  assert.doesNotMatch(empty,/type="radio"/);
  assert.match(empty,/No items provided/);
  const named=renderToStaticMarkup(<SystemInventory label="Grant items" name="grant-choice" items={items} selectedId="merit" onSelectionChange={onSelectionChange} />);
  assert.equal([...named.matchAll(/\sname="grant-choice"/g)].length,2);
});

test('System gallery exposes static Field status Readiness as Meter and relay completion as Progress', async () => {
  // Node SSR cannot load this one browser stylesheet; keep the real route entry and components.
  const galleryStylesheet = new URL('../../../../pages/showcases/compositions/system-showcase.css', import.meta.url).href;
  const assets = registerHooks({
    load(url, context, nextLoad) {
      return url === galleryStylesheet
        ? { format: 'module', source: 'export {};', shortCircuit: true }
        : nextLoad(url, context);
    },
  });
  const { SystemShowcase } = await import('../../../../pages/showcases/compositions/SystemShowcase').finally(() => assets.deregister());
  const markup = renderToStaticMarkup(<MemoryRouter><SystemShowcase /></MemoryRouter>);
  const root = markup.match(/<div\b(?=[^>]*\brole="meter")[^>]*>/)?.[0];
  assert.ok(root, 'readiness reading must use the real read-only Meter, not a progressbar');
  const labelId = root.match(/\baria-labelledby="([^"]+)"/)?.[1];
  assert.ok(labelId, 'actual vendor Label links to the native measurement');
  const label = markup.match(/<span\b(?=[^>]*data-slot="meter-label")[^>]*>Readiness<\/span>/)?.[0];
  assert.ok(label?.includes('id="' + labelId + '"'));
  for (const [key, value] of [['aria-valuemin', '0'], ['aria-valuemax', '100'], ['aria-valuenow', '72'], ['aria-valuetext', '72%']]) {
    assert.ok(root.includes(key + '="' + value + '"'), key);
  }
  assert.doesNotMatch(root, /\btabindex=/);
  assert.match(markup, /<span\b(?=[^>]*data-slot="meter-value")(?=[^>]*aria-hidden="true")[^>]*>72%<\/span>/);
  assert.match(markup, /<div\b(?=[^>]*data-slot="meter-indicator")(?=[^>]*aria-hidden="true")[^>]*width:72%/);
  assert.equal((markup.match(/\brole="meter"/g) ?? []).length, 1);
  const bars = markup.match(/<[^>]+\brole="progressbar"[^>]*>/g) ?? [];
  assert.equal(bars.length, 1, 'only the relay task-completion measurement remains Progress');
  assert.match(bars[0], /aria-label="Objective completion"/);
  assert.match(bars[0], /aria-valuetext="2 of 4 tasks complete"/);
});
