import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const source = relative => readFileSync(new URL(relative, import.meta.url), 'utf8');
const objectives = await import('../system-objectives.ts').catch(error => {
  if (error.code === 'ERR_MODULE_NOT_FOUND' && error.url?.endsWith('/system-objectives.ts')) return undefined;
  throw error;
});

test('objective summaries count exactly the supplied completed items, with no fabricated progress', () => {
  assert.ok(objectives, 'missing reusable objective data contract');
  const tasks = Object.freeze([
    Object.freeze({ id: 'one', title: 'Check supply', state: 'complete' }),
    Object.freeze({ id: 'two', title: 'Review notes', state: 'active' }),
    Object.freeze({ id: 'three', title: 'Submit report', state: 'pending' }),
    Object.freeze({ id: 'four', title: 'Confirm route', state: 'complete' }),
  ]);
  const { summarizeSystemObjectives } = objectives;
  assert.deepEqual(summarizeSystemObjectives(tasks), { total: 4, completed: 2, remaining: 2, percent: 50 });
  assert.deepEqual(summarizeSystemObjectives([]), { total: 0, completed: 0, remaining: 0, percent: 0 });
  assert.deepEqual(summarizeSystemObjectives([{ state: 'complete' }]), { total: 1, completed: 1, remaining: 0, percent: 100 });
  assert.deepEqual(summarizeSystemObjectives([{ state: 'pending' }]), { total: 1, completed: 0, remaining: 1, percent: 0 });
  assert.equal(summarizeSystemObjectives(tasks.slice(0, 3)).percent, 1 / 3 * 100);
  assert.equal(tasks[1].state, 'active');
});

test('each objective status has an explicit human-readable label and unknown states are rejected', () => {
  assert.ok(objectives, 'missing reusable objective data contract');
  const { getSystemObjectiveLabel, summarizeSystemObjectives } = objectives;
  assert.deepEqual(['complete', 'active', 'pending'].map(getSystemObjectiveLabel), ['Complete', 'In progress', 'Pending']);
  for (const state of ['unknown', 'constructor', '__proto__']) {
    assert.throws(() => getSystemObjectiveLabel(state), /Unknown objective state/);
    assert.throws(() => summarizeSystemObjectives([{ state }]), /Unknown objective state/);
  }
});

