import assert from 'node:assert/strict';
import { assertBrowserOutline } from './outline-pixel-contract.mjs';

const panel = '#dossier-tree-lab';
const glowButton = panel + ' .arise-dossier-tree__effects';
const frame = panel + ' .arise-dossier-tree__frame';
const names = {
  surfaces: 'Surface records',
  perimeter: 'Perimeter geometry',
  retired: 'Retired calibration',
  signals: 'Signal records',
  broadcast: 'Broadcast sequence',
  motion: 'Reduced-motion and forced-color reference',
};
const initial = ['surfaces','perimeter','retired','signals'];
const opened = [...initial,'broadcast','motion'];

export function assertDossierTreeReceipt(state, expected) {
  assert.deepEqual(state.root, ['DIV', 'tree', true, true, true], 'real linked native tree and stable DOM');
  assert.deepEqual(state.rows.map(row => row.id), expected.ids, 'actual visible nested rows');
  assert.deepEqual(state.rows.filter(row => row.tabIndex === 0).map(row => row.id), [expected.focused], 'one true roving tab stop');
  assert.deepEqual(state.rows.filter(row => row.selected).map(row => row.id), [expected.selected], 'focus must not make a selection');
  assert.deepEqual(state.rows.filter(row => row.disabled).map(row => row.id), expected.ids.includes('retired') ? ['retired'] : [], 'disabled row stays disabled');
  assert.deepEqual(state.rows.filter(row => row.expanded !== null).map(row => row.expanded), expected.expanded.map(String));
  assert.equal(state.groups, expected.expanded.filter(Boolean).length, 'only expanded vendor groups');
  for (const row of state.rows) {
    assert.equal(row.level, ['surfaces','signals'].includes(row.id) ? '1' : '2', row.id + ' native level');
    assert.equal(row.label, names[row.id], row.id + ' name');
    assert.equal(row.linked, true, row.id + ' linked ID stays on its own row');
  }
  assert.equal(state.controls, 0, 'no competing nested controls within the native tree');
  assert.equal(state.readout, expected.selected, 'local readout tracks selection, not focus');
  assert.equal(state.readoutLabel, names[expected.selected]);
  assert.deepEqual(state.focus, [expected.focused, true, '2px', 'solid'], 'native focus lands on expected row with authored visible outline');
  assert.deepEqual(state.keys.at(-1), { key:expected.lastKey, trusted:true, item:expected.lastKeyOwner }, 'last real trusted input reached expected native owner');
}

