import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const helper = await import('../version-inline-style-leases.ts').catch(error => {
  if (error.code === 'ERR_MODULE_NOT_FOUND' && error.url?.endsWith('/version-inline-style-leases.ts')) return undefined;
  throw error;
});

// Fake inline CSSOM only; no assumption about computed styles or browser embedding.
class Style {
  constructor(entries = {}, normalize = value => value) {
    this.values = new Map(Object.entries(entries));
    this.normalize = normalize;
    this.writes = [];
  }
  get length() { return this.values.size; }
  item(index) { return [...this.values.keys()][index] ?? ''; }
  getPropertyValue(key) { return this.values.get(key)?.value ?? ''; }
  getPropertyPriority(key) { return this.values.get(key)?.priority ?? ''; }
  setProperty(key, value, priority = '') {
    this.writes.push(['set', key, value, priority]);
    if (value === '') { this.values.delete(key); return; }
    this.values.set(key, { value: this.normalize(value), priority });
  }
  removeProperty(key) {
    const value = this.getPropertyValue(key);
    this.writes.push(['remove', key]); this.values.delete(key); return value;
  }
}
const entry = (value, priority = '') => ({ value, priority });
const lease = (style, colors) => {
  assert.ok(helper, 'missing inline-style lease helper');
  return helper.leaseVersionInlineStyles(style, colors);
};
const state = (style, key) => style.values.get(key);

test('restores exact preexisting host value/priority and absence without touching unrelated properties', () => {
  const style = new Style({ '--a': entry('host','important'), '--space': entry(' '), '--unrelated': entry('stay') });
  const release = lease(style, { '--a': 'provider', '--b': 'new', '--space': 'occupied' });
  assert.deepEqual(state(style,'--a'),entry('provider'));
  assert.deepEqual(state(style,'--b'),entry('new'));
  release();
  assert.deepEqual(state(style,'--a'),entry('host','important'));
  assert.equal(state(style,'--b'),undefined);
  assert.deepEqual(state(style,'--space'),entry(' '));
  assert.deepEqual(state(style,'--unrelated'),entry('stay'));
  const writes = style.writes.length;
  release();
  assert.equal(style.writes.length,writes,'cleanup is idempotent');
  assert.ok(!style.writes.some(([,key]) => key==='--unrelated'));
});

test('nested ownership restores the previous active lease or baseline in either release order', () => {
  for (const order of ['lifo','out-of-order']) {
    const style = new Style({ '--x': entry('host','important') });
    const outer = lease(style, { '--x': 'outer', '--only-outer': 'one' });
    const inner = lease(style, { '--x': 'inner', '--only-inner': 'two' });
    const latest = lease(style, { '--x': 'latest' });
    assert.deepEqual(state(style,'--x'),entry('latest'));
    if (order==='lifo') {
      latest(); assert.deepEqual(state(style,'--x'),entry('inner'));
      inner(); assert.deepEqual(state(style,'--x'),entry('outer'));
      outer();
    } else {
      outer(); assert.deepEqual(state(style,'--x'),entry('latest'));
      assert.equal(state(style,'--only-outer'),undefined);
      inner(); assert.deepEqual(state(style,'--x'),entry('latest'));
      latest();
    }
    assert.deepEqual(state(style,'--x'),entry('host','important'));
    assert.equal(state(style,'--only-outer'),undefined);
    assert.equal(state(style,'--only-inner'),undefined);
  }
});

test('outside edits (including priority only and removal) invalidate all old leases', () => {
  for (const edit of [
    style => style.setProperty('--x','external'),
    style => style.setProperty('--x','inner','important'),
    style => style.removeProperty('--x'),
  ]) {
    const style = new Style({ '--x': entry('host') });
    const outer=lease(style,{'--x':'outer'}), inner=lease(style,{'--x':'inner'});
    edit(style); const changed=state(style,'--x'); const writes=style.writes.length;
    outer(); inner(); outer();
    assert.deepEqual(state(style,'--x'),changed);
    assert.equal(style.writes.length,writes);
  }
});

test('new ownership after an outside write starts a new baseline before old cleanup', () => {
  const style = new Style({ '--x': entry('host'), '--y': entry('y') });
  const a=lease(style,{'--x':'a','--y':'a-y'});
  const b=lease(style,{'--x':'b'});
  style.setProperty('--x','external','important');
  const c=lease(style,{'--x':'c'});
  a(); b(); assert.deepEqual(state(style,'--x'),entry('c'));
  assert.deepEqual(state(style,'--y'),entry('y'));
  c(); assert.deepEqual(state(style,'--x'),entry('external','important'));
});

