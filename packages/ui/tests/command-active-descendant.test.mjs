import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const module = await import('../../../src/ui/components/_shared/command-active-descendant.ts').catch(error => {
  if (error.code === 'ERR_MODULE_NOT_FOUND' && error.url?.endsWith('/command-active-descendant.ts')) return undefined;
  throw error;
});

function matches(element, selectors) {
  return selectors.split(',').some(selector =>
    [...selector.trim().matchAll(/\[([^=\]]+)(?:="([^"]*)")?\]/g)].every(([, key, value]) =>
      value === undefined ? element.hasAttribute(key) : element.getAttribute(key) === value));
}
class Element {
  constructor(doc, attributes = {}, localName = 'div') {
    this.ownerDocument = doc;
    this.attrs = new Map(Object.entries(attributes));
    this.localName = localName;
    this.parentElement = null;
    this.children = [];
    this.rect = { width: 10, height: 10 };
    this.css = { display: 'block', visibility: 'visible' };
    this.writes = [];
  }
  get isConnected() { return this === this.ownerDocument.body || !!this.parentElement?.isConnected; }
  add(...children) { for (const child of children) { child.parentElement = this; this.children.push(child); } return this; }
  getAttribute(name) { return this.attrs.get(name) ?? null; }
  hasAttribute(name) { return this.attrs.has(name); }
  setAttribute(name, value) { this.attrs.set(name, value); this.writes.push([name, value]); }
  removeAttribute(name) { this.attrs.delete(name); this.writes.push([name, null]); }
  closest(selectors) { return matches(this, selectors) ? this : this.parentElement?.closest(selectors) ?? null; }
  contains(element) { return element === this || this.children.some(child => child.contains(element)); }
  querySelectorAll(selectors) {
    return this.children.flatMap(child => [ ...(matches(child, selectors) ? [child] : []), ...child.querySelectorAll(selectors) ]);
  }
  getBoundingClientRect() { return this.rect; }
}

function fixture() {
  const observers = [];
  const doc = {
    defaultView: {
      getComputedStyle: element => element.css,
      MutationObserver: class {
        constructor(callback) { this.callback = callback; this.disconnected = false; observers.push(this); }
        observe(root, options) { this.root = root; this.options = options; }
        disconnect() { this.disconnected = true; }
        trigger() { if (!this.disconnected) this.callback([]); }
      },
    },
    querySelectorAll(selector) { return this.body.querySelectorAll(selector); },
    getElementById(id) { return this.querySelectorAll('[id]').find(node => node.getAttribute('id') === id) ?? null; },
  };
  const make = (attrs, tag) => new Element(doc, attrs, tag);
  doc.body = make({});
  const root = make({ 'cmdk-root': '' });
  const input = make({ 'cmdk-input': '', role: 'combobox', 'aria-controls': 'list-a' }, 'input');
  const list = make({ 'cmdk-list': '', role: 'listbox', id: 'list-a' });
  const first = make({ 'cmdk-item': '', role: 'option', 'aria-selected': 'true', 'aria-disabled': 'false', 'data-disabled': 'false', id: 'actual-a' });
  const second = make({ 'cmdk-item': '', role: 'option', 'aria-selected': 'false', id: 'actual-b' });
  list.add(first, second); root.add(input, list); doc.body.add(root);
  return { doc, make, root, input, list, first, second, observers };
}

const link = input => input.getAttribute('aria-activedescendant');

test('active descendant only links the actual selected eligible option, with idempotent attribute writes', () => {
  assert.ok(module, 'missing Command active descendant adapter');
  const f = fixture();
  module.syncCommandActiveDescendant(f.input);
  assert.equal(link(f.input), 'actual-a');
  module.syncCommandActiveDescendant(f.input);
  assert.deepEqual(f.input.writes, [['aria-activedescendant','actual-a']]);
  f.first.setAttribute('aria-selected','false');
  f.second.setAttribute('aria-selected','true');
  module.syncCommandActiveDescendant(f.input);
  assert.equal(link(f.input), 'actual-b');
  f.second.setAttribute('aria-selected','false');
  module.syncCommandActiveDescendant(f.input);
  assert.equal(link(f.input), null);
  module.syncCommandActiveDescendant(f.input);
  assert.deepEqual(f.input.writes, [['aria-activedescendant','actual-a'],['aria-activedescendant','actual-b'],['aria-activedescendant',null]]);
});