function observeDossierTree(selector) {
  const panel = document.querySelector(selector);
  const tree = panel?.querySelector('[role="tree"]');
  if (!tree) throw Error('Dossier Tree route did not render a tree');
  const branches = [...tree.querySelectorAll('[aria-expanded]')].map(node => [node.dataset.dossierItem, node]);
  const find = id => tree.querySelector('[data-dossier-item="' + id + '"]');
  const keys = [];
  const onKey = event => {
    if (!(event.target instanceof Element) || !panel.contains(event.target)) return;
    keys.push({ key:event.key, trusted:event.isTrusted, item:event.target.closest('[data-dossier-item]')?.dataset.dossierItem ?? null });
    if (keys.length > 24) keys.shift();
  };
  panel.addEventListener('keydown', onKey, true);
  const nativeRow = item => item.querySelector(':scope > .arise-dossier-tree__row');
  const snapshot = () => {
    const rowNodes = [...tree.querySelectorAll('[role="treeitem"]')];
    const focus = rowNodes.find(item => item === document.activeElement);
    const ring = focus && getComputedStyle(nativeRow(focus));
    const readout = panel.querySelector('[data-dossier-readout]');
    const label = tree.getAttribute('aria-labelledby');
    const description = tree.getAttribute('aria-describedby');
    return {
      root: [tree.tagName, tree.getAttribute('data-slot'), tree.isConnected,
        panel.querySelector('[role="tree"]') === tree && branches.every(([id,node]) => find(id) === node),
        document.getElementById(label)?.textContent === 'Dossier Tree Lab' && panel.contains(document.getElementById(description))],
      rows: rowNodes.map(item => {
        const linked = document.getElementById(item.getAttribute('aria-labelledby'));
        return { id:item.dataset.dossierItem, level:item.getAttribute('aria-level'), label:linked?.textContent,
          linked:!!linked && nativeRow(item)?.contains(linked) === true, expanded:item.getAttribute('aria-expanded'),
          tabIndex:item.tabIndex, selected:item.getAttribute('aria-selected') === 'true', disabled:item.getAttribute('aria-disabled') === 'true' };
      }),
      groups: tree.querySelectorAll('[role="group"][data-slot="tree-group"]').length,
      controls: tree.querySelectorAll('a[href],button,input,select,textarea,[contenteditable]').length,
      readout: readout?.dataset.dossierReadout, readoutLabel: readout?.querySelector('h3')?.textContent,
      focus: focus ? [focus.dataset.dossierItem, focus.matches(':focus-visible'), ring.outlineWidth, ring.outlineStyle] : null,
      keys: [...keys],
    };
  };
  const layout = () => {
    const rect = node => { const { left, right, top, bottom, height } = node.getBoundingClientRect(); return { left, right, top, bottom, height }; };
    const chrome = panel.querySelector('.arise-dossier-tree__frame');
    const button = panel.querySelector('button');
    const indicator = tree.querySelector('[data-slot="tree-indicator"] > span');
    const focus = tree.contains(document.activeElement) ? nativeRow(document.activeElement) : null;
    const selection = tree.querySelector('[aria-selected="true"] > .arise-dossier-tree__row');
    const probe = document.createElement('span');
    probe.style.cssText = 'position:absolute;visibility:hidden;forced-color-adjust:none;';
    panel.append(probe);
    const color = token => { probe.style.color = token; return getComputedStyle(probe).color; };
    const system = { highlight:color('Highlight'), text:color('CanvasText') };
    probe.remove();
    const itemRows = [...tree.querySelectorAll('[role="treeitem"]')].map(item => {
      const row = nativeRow(item), box = rect(row);
      const name = row.querySelector('.arise-dossier-tree__label');
      const target = document.elementFromPoint((box.left+box.right)/2,(box.top+box.bottom)/2);
      const text = document.createRange(); text.selectNodeContents(name);
      const lines = new Set([...text.getClientRects()].map(rect => Math.round(rect.top))).size;
      return { id:item.dataset.dossierItem, ...box, hit:!!target && row.contains(target),
        wraps:getComputedStyle(name).overflowWrap, lines, labelFits:name.scrollWidth <= name.clientWidth + 1 };
    });
    return {
      viewport:innerWidth, client:document.documentElement.clientWidth,
      panel:rect(panel), layoutWidth:panel.clientWidth, scrollWidth:panel.scrollWidth,
      button:[button.tagName,button.type,button.getAttribute('aria-pressed'),rect(button).height],
      normalNavLinks:document.querySelectorAll('[data-showcase-family] a[href="/about"]').length,
      overlay:getComputedStyle(chrome).pointerEvents, filter:getComputedStyle(chrome).filter,
      frameInk:getComputedStyle(chrome,'::before').backgroundColor,
      clip:getComputedStyle(chrome,'::before').clipPath,
      transition:getComputedStyle(indicator).transitionDuration,
      forced:matchMedia('(forced-colors: active)').matches,
      reduced:matchMedia('(prefers-reduced-motion: reduce)').matches,
      ring:focus && getComputedStyle(focus).outlineColor,
      selectedEdge:selection && getComputedStyle(selection).borderInlineStartColor,
      system, rows:itemRows,
    };
  };
  window.__ariseDossierTreeObservation = { snapshot, layout, stop:() => panel.removeEventListener('keydown', onKey, true) };
}