test('actual CSSOM readback is used after writes and restored leases, not the raw requested string', () => {
  const style = new Style({ '--x':entry('host') }, value => value.trim());
  const a=lease(style,{'--x':' outer '});
  const b=lease(style,{'--x':' inner '});
  assert.deepEqual(state(style,'--x'),entry('inner'));
  b(); assert.deepEqual(state(style,'--x'),entry('outer'));
  a(); assert.deepEqual(state(style,'--x'),entry('host'));
});

test('separate style objects own the same property independently; update reacquires ownership', () => {
  const one=new Style({'--x':entry('host-one')}), two=new Style({'--x':entry('host-two')});
  const old=lease(one,{'--x':'one'}), parallel=lease(two,{'--x':'two'});
  old();
  const updated=lease(one,{'--x':'updated'});
  old(); parallel();
  assert.deepEqual(state(one,'--x'),entry('updated'));
  assert.deepEqual(state(two,'--x'),entry('host-two'));
  updated(); assert.deepEqual(state(one,'--x'),entry('host-one'));
});

test('VersionColorProvider retains its default state and document root active writes through the lease cleanup', () => {
  const source=readFileSync(new URL('../VersionColorProvider.tsx',import.meta.url),'utf8');
  assert.match(source,/initialTheme = defaultTheme\.theme/);
  assert.match(source,/React\.useState\(initialTheme\)/);
  assert.match(source,/return leaseVersionInlineStyles\(document\.documentElement\.style, colors\)/);
  assert.doesNotMatch(source,/removeProperty\(/);
  assert.match(source,/setColors\(prev => \(\{ \.\.\.prev, \.\.\.newColors \}\)\)/);
});

test('empty requests remove inline values only while owned, and equal top cleanup avoids a redundant write', () => {
  const style = new Style({'--x': entry('host','important')});
  const empty = lease(style,{'--x':''});
  assert.equal(state(style,'--x'),undefined);
  empty(); assert.deepEqual(state(style,'--x'),entry('host','important'));
  const a=lease(style,{'--x':'same'}), b=lease(style,{'--x':'same'});
  const writes=style.writes.length;
  b(); assert.equal(style.writes.length,writes);
  a(); assert.deepEqual(state(style,'--x'),entry('host','important'));
});

test('non-custom properties retain legacy set/remove behavior and never enter custom-token ownership', () => {
  const style = new Style({ color: entry('host','important'), '--token': entry('baseline') });
  const release = lease(style,{color:'provider','--token':'provider'});
  assert.deepEqual(state(style,'color'),entry('provider'));
  style.setProperty('color','outside','important');
  release();
  // The provider's historical non-custom cleanup removed these keys; do not
  // claim that ordinary/shorthand CSS participates in the custom-token lease.
  assert.equal(state(style,'color'),undefined);
  assert.deepEqual(state(style,'--token'),entry('baseline'));
});

test('legacy shorthand path does not read a declaration snapshot from enumerated longhands', () => {
  const style = new Style({ 'margin-top': entry('1px') });
  const originalRead = style.getPropertyValue.bind(style);
  style.getPropertyValue = key => {
    if (key === 'margin') throw new Error('shorthand snapshot must not be read');
    return originalRead(key);
  };
  // Model a CSSOM shorthand that mutates enumerated longhands; its own key
  // never appears in item(). Retain the previous provider behavior, not
  // fictitious restoration of those longhands.
  style.setProperty = (key, value, priority = '') => {
    style.writes.push(['set',key,value,priority]);
    if (key === 'margin') style.values.set('margin-top',entry(value,priority));
    else style.values.set(key,entry(value,priority));
  };
  style.removeProperty = key => {
    style.writes.push(['remove',key]);
    if (key === 'margin') style.values.delete('margin-top');
    else style.values.delete(key);
    return '';
  };
  const release=lease(style,{margin:'2px'});
  assert.deepEqual(state(style,'margin-top'),entry('2px'));
  release(); assert.equal(state(style,'margin-top'),undefined);
  assert.deepEqual(style.writes,[['set','margin','2px',''],['remove','margin']]);
});

test('a second setter throwing before mutation rolls back the first acquired token and retains the original error', () => {
  const style = new Style({'--a': entry('host','important'), '--b':entry('unchanged')});
  const originalSet = style.setProperty.bind(style);
  const failure = new Error('second setter failed');
  style.setProperty = (key,value,priority) => {
    if (key === '--b') throw failure;
    originalSet(key,value,priority);
  };
  assert.throws(() => lease(style,{'--a':'provider','--b':'fails'}), error => error === failure);
  assert.deepEqual(state(style,'--a'),entry('host','important'));
  assert.deepEqual(state(style,'--b'),entry('unchanged'));
  const next=lease(style,{'--a':'next'});
  next();
  assert.deepEqual(state(style,'--a'),entry('host','important'),'no stale generation survives rollback');
});