test('rejects selected hidden, disabled, missing-id or ambiguous options without choosing another', () => {
  assert.ok(module);
  const invalid = [
    f => f.first.setAttribute('hidden',''),
    f => f.list.setAttribute('inert',''),
    f => f.first.setAttribute('aria-hidden','true'),
    f => { f.first.rect.width=0; },
    f => { f.first.css.visibility='hidden'; },
    f => { f.first.css.display='none'; },
    f => f.first.setAttribute('aria-disabled','true'),
    f => f.first.setAttribute('data-disabled','true'),
    f => f.first.setAttribute('disabled',''),
    f => f.first.removeAttribute('id'),
    f => f.first.setAttribute('id','   '),
    f => f.first.setAttribute('id','one two'),
    f => f.second.setAttribute('aria-selected','true'),
  ];
  for (const change of invalid) {
    const f=fixture(); f.input.setAttribute('aria-activedescendant','old');
    change(f); const selection = f.second.getAttribute('aria-selected');
    module.syncCommandActiveDescendant(f.input);
    assert.equal(link(f.input),null);
    assert.equal(f.second.getAttribute('aria-selected'), selection);
  }
});

test('enforces actual unique document identity, exact aria-controls listbox and nearest command root', () => {
  assert.ok(module);
  for (const change of [
    f => f.input.setAttribute('aria-controls','missing'),
    f => f.input.setAttribute('aria-controls','list-a list-b'),
    f => f.list.setAttribute('role','grid'),
    f => f.list.removeAttribute('cmdk-list'),
    f => f.first.removeAttribute('cmdk-item'),
    f => f.doc.body.add(f.make({ id:'list-a' })),
    f => f.doc.body.add(f.make({ id:'actual-a' })),
    f => { const other=f.make({'cmdk-root':''}); other.add(f.list); f.root.children=f.root.children.filter(x=>x!==f.list); f.doc.body.add(other); },
    f => { const nested=f.make({role:'listbox'}); nested.add(f.first); f.list.children=f.list.children.filter(x=>x!==f.first); f.list.add(nested); },
    f => { const nested=f.make({'cmdk-root':''}); nested.add(f.first); f.list.children=f.list.children.filter(x=>x!==f.first); f.list.add(nested); },
    f => { f.first.ownerDocument={}; },
  ]) {
    const f=fixture(); f.input.setAttribute('aria-activedescendant','old'); change(f);
    module.syncCommandActiveDescendant(f.input);
    assert.equal(link(f.input),null);
  }
  const f=fixture();
  const unrelated=f.make({role:'combobox','aria-activedescendant':'unrelated'},'input');
  f.doc.body.add(unrelated);
  module.syncCommandActiveDescendant(unrelated);
  assert.equal(link(unrelated),'unrelated');
  assert.deepEqual(unrelated.writes,[]);
  const anotherRoot=f.make({'cmdk-root':''});
  const anotherInput=f.make({'cmdk-input':'',role:'combobox','aria-controls':'list-z','aria-activedescendant':'chosen-z'},'input');
  anotherRoot.add(anotherInput); f.doc.body.add(anotherRoot);
  module.syncCommandActiveDescendant(f.input);
  assert.equal(link(anotherInput),'chosen-z');
  assert.deepEqual(anotherInput.writes,[]);
});

test('observer watches only command root and corrects cmdk overwrites, with cleanup and no redundant changes', () => {
  assert.ok(module);
  const f=fixture();
  const stop=module.observeCommandActiveDescendant(f.input);
  assert.equal(link(f.input),'actual-a');
  const [observer]=f.observers;
  assert.equal(observer.root,f.root);
  assert.equal(observer.options.childList,true);
  assert.equal(observer.options.subtree,true);
  for (const attr of ['aria-controls','aria-activedescendant','aria-selected','aria-disabled','hidden','id','style','class','role','cmdk-list','cmdk-item']) {
    assert.ok(observer.options.attributeFilter.includes(attr),attr);
  }
  observer.trigger(); assert.equal(f.input.writes.length,1);
  f.input.removeAttribute('aria-activedescendant'); // cmdk may overwrite the corrected association
  observer.trigger(); assert.equal(link(f.input),'actual-a');
  f.input.setAttribute('aria-controls','unrelated-list');
  observer.trigger(); assert.equal(link(f.input),null);
  f.input.setAttribute('aria-controls','list-a');
  observer.trigger(); assert.equal(link(f.input),'actual-a');
  f.first.setAttribute('aria-selected','false');
  observer.trigger(); assert.equal(link(f.input),null);
  stop(); assert.equal(observer.disconnected,true);
  f.first.setAttribute('aria-selected','true'); observer.trigger(); assert.equal(link(f.input),null);
});