export async function assertDossierTreeBrowser({ send, evaluate, viewport, setMedia, visit, click, poll, settle, tab }) {
  const read = () => evaluate('window.__ariseDossierTreeObservation.snapshot()');
  const layout = async () => {
    await evaluate('document.querySelector(' + JSON.stringify(panel) + ').scrollIntoView({block:"center",inline:"nearest",behavior:"instant"})');
    await settle();
    return evaluate('window.__ariseDossierTreeObservation.layout()');
  };
  const key = async name => {
    const code = { ArrowUp:38, ArrowDown:40, ArrowRight:39, ArrowLeft:37, Enter:13, Space:32, Home:36, End:35 }[name];
    const args = { key:name === 'Space' ? ' ' : name, code:name, windowsVirtualKeyCode:code, nativeVirtualKeyCode:code };
    await send('Input.dispatchKeyEvent', { type:'keyDown', ...args });
    await send('Input.dispatchKeyEvent', { type:'keyUp', ...args });
  };
  const check = (focused, selected, ids, expanded, lastKey, lastKeyOwner) =>
    poll('Dossier Tree ' + lastKey + ' → ' + focused, async () => {
      assertDossierTreeReceipt(await read(), { focused, selected, ids, expanded, lastKey, lastKeyOwner });
      return true;
    });
  const checkLayout = (state, width) => {
    assert.equal(state.viewport,width);
    assert.ok(state.panel.left >= 4 && state.panel.right <= state.client - 4, 'paint sampling gutter at both viewport edges');
    assert.ok(state.scrollWidth <= state.layoutWidth + 1, 'no horizontal lab overflow');
    assert.ok(state.normalNavLinks > 0, 'original versioned Navigation Menu still mounted');
    assert.equal(state.overlay,'none','decorative frame does not catch input');
    assert.match(state.clip,/^polygon\(evenodd,/,'same real cut outline');
    assert.deepEqual(state.button.slice(0,2),['BUTTON','button']);
    assert.ok(state.button[3]>=44,'Frame glow is a comfortably clickable native button');
    for (const row of state.rows) {
      assert.ok(row.height >= 44 && row.left >= state.panel.left && row.right <= state.panel.right,
        row.id + ': in-frame accessible row size');
      assert.equal(row.wraps,'anywhere');
      assert.equal(row.labelFits,true,row.id + ': wrapped label remains inside its row');
      if (width === 320 && row.id === 'motion') assert.ok(row.lines >= 2, 'the real long label wraps rather than clipping');
      assert.equal(row.hit,true,row.id + ': real hit target is not covered');
    }
  };
  try {
    for (const width of [1440,320]) {
      await viewport(width);
      await setMedia(false,false);
      await visit('/ui/navigation-menu','!!document.querySelector("#dossier-tree-lab [role=tree]") && !!document.querySelector("[data-showcase-family] a[href=\\\"/about\\\"]")');
      await evaluate('(' + observeDossierTree.toString() + ')(' + JSON.stringify(panel) + ')');
      try {
        const baseline = await layout();
        checkLayout(baseline,width);
        assert.equal(baseline.filter,'none');
        assert.equal(baseline.transition,'0s');
        await assertBrowserOutline(send,evaluate,{selector:frame,cuts:[12,12,12,12],stroke:1,scroll:false});
        await click(glowButton);
        await poll('optional Dossier glow without tree remount',async () => {
          const powered = await layout();
          assert.equal(powered.button[2],'true');
          assert.match(powered.filter,/^drop-shadow\(/);
          assert.ok(parseFloat(powered.transition)>0);
          return true;
        });
        await evaluate('document.querySelector(' + JSON.stringify(glowButton) + ').focus()');
        await tab();
        await check('perimeter','perimeter',initial,[true,false],'Tab',null);
        await key('ArrowDown');
        await check('signals','perimeter',initial,[true,false],'ArrowDown','perimeter');
        await key('ArrowRight');
        await check('signals','perimeter',opened,[true,true],'ArrowRight','signals');
        await key('ArrowRight');
        await check('broadcast','perimeter',opened,[true,true],'ArrowRight','signals');
        await key('Enter');
        await check('broadcast','broadcast',opened,[true,true],'Enter','broadcast');
        await key('End');
        await check('motion','broadcast',opened,[true,true],'End','broadcast');
        await key('Space');
        await check('motion','motion',opened,[true,true],' ','motion');
        checkLayout(await layout(),width);
        if (width === 320) {
          await setMedia(false,true);
          const reduced = await layout();
          assert.equal(reduced.reduced,true);
          assert.equal(reduced.filter,'none');
          assert.equal(reduced.transition,'0s');
          await check('motion','motion',opened,[true,true],' ','motion');
          await setMedia(true,false);
          const forced = await layout();
          checkLayout(forced,width);
          assert.equal(forced.forced,true);
          assert.equal(forced.filter,'none');
          assert.equal(forced.transition,'0s');
          assert.equal(forced.ring,forced.system.highlight);
          assert.equal(forced.selectedEdge,forced.system.highlight);
          assert.equal(forced.frameInk,forced.system.text);
          await check('motion','motion',opened,[true,true],' ','motion');
        }
        await key('Home');
        await check('surfaces','motion',opened,[true,true],'Home','motion');
        await key('ArrowLeft');
        await check('surfaces','motion',['surfaces','signals','broadcast','motion'],[false,true],'ArrowLeft','surfaces');
      } finally {
        await evaluate('window.__ariseDossierTreeObservation.stop(); delete window.__ariseDossierTreeObservation');
      }
    }
  } finally {
    await setMedia(false,false);
    await viewport(1440);
  }
}