test('the System objective list is public, rendered by the existing gallery, and styled by the SDK stylesheet', () => {
  const component = source('../system-surfaces.tsx');
  assert.match(component, /validateSystemObjectiveItems\(items\)/);
  const barrel = source('../../../index.ts');
  const gallery = source('../../../../pages/showcases/compositions/SystemShowcase.tsx');
  const galleryCss = source('../../../../pages/showcases/compositions/system-showcase.css');
  const css = source('../system-surfaces.css');
  assert.match(barrel, /export \{ SystemObjectiveList \} from '\.\/compositions\/system\/system-surfaces';/);
  assert.match(barrel, /export \{ summarizeSystemObjectives \} from '\.\/compositions\/system\/system-objectives';/);
  assert.match(gallery, /<SystemQuestPanel\b[\s\S]*?items=\{tasks\}/);
  assert.match(component, /<SystemObjectiveList\b[^>]*items=\{items\}/);
  assert.match(component, /summarizeSystemQuest\(items\)/);
  assert.doesNotMatch(galleryCss, /arise-system-preview__tasks/);
  assert.match(css, /\.arise-system-objective-list\s*\{[^}]*list-style:\s*none;/);
  assert.match(css, /\.arise-system-objective-list > li\s*\{[^}]*grid-template-columns:\s*auto minmax\(0, 1fr\) auto;/);
  assert.match(css, /@media \(max-width: 480px\)\s*\{\s*\.arise-system-objective-list > li\s*\{\s*grid-template-columns:\s*auto minmax\(0, 1fr\);/);
});

test('forced-colors objective icon override matches the state selector specificity', () => {
  const css = source('../system-surfaces.css');
  assert.match(css, /@media \(forced-colors: active\)\s*\{\s*\.arise-system-objective-list > li\[data-state\] > \.arise-system-objective-list__icon\s*\{\s*color:\s*CanvasText;/);
});

test('objective state must be a primitive string and never coerces an object', () => {
  const { getSystemObjectiveLabel, summarizeSystemObjectives } = objectives;
  let coerced = false;
  const coercible = { toString() { coerced = true; return 'complete'; } };
  for (const state of [new String('complete'), coercible, null, undefined, 1]) {
    assert.throws(() => getSystemObjectiveLabel(state), /Unknown objective state/);
    assert.throws(() => summarizeSystemObjectives([{ state }]), /Unknown objective state/);
  }
  assert.equal(coerced, false);
});

test('objective items require unique nonblank IDs and visible nonblank titles', () => {
  const { validateSystemObjectiveItems } = objectives;
  const valid = Object.freeze({ id: 'one', title: 'Task one', state: 'complete' });
  assert.doesNotThrow(() => validateSystemObjectiveItems([valid, { id: 'two', title: 'Task two', state: 'active' }]));
  assert.doesNotThrow(() => validateSystemObjectiveItems([]));
  assert.throws(() => validateSystemObjectiveItems([valid, valid]), /unique/);
  for (const id of ['', '   ', null, new String('one')]) {
    assert.throws(() => validateSystemObjectiveItems([{ ...valid, id }]), /nonblank.*ID/);
  }
  for (const title of ['', '   ', null, new String('Task')]) {
    assert.throws(() => validateSystemObjectiveItems([{ ...valid, title }]), /nonblank.*title/);
  }
  assert.throws(() => validateSystemObjectiveItems([{ ...valid, state: 'unknown' }]), /Unknown objective state/);
});


test('quest summaries derive the status and completion only from validated objectives', () => {
  const item = (state,id='a') => ({id,title:id,state});
  const {summarizeSystemQuest} = objectives;
  assert.deepEqual(summarizeSystemQuest([]), {total:0,completed:0,remaining:0,percent:0,state:'empty'});
  for (const [items,state,percent] of [
    [[item('pending')],'pending',0], [[item('active')],'active',0],
    [[item('complete'),item('pending','b')],'active',50], [[item('complete')],'complete',100],
  ]) {
    const result=summarizeSystemQuest(items);
    assert.equal(result.state,state);
    assert.equal(result.percent,percent);
    assert.equal(result.total,items.length);
    assert.equal(result.remaining,result.total-result.completed);
  }
  assert.throws(() => summarizeSystemQuest([item('active'),item('pending')]), /unique/);
  assert.throws(() => summarizeSystemQuest([item('unknown')]), /Unknown objective state/);
});

test('quest panel is reusable with wrapping, reduced motion and forced-color status', () => {
  const barrel=source('../../../index.ts');
  const css=source('../system-surfaces.css');
  assert.match(barrel,/export \{ SystemQuestPanel \} from '\.\/compositions\/system\/system-surfaces';/);
  assert.match(css,/\.arise-system-quest__summary\s*\{[^}]*flex-wrap:\s*wrap;/);
  assert.match(css,/@media \(prefers-reduced-motion: reduce\)\s*\{\s*\.arise-system-quest__progress > \*\s*\{\s*transition:\s*none;/);
  assert.match(css,/@media \(forced-colors: active\)\s*\{\s*\.arise-system-quest__state\[data-state\]\s*\{[^}]*border-color:\s*CanvasText;/);
});

const inventory = await import('../system-inventory.ts').catch(error => {
  if (error.code === 'ERR_MODULE_NOT_FOUND' && error.url?.endsWith('/system-inventory.ts')) return {};
  throw error;
});

test('inventory selection derives from supplied entries without invented quantity', () => {
  const {selectSystemInventoryItem:s,systemInventoryItemText:t} = inventory;
  assert.equal(typeof s, 'function');
  const merit = {id:'merit',name:'merit points',quantity:25,description:'Preview only'};
  const token = {id:'token',name:'Archive access token',description:'Not issued'};
  assert.equal(s('Grant',[merit,token],'merit'),merit);
  assert.equal(s('Grant',[merit,token],null),undefined);
  assert.equal(s('Grant',[],null),undefined);
  assert.equal(t(merit),'25 merit points');
  assert.equal(t(token),'Archive access token');
  assert.equal(t({...merit,quantity:0}),'0 merit points');
  for(const [label,items,id] of [
    [' ',[merit],null],['Grant',[merit,merit],null],['Grant',[{...merit,id:' '}],null],
    ['Grant',[{...merit,name:' '}],null],['Grant',[{...merit,description:' '}],null],
    ['Grant',[{...merit,quantity:-1}],null],['Grant',[{...merit,quantity:1.2}],null],
    ['Grant',[{...merit,quantity:Infinity}],null],['Grant',[{...merit,quantity:Number.MAX_SAFE_INTEGER+1}],null],
    ['Grant',[{...merit,quantity:null}],null],['Grant',[merit],'token'],['Grant',[],'merit'],
    ['Grant',[merit],undefined],['Grant',[,],null],
  ]) assert.throws(()=>s(label,items,id),RangeError);
});

test('inventory is an accessible controlled System composition, not an invented game engine', () => {
  const barrel=source('../../../index.ts');
  const component=source('../system-surfaces.tsx');
  const gallery=source('../../../../pages/showcases/compositions/SystemShowcase.tsx');
  const css=source('../system-surfaces.css');
  assert.match(barrel,/export \{ SystemInventory \} from '\.\/compositions\/system\/system-surfaces';/);
  assert.match(gallery,/<SystemInventory\b[^>]*items=\{rewards\}[^>]*selectedId=\{selectedReward\}/);
  assert.match(component, /<fieldset\b[^>]*className="arise-system-inventory__group"/);
  assert.match(component, /<legend\b[^>]*>\{label\}<\/legend>/);
  assert.match(component, /<input\b[^>]*type="radio"[^>]*name=\{groupName\}[^>]*checked=\{item.id === selectedId\}[^>]*aria-controls=\{detailId\}/);
  assert.match(component, /onChange=\{event => \{ if \(event.currentTarget.checked\) onSelectionChange\(item.id\); \}\}/);
  assert.doesNotMatch(component, /import \{ RadioGroupBase, RadioGroupItemBase \}/);
  assert.match(css,/\.arise-system-inventory__grid\s*\{[^}]*grid-template-columns:\s*repeat\(auto-fit,\s*minmax\(min\(100%,\s*9rem\),\s*1fr\)\)/);
  assert.match(css,/\.arise-system-inventory__tile\s*\{[^}]*min-block-size:\s*44px/);
  assert.match(css,/\.arise-system-inventory__radio:focus-visible\s*\{[^}]*outline:/);
});