test('default wrapper attaches a real input ref and effect cleanup, rather than changing selection callbacks', () => {
  const source=readFileSync(new URL('../../../src/ui/components/default/command.tsx',import.meta.url),'utf8');
  assert.match(source,/const \[input, setInput\] = React\.useState<HTMLInputElement \| null>\(null\)/);
  assert.match(source,/ref=\{attachInput\}/);
  assert.match(source,/React\.useEffect\(\(\) => input \? observeCommandActiveDescendant\(input\) : undefined, \[input\]\)/);
  assert.match(source,/return forwardCommandInputRef\(ref, node, \(\) => setInput\(current => current === node \? null : current\)\)/);
  const refSource = readFileSync(new URL('../../../src/ui/components/_shared/command-active-descendant.ts',import.meta.url),'utf8');
  assert.match(refSource,/const cleanup: unknown = ref\(node\)/);
  assert.match(refSource,/typeof cleanup === 'function'/);
  assert.match(refSource,/cleanup\(\)/);
  assert.match(refSource,/ref\.current = node/);
});

test('same-root ordinary listbox and option cannot impersonate actual cmdk list/item markers', () => {
  assert.ok(module);
  const f = fixture();
  const ordinaryList = f.make({ id: 'ordinary-list', role: 'listbox' });
  const ordinaryOption = f.make({ id: 'ordinary-option', role: 'option', 'aria-selected': 'true' });
  ordinaryList.add(ordinaryOption); f.root.add(ordinaryList);
  f.input.setAttribute('aria-controls', 'ordinary-list');
  f.input.setAttribute('aria-activedescendant', 'old');
  module.syncCommandActiveDescendant(f.input);
  assert.equal(link(f.input), null);
  ordinaryList.setAttribute('cmdk-list','');
  module.syncCommandActiveDescendant(f.input);
  assert.equal(link(f.input), null, 'ordinary role option lacks cmdk-item');
  ordinaryOption.setAttribute('cmdk-item','');
  module.syncCommandActiveDescendant(f.input);
  assert.equal(link(f.input), 'ordinary-option');
});

test('forwarded callback refs preserve React 19 cleanup and older void/null semantics', () => {
  assert.equal(typeof module.forwardCommandInputRef, 'function');
  const forward = module.forwardCommandInputRef;
  const node = { tag: 'input' };
  const events = [];
  const clear = () => events.push('clear');
  const callback = value => { events.push(value); return () => events.push('user-cleanup'); };
  const cleanup = forward(callback, node, clear);
  assert.equal(typeof cleanup, 'function');
  assert.deepEqual(events, [node]);
  cleanup();
  assert.deepEqual(events, [node, 'clear', 'user-cleanup'], 'callback cleanup replaces synthetic null call');
  events.length = 0;
  const voidCallback = value => { events.push(value); };
  assert.equal(forward(voidCallback, node, clear), undefined);
  assert.equal(forward(voidCallback, null, clear), undefined);
  assert.deepEqual(events, [node, null], 'void callbacks receive the actual detach null');
  const objectRef = { current: null };
  assert.equal(forward(objectRef, node, clear), undefined);
  assert.equal(objectRef.current, node);
  assert.equal(forward(objectRef, null, clear), undefined);
  assert.equal(objectRef.current, null);
  assert.equal(forward(null, node, clear), undefined);
  assert.equal(forward(() => 42, node, clear), undefined, 'ordinary non-cleanup return not invoked');
  assert.deepEqual(events, [node, null], 'absence of cleanup never invokes clear directly');
});
