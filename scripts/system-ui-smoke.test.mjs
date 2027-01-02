import './tests/archive-index-browser.test.mjs';
import './tests/dossier-split-view-browser.test.mjs';
import './tests/meter-resource-status.test.mjs';
import './tests/holo-navigation-browser.test.mjs';
import './tests/tactical-badge-ink.test.mjs';
import './tests/raised-radio-appearance.test.mjs';
import './tests/terminal-window-input-appearance.test.mjs';
import './tests/energy-shield-badge-ink.test.mjs';
import './tests/angular-hover-entry-browser.test.mjs';
import './tests/compact-badge-ink.test.mjs';
import './tests/tech-panel-toggle-browser.test.mjs';
import './tests/matrix-button-browser.test.mjs';
import './tests/honey-dropdown-focus.test.mjs';
import './tests/data-panel-progress-browser.test.mjs';
import './tests/compact-progress-browser.test.mjs';
import './tests/matrix-switch-appearance.test.mjs';
import './tests/data-panel-checkbox-appearance.test.mjs';
import './tests/neon-tooltip-browser.test.mjs';
import './tests/holo-checkbox-browser.test.mjs';
import './tests/circuit-board-accordion-browser.test.mjs';
import './tests/ghost-checkbox-browser.test.mjs';
import './tests/padding-checkbox-appearance.test.mjs';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import test from 'node:test';
import { setTimeout as delay } from 'node:timers/promises';
import { opaqueColor } from './sdk-consumer-browser-contract.mjs';
import { overlaySnapshot, assertOverlaySnapshot, assertOverlayClosed } from './overlay-browser-contract.mjs';
import { assertBrowserOutline, assertBrowserFont, outlineWitnesses, outlinePoints, assertOutlinePixels, assertNaturalEdgeContrast, assertActualNormalPaint, assertForcedFocus, svgStrokeWitnesses, assertBrowserSvgStroke } from './outline-pixel-contract.mjs';
import { VERSIONS } from '../packages/core/src/versions.ts';
import { getLegacyFramePoints } from '../src/pages/legacy-frame-geometry.ts';
import { assertGalleryRouteMotion, recordRouteMotion } from './gallery-route-motion-browser.mjs';
import { assertVercelFieldControls } from './vercel-field-controls-browser-contract.mjs';
import { assertMeterBrowser } from './meter-browser-contract.mjs';
import { assertShowcasePreviewMotion, assertUnreservedGalleryPreviewNotice } from './showcase-preview-motion-browser.mjs';
import { assertHandlerLoadingMotion } from './handler-loading-browser-contract.mjs';
import { assertCardSequentialTabReceipt, withCardSequentialTab } from './card-keyboard-focus-contract.mjs';

import { categories, showcaseSearchAliases, filterShowcaseCategories } from '../src/pages/showcases/showcase-index-filter.ts';

const origin = 'http://127.0.0.1:4173';

test('Vercel discovery returns only existing canonical lab directories', () => {
  const routes = query => filterShowcaseCategories(categories, query, showcaseSearchAliases)
    .flatMap(category => category.components.map(component => '/ui/' + component.slug));
  const canonical = routes('');
  assert.equal(new Set(canonical).size, canonical.length, 'canonical showcase entries must remain unique');
  assert.equal(canonical.length, 48, 'no new directory route or card');
  const vercelRoutes = ['/ui/button-group', '/ui/toggle-group', '/ui/input', '/ui/slider', '/ui/select', '/ui/tabs', '/ui/pagination', '/ui/navigation-menu', '/ui/scroll-area', '/ui/progress'];
  for (const route of vercelRoutes) assert.equal(canonical.filter(link => link === route).length, 1, route);
  assert.deepEqual(routes('Vercel'), vercelRoutes);
  assert.deepEqual(routes(' VERCEL UI SDK '), vercelRoutes);
  for (const [query, route] of [
    ['Operations Toolbar', '/ui/button-group'],
    ['Resource Quantity Lab', '/ui/input'],
    ['Number Input', '/ui/input'],
    ['Local Manifest Picker', '/ui/input'],
    ['Vercel File Input', '/ui/input'],
    ['Resource Meter Lab', '/ui/progress'],
    ['Resonance Range Lab', '/ui/slider'],
    ['Vercel Slider', '/ui/slider'],
    ['Signal Channel Lab', '/ui/select'],
    ['Vercel Combobox', '/ui/select'],
    ['Relay Channels Lab', '/ui/tabs'],
    ['Vercel Tabs', '/ui/tabs'],
    ['Archive Index Lab', '/ui/pagination'],
    ['Vercel Pagination', '/ui/pagination'],
    ['Dossier Split View Lab', '/ui/scroll-area'],
    ['Vercel Resizable', '/ui/scroll-area'],
    ['Dossier Tree Lab', '/ui/navigation-menu'],
    ['Vercel Tree', '/ui/navigation-menu'],
    ['Field Controls Lab', '/ui/toggle-group'],
    ['Field Controls', '/ui/toggle-group'],
    ['System', '/ui/system'],
  ]) assert.deepEqual(routes(query), [route], query);
});

test('the Signal Channel oracle rejects non-native, unlinked or wrongly selected popup receipts', async () => {
  const { assertSignalChannelFrame } = await import('./signal-channel-browser.mjs');
  const contrast = [0,255,255,255], dark = [0,0,0,255];
  const state = {
    same:true,described:true,native:['INPUT','text','combobox','','TEXTAREA','channel','true',-1,true],
    label:['Signal channel',true],width:320,height:900,page:320,forced:false,reduced:true,path:'/ui/select',
    value:'echo',field:'aurora-relay',expanded:'true',triggerTab:-1,data:[['channel','aurora-relay']],
    hit:true,inputBox:[16,220,220,264],focus:true,focusVisible:true,outline:['solid','2px',contrast],inputFill:dark,
    popup:[[16,270,220,372],'listbox',true],options:[['Echo Relay',true],['Echo Gate',false]],
    active:['Echo Gate',false,true,true,contrast,dark],system:[contrast,dark],
  };
  const expected={width:320,forced:false,reduced:true,focused:true,open:true,value:'echo',
    selected:'aurora-relay',options:state.options,active:'Echo Gate'};
  assert.doesNotThrow(()=>assertSignalChannelFrame(state,expected));
  for(const wrong of [
    {...state,same:false},
    {...state,data:[['channel','echo']]},
    {...state,popup:[[16,270,321,372],'listbox',true]},
    {...state,popup:[[16,270,220,372],'listbox',false]},
    {...state,focus:false},
    {...state,active:['Echo Gate',true,true,true,contrast,dark]},
    {...state,active:['Echo Gate',false,true,true,contrast,contrast]},
    {...state,page:321},
  ]) assert.throws(()=>assertSignalChannelFrame(wrong,expected));
});

test('Signal Channel forced paint proves system-role source-over focus, active native text and closed Escape without relaxing contrast', async () => {
  const { assertSignalChannelFrame } = await import('./signal-channel-browser.mjs');
  const highlight=[5,0,72,204],canvas=[255,255,255,255],ink=[0,0,0,255];
  const state={same:true,described:true,native:['INPUT','text','combobox','','TEXTAREA','channel','true',-1,true],label:['Signal channel',true],width:320,height:900,page:305,forced:true,reduced:true,path:'/ui/select',value:'Aurora Relay',field:'aurora-relay',expanded:'true',triggerTab:-1,data:[['channel','aurora-relay']],hit:true,inputBox:[36,614.59375,169,658.59375],focus:true,focusVisible:true,outline:['solid','2px',highlight],inputFill:canvas,popup:[[36,665,169,850],'listbox',true],active:['Aurora Relay',false,true,true,highlight,canvas],system:[highlight,canvas]};
  const expected={width:320,forced:true,reduced:true,focused:true,open:true,value:'Aurora Relay',selected:'aurora-relay',active:'Aurora Relay'};
  
  // Positive focus pixels are exact original Chrome 159 forced capture; the option
  // crop is a classified synthetic control, not claimed as mounted evidence.
  const resolve=(value,rgba)=>[value,rgba];
  const swatches={Highlight:resolve('rgba(5, 0, 73, 0.8)',highlight),HighlightText:resolve('rgb(255, 255, 255)',canvas),
    Canvas:resolve('rgb(255, 255, 255)',canvas),CanvasText:resolve('rgb(0, 0, 0)',ink)};
  const frame={same:true,samePaintHosts:true,input:['INPUT','native-input','combobox-input','combobox'],focused:true,focusVisible:true,forced:true,
    viewport:[320,900,1],inputBox:state.inputBox,expanded:'true',outline:['solid','2px','-2px',...swatches.Highlight],
    fill:swatches.Canvas,border:Object.fromEntries(['top','right','bottom','left'].map(side=>[side,['solid','1px',...swatches.CanvasText]])),
    forcedColorAdjust:'auto',popup:{box:state.popup[0],fill:swatches.Canvas,linked:true},
    active:{node:['DIV','active-row','combobox-item','option'],box:[41,670,164,714],label:'Aurora Relay',linked:true,
      background:swatches.Highlight,color:swatches.HighlightText,forcedColorAdjust:'none',
      text:[{box:[49,685,142,701],color:swatches.HighlightText,label:'Aurora Relay'}]}};
  const actualFill=[55,51,109,255],outer=[4,0,58,255];
  const p=(point,rgba)=>({point,rgba,hit:true});
  const edges=[
    {side:'top',stroke:[p([102,615],outer)],backing:[p([102,620],canvas),p([102,622],canvas)]},
    {side:'right',stroke:[p([167,636],actualFill),p([168,636],outer)],backing:[p([163,636],canvas),p([161,636],canvas)]},
    {side:'bottom',stroke:[p([102,657],actualFill)],backing:[p([102,652],canvas),p([102,650],canvas)]},
    {side:'left',stroke:[p([36,636],outer),p([37,636],actualFill)],backing:[p([42,636],canvas),p([44,636],canvas)]},
  ];
  const option={
    row:[[44,692],[161,692],[102,673],[102,711]].map(point=>p(point,actualFill)),
    backing:[[38,692],[166,692]].map(point=>p(point,canvas)),
    glyphs:[{box:frame.active.text[0].box,count:1488,foreign:0,pixels:[{...p([55,689],canvas),count:2},{...p([57,689],actualFill),count:1486}]}],
  };
  const receipt={before:JSON.parse(JSON.stringify(frame)),after:JSON.parse(JSON.stringify(frame)),final:JSON.parse(JSON.stringify(frame)),swatches:JSON.parse(JSON.stringify(swatches)),png:{dimensions:[320,900],edges,option}};
  const evidence=assertSignalChannelFrame(state,expected,receipt);
  assert.equal(evidence.focus.length,4);
  assert.ok(evidence.focus.every(edge=>edge.minimum>=11.3));
  assert.ok(evidence.active.pairedContrast>=11.3 && evidence.active.text[0].best.ratio>=11.3);
  const mutate=(fn)=>{const r=structuredClone(receipt);fn(r);assert.throws(()=>assertSignalChannelFrame(state,expected,r),{code:'ERR_ASSERTION'},String(fn));};
  for(const fn of [
    r=>{for(const f of [r.before,r.after,r.final]) f.same=false;},
    r=>r.after.inputBox[0]++,
    r=>{for(const f of [r.before,r.after,r.final]) f.samePaintHosts=false;},
    r=>{for(const f of [r.before,r.after,r.final]) f.outline[3]='wrong-role';},
    r=>{for(const f of [r.before,r.after,r.final]) f.border.top[3]=[255,255,255,255];},
    r=>{for(const f of [r.before,r.after,r.final]) f.active.linked=false;},
    r=>{for(const f of [r.before,r.after,r.final]) f.active.color[0]='wrong-role';},
    r=>{for(const f of [r.before,r.after,r.final]) f.active.text[0].color[0]='wrong-role';},
    r=>r.png.dimensions[0]=319,
    r=>r.png.edges.pop(),
    r=>r.png.edges[0].stroke[0].point[1]++,
    r=>r.png.edges[0].stroke[0].rgba=[55,51,109,255],
    r=>r.png.edges[1].stroke[0].rgba=canvas,
    r=>r.png.edges[2].backing[0].rgba=ink,
    r=>r.png.edges[3].stroke[0].hit=false,
    r=>r.png.edges[3].stroke[0].rgba[3]=204,
    r=>r.png.option=null,
    r=>r.png.option.row[0].rgba=canvas,
    r=>r.png.option.backing[0].rgba=ink,
    r=>r.png.option.row[0].hit=false,
    r=>r.png.option.glyphs[0].foreign=1,
    r=>r.png.option.glyphs[0].count=1470,
    r=>r.png.option.glyphs[0].pixels[0].rgba=actualFill,
    r=>r.png.option.glyphs[0].pixels[0].rgba=[255,0,0,255],
    r=>r.png.option.glyphs[0].pixels[0].point=[1,1],
    r=>r.png.option.glyphs[0].pixels[0].count=1,
  ])mutate(fn);
  
  // These keep all role/host/geometry fields consistent and change the actual
  // contrast, so the numeric 3:1 and 4.5:1 limits cannot be bypassed by CSSOM.
  const lowFocus=structuredClone(receipt),lowHighlight=[255,255,255,204];
  lowFocus.swatches.Highlight=['rgba(255, 255, 255, 0.8)',lowHighlight];
  for(const f of [lowFocus.before,lowFocus.after,lowFocus.final]) {
    f.outline=['solid','2px','-2px',...lowFocus.swatches.Highlight];
    f.active.background=lowFocus.swatches.Highlight;
  }
  for(const edge of lowFocus.png.edges) for(const stroke of edge.stroke) {
    const dark=stroke.rgba[0]===outer[0];stroke.rgba=dark?[204,204,204,255]:canvas;
  }
  const lowFocusState={...state,outline:['solid','2px',lowHighlight],active:['Aurora Relay',false,true,true,lowHighlight,canvas],system:[lowHighlight,canvas]};
  assert.throws(()=>assertSignalChannelFrame(lowFocusState,expected,lowFocus),/at least 3:1/);
  const lowInk=structuredClone(receipt);
  lowInk.swatches.HighlightText=['rgb(55, 51, 109)',actualFill];
  for(const f of [lowInk.before,lowInk.after,lowInk.final]) {
    f.active.color=lowInk.swatches.HighlightText;f.active.text[0].color=lowInk.swatches.HighlightText;
  }
  const lowInkState={...state,active:['Aurora Relay',false,true,true,highlight,actualFill],system:[highlight,actualFill]};
  assert.throws(()=>assertSignalChannelFrame(lowInkState,expected,lowInk),/paired against actual composited option fill/);
  assert.throws(()=>assertSignalChannelFrame(state,expected),/physical paint receipt/);
  const closedState={...state,expanded:'false',popup:null,active:null},closedExpected={...expected,open:false,active:undefined};
  const closed={...receipt,before:{...frame,expanded:'false',popup:null,active:null},png:{...receipt.png,option:null}};
  closed.after=structuredClone(closed.before);closed.final=structuredClone(closed.before);
  assert.doesNotThrow(()=>assertSignalChannelFrame(closedState,closedExpected,closed));
  assert.throws(()=>assertSignalChannelFrame(closedState,closedExpected,{...closed,png:{...closed.png,option}}));
  const normalState={...state,forced:false,outline:['solid','2px',ink],active:['Aurora Relay',false,true,true,ink,canvas],system:null};
  assert.doesNotThrow(()=>assertSignalChannelFrame(normalState,{...expected,forced:false}));
  assert.throws(()=>assertSignalChannelFrame({...normalState,outline:state.outline},{...expected,forced:false}),/opaque/);
  assert.throws(()=>assertSignalChannelFrame({...normalState,active:state.active},{...expected,forced:false}),/opaque/);
});

// The strict-port preview's own stdout must announce this exact origin before
// any readiness request. Never mistake an existing process for our test server.
function previewReady(stdout) {
  const plain = stdout.replace(/\x1b\[[0-?]*[ -/]*[@-~]/g, '');
  return /(?:^|\r?\n)[ \t]*(?:➜[ \t]*)?Local:[ \t]*http:\/\/127\.0\.0\.1:4173\/[ \t]*(?:\r?\n|$)/.test(plain);
}

function devToolsPort(text) {
  const first = text.split(/\r?\n/, 1)[0];
  const port = Number(first);
  assert.ok(/^\d{1,5}$/.test(first) && Number.isInteger(port) && port >= 1 && port <= 65535,
    'Invalid DevToolsActivePort');
  return port;
}

function pageSocketUrl(target, port) {
  assert.ok(Number.isInteger(port) && port >= 1 && port <= 65535, 'Invalid DevTools port');
  const url = new URL(target);
  assert.ok(url.protocol === 'ws:' && url.hostname === '127.0.0.1' &&
    Number(url.port || '80') === port && !url.username && !url.password &&
    !url.search && !url.hash && /^\/devtools\/page\/[a-zA-Z0-9_-]+$/.test(url.pathname),
  'DevTools target must be a loopback page socket on the allocated port');
  return url.href;
}

function allShellsInState(values, expected) {
  return Array.isArray(values) && values.length === 7 && values.every(value => value === expected);
}

function assertSnapshot(state, width) {
  assert.equal(state.path, '/ui/system');
  assert.equal(state.heading, 'System UI');
  assert.equal(state.viewport, width);
  assert.ok(state.clientWidth > 0 && state.clientWidth <= width + 1 && state.scrollWidth <= state.clientWidth + 1,
    'horizontal document overflow: ' + JSON.stringify(state));
  assert.deepEqual(state.navLinks, ['/', '/panels', '/elements', '/ui'], 'missing or unexpected navigation links');
  assert.equal(state.bounds.length, 5, 'missing showcase or navigation bounds');
  for (const [left, right] of state.bounds) {
    assert.ok(Number.isFinite(left) && Number.isFinite(right) &&
      left >= -1 && right <= width + 1 && right <= state.clientWidth + 1 && right > left,
      'element outside viewport: ' + JSON.stringify({ width, left, right }));
  }
  assert.equal(state.scrollY, 0, 'snapshot must start at top of page');
  assert.ok(Number.isFinite(state.navBottom) && Number.isFinite(state.contentTop) &&
    state.navBottom > 0 && state.navBottom <= state.contentTop + 1, 'navigation covers showcase content');
  const labels = ['DASHBOARD', 'PANELS', 'ELEMENTS', 'SHOWCASES'];
  assert.equal(state.navTargets.length, labels.length, 'missing navigation targets');
  let previousRight = 0;
  for (const [i, target] of state.navTargets.entries()) {
    assert.equal(target.label, labels[i], 'unexpected navigation label');
    assert.equal(target.name, labels[i], 'unexpected navigation label or accessible name');
    assert.equal(target.visible, true, 'missing visible navigation label: ' + labels[i]);
    assert.equal(target.hit, true, 'obscured navigation target: ' + labels[i]);
    const { left, right, top, bottom } = target;
    assert.ok([left, right, top, bottom].every(Number.isFinite) &&
      left >= -1 && right <= state.clientWidth + 1 && right > left &&
      top >= -1 && bottom <= state.navBottom + 1 && bottom > top,
    'navigation target is outside its bounds');
    if (width < 640) {
      assert.ok(right - left >= 44 && bottom - top >= 44,
        'navigation target is below 44px at narrow width: ' + labels[i]);
    }
    assert.ok(left >= previousRight - 1, 'overlapping navigation targets');
    previousRight = right;
  }
  assert.deepEqual(state.measurementRoles, { meters: 1, progressbars: 1 }, 'readiness is not task progress');
  assert.ok(state.readiness, 'missing Field status Readiness meter');
  const { left, right, trackWidth, indicatorWidth, ...reading } = state.readiness;
  assert.deepEqual(reading, {
    tag: 'DIV', role: 'meter', tabIndex: -1, name: 'Readiness',
    min: '0', max: '100', now: '72', text: '72%', visible: '72%', valueHidden: 'true', indicatorHidden: 'true',
  }, 'missing readable noninteractive readiness measurement');
  assert.ok([left, right, trackWidth, indicatorWidth].every(Number.isFinite)
    && left >= -1 && right <= state.clientWidth + 1 && right > left
    && trackWidth > 0 && Math.abs(indicatorWidth - trackWidth * 0.72) <= 1,
    'actual 72% readiness fill and track must fit the visible field panel');
  assert.deepEqual(state.objective, { min: '0', max: '100', now: '50', text: '2 of 4 tasks complete' });
}

function assertFrameState(state, effects, forced, reduced) {
  assert.equal(state.forced, forced, 'unexpected forced-colors match');
  assert.equal(state.reduced, reduced, 'unexpected reduced-motion match');
  assert.ok(allShellsInState(state.effects, effects), 'unexpected shell effects attributes');
  assert.equal(state.frames.length, 7, 'missing frame snapshots');
  for (const filters of state.frames) {
    assert.equal(filters.length, 1, 'expected exactly one immediate frame per shell');
    if (effects === 'on' && !forced && !reduced) {
      assert.match(filters[0], /^drop-shadow\(.+\)$/, 'missing computed glow filter');
    } else {
      assert.equal(filters[0], 'none', 'decorative glow must be suppressed');
    }
  }
}

function assertFocusSnapshot(state, label) {
  assert.equal(state.active, true, label + ': not the active element');
  assert.equal(state.visible, true, label + ': missing :focus-visible');
  assert.equal(state.width, '2px', label + ': unexpected outline width');
  assert.equal(state.style, 'solid', label + ': unexpected outline style');
  assert.equal(state.offset, '3px', label + ': unexpected outline offset');
  assert.ok(typeof state.expectedColor === 'string' && state.expectedColor.length > 0,
    label + ': missing expected outline color');
  assert.equal(state.color, state.expectedColor, label + ': unexpected outline color');
}

function assertInventorySnapshot(state, selected, requireKeyboardFocus = false) {
  assert.equal(state.label, 'Completion grant preview');
  assert.deepEqual(state.items.map(item => item.id), ['merit','token']);
  assert.deepEqual(state.items.map(item => item.checked), ['merit','token'].map(id=>id===selected));
  assert.ok(state.items[0].name);
  assert.equal(state.items[1].name,state.items[0].name);
  for(const item of state.items) {
    assert.equal(item.type,'radio');
    assert.equal(item.value,item.id);
    assert.equal(item.labelLinked,true);
    assert.equal(item.detailLinked,true);
    assert.ok(Number.isFinite(item.left)&&Number.isFinite(item.right)&&item.left>=-1&&item.right<=state.clientWidth+1&&item.right>item.left,'inventory tile overflow');
    assert.ok(item.height>=44,'inventory tile below 44px');
  }
  const detail = selected==='merit'?'25 merit points':'Archive access token';
  assert.equal(state.selectedDetail,detail);
  const description = selected==='merit'
    ? 'Illustrative merit points; not issued by this preview.'
    : 'Illustrative access token; not issued by this preview.';
  assert.equal(state.description,description);
  if(requireKeyboardFocus) {
    assert.equal(state.focus,selected);
    assert.equal(state.focusVisible,true);
    assert.equal(state.outlineWidth,'2px');
    assert.equal(state.outlineStyle,'solid');
    assertFocusSnapshot(state.focusEvidence,'inventory tile');
    assert.ok(opaqueColor(state.focusEvidence.color),'inventory focus outline must have positive opacity');
  }
}

// Chromium's native button Enter default action is driven by its keypress
// character, not just keydown. CDP keyDown without text omits that keypress.
// Space likewise carries its character before the native keyup activation.
function nativeButtonKeyEvents(name) {
  const enter = name === 'Enter';
  assert.ok(enter || name === 'Space', 'unknown native button activation key');
  const keyCode = enter ? 13 : 32;
  const key = { key:enter?'Enter':' ',code:name,windowsVirtualKeyCode:keyCode,nativeVirtualKeyCode:keyCode };
  const text = enter ? '\r' : ' ';
  return [{ type:'keyDown',...key,text,unmodifiedText:text }, { type:'keyUp',...key }];
}

function assertNativeButtonTrace(events, name) {
  const enter = name === 'Enter';
  const order = enter ? ['keydown','keypress','click','keyup'] : ['keydown','keypress','keyup','click'];
  assert.deepEqual(events.map(event=>event.type),order,'native activation sequence: '+JSON.stringify(events));
  assert.ok(events.every(event=>event.trusted),'native activation must be trusted: '+JSON.stringify(events));
  assert.ok(events.filter(event=>event.type!=='click').every(event=>event.key===(enter?'Enter':' ')),
    'unexpected native activation key: '+JSON.stringify(events));
  assert.equal(events[1].charCode,enter?13:32,'missing native activation character');
}

// Browser-side passive witness. No event is created or dispatched by this
// instrumentation; only the CDP keyDown/keyUp pair drives the user action.
function beginNativeButtonTrace(selector) {
  const button = document.querySelector(selector);
  if (!button || button !== document.activeElement) throw Error('Keyboard activation target is not focused');
  if (window.__ariseRelayNativeTrace) throw Error('Previous keyboard trace was not removed');
  const events = [];
  const types = ['keydown','keypress','keyup','click'];
  const capture = event => {
    if (event.target !== button || events.length >= 8) return;
    const keyboard = event instanceof KeyboardEvent;
    events.push({ type:event.type, trusted:event.isTrusted,
      key:keyboard?event.key:null, charCode:keyboard?event.charCode:null });
  };
  for (const type of types) document.addEventListener(type,capture,true);
  window.__ariseRelayNativeTrace = { events, stop() {
    for (const type of types) document.removeEventListener(type,capture,true);
  }};
}

function endNativeButtonTrace() {
  const trace = window.__ariseRelayNativeTrace;
  if (!trace) throw Error('Missing native keyboard activation trace');
  trace.stop();
  delete window.__ariseRelayNativeTrace;
  return trace.events;
}

test('native button activation sends character-bearing Enter and Space and rejects simulated or duplicate clicks', () => {
  assert.equal(typeof nativeButtonKeyEvents, 'function');
  assert.deepEqual(nativeButtonKeyEvents('Enter'), [
    {type:'keyDown',key:'Enter',code:'Enter',windowsVirtualKeyCode:13,nativeVirtualKeyCode:13,text:'\r',unmodifiedText:'\r'},
    {type:'keyUp',key:'Enter',code:'Enter',windowsVirtualKeyCode:13,nativeVirtualKeyCode:13},
  ]);
  assert.deepEqual(nativeButtonKeyEvents('Space'), [
    {type:'keyDown',key:' ',code:'Space',windowsVirtualKeyCode:32,nativeVirtualKeyCode:32,text:' ',unmodifiedText:' '},
    {type:'keyUp',key:' ',code:'Space',windowsVirtualKeyCode:32,nativeVirtualKeyCode:32},
  ]);
  for(const name of ['Enter','Space']) {
    const key = name === 'Enter' ? 'Enter' : ' ';
    const down = {type:'keydown',key,trusted:true,charCode:0};
    const press = {type:'keypress',key,trusted:true,charCode:name==='Enter'?13:32};
    const up = {type:'keyup',key,trusted:true,charCode:0};
    const click = {type:'click',key:null,trusted:true,charCode:null};
    const trace = name==='Enter'?[down,press,click,up]:[down,press,up,click];
    assert.doesNotThrow(()=>assertNativeButtonTrace(trace,name));
    assert.throws(()=>assertNativeButtonTrace(trace.filter(row=>row.type!=='keypress'),name));
    assert.throws(()=>assertNativeButtonTrace(trace.map(row=>row.type==='click'?{...row,trusted:false}:row),name));
    assert.throws(()=>assertNativeButtonTrace([...trace,click],name));
  }
});

test('inventory witness rejects wrong selection, detail and focus or clipped tiles', () => {
  const good = {label:'Completion grant preview', clientWidth:320, selectedDetail:'25 merit points',
    description:'Illustrative merit points; not issued by this preview.',focus:'merit',focusVisible:true,outlineWidth:'2px',outlineStyle:'solid',
    focusEvidence:{active:true,visible:true,width:'2px',style:'solid',offset:'3px',color:'rgb(0, 217, 255)',expectedColor:'rgb(0, 217, 255)' },
    items:[{id:'merit',checked:true,type:'radio',value:'merit',name:'group',labelLinked:true,detailLinked:true,left:10,right:160,height:44},
      {id:'token',checked:false,type:'radio',value:'token',name:'group',labelLinked:true,detailLinked:true,left:170,right:310,height:44}]};
  assert.doesNotThrow(()=>assertInventorySnapshot(good,'merit',true));
  for(const bad of [{...good,selectedDetail:'Archive access token'}, {...good,focus:'token'}, {...good,focusVisible:false},
    {...good,description:'Illustrative access token; not issued by this preview.'},
    {...good,focusEvidence:{...good.focusEvidence,color:'rgba(0, 0, 0, 0)'}},
    {...good,focusEvidence:{...good.focusEvidence,color:'rgba(1, 2, 3, 0)',expectedColor:'rgba(1, 2, 3, 0)'}},
    {...good,focusEvidence:{...good.focusEvidence,color:'rgb(1 2 3 / 0%)',expectedColor:'rgb(1 2 3 / 0%)'}},
    {...good,focusEvidence:{...good.focusEvidence,offset:'0px'}},
    {...good,items:[good.items[0],{...good.items[1],checked:true}]},
    {...good,items:[good.items[0],{...good.items[1],right:350}]},
    {...good,items:[good.items[0],{...good.items[1],detailLinked:false}]},
    {...good,items:[good.items[0],{...good.items[1],labelLinked:false}]},
    {...good,items:[good.items[0],{...good.items[1],name:'other'}]}]) {
    assert.throws(()=>assertInventorySnapshot(bad,'merit',true));
  }
});


function assertNavigationChrome(state) {
  const positiveRect=rect=>Array.isArray(rect)&&rect.length===4&&rect.every(Number.isFinite)&&rect[0]<rect[2]&&rect[1]<rect[3];
  const inside=(outer,inner)=>inner[0]>=outer[0]-.75&&inner[1]>=outer[1]-.75&&inner[2]<=outer[2]+.75&&inner[3]<=outer[3]+.75;
  const disjoint=(a,b)=>a[2]<=b[0]+.75||b[2]<=a[0]+.75||a[3]<=b[1]+.75||b[3]<=a[1]+.75;
  assert.ok([state.rail,state.brand,state.links].every(positiveRect), 'missing nav rail/brand/links bounds');
  assert.ok(inside(state.rail,state.brand)&&inside(state.rail,state.links),'nav region overflows rail');
  assert.ok(disjoint(state.brand,state.links),'nav brand overlaps links');
  assert.equal(state.parts.length,2,'missing brand mark or caption');
  for(const part of state.parts) {
    assert.ok(positiveRect(part.box)&&positiveRect(part.text)&&inside(state.brand,part.box)&&inside(part.box,part.text),'brand label is clipped or outside its region');
    assert.ok(disjoint(part.text,state.links)&&part.hit,'brand label obscured by navigation');
  }
  assert.deepEqual(state.active,['/ui'],'showcase route must identify exactly one active top navigation link');
}

test('responsive nav canary rejects overlapping 832/900-style tracks, clipped brand and inactive current route', () => {
  const good={rail:[12,10,820,120],brand:[24,24,176,100],links:[192,24,808,100],
    parts:[{box:[24,24,172,48],text:[31,27,112,42],hit:true},{box:[24,56,172,80],text:[28,58,150,77],hit:true}],active:['/ui']};
  assert.doesNotThrow(()=>assertNavigationChrome(good));
  assert.throws(()=>assertNavigationChrome({...good,brand:[24,24,202,100]}),/overlaps links/);
  assert.throws(()=>assertNavigationChrome({...good,parts:[{...good.parts[0],text:[31,27,200,42]},good.parts[1]]}),/clipped/);
  assert.throws(()=>assertNavigationChrome({...good,parts:[{...good.parts[0],hit:false},good.parts[1]]}),/obscured/);
  assert.throws(()=>assertNavigationChrome({...good,active:[]}),/active top navigation/);
});


const cutDistance = (box, cuts, px, py) => {
  const x = px - box.left, y = py - box.top;
  const right = box.width - x, bottom = box.height - y;
  const axis = Math.min(x, y, right, bottom);
  const cut = Math.min(x + y - cuts[0], right + y - cuts[1], right + bottom - cuts[2], x + bottom - cuts[3]) / Math.SQRT2;
  return { axis, distance: Math.min(axis, cut) };
};

// Supersampled ideal paint used only as positive and deliberately bad
// classifier controls. This is not browser execution or a CSS oracle.
function measured(box, cuts, width, witnesses, variant) {
  const coverage = (x, y) => {
    let ink = 0;
    for (let row = 0; row < 8; row++) for (let column = 0; column < 8; column++) {
      const px = x + (column + .5) / 8, py = y + (row + .5) / 8;
      const { axis, distance } = cutDistance(box, cuts, px, py);
      const hit = ({
        ring: distance >= 0 && distance < width,
        thin: distance >= 0 && distance < 2,
        clippedRectangle: distance >= 0 && axis < width,
        detached: distance >= 0 && distance < width && Math.hypot(px - box.left - cuts[0], py - box.top) > 2.5,
        square: axis >= 0 && axis < width,
        flooded: distance >= 0,
      })[variant];
      if (hit) ink++;
    }
    return Math.round(255 * ink / 64);
  };
  return witnesses.map(probe => {
    const values = outlinePoints(probe).map(([x, y]) => coverage(x,y));
    return probe.thickness ? values.reduce((sum, value) => sum + value, 0) : Math.max(...values);
  });
}

test('outline classifier accepts genuine joins at fractional offsets, multiple widths and mixed corners', () => {
  for (const [width, height, cuts, stroke] of [
    [336, 56, [16, 16, 16, 16], 1],
    [69, 44, [8, 8, 0, 0], 1],
    [83, 36, [12, 12, 12, 12], 2],
    [110, 36, [12, 12, 12, 12], 3],
    [36, 36, [18, 18, 18, 18], 1],
    [160, 90, [20, 0, 20, 0], 1],
    [420, 90, [0, 0, 0, 0], 1],
  ]) {
    for (const delta of [0, .1, .23, .5, .67, .9]) {
      const box = { left: 16 + delta, top: 25 + (1 - delta) % 1, width: width + delta, height: height + delta };
      const witnesses = outlineWitnesses(box, cuts, stroke);
      assertOutlinePixels(witnesses, measured(box, cuts, stroke, witnesses, 'ring'), 'synthetic continuous outline');
    }
  }
});

test('outline classifier rejects the historical clipped rectangle, detached join, wrong cut, filled ring and missing paint', () => {
  const box = { left: 31.4, top: 25.6, width: 128.2, height: 42.1 };
  const cuts = [12, 12, 12, 12], stroke = 2;
  const probes = outlineWitnesses(box, cuts, stroke);
  for (const variant of ['clippedRectangle', 'detached', 'square', 'flooded']) {
    assert.throws(() => assertOutlinePixels(probes, measured(box, cuts, stroke, probes, variant), variant), /gap|unexpected paint/);
  }
  const focused = outlineWitnesses(box, cuts, 3);
  assert.throws(() => assertOutlinePixels(focused, measured(box, cuts, 3, focused, 'thin'), 'thin focus'), /has a gap|thickness/);
  assert.throws(() => assertOutlinePixels(probes, probes.map(() => 0), 'no paint'), /has a gap|thickness/);
  assert.throws(() => assertOutlinePixels(probes, [], 'missing image'), /witness count/);
});


test('normal palette witness rejects absent, insufficient or incomplete real-paint contrast',()=>{
  const pair=[[0,0,0],[255,255,255]];
  const good=Array.from({length:4},()=>[pair,pair,pair]);
  assert.deepEqual(assertNaturalEdgeContrast(good,'high contrast'),[21,21,21,21]);
  const flat=good.map((edge,i)=>i===2?[[[71,85,105],[100,116,139]],[[71,85,105],[100,116,139]],[[71,85,105],[100,116,139]]]:edge);
  assert.throws(()=>assertNaturalEdgeContrast(flat,'muted'),/below 3:1/);
  assert.throws(()=>assertNaturalEdgeContrast(good.slice(0,3),'missing side'),/missing edge/);
  assert.throws(()=>assertNaturalEdgeContrast(good.map((edge,i)=>i===2?[]:edge),'missing samples'),/missing edge/);
  assert.throws(()=>assertNaturalEdgeContrast(good.map((edge,i)=>i===1?[...edge,[[NaN,0,0],[0,0,0]]]:edge),'bad RGB'),/invalid RGB/);
});

test('forced keyboard focus witness rejects wrong system paint and invisible outline',async()=>{
  const config={selector:'#real'};
  const state={forced:true,focus:true,color:'rgb(0, 0, 128)',systemColor:'rgb(0, 0, 128)',rgba:[0,0,128,255],stroke:2,outlineStyle:'solid',outlineOffset:1};
  const fake=value=>async()=>value;
  await assert.doesNotReject(assertForcedFocus(fake(state),config));
  for(const bad of [{...state,forced:false},{...state,focus:false},{...state,color:'rgb(0, 0, 0)'},{...state,rgba:[0,0,128,0]},{...state,stroke:1},{...state,outlineStyle:'none'}])
    await assert.rejects(assertForcedFocus(fake(bad),config));
});


const legacyPanelShapes = ['v1','v2','v3','v4','v5','v6','v7'];

test('static Card native keyboard witness rejects nonsequential, synthetic, stale and invisible focus receipts',()=>{
  const good={before:{originalTabIndex:null,tabIndex:0,ordered:true,originActive:true,documentFocused:true},
    keys:[{origin:true,trusted:true,forward:true}],focusIns:[{target:true,fromOrigin:true,trusted:true}],
    after:{sameTarget:true,sameOrigin:true,documentFocused:true,activeTarget:true,focusVisible:true}};
  assert.doesNotThrow(()=>assertCardSequentialTabReceipt(good,'Energy'));
  for(const mutate of [
    r=>{r.before.tabIndex=-1;},r=>{r.before.originActive=false;},r=>{r.before.ordered=false;},
    r=>{r.before.originalTabIndex='0';},r=>{r.before.documentFocused=false;},
    r=>{r.keys=[];},r=>{r.keys[0].origin=false;},r=>{r.keys[0].trusted=false;},r=>{r.keys[0].forward=false;},
    r=>{r.focusIns=[];},r=>{r.focusIns[0].target=false;},r=>{r.focusIns[0].fromOrigin=false;},r=>{r.focusIns[0].trusted=false;},
    r=>{r.focusIns.push({target:true,fromOrigin:true,trusted:true});},r=>{r.after.sameTarget=false;},r=>{r.after.sameOrigin=false;},
    r=>{r.after.documentFocused=false;},r=>{r.after.activeTarget=false;},r=>{r.after.focusVisible=false;},
  ]) {
    const invalid=structuredClone(good);mutate(invalid);
    assert.throws(()=>assertCardSequentialTabReceipt(invalid,'Energy'));
  }
});

// Ideal centered stroke coverage only tests the classifier, not browser paint.
// Deliberate missing diagonal, concave join and flooded width cannot pass.
test('legacy SVG stroke classifier rejects concave gaps and wrong stroke width',()=>{
  const distance=(x,y,a,b)=>{
    const vx=b[0]-a[0],vy=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*vx+(y-a[1])*vy)/(vx*vx+vy*vy)));
    return Math.hypot(x-a[0]-t*vx,y-a[1]-t*vy);
  };
  const measure=(points,probes,mode)=>probes.map(probe=>Math.max(...outlinePoints(probe).map(([x,y])=>{
    let count=0;
    for(let j=0;j<8;j++)for(let i=0;i<8;i++){
      const px=x+(i+.5)/8,py=y+(j+.5)/8;
      const covered=points.some((a,k)=>{
        const b=points[(k+1)%points.length];
        if(mode==='missingDiagonal'&&a[0]!==b[0]&&a[1]!==b[1])return false;
        return distance(px,py,a,b)<(mode==='wide'?3.5:.5);
      });
      if(covered&&!(mode==='missingJoin'&&points.some(([vx,vy])=>Math.hypot(px-vx,py-vy)<2.5)))count++;
    }
    return Math.round(count*255/64);
  })));
  for(const shape of ['v1','v3','v7'])for(const d of [0,.23,.5,.67,.9]){
    const points=getLegacyFramePoints(shape,236+d,192).split(' ').map(p=>p.split(',').map(Number)).map(([x,y])=>[x+12+d,y+25+d]);
    const probes=svgStrokeWitnesses(points);
    assertOutlinePixels(probes,measure(points,probes,'good'),'ideal legacy '+shape);
    for(const bad of ['missingDiagonal','missingJoin','wide'])assert.throws(()=>assertOutlinePixels(probes,measure(points,probes,bad),bad),/gap|unexpected paint/);
  }
});

function legacyPanelsSnapshot() {
  const probe=document.createElement('span');probe.hidden=true;probe.style.forcedColorAdjust='none';document.body.append(probe);
  const resolve=color=>{probe.style.color=color;return getComputedStyle(probe).color;};
  const canvas=resolve('Canvas'),canvasText=resolve('CanvasText');probe.remove();
  const frames=[...document.querySelectorAll('main [data-legacy-frame]')].map(frame=>{
    const box=frame.getBoundingClientRect(),svg=frame.querySelector('svg'),polygon=svg?.querySelector('polygon');
    const svgBox=svg?.getBoundingClientRect(),style=polygon?getComputedStyle(polygon):null;
    return {shape:frame.dataset.legacyFrame,left:box.left,right:box.right,width:box.width,height:box.height,
      svgWidth:svgBox?.width,svgHeight:svgBox?.height,points:polygon?.getAttribute('points'),
      pointerEvents:getComputedStyle(frame).pointerEvents,ariaHidden:frame.getAttribute('aria-hidden'),vectorEffect:polygon?.getAttribute('vector-effect'),fill:style?.fill,stroke:style?.stroke,strokeWidth:style?.strokeWidth};
  });
  return {frames,viewport:innerWidth,forced:matchMedia('(forced-colors: active)').matches,canvas,canvasText};
}

function assertLegacyPanels(state,width,forced) {
  assert.equal(state.viewport,width);assert.equal(state.forced,forced);
  assert.deepEqual(state.frames.map(row=>row.shape),legacyPanelShapes);
  for(const row of state.frames) {
    assert.ok([row.left,row.right,row.width,row.height,row.svgWidth,row.svgHeight].every(Number.isFinite),row.shape+' missing laid-out SVG');
    assert.ok(row.left>=-1&&row.right<=width+1&&row.width>0&&row.height>0,row.shape+' horizontally clipped');
    assert.ok(Math.abs(row.width-row.svgWidth)<.02&&Math.abs(row.height-row.svgHeight)<.02,row.shape+' SVG does not fill observer box');
    assert.equal(row.pointerEvents,'none');assert.equal(row.ariaHidden,'true');assert.equal(row.vectorEffect,'non-scaling-stroke');assert.equal(parseFloat(row.strokeWidth),1);
    const parse=points=>String(points??'').trim().split(/\s+/).map(pair=>pair.split(',').map(Number));
    const actual=parse(row.points),expected=parse(getLegacyFramePoints(row.shape,row.width,row.height));
    assert.equal(actual.length,expected.length,row.shape+' wrong number of points');
    for(let i=0;i<actual.length;i++) assert.ok(actual[i].length===2&&actual[i].every((v,j)=>Number.isFinite(v)&&Math.abs(v-expected[i][j])<.02),row.shape+' stale or malformed polygon coordinate '+i);
    if(forced){assert.equal(row.fill,state.canvas,row.shape+' forced fill not Canvas');assert.equal(row.stroke,state.canvasText,row.shape+' forced stroke not CanvasText');assert.notEqual(row.fill,row.stroke,row.shape+' invisible forced stroke');}
  }
}

test('legacy SVG layout canary rejects stale points, clipped bounds, intercepted input and missing forced-color contrast',()=>{
  const good={viewport:320,forced:true,canvas:'rgb(255, 255, 255)',canvasText:'rgb(0, 0, 0)',frames:legacyPanelShapes.map(shape=>({shape,left:12,right:308,width:296,height:192,svgWidth:296,svgHeight:192,points:getLegacyFramePoints(shape,296,192),pointerEvents:'none',ariaHidden:'true',vectorEffect:'non-scaling-stroke',fill:'rgb(255, 255, 255)',stroke:'rgb(0, 0, 0)',strokeWidth:'1px'}))};
  assert.doesNotThrow(()=>assertLegacyPanels(good,320,true));
  for(const bad of [{points:getLegacyFramePoints('v1',352,192)},{svgWidth:288},{right:330},{pointerEvents:'auto'},{stroke:'rgb(255, 255, 255)'},{points:'NaN,0'}]){
    assert.throws(()=>assertLegacyPanels({...good,frames:[{...good.frames[0],...bad},...good.frames.slice(1)]},320,true));
  }
  assert.throws(()=>assertLegacyPanels({...good,frames:good.frames.slice(1)},320,true));
});


test('actual overlay witness rejects duplicate modal/backdrop, uncovered portal and failed close return',()=>{
  const config={role:'dialog',title:'Title',description:'Description',paint:true,shape:'angular'};
  const modal={role:'dialog',box:{left:10,top:20,right:300,bottom:110,width:290,height:90},title:'Title',description:'Description',contained:true,portal:true,focused:true,display:'grid',visibility:'visible',opacity:1,clipPath:'polygon(0 0, 100% 0, 100% 100%)',radius:0,border:0,backdropHit:true,handles:0};
  const backdrop={state:'open',display:'block',visibility:'visible',opacity:1,background:'rgba(0,0,0,0.8)',filter:'none',pointer:'auto',portal:true};
  const good={viewport:[320,900],roles:1,open:1,backdrops:[backdrop],triggerFocused:false,modal};
  assert.doesNotThrow(()=>assertOverlaySnapshot(good,config));
  // A caller-owned Slot deliberately uses a native border; it must not be
  // clipped or lose the stroke while ordinary unslotted Angular stays polygonal.
  const native={...good,modal:{...modal,clipPath:'none',border:2,borderStyle:'solid',borderColor:'rgb(40,200,220)'}};
  const nativeConfig={...config,shape:'angular-native'};
  assert.doesNotThrow(()=>assertOverlaySnapshot(native,nativeConfig));
  for(const bad of [{clipPath:modal.clipPath},{border:0},{borderStyle:'none'},{borderColor:'rgba(0,0,0,0)'}])
    assert.throws(()=>assertOverlaySnapshot({...native,modal:{...native.modal,...bad}},nativeConfig));
  for(const bad of [
    {...good,roles:2},{...good,open:2},{...good,backdrops:[backdrop,backdrop]},
    {...good,modal:{...modal,description:undefined}},{...good,modal:{...modal,portal:false}},
    {...good,modal:{...modal,focused:false}},{...good,modal:{...modal,backdropHit:false}},
    {...good,modal:{...modal,clipPath:'none'}},{...good,backdrops:[{...backdrop,pointer:'none'}]},
    {...good,backdrops:[{...backdrop,background:'rgba(0,0,0,0)'}]},
  ]) assert.throws(()=>assertOverlaySnapshot(bad,config));
  const closed={viewport:[320,900],roles:0,open:0,backdrops:[],triggerFocused:true};
  assert.doesNotThrow(()=>assertOverlayClosed(closed));
  assert.throws(()=>assertOverlayClosed({...closed,backdrops:[backdrop]}));
  assert.throws(()=>assertOverlayClosed({...closed,triggerFocused:false}));
});

function validSnapshot() {
  const labels = ['DASHBOARD', 'PANELS', 'ELEMENTS', 'SHOWCASES'];
  return {
    path: '/ui/system', heading: 'System UI', viewport: 320, clientWidth: 320, scrollWidth: 320,
    scrollY: 0, navBottom: 94, contentTop: 128,
    navLinks: ['/', '/panels', '/elements', '/ui'],
    bounds: [[0, 320], [24, 88], [92, 156], [160, 224], [228, 292]],
    navTargets: labels.map((label, i) => ({
      label, name: label, visible: true, hit: true,
      left: 24 + i * 68, right: 88 + i * 68, top: 24, bottom: 68,
    })),
    measurementRoles: { meters: 1, progressbars: 1 },
    readiness: {
      tag: 'DIV', role: 'meter', tabIndex: -1, name: 'Readiness',
      min: '0', max: '100', now: '72', text: '72%', visible: '72%', valueHidden: 'true', indicatorHidden: 'true',
      left: 16, right: 304, trackWidth: 200, indicatorWidth: 144,
    },
    objective: { min: '0', max: '100', now: '50', text: '2 of 4 tasks complete' },
  };
}

test('snapshot checks reject overflow, forged readiness geometry and incorrect accessible readings', () => {
  const good = validSnapshot();
  assert.doesNotThrow(() => assertSnapshot(good, 320));
  assert.throws(() => assertSnapshot({ ...good, scrollWidth: 380 }, 320), /horizontal document overflow/);
  assert.throws(() => assertSnapshot({ ...good, bounds: [[-20, 320], ...good.bounds.slice(1)] }, 320), /element outside viewport/);
  assert.throws(() => assertSnapshot({ ...good, clientWidth: 280, scrollWidth: 280 }, 320), /element outside viewport/);
  assert.throws(() => assertSnapshot({ ...good, navLinks: ['/'] }, 320), /missing or unexpected navigation links/);
  assert.throws(() => assertSnapshot({ ...good, bounds: good.bounds.slice(0, 4) }, 320), /missing showcase or navigation bounds/);
  assert.throws(() => assertSnapshot({ ...good, measurementRoles: { meters: 0, progressbars: 2 } }, 320), /not task progress/);
  for (const different of [{ now: '0' }, { name: undefined }, { role: 'progressbar' }, { tabIndex: 0 }, { valueHidden: 'false' }]) {
    assert.throws(() => assertSnapshot({ ...good, readiness: { ...good.readiness, ...different } }, 320), /noninteractive readiness/);
  }
  for (const different of [{ right: 348 }, { trackWidth: 0 }, { indicatorWidth: 100 }]) {
    assert.throws(() => assertSnapshot({ ...good, readiness: { ...good.readiness, ...different } }, 320), /72% readiness fill/);
  }
  assert.throws(() => assertSnapshot({ ...good, objective: { ...good.objective, text: '50%' } }, 320));
});

test('navigation checks reject obscured content, missing visible labels and undersized or overlapping targets', () => {
  const good = validSnapshot();
  const updateTarget = (i, update) => ({
    ...good, navTargets: good.navTargets.map((target, j) => j === i ? { ...target, ...update } : target),
  });
  assert.throws(() => assertSnapshot({ ...good, scrollY: 30 }, 320), /top of page/);
  assert.throws(() => assertSnapshot({ ...good, contentTop: 80 }, 320), /navigation covers/);
  assert.throws(() => assertSnapshot(updateTarget(0, { visible: false }), 320), /visible navigation label/);
  assert.throws(() => assertSnapshot(updateTarget(0, { name: 'D' }), 320), /navigation label/);
  assert.throws(() => assertSnapshot(updateTarget(0, { hit: false }), 320), /obscured navigation target/);
  assert.throws(() => assertSnapshot(updateTarget(0, { bottom: 50 }), 320), /44px/);
  assert.throws(() => assertSnapshot(updateTarget(0, { right: 100 }), 320), /overlapping navigation/);
});

const goodEffects = (filter = 'drop-shadow(rgb(0, 217, 255) 0px 0px 5px)') =>
  ({ effects: Array(7).fill('on'), frames: Array.from({ length: 7 }, () => [filter]),
    forced: false, reduced: false });

test('paint checks require actual frame filters and observed media, not just data attributes', () => {
  assert.doesNotThrow(() => assertFrameState(goodEffects(), 'on', false, false));
  assert.throws(() => assertFrameState(goodEffects('none'), 'on', false, false), /glow filter/);
  assert.throws(() => assertFrameState({ ...goodEffects(), frames: Array.from({ length: 7 }, () => []) }, 'on', false, false), /immediate frame/);
  assert.throws(() => assertFrameState(goodEffects('none'), 'on', true, false), /forced-colors/);
  assert.doesNotThrow(() => assertFrameState({ ...goodEffects('none'), forced: true }, 'on', true, false));
  assert.throws(() => assertFrameState({ ...goodEffects(), forced: true }, 'on', true, false), /suppressed/);
  assert.doesNotThrow(() => assertFrameState({ ...goodEffects('none'), reduced: true }, 'on', false, true));
  assert.throws(() => assertFrameState(goodEffects('none'), 'on', false, true), /reduced-motion/);
  assert.doesNotThrow(() => assertFrameState({ ...goodEffects('none'), effects: Array(7).fill('off') }, 'off', false, false));
});

test('focus checks reject lost focus, absent focus-visible, missing outlines and wrong colors', () => {
  const focus = { active: true, visible: true, width: '2px', style: 'solid', offset: '3px',
    color: 'rgb(1, 2, 3)', expectedColor: 'rgb(1, 2, 3)' };
  assert.doesNotThrow(() => assertFocusSnapshot(focus, 'fixture'));
  assert.throws(() => assertFocusSnapshot({ ...focus, active: false }, 'fixture'), /active element/);
  assert.throws(() => assertFocusSnapshot({ ...focus, visible: false }, 'fixture'), /focus-visible/);
  assert.throws(() => assertFocusSnapshot({ ...focus, width: '0px' }, 'fixture'), /outline width/);
  assert.throws(() => assertFocusSnapshot({ ...focus, style: 'none' }, 'fixture'), /outline style/);
  assert.throws(() => assertFocusSnapshot({ ...focus, offset: '0px' }, 'fixture'), /outline offset/);
  assert.throws(() => assertFocusSnapshot({ ...focus, color: 'rgb(4, 5, 6)' }, 'fixture'), /outline color/);
  assert.throws(() => assertFocusSnapshot({ ...focus, color: '', expectedColor: '' }, 'fixture'), /expected outline color/);
});

test('readiness and DevTools identity checks reject the wrong service or target', () => {
  assert.equal(previewReady('  ➜  Local:   http://127.0.0.1:4173/\n'), true);
  assert.equal(previewReady('  \x1b[32m➜\x1b[0m  \x1b[1mLocal\x1b[0m:   http://127.0.0.1:4173/\n'), true);
  for (const output of ['http://127.0.0.1:4173/', 'Local: http://127.0.0.1:4174/\n',
    'Local: http://localhost:4173/\n', 'Local: http://127.0.0.1:4173/other\n']) {
    assert.equal(previewReady(output), false, output);
  }
  assert.equal(devToolsPort('43210\n/devtools/browser/fixture\n'), 43210);
  for (const value of ['', '0\n', '65536\n', '1e2\n', ' 123\n']) assert.throws(() => devToolsPort(value));
  assert.equal(pageSocketUrl('ws://127.0.0.1:43210/devtools/page/fixture', 43210),
    'ws://127.0.0.1:43210/devtools/page/fixture');
  for (const target of ['ws://127.0.0.1:43211/devtools/page/fixture',
    'ws://localhost:43210/devtools/page/fixture', 'wss://127.0.0.1:43210/devtools/page/fixture',
    'ws://u@127.0.0.1:43210/devtools/page/fixture', 'ws://127.0.0.1:43210/devtools/browser/id',
    'ws://127.0.0.1:43210/devtools/page/id?x=1']) assert.throws(() => pageSocketUrl(target, 43210));
});

test('effects check requires all seven restored surfaces instead of a vacuous match', () => {
  assert.equal(allShellsInState(Array(7).fill('on'), 'on'), true);
  for (const values of [[], Array(6).fill('on'), Array(8).fill('on'),
    ['off', ...Array(6).fill('on')]]) assert.equal(allShellsInState(values, 'on'), false);
});

async function stopProcess(child, exited, command, pause = delay) {
  if (!exited()) child.kill('SIGTERM');
  for (let i = 0; i < 20 && !exited(); i++) await pause(100);
  if (!exited()) child.kill('SIGKILL');
  // A signal request is not termination. Wait for the actual exit before
  // considering the temporary browser profile eligible for removal.
  for (let i = 0; i < 50 && !exited(); i++) await pause(100);
  if (!exited()) throw Error('Process did not exit after SIGKILL: ' + command);
}

test('process cleanup waits after SIGKILL and rejects an unconfirmed exit', async () => {
  const signals = [];
  let postKillWaits = 0, finished = false;
  const child = { kill: signal => signals.push(signal) };
  await stopProcess(child, () => finished, 'fixture', async () => {
    if (signals.includes('SIGKILL') && ++postKillWaits === 3) finished = true;
  });
  assert.deepEqual(signals, ['SIGTERM', 'SIGKILL']);
  assert.equal(postKillWaits, 3);
  await assert.rejects(() => stopProcess({ kill() {} }, () => false, 'fixture', async () => {}),
    /did not exit after SIGKILL/);
});

function launch(command, args) {
  const child = spawn(command, args, { stdio: ['ignore', 'pipe', 'pipe'] });
  let output = '', stdout = '', failure;
  for (const stream of [child.stdout, child.stderr]) {
    stream.on('data', chunk => {
      output = (output + String(chunk)).slice(-4000);
      if (stream === child.stdout) stdout = (stdout + String(chunk)).slice(-4000);
    });
  }
  child.on('error', error => { failure = error; });
  const exited = () => child.exitCode !== null || child.signalCode !== null ||
    (child.pid === undefined && failure !== undefined);
  return {
    stdout: () => stdout,
    check() {
      if (failure || exited()) throw Error('Process failed: ' + command + '\n' + (failure || child.exitCode || child.signalCode) + '\n' + output);
    },
    stop: () => stopProcess(child, exited, command),
  };
}

async function poll(label, fn, health = () => {}) {
  let last;
  const deadline = Date.now() + 20_000;
  while (Date.now() < deadline) {
    health();
    try { last = await fn(); if (last) return last; } catch (error) { last = String(error); }
    await delay(200);
  }
  throw Error('Timed out: ' + label + (last ? ' (' + last + ')' : ''));
}

async function connect(url, onEvent) {
  const socket = new WebSocket(url);
  const pending = new Map();
  let id = 0, connectionError;
  socket.addEventListener('error', () => { connectionError = Error('Chrome DevTools connection error'); });
  socket.addEventListener('message', ({ data }) => {
    const message = JSON.parse(String(data));
    if (!message.id) { onEvent(message); return; }
    const job = pending.get(message.id);
    if (!job) return;
    pending.delete(message.id);
    message.error ? job.reject(Error(JSON.stringify(message.error))) : job.resolve(message.result);
  });
  socket.addEventListener('close', () => {
    for (const job of pending.values()) job.reject(Error('DevTools socket closed'));
    pending.clear();
  });
  try {
    await poll('DevTools connection', () => socket.readyState === WebSocket.OPEN, () => {
      if (connectionError || socket.readyState === WebSocket.CLOSED) throw connectionError || Error('Chrome DevTools socket closed before opening');
    });
  } catch (error) { socket.close(); throw error; }
  function send(method, params = {}) {
    const requestId = ++id;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => { pending.delete(requestId); reject(Error('DevTools timeout: ' + method)); }, 6000);
      pending.set(requestId, {
        resolve(result) { clearTimeout(timer); resolve(result); },
        reject(error) { clearTimeout(timer); reject(error); },
      });
      try { socket.send(JSON.stringify({ id: requestId, method, params })); }
      catch (error) { pending.get(requestId)?.reject(error); pending.delete(requestId); }
    });
  }
  return { send, close: () => socket.close() };
}


function navigationChromeSnapshot() {
  const rail = document.querySelector('.arise-docs-nav-rail');
  const brand = rail?.querySelector('.arise-docs-nav-brand');
  const links = rail?.querySelector('.arise-docs-nav-links');
  const rect = box => box && [box.left,box.top,box.right,box.bottom];
  const bounds = el => rect(el?.getBoundingClientRect());
  const parts=[...(brand?.children??[])].map(el=>{
    const range=document.createRange();
    range.selectNodeContents(el);
    const box=range.getBoundingClientRect();
    const hit=el.contains(document.elementFromPoint(box.left+box.width/2,box.top+box.height/2));
    return {box:bounds(el),text:rect(box),hit};
  });
  return {rail:bounds(rail),brand:bounds(brand),links:bounds(links),parts,
    active:[...(links?.querySelectorAll('a[aria-current="page"]')??[])].map(el=>el.getAttribute('href'))};
}

function pageSnapshot() {
  const preview = document.querySelector('.arise-system-preview');
  const nav = document.querySelector('nav[aria-label="Primary"]');
  const links = [...(nav?.querySelectorAll('a') || [])];
  function targetSnapshot(link) {
    const { left, right, top, bottom, width, height } = link.getBoundingClientRect();
    const label = link.querySelector('span');
    const labelBounds = label?.getBoundingClientRect();
    const style = label && getComputedStyle(label);
    return {
      label: label?.textContent, name: link.getAttribute('aria-label'),
      visible: Boolean(labelBounds && labelBounds.width > 0 && labelBounds.height > 0 &&
        labelBounds.left >= left - 1 && labelBounds.right <= right + 1 &&
        labelBounds.top >= top - 1 && labelBounds.bottom <= bottom + 1 &&
        style.display !== 'none' && style.visibility === 'visible'),
      hit: link.contains(document.elementFromPoint(left + width / 2, top + height / 2)),
      left, right, top, bottom,
    };
  }
  const objective = preview?.querySelector('[role="progressbar"][aria-label="Objective completion"]');
  const meter = preview?.querySelector('.arise-system-preview__readiness');
  const value = meter?.querySelector('[data-slot="meter-value"]');
  const label = meter?.querySelector('[data-slot="meter-label"]');
  const track = meter?.querySelector('[data-slot="meter-track"]');
  const indicator = track?.querySelector('[data-slot="meter-indicator"]');
  const meterLabel = document.getElementById(meter?.getAttribute('aria-labelledby') ?? '');
  const bounds = meter?.getBoundingClientRect();
  return {
    path: location.pathname, heading: preview?.querySelector('h1')?.textContent, viewport: innerWidth,
    clientWidth: document.documentElement.clientWidth, scrollWidth: document.documentElement.scrollWidth,
    scrollY, navBottom: nav?.getBoundingClientRect().bottom, contentTop: preview?.getBoundingClientRect().top,
    navLinks: links.map(el => el.getAttribute('href')), navTargets: links.map(targetSnapshot),
    bounds: [preview, ...links].filter(Boolean).map(el => {
      const { left, right } = el.getBoundingClientRect(); return [left, right];
    }),
    measurementRoles: {
      meters: preview?.querySelectorAll('[role="meter"]').length,
      progressbars: preview?.querySelectorAll('[role="progressbar"]').length,
    },
    readiness: meter && {
      tag: meter.tagName, role: meter.getAttribute('role'), tabIndex: meter.tabIndex,
      name: label && meterLabel === label ? label.textContent?.trim() : undefined,
      min: meter.getAttribute('aria-valuemin'), max: meter.getAttribute('aria-valuemax'),
      now: meter.getAttribute('aria-valuenow'), text: meter.getAttribute('aria-valuetext'),
      visible: value?.textContent?.trim(), valueHidden: value?.getAttribute('aria-hidden'),
      indicatorHidden: indicator?.getAttribute('aria-hidden'),
      left: bounds?.left, right: bounds?.right,
      trackWidth: track?.getBoundingClientRect().width, indicatorWidth: indicator?.getBoundingClientRect().width,
    },
    objective: objective && {
      min: objective.getAttribute('aria-valuemin'), max: objective.getAttribute('aria-valuemax'),
      now: objective.getAttribute('aria-valuenow'), text: objective.getAttribute('aria-valuetext'),
    },
  };
}

function inventorySnapshot() {
  const root=document.querySelector('.arise-system-inventory');
  const group=root?.querySelector('fieldset');
  const label=group?.querySelector('legend');
  const detail=root?.querySelector('.arise-system-inventory__detail');
  const items=[...(group?.querySelectorAll('input[type="radio"]')??[])].map(item=>{
    const tile=item.closest('label');
    const rect=tile?.getBoundingClientRect();
    return {id:item.getAttribute('data-item-id'), checked:item.checked,type:item.type,value:item.value,name:item.name,
      labelLinked:!!(tile&&Array.from(item.labels??[]).includes(tile)),
      detailLinked:!!(detail&&item.getAttribute('aria-controls')===detail.id),
      left:rect?.left,right:rect?.right,height:rect?.height};
  });
  const active=document.activeElement;
  const focusStyle=active&&getComputedStyle(active);
  return {label:label?.textContent,clientWidth:document.documentElement.clientWidth,items,
    selectedDetail:detail?.querySelector('strong')?.textContent,
    description:detail?.querySelector('p:last-child')?.textContent??'',
    focus:active?.getAttribute('data-item-id'),focusVisible:active?.matches(':focus-visible'),
    outlineWidth:focusStyle?.outlineWidth,outlineStyle:focusStyle?.outlineStyle};
}

function fieldExerciseSnapshot() {
  const control = document.querySelector('.arise-system-preview__exercise');
  const button = control?.querySelector('button');
  const live = control?.querySelector('[role="status"]');
  const quest = document.getElementById(button?.getAttribute('aria-controls') ?? '');
  const progress = quest?.querySelector('[role="progressbar"]');
  const rect = button?.getBoundingClientRect();
  const scope = control?.getBoundingClientRect();
  const bounds = rect && scope ? {
    left: rect.left, right: rect.right, top: rect.top, bottom: rect.bottom,
    controlLeft: scope.left, controlRight: scope.right, controlTop: scope.top, controlBottom: scope.bottom,
  } : undefined;
  const buttonStyle = button && getComputedStyle(button);
  return {
    action: button?.textContent?.trim(), native: button?.type === 'button',
    focused: !!button && document.activeElement === button && button.matches(':focus-visible'),
    outline: buttonStyle && [buttonStyle.outlineStyle, buttonStyle.outlineWidth, buttonStyle.outlineColor],
    hit: !!rect && button.contains(document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2)),
    bounds, width: document.documentElement.clientWidth,
    noOverflow: document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1,
    status: live?.textContent, atomic: live?.getAttribute('aria-atomic'),
    readings: [...(control?.querySelectorAll('[data-reading-recorded="true"]') ?? [])].length,
    progress: progress?.getAttribute('aria-valuenow'), progressText: progress?.getAttribute('aria-valuetext'),
    tasks: [...(quest?.querySelectorAll('.arise-system-objective-list li') ?? [])].map(item => item.dataset.state),
    reward: document.querySelector('.arise-system-preview__reward .arise-system-preview__tag')?.textContent,
  };
}

function frameSnapshot() {
  const shells = [...document.querySelectorAll('.arise-system-preview .arise-system-shell')];
  return {
    effects: shells.map(shell => shell.dataset.effects),
    frames: shells.map(shell => [...shell.querySelectorAll(':scope > .arise-system-frame')]
      .map(frame => getComputedStyle(frame).filter)),
    forced: matchMedia('(forced-colors: active)').matches,
    reduced: matchMedia('(prefers-reduced-motion: reduce)').matches,
  };
}

// Browser-side probe only: exercise a consumer's optional root tabIndex
// without adding an unnecessary tab stop to the production showcase.
function focusSnapshot(selector, forceRoot, forced) {
  const element = document.querySelector(selector);
  if (!element) throw Error('Missing focus target: ' + selector);
  const previousFocus = document.activeElement;
  const previousTabIndex = element.getAttribute('tabindex');
  const probe = document.createElement('span');
  probe.hidden = true;
  probe.style.forcedColorAdjust = 'none';
  probe.style.color = forced ? 'Highlight' : 'var(--arise-system-accent)';
  try {
    if (forceRoot) {
      element.tabIndex = -1;
      element.focus({ preventScroll: true });
    }
    (element.localName==='input'?element.parentElement:element).append(probe);
    const style = getComputedStyle(element);
    return {
      active: document.activeElement === element,
      visible: element.matches(':focus-visible'),
      width: style.outlineWidth, style: style.outlineStyle, offset: style.outlineOffset,
      color: style.outlineColor, expectedColor: getComputedStyle(probe).color,
    };
  } finally {
    probe.remove();
    if (forceRoot) {
      if (previousTabIndex === null) element.removeAttribute('tabindex');
      else element.setAttribute('tabindex', previousTabIndex);
      previousFocus?.focus({ preventScroll: true });
    }
  }
}

test('Dossier Tree browser receipt rejects simulated keys, swapped labels and lost ownership', async () => {
  const { assertDossierTreeReceipt } = await import('./dossier-tree-browser.mjs');
  const receipt = {
    root: ['DIV', 'tree', true, true, true], rows: [
      { id:'surfaces', level:'1', label:'Surface records', linked:true, expanded:'true', tabIndex:-1, selected:false, disabled:false },
      { id:'perimeter', level:'2', label:'Perimeter geometry', linked:true, expanded:null, tabIndex:0, selected:true, disabled:false },
      { id:'retired', level:'2', label:'Retired calibration', linked:true, expanded:null, tabIndex:-1, selected:false, disabled:true },
      { id:'signals', level:'1', label:'Signal records', linked:true, expanded:'false', tabIndex:-1, selected:false, disabled:false },
    ], groups:1, controls:0, readout:'perimeter', readoutLabel:'Perimeter geometry',
    focus:['perimeter',true,'2px','solid'], keys:[{ key:'Tab', trusted:true, item:null }],
  };
  const expected = { ids:['surfaces','perimeter','retired','signals'], selected:'perimeter',
    focused:'perimeter', expanded:[true,false], lastKey:'Tab', lastKeyOwner:null };
  assert.doesNotThrow(() => assertDossierTreeReceipt(receipt, expected));
  for (const mutant of [
    { ...receipt, root:['DIV','tree',true,false,true] },
    { ...receipt, rows:receipt.rows.map(row => row.id==='perimeter'?{...row,linked:false}:row) },
    { ...receipt, rows:receipt.rows.map(row => row.id==='retired'?{...row,tabIndex:0}:row) },
    { ...receipt, readout:'surfaces' },
    { ...receipt, keys:[{ key:'Tab', trusted:false, item:null }] },
  ]) assert.throws(() => assertDossierTreeReceipt(mutant, expected), { code:'ERR_ASSERTION' });
});


test('Resonance browser receipt rejects duplicate native fields, swapped bounds, and detached or clipped thumbs', async () => {
  const { assertResonanceReceipt } = await import('./resonance-range-browser.mjs');
  const state = {
    viewport:320, noOverflow:true, panel:[8,200,312,560], routeSliders:21, group:['DIV',true,true], stable:true,
    inputs:[
      {tag:'INPUT',type:'range',label:'Minimum resonance',linked:true,value:25,bounds:[0,50,5],text:'25%',box:[76,251,120,295],hit:true,transition:'0s'},
      {tag:'INPUT',type:'range',label:'Maximum resonance',linked:true,value:70,bounds:[45,100,5],text:'70%',box:[184,251,228,295],hit:true,transition:'0s'},
    ],
    value:['OUTPUT','low high','low high','25% – 70%'], field:['hidden','resonance',true,[['resonance','25/70']]],
    track:[38,269,278,277], indicator:[98,269,206,277],
  };
  assert.doesNotThrow(()=>assertResonanceReceipt(state,320,25,70));
  for(const mutant of [
    {...state,stable:false},
    {...state,noOverflow:false},
    {...state,indicator:[98,269,202,277]},
    {...state,field:['hidden','resonance',true,[['resonance','25'],['resonance','70']]]},
    {...state,inputs:[{...state.inputs[0],bounds:[0,70,5]},state.inputs[1]]},
    {...state,inputs:[state.inputs[0],{...state.inputs[1],hit:false}]},
  ]) assert.throws(()=>assertResonanceReceipt(mutant,320,25,70),{code:'ERR_ASSERTION'});
});


test('Tech forced native focus proof keeps exact source-over width, role, quiet backing and contrast',async()=>{
  const {assertForcedTechFocusStrip}=await import('./tech-panel-accordion-browser.mjs');
  const peer=[255,255,255,255];
  const strip=[peer,[55,51,109,255],[55,51,109,255],peer,peer];
  // Real receipt supplies the observed RGB pixels; 204 alpha is a
  // compositing model here, not a claim about unlogged browser CSSOM alpha.
  const proof={
    active:true,sameHost:true,forced:true,box:[10,20,200,66],
    viewport:[320,900,1],outline:['solid','2px','-4px','rgba(5, 0, 72, 0.8)'],
    ink:[5,0,72,204],systemColor:'rgba(5, 0, 72, 0.8)',systemInk:[5,0,72,204],
  };
  const claim={before:proof,after:structuredClone(proof),peer,strip,label:'forced Tech focus model'};
  assert.ok(assertForcedTechFocusStrip(claim)>=3);
  for(const mutant of [
    {...claim,after:{...proof,sameHost:false}},
    {...claim,after:{...proof,box:[10,21,200,67]}},
    {...claim,before:{...proof,active:false},after:{...proof,active:false}},
    {...claim,before:{...proof,systemColor:'black'},after:{...proof,systemColor:'black'}},
    {...claim,before:{...proof,systemInk:[5,0,72,255]},after:{...proof,systemInk:[5,0,72,255]}},
    {...claim,before:{...proof,ink:[5,0,72,255],systemInk:[5,0,72,255]},after:{...proof,ink:[5,0,72,255],systemInk:[5,0,72,255]}},
    {...claim,peer:[255,255,255,204]},
    {...claim,strip:[peer,[55,51,109,255],peer,peer,peer]},
    {...claim,strip:[peer,[55,51,109,255],[55,51,109,255],[55,51,109,255],peer]},
    {...claim,strip:[peer,[55,51,109,255],peer,[55,51,109,255],peer]},
    {...claim,strip:[peer,[55,51,109,255],[80,51,109,255],peer,peer]},
    {...claim,strip:[peer,[55,51,109,255],[55,51,109,255],[248,255,255,255],peer]},
    {...claim,before:{...proof,ink:[5,0,72,0],systemInk:[5,0,72,0]},after:{...proof,ink:[5,0,72,0],systemInk:[5,0,72,0]}},
    {...claim,before:{...proof,ink:[0,0,0,20],systemInk:[0,0,0,20]},after:{...proof,ink:[0,0,0,20],systemInk:[0,0,0,20]},
      strip:[peer,[235,235,235,255],[235,235,235,255],peer,peer]},
  ]) assert.throws(()=>assertForcedTechFocusStrip(mutant),{code:'ERR_ASSERTION'});
});

test('Quantum forced radio verifies captured translucent system role over actual same-host backing', async () => {
  const {verifyQuantumRadioState,verifyForcedQuantumRadioPixels,forcedQuantumRadioPoints}=await import('./quantum-radio-browser.mjs');
  const black=[0,0,0,255],white=[255,255,255],ink=[0,204,255,255],nativeHighlight=[5,0,72,204];
  // Native Chrome run 53083434985, actual 320px forced/reduced geometry and paints.
  const system={ButtonText:black,CanvasText:black,Highlight:nativeHighlight,GrayText:[96,0,0,255]};
  const state={
    width:320,height:900,dpr:1,scrollWidth:305,orientation:'vertical',label:'quantum-gate preview choices',
    required:'true',valid:true,data:{aperture:'option2'},forced:true,reduced:true,system,
    keys:[['ArrowDown','r1-quantum-gate',true],['ArrowDown','r1-quantum-gate',true]],
    rows:['option1','locked','option2'].map((value,i)=>{
      const checked=i===2,disabled=i===1,y=513.59375+28*i;
      return {id:['r1-quantum-gate','locked-quantum-gate','r2-quantum-gate'][i],role:'radio',type:'button',ref:'BUTTON',
        value,checked:String(checked),state:checked?'checked':'unchecked',disabled,labelled:true,group:true,form:true,
        focused:checked,focusVisible:checked,hit:true,same:true,box:[28,y,44,y+16],clip:'polygon(0 0)',cuts:[3,0,3,0],
        ink,focusing:checked?'3px':'1px',ring:system[checked?'Highlight':disabled?'GrayText':'CanvasText'],
        ringClip:'polygon(evenodd, 0 0)',ringContent:'""',ringPointer:'none',pending:false,
        mark:checked?{box:[32,y+4,40,y+12],clip:'polygon(0 0)',paint:black,visible:'visible',hidden:'true'}:null,
        proxy:{type:'radio',name:'aperture',required:true,disabled,checked,associated:true,hidden:'true'}};
    }),
  };
  const expected={width:320,selected:'option2',focus:'option2',forced:true,reduced:true};
  assert.doesNotThrow(()=>verifyQuantumRadioState(state,expected));
  const g=forcedQuantumRadioPoints(state);
  assert.deepEqual(g.points.slice(0,5),[
    [[36,569],[36,570],[36,571]],[[43,577],[42,577],[41,577]],
    [[36,585],[36,584],[36,583]],[[28,577],[29,577],[30,577]],
    [[35,576],[36,576],[37,576],[35,577],[36,577],[37,577],[35,578],[36,578],[37,578]],
  ]);
  assert.deepEqual(g.legal,[[1,2],[0,1,2],[1,2],[0,1,2]],'geometry, not observed color, determines required rim pixels');
  const composed=[55,51,109];
  // First five sample groups are the exact captured A/quiet/A′ values.
  // Extra no-spill guards are synthetic fixture controls; live Chrome must capture them.
  const guards=g.points[5].map(()=>white);
  const a=[[white,composed,composed],Array(3).fill(composed),[[205,204,218],composed,composed],
    Array(3).fill(composed),Array(9).fill([0,0,0]),guards];
  const quiet=g.points.map(group=>group.map(()=>white));
  const hidden=structuredClone(state);hidden.rows[2].mark.visible='hidden';
  const frames=[{before:state,after:state,pixels:a},{before:hidden,after:hidden,pixels:quiet},
    {before:state,after:state,pixels:structuredClone(a)}];
  assert.equal(verifyForcedQuantumRadioPixels(state,frames),9);
  const normal=structuredClone(state);normal.forced=false;
  normal.rows.forEach(row=>{row.ring=row.ink;if(row.mark)row.mark.paint=row.ink;});
  assert.doesNotThrow(()=>verifyQuantumRadioState(normal,{...expected,forced:false}));
  normal.rows[2].ring=[0,204,255,204];
  assert.throws(()=>verifyQuantumRadioState(normal,{...expected,forced:false}),/opaque rest\/focus paint/);
  for(const mutate of [
    x=>{x.rows[2].ring=[5,0,73,204];},
    x=>{x.rows[2].ring=[5,0,72,0];x.system.Highlight=[5,0,72,0];},
    x=>{x.rows[0].ring=[0,0,0,204];x.system.CanvasText=[0,0,0,204];},
  ]) {
    const wrong=structuredClone(state);mutate(wrong);
    assert.throws(()=>verifyQuantumRadioState(wrong,expected),{code:'ERR_ASSERTION'});
  }
  for(const mutate of [
    f=>{f[0].after.rows[2].same=false;},
    f=>{f[1].before.rows[2].box[0]+=1;},
    f=>{f[1].pixels[0][1]=[24,24,24];},
    f=>{for(const i of g.legal[0])f[0].pixels[0][i]=f[2].pixels[0][i]=white;},
    f=>{f[0].pixels[4].splice(0,5,...Array(5).fill(white));f[2].pixels[4].splice(0,5,...Array(5).fill(white));},
    f=>{f[2].pixels[2][1]=white;},
    f=>{f[0].pixels[5][0]=f[2].pixels[5][0]=composed;},
    f=>{f[0].pixels[1].pop();},
  ]) {
    const wrong=structuredClone(frames);mutate(wrong);
    assert.throws(()=>verifyForcedQuantumRadioPixels(state,wrong),{code:'ERR_ASSERTION'});
  }
  // Alternate backing and valid native alpha are not tied to today's white palette.
  const alternate=structuredClone(state);alternate.rows[2].ring=alternate.system.Highlight=[0,0,0,192];
  const other=structuredClone(frames);other[0].before=other[0].after=other[2].before=other[2].after=alternate;
  const quietState=structuredClone(alternate);quietState.rows[2].mark.visible='hidden';
  other[1].before=other[1].after=quietState;
  for(let e=0;e<4;e++)for(const i of g.legal[e]){
    other[1].pixels[e][i]=[180,230,180];
    other[0].pixels[e][i]=other[2].pixels[e][i]=[44,57,44];
  }
  assert.equal(verifyForcedQuantumRadioPixels(alternate,other),9);
  // Predicted paint alone can exceed 3:1 while the actual pixel falls below it.
  const borderline=structuredClone(state);borderline.rows[2].ring=borderline.system.Highlight=[148,148,148,255];
  const weak=structuredClone(frames);weak[0].before=weak[0].after=weak[2].before=weak[2].after=borderline;
  const weakQuiet=structuredClone(borderline);weakQuiet.rows[2].mark.visible='hidden';
  weak[1].before=weak[1].after=weakQuiet;
  for(let e=0;e<4;e++)for(const i of g.legal[e])
    weak[0].pixels[e][i]=weak[2].pixels[e][i]=[149,149,149];
  assert.throws(()=>verifyForcedQuantumRadioPixels(borderline,weak),/physical edge/);
});

test('Relay Channels receipts distinguish manual focus from selection and prove measured outline/rail paint', async () => {
  const { assertRelayReceipt, assertRelayPaint } = await import('./relay-channels-browser.mjs');
  const tabs = ['core','locked','log'].map((id,i) => ({
    id, tag:'BUTTON', type:'button', selected:i===0, disabled:i===1, nativeDisabled:false,
    tabIndex:i===1?0:-1, linked:true, label:['Core','Locked','Log'][i],
    box:[20+i*80,100,96+i*80,144], hit:true,
  }));
  const state = {
    same:true, native:['DIV','tablist','DIV','tabs',true], tabs,
    panels:['core','locked','log'].map((id,i)=>({id, tag:'DIV', role:'tabpanel', linked:true, hidden:i!==0, shown:i===0})),
    indicator:{tag:'SPAN',role:'presentation',hidden:true,visible:true,box:[20,141,96,144],pending:false},
    focus:['locked',true,'solid','2px','-2px'], keys:[{key:'Enter',owner:'locked',trusted:true}],
  };
  assert.doesNotThrow(()=>assertRelayReceipt(state,{focus:'locked',selected:'core',key:'Enter',owner:'locked'}));
  for(const mutate of [
    s=>{s.tabs[0].selected=false;s.tabs[1].selected=true;},
    s=>{s.tabs[1].nativeDisabled=true;},
    s=>{s.tabs[1].tabIndex=-1;},
    s=>{s.tabs[1].linked=false;},
    s=>{s.panels[2].shown=true;},
    s=>{s.indicator.box[0]+=80;s.indicator.box[2]+=80;},
    s=>{s.focus[1]=false;},
    s=>{s.keys[0].trusted=false;},
    s=>{s.same=false;},
  ]) { const wrong=structuredClone(state); mutate(wrong); assert.throws(()=>assertRelayReceipt(wrong,{focus:'locked',selected:'core',key:'Enter',owner:'locked'}),{code:'ERR_ASSERTION'}); }
  const white=[255,255,255,255],ink=[5,0,72,204],paint=[55,51,109,255];
  const before={same:true,forced:true,focus:'locked',selected:'core',box:[100,100,176,144],rail:[20,141,96,144],
    viewport:[320,900,1],focusState:['locked',true,'solid','2px','-2px'],railState:[true,false],focusInk:ink,railInk:ink,systemInk:ink};
  const receipt={before,after:structuredClone(before),focusPeer:white,focusStrip:[white,[15,10,79,255],paint,white,white],
    railPeer:white,railPixel:paint};
  const paintCSS={focus:{background:'rgb(255, 255, 255)',borderTop:['1px','solid','rgba(5, 0, 73, 0.8)'],
    outline:['2px','solid','-2px','rgba(5, 0, 73, 0.8)'],forcedColorAdjust:'auto',opacity:'1'},
    rail:{background:'rgba(5, 0, 73, 0.8)',forcedColorAdjust:'none',opacity:'1'}};
  const system={highlight:'rgba(5, 0, 73, 0.8)',ink,text:'rgb(0, 0, 0)',canvas:'rgb(255, 255, 255)',canvasInk:white,textInk:[0,0,0,255]};
  const detail={coordinates:{focusPeer:[138,105],focusStrip:[99,100,101,102,103].map(y=>[138,y]),railPeer:[58,137],railPixel:[58,142]},
    beforeCSS:paintCSS,afterCSS:structuredClone(paintCSS),beforeSystem:system,afterSystem:structuredClone(system)};
  assert.ok(assertRelayPaint(receipt,detail).focus>=3);
  for(const mutate of [
    r=>{r.after.box[0]+=1;},r=>{r.before.same=r.after.same=false;},
    r=>{r.before.focusState[1]=r.after.focusState[1]=false;},r=>{r.before.railState[1]=r.after.railState[1]=true;},
    r=>{r.before.focusInk=r.after.focusInk=[0,0,0,255];},
    r=>{r.focusStrip[1]=white;},r=>{r.focusStrip[3]=paint;},r=>{r.focusStrip[2]=white;r.focusStrip[3]=paint;},
    r=>{r.focusStrip[0]=[248,255,255,255];},r=>{r.railPixel=white;},r=>{r.railPeer=[255,255,255,0];},
  ]) {const wrong=structuredClone(receipt);mutate(wrong);assert.throws(()=>assertRelayPaint(wrong,detail),{code:'ERR_ASSERTION'});}
});

test('Relay forced paint failure reports the original captured pixels without replacing strict acceptance', async () => {
  const { assertRelayPaintWithDiagnostic } = await import('./relay-channels-browser.mjs');
  const white=[255,255,255,255],ink=[5,0,72,204],paint=[55,51,109,255];
  const before={same:true,forced:true,focus:'locked',selected:'core',box:[100,100,176,144],rail:[20,141,96,144],
    viewport:[320,900,1],focusState:['locked',true,'solid','2px','-2px'],railState:[true,false],focusInk:ink,railInk:ink,systemInk:ink};
  const receipt={before,after:structuredClone(before),focusPeer:white,focusStrip:[white,[15,10,79,255],paint,white,white],
    railPeer:white,railPixel:paint};
  const paintCSS={focus:{background:'rgb(255, 255, 255)',borderTop:['1px','solid','rgba(5, 0, 73, 0.8)'],
    outline:['2px','solid','-2px','rgba(5, 0, 73, 0.8)'],forcedColorAdjust:'auto',opacity:'1'},
    rail:{background:'rgba(5, 0, 73, 0.8)',forcedColorAdjust:'none',opacity:'1'}};
  const system={highlight:'rgba(5, 0, 73, 0.8)',ink,text:'rgb(0, 0, 0)',canvas:'rgb(255, 255, 255)',canvasInk:white,textInk:[0,0,0,255]};
  const detail={coordinates:{focusPeer:[138,105],focusStrip:[99,100,101,102,103].map(y=>[138,y]),railPeer:[58,137],railPixel:[58,142]},
    beforeCSS:paintCSS,afterCSS:structuredClone(paintCSS),beforeSystem:system,afterSystem:structuredClone(system)};
  assert.ok(assertRelayPaintWithDiagnostic(receipt,detail,()=>assert.fail('healthy paint must not report')).focus>=3);
  const bad=structuredClone(receipt);bad.focusStrip[2]=white;
  let original,observed;
  assert.throws(()=>assertRelayPaintWithDiagnostic(bad,detail,(line,error)=>{
    original=error;observed=JSON.parse(line.slice('Relay forced native paint failure '.length));
    throw Error('diagnostic receiver failed');
  }),error=>error===original&&error.code==='ERR_ASSERTION'&&error.message.includes('exact two-pixel native focused outline'));
  assert.equal(observed.assertion.actual,1);assert.equal(observed.assertion.expected,2);
  assert.deepEqual(observed.coordinates,detail.coordinates);
  assert.deepEqual(observed.before,bad.before);assert.deepEqual(observed.after,bad.after);
  assert.deepEqual([observed.focusPeer,observed.focusStrip,observed.railPeer,observed.railPixel],
    [bad.focusPeer,bad.focusStrip,bad.railPeer,bad.railPixel]);
  assert.deepEqual([observed.beforeCSS,observed.afterCSS,observed.beforeSystem,observed.afterSystem],
    [detail.beforeCSS,detail.afterCSS,detail.beforeSystem,detail.afterSystem]);
  assert.deepEqual(observed.expectedFocus,[55,51,109]);assert.deepEqual(observed.focusMatches,[false,false,false,false,false]);
  assert.deepEqual(observed.depthMatches,[false,true,false,false,false]);
  assert.deepEqual(observed.expectedBorderFocus,[15,10,79]);
  const ordinary=structuredClone(bad);ordinary.before.forced=ordinary.after.forced=false;
  let reports=0;
  assert.throws(()=>assertRelayPaintWithDiagnostic(ordinary,detail,()=>{reports++;}),{code:'ERR_ASSERTION'});
  assert.equal(reports,0,'ordinary failure remains strict without forced-paint diagnostics');
  const cyclic={...detail.beforeCSS};cyclic.self=cyclic;
  assert.throws(()=>assertRelayPaintWithDiagnostic(bad,{...detail,beforeCSS:cyclic,afterCSS:cyclic},()=>{reports++;}),/exact two-pixel native focused outline/);
  assert.equal(reports,0,'unserializable diagnostic cannot replace strict failure');
});

test('Relay forced actual border and interior depths prove both composited physical focus pixels', async () => {
  const { assertRelayPaint } = await import('./relay-channels-browser.mjs');
  // Recorded original PNG samples, native role and CSSOM from ordinary PR run 53093028180.
  const captured={"coordinates":{"focusPeer":[152,618],"focusStrip":[[152,612],[152,613],[152,614],[152,615],[152,616]],"railPeer":[229,664],"railPixel":[229,670]},"before":{"same":true,"forced":true,"focus":"locked","selected":"log","box":[116,613.59375,189,671.59375],"rail":[193,668.59375,266,671.59375],"viewport":[320,900,1],"focusState":["locked",true,"solid","2px","-2px"],"railState":[true,false],"focusInk":[5,0,72,204],"railInk":[5,0,72,204],"systemInk":[5,0,72,204]},"after":{"same":true,"forced":true,"focus":"locked","selected":"log","box":[116,613.59375,189,671.59375],"rail":[193,668.59375,266,671.59375],"viewport":[320,900,1],"focusState":["locked",true,"solid","2px","-2px"],"railState":[true,false],"focusInk":[5,0,72,204],"railInk":[5,0,72,204],"systemInk":[5,0,72,204]},"beforeCSS":{"focus":{"background":"rgb(255, 255, 255)","borderTop":["1px","solid","rgba(5, 0, 73, 0.8)"],"outline":["2px","solid","-2px","rgba(5, 0, 73, 0.8)"],"forcedColorAdjust":"auto","opacity":"1"},"rail":{"background":"rgba(5, 0, 73, 0.8)","borderTop":["0px","solid","rgb(0, 0, 0)"],"outline":["3px","none","0px","rgb(0, 0, 0)"],"forcedColorAdjust":"none","opacity":"1"},"selected":{"background":"rgb(255, 255, 255)","borderTop":["1px","solid","rgba(5, 0, 73, 0.8)"],"outline":["3px","none","0px","rgb(0, 0, 0)"],"forcedColorAdjust":"auto","opacity":"1"},"list":{"background":"rgb(255, 255, 255)","borderTop":["1px","solid","rgb(0, 0, 0)"],"outline":["3px","none","0px","rgb(0, 0, 0)"],"forcedColorAdjust":"auto","opacity":"1"}},"afterCSS":{"focus":{"background":"rgb(255, 255, 255)","borderTop":["1px","solid","rgba(5, 0, 73, 0.8)"],"outline":["2px","solid","-2px","rgba(5, 0, 73, 0.8)"],"forcedColorAdjust":"auto","opacity":"1"},"rail":{"background":"rgba(5, 0, 73, 0.8)","borderTop":["0px","solid","rgb(0, 0, 0)"],"outline":["3px","none","0px","rgb(0, 0, 0)"],"forcedColorAdjust":"none","opacity":"1"},"selected":{"background":"rgb(255, 255, 255)","borderTop":["1px","solid","rgba(5, 0, 73, 0.8)"],"outline":["3px","none","0px","rgb(0, 0, 0)"],"forcedColorAdjust":"auto","opacity":"1"},"list":{"background":"rgb(255, 255, 255)","borderTop":["1px","solid","rgb(0, 0, 0)"],"outline":["3px","none","0px","rgb(0, 0, 0)"],"forcedColorAdjust":"auto","opacity":"1"}},"beforeSystem":{"highlight":"rgba(5, 0, 73, 0.8)","text":"rgb(0, 0, 0)","ink":[5,0,72,204],"canvas":"rgb(255, 255, 255)","canvasInk":[255,255,255,255],"textInk":[0,0,0,255]},"afterSystem":{"highlight":"rgba(5, 0, 73, 0.8)","text":"rgb(0, 0, 0)","ink":[5,0,72,204],"canvas":"rgb(255, 255, 255)","canvasInk":[255,255,255,255],"textInk":[0,0,0,255]},"focusPeer":[255,255,255,255],"focusStrip":[[255,255,255,255],[255,255,255,255],[15,10,80,255],[55,51,109,255],[255,255,255,255]],"railPeer":[255,255,255,255],"railPixel":[55,51,109,255]};
  const {before,after,focusPeer,focusStrip,railPeer,railPixel,coordinates,beforeCSS,afterCSS,beforeSystem,afterSystem}=captured;
  const receipt={before,after,focusPeer,focusStrip,railPeer,railPixel};
  const detail={coordinates,beforeCSS,afterCSS,beforeSystem,afterSystem};
  const actual=assertRelayPaint(receipt,detail);
  assert.ok(Math.abs(actual.focus-11.309774587047812)<1e-9&&Math.abs(actual.rail-11.309774587047812)<1e-9);
  assert.throws(()=>assertRelayPaint(receipt),/forced Relay paint requires/);
  for(const mutate of [
    (r,d)=>{d.afterCSS.focus.opacity='0.9';},
    (r,d)=>{d.afterSystem.highlight='rgba(1, 1, 1, 0.8)';},
    (r,d)=>{d.beforeCSS.focus.borderTop[0]=d.afterCSS.focus.borderTop[0]='2px';},
    (r,d)=>{d.beforeCSS.focus.borderTop[1]=d.afterCSS.focus.borderTop[1]='dotted';},
    (r,d)=>{d.beforeCSS.focus.borderTop[2]=d.afterCSS.focus.borderTop[2]=d.beforeSystem.text;},
    (r,d)=>{d.beforeCSS.focus.outline[3]=d.afterCSS.focus.outline[3]=d.beforeSystem.text;},
    (r,d)=>{d.beforeCSS.focus.background=d.afterCSS.focus.background=d.beforeSystem.text;},
    (r,d)=>{d.beforeCSS.focus.forcedColorAdjust=d.afterCSS.focus.forcedColorAdjust='none';},
    (r,d)=>{d.beforeCSS.rail.background=d.afterCSS.rail.background=d.beforeSystem.canvas;},
    (r,d)=>{d.beforeSystem.ink[3]=d.afterSystem.ink[3]=255;},
    (r,d)=>{d.coordinates.focusStrip[2][1]--;},
    (r,d)=>{d.coordinates.railPixel[0]++;},
    (r,d)=>{r.before.box[1]=r.after.box[1]=r.before.box[1]+1;},
    (r,d)=>{r.before.viewport[2]=r.after.viewport[2]=2;},
    r=>{r.focusStrip[2]=r.focusStrip[3];},
    r=>{r.focusStrip[3]=r.focusPeer;},
    r=>{r.focusStrip[0]=r.focusStrip[2];},
    r=>{r.focusStrip[1]=[254,255,255,255];},
    r=>{r.focusPeer=[254,255,255,255];},
    r=>{r.railPeer=[254,255,255,255];},
    r=>{r.railPixel=r.railPeer;},
    r=>{r.focusStrip[2][3]=254;},
    (r,d)=>{r.before.same=r.after.same=false;},
  ]) {const wrong=structuredClone({receipt,detail});mutate(wrong.receipt,wrong.detail);
    assert.throws(()=>assertRelayPaint(wrong.receipt,wrong.detail),{code:'ERR_ASSERTION'});}
  const weak=structuredClone({receipt,detail}),light=[240,240,240,204],lightCSS='rgba(240, 240, 240, 0.8)';
  for(const s of [weak.receipt.before,weak.receipt.after])s.focusInk=s.railInk=s.systemInk=light;
  for(const s of [weak.detail.beforeSystem,weak.detail.afterSystem]){s.highlight=lightCSS;s.ink=light;}
  for(const s of [weak.detail.beforeCSS,weak.detail.afterCSS]){
    s.focus.borderTop[2]=s.focus.outline[3]=s.rail.background=lightCSS;
  }
  weak.receipt.focusStrip[2]=[241,241,241,255];weak.receipt.focusStrip[3]=weak.receipt.railPixel=[243,243,243,255];
  assert.throws(()=>assertRelayPaint(weak.receipt,weak.detail),/actual focus paint contrasts/);
  const ordinary=structuredClone(receipt),opaque=[0,0,0,255];
  ordinary.before.forced=ordinary.after.forced=false;
  ordinary.before.focusInk=ordinary.after.focusInk=ordinary.before.railInk=ordinary.after.railInk=opaque;
  ordinary.focusStrip[2]=ordinary.focusStrip[3]=ordinary.railPixel=opaque;
  assert.deepEqual(assertRelayPaint(ordinary),{focus:21,rail:21},'ordinary opaque path retains original proof');
});

test('built System UI on real Chrome/Chromium', { timeout: 390_000 }, async () => {
  assert.ok(existsSync('dist/index.html'), 'Build must succeed before browser smoke');
  const chrome = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser']
    .find(existsSync);
  assert.ok(chrome, 'No installed Chrome/Chromium binary on runner (no download fallback)');
  const profile = await mkdtemp(join(tmpdir(), 'arise-smoke-'));
  let preview, browser, cdp, testError;
  const errors = [], fontWarnings = [], fileChoosers = [];
  const localRequests = new Set();
  const heldLazyRequests = [];
  const onEvent = ({ method, params: p }) => {
    if (method === 'Page.fileChooserOpened') { fileChoosers.push(p); return; }
    if (method === 'Fetch.requestPaused') { heldLazyRequests.push(p); return; }
    if (method === 'Runtime.exceptionThrown') errors.push(p.exceptionDetails.text + ': ' + (p.exceptionDetails.exception?.description || ''));
    if (method === 'Runtime.consoleAPICalled' && ['error', 'assert'].includes(p.type)) {
      errors.push('console.' + p.type + ': ' + p.args.map(arg => arg.description || String(arg.value)).join(' '));
    }
    if (method === 'Log.entryAdded' && p.entry.level === 'error') {
      let optionalFont = false;
      try { optionalFont = p.entry.source === 'network' && ['fonts.googleapis.com', 'fonts.gstatic.com'].includes(new URL(p.entry.url).hostname); } catch {}
      (optionalFont ? fontWarnings : errors).push(p.entry.text);
    }
    if (method === 'Network.requestWillBeSent' && p.request.url.startsWith(origin + '/')) localRequests.add(p.requestId);
    if (method === 'Network.responseReceived' && p.response.url.startsWith(origin + '/') && p.response.status >= 400) {
      errors.push('HTTP ' + p.response.status + ': ' + p.response.url);
    }
    if (method === 'Network.loadingFailed' && localRequests.has(p.requestId) && !p.canceled) errors.push('Local resource failed: ' + p.errorText);
  };
  try {
    preview = launch(process.execPath, [resolve('node_modules/vite/bin/vite.js'), 'preview',
      '--host', '127.0.0.1', '--port', '4173', '--strictPort']);
    await poll('own Vite preview listen announcement', () => previewReady(preview.stdout()), preview.check);
    await poll('built app preview', async () => (await fetch(origin + '/ui/system',
      { signal: AbortSignal.timeout(1000), redirect: 'error' })).ok, preview.check);
    preview.check();
    // Headless Chromium should model a desktop mouse, as Playwright's pinned
    // headless args do (v1.49.1, packages/playwright-core/src/server/chromium/chromium.ts).
    // The Default Button witness separately asserts the actual matchMedia values.
    browser = launch(chrome, ['--headless=new',
      '--blink-settings=primaryHoverType=2,availableHoverTypes=2,primaryPointerType=4,availablePointerTypes=4',
      '--remote-debugging-address=127.0.0.1',
      '--remote-debugging-port=0', '--user-data-dir=' + profile, '--no-first-run', '--no-default-browser-check',
      '--disable-background-networking', '--disable-dev-shm-usage', 'about:blank']);
    const port = await poll('Chrome DevToolsActivePort', async () => devToolsPort(await readFile(join(profile, 'DevToolsActivePort'), 'utf8')), browser.check);
    const target = await poll('Chrome page target', async () => {
      const tabs = await (await fetch('http://127.0.0.1:' + port + '/json/list', { signal: AbortSignal.timeout(1000), redirect: 'error' })).json();
      const url = tabs.find(tab => tab.type === 'page' && tab.url === 'about:blank')?.webSocketDebuggerUrl;
      return url && pageSocketUrl(url, port);
    }, browser.check);
    cdp = await connect(target, onEvent);
    const send = cdp.send;
    for (const domain of ['Runtime', 'Page', 'Network', 'Log']) await send(domain + '.enable');
    async function evaluate(expression) {
      const result = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
      if (result.exceptionDetails) throw Error('Page evaluation: ' + JSON.stringify(result.exceptionDetails));
      return result.result?.value;
    }
    async function viewport(width) {
      await send('Emulation.setDeviceMetricsOverride', { width, height: 900, deviceScaleFactor: 1, mobile: false });
      await evaluate('new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))');
    }
    async function settle() {
      await evaluate('new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))');
    }
    async function setMedia(forced, reduced) {
      await send('Emulation.setEmulatedMedia', { features: [
        { name: 'forced-colors', value: forced ? 'active' : 'none' },
        { name: 'prefers-reduced-motion', value: reduced ? 'reduce' : 'no-preference' },
      ] });
      await settle();
    }
    async function captureTop(width) {
      await evaluate('window.scrollTo({top: 0, left: 0, behavior: "instant"})');
      await settle();
      const state=await evaluate('(' + pageSnapshot.toString() + ')()');
      assertSnapshot(state,width);
      assertNavigationChrome(await evaluate('(' + navigationChromeSnapshot.toString() + ')()'));
      await assertBrowserOutline(send,evaluate,{selector:'nav[aria-label="Primary"] > .arise-docs-nav-rail',cuts:[16,16,16,16],stroke:1,scroll:false});
      await assertBrowserOutline(send,evaluate,{selector:'nav[aria-label="Primary"] a[aria-current="page"] > .arise-docs-nav-face',cuts:[8,8,0,0],stroke:1,scroll:false});
    }
    async function checkFrameState(effects, forced, reduced) {
      assertFrameState(await evaluate('(' + frameSnapshot.toString() + ')()'), effects, forced, reduced);
    }
    async function tab() {
      const params = { key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9, nativeVirtualKeyCode: 9 };
      await send('Input.dispatchKeyEvent', { type: 'keyDown', ...params });
      await send('Input.dispatchKeyEvent', { type: 'keyUp', ...params });
    }
    async function checkFocus(dismissSelector, restoreSelector, forced) {
      // Tab from the actual preceding button, not a synthetic focus event.
      await evaluate('document.querySelector(' + JSON.stringify(restoreSelector) + ').focus()');
      await tab();
      for (const [selector, temporaryRoot, label] of [
        [dismissSelector, false, 'notification dismiss'],
        ['.arise-system-preview .arise-system-panel', true, 'panel root'],
        ['.arise-system-preview .arise-system-notification', true, 'notification root'],
      ]) {
        const state = await evaluate('(' + focusSnapshot.toString() + ')(' +
          JSON.stringify(selector) + ',' + temporaryRoot + ',' + forced + ')');
        assertFocusSnapshot(state, label);
      }
    }
    async function click(selector) {
      const point = await evaluate('(() => { const el = document.querySelector(' + JSON.stringify(selector) +
        '); if (!el) throw Error("Missing control"); el.scrollIntoView({ block: "center", inline: "center" }); const r = el.getBoundingClientRect(); return { x: r.left + r.width/2, y: r.top + r.height/2 }; })()');
      assert.equal(await evaluate('document.querySelector(' + JSON.stringify(selector) + ').contains(document.elementFromPoint(' + point.x + ',' + point.y + '))'), true, 'Control obscured: ' + selector);
      await send('Input.dispatchMouseEvent', { type: 'mousePressed', ...point, button: 'left', clickCount: 1 });
      await send('Input.dispatchMouseEvent', { type: 'mouseReleased', ...point, button: 'left', clickCount: 1 });
    }

    await viewport(1440);
    await setMedia(false, false);
    const { identifier: routeMotionScript } = await send('Page.addScriptToEvaluateOnNewDocument', { source: '(' + recordRouteMotion.toString() + ')()' });
    const navigation = await send('Page.navigate', { url: origin + '/ui/system' });
    assert.ok(!navigation.errorText, navigation.errorText);
    await poll('System UI field meter and relay progress', () => evaluate(
      'document.querySelector(".arise-system-preview h1")?.textContent === "System UI" && ' +
      'document.querySelectorAll(".arise-system-preview [role=meter]").length === 1 && ' +
      'document.querySelectorAll(".arise-system-preview [role=progressbar]").length === 1',
    ));
    await delay(400);
    await captureTop(1440);
    await checkFrameState('on', false, false);
    await send('Page.removeScriptToEvaluateOnNewDocument', { identifier: routeMotionScript });
    await assertGalleryRouteMotion({ evaluate, click, poll, settle, setMedia });
    console.log('PASS: brief gallery route entrance, immediate route replacement and reduced-motion navigation');

    const dismiss = 'button[aria-label="Dismiss sample briefing"]';
    const restore = '.arise-system-preview__controls button:not([aria-pressed])';
    const glow = '.arise-system-preview__controls button[aria-pressed]';
    await click(dismiss);
    await poll('dismissal and focus restoration', () => evaluate('!document.querySelector(' + JSON.stringify(dismiss) + ') && document.activeElement === document.querySelector(' + JSON.stringify(restore) + ')'));
    await click(restore);
    await poll('restored field briefing', () => evaluate('!!document.querySelector(' + JSON.stringify(dismiss) + ') && document.querySelectorAll(".arise-system-preview .arise-system-shell").length === 7'));
    for (const [pressed, value] of [['false', 'off'], ['true', 'on']]) {
      await click(glow);
      await poll('panel glow ' + value, async () => {
        const state = await evaluate('({ pressed: document.querySelector(' + JSON.stringify(glow) +
          ').getAttribute("aria-pressed"), effects: [...document.querySelectorAll(".arise-system-preview .arise-system-shell")].map(el => el.dataset.effects) })');
        return state.pressed === pressed && allShellsInState(state.effects, value);
      });
      await checkFrameState(value, false, false);
    }
    await checkFocus(dismiss, restore, false);
    // These are computed-style assertions, not physical contrast measurements.
    await setMedia(true, false);
    await checkFrameState('on', true, false);
    await checkFocus(dismiss, restore, true);
    await setMedia(false, true);
    await checkFrameState('on', false, true);
    await setMedia(false, false);
    await checkFrameState('on', false, false);
    console.log('PASS: 1440px bounds, actual 72% readiness Meter and relay progress ARIA, dismissal/restore, keyboard focus and computed glow/outline');

    const checkInventory = (selected, keyboard = false) => poll('actual inventory '+selected, async () => {
      const state=await evaluate('('+inventorySnapshot.toString()+')()');
      if(keyboard) state.focusEvidence=await evaluate('('+focusSnapshot.toString()+')('+JSON.stringify('.arise-system-inventory [data-item-id="'+selected+'"]')+',false,false)');
      assertInventorySnapshot(state,selected,keyboard);
      return true;
    });
    await checkInventory('merit');
    await click('.arise-system-inventory__tile:has([data-item-id="token"])');
    await checkInventory('token');
    await poll('actual inventory token pointer focus',()=>evaluate('document.activeElement===document.querySelector('+JSON.stringify('.arise-system-inventory [data-item-id="token"]')+')'));
    const arrow = {key:'ArrowLeft',code:'ArrowLeft',windowsVirtualKeyCode:37,nativeVirtualKeyCode:37};
    // Genuine quick tap: native radios must select and focus without extending key duration.
    await send('Input.dispatchKeyEvent',{type:'keyDown',...arrow});
    await send('Input.dispatchKeyEvent',{type:'keyUp',...arrow});
    await checkInventory('merit',true);
    console.log('PASS: actual inventory pointer selection, linked details and radio keyboard focus');


    for (const width of [900, 832, 768, 320]) {
      await viewport(width);
      await captureTop(width);
      await checkInventory('merit');
      console.log('PASS: ' + width + 'px viewport, navigation bounds and hits, actual readiness Meter fill and relay progress ARIA');
    }

    for (const [width, forced] of [[1440, false], [320, true]]) {
      await viewport(width);
      await setMedia(forced, forced);
      const actionButton = '.arise-system-preview__exercise button';
      assert.equal(await evaluate('document.querySelectorAll(' + JSON.stringify(actionButton) + ').length'), 1,
        'missing single relay exercise control');
      await evaluate('document.querySelector(' + JSON.stringify(dismiss) + ').focus()');
      await tab();
      await evaluate('document.querySelector(' + JSON.stringify(actionButton) + ').scrollIntoView({block:"center",behavior:"instant"})');
      await settle();
      const states = [
        ['Record sample 1',0,50,'2 of 4 tasks complete','0 of 3 readings recorded.','Pending completion','active','pending'],
        ['Record sample 2',1,50,'2 of 4 tasks complete','1 of 3 readings recorded.','Pending completion','active','pending'],
        ['Record sample 3',2,50,'2 of 4 tasks complete','2 of 3 readings recorded.','Pending completion','active','pending'],
        ['Submit sample report',3,75,'3 of 4 tasks complete','3 of 3 readings recorded. The sample report is ready.','Pending completion','complete','active'],
        ['Reset exercise',3,100,'4 of 4 tasks complete','Sample report complete. Nothing was sent or issued.','Sample complete','complete','complete'],
      ];
      for (const [index, expected] of [...states, states[0]].entries()) {
        if (index > 0) {
          const name = index % 2 ? 'Enter' : 'Space';
          await evaluate('(' + beginNativeButtonTrace.toString() + ')(' + JSON.stringify(actionButton) + ')');
          let events;
          try {
            for (const key of nativeButtonKeyEvents(name)) await send('Input.dispatchKeyEvent', key);
            await settle();
          } finally {
            events = await evaluate('(' + endNativeButtonTrace.toString() + ')()');
          }
          assertNativeButtonTrace(events,name);
        }
        const state = await evaluate('(' + fieldExerciseSnapshot.toString() + ')()');
        const [action, readings, progress, progressText, status, reward, sampleState, reportState] = expected;
        assert.deepEqual(
          [state.action,state.readings,state.progress,state.progressText,state.status,state.reward,state.tasks,state.atomic],
          [action,readings,String(progress),progressText,status,reward,['complete','complete',sampleState,reportState],'true'],
        );
        assert.ok(state.native && state.focused && state.hit && state.noOverflow,
          'relay control lost native keyboard focus, hit testing or fit: ' + JSON.stringify(state));
        assert.deepEqual(state.outline.slice(0,2), ['solid','2px']);
        assert.ok(opaqueColor(state.outline[2]), 'relay control focus outline has no opaque paint');
        const {left,right,top,bottom,controlLeft,controlRight,controlTop,controlBottom} = state.bounds;
        assert.ok(right - left >= 44 && bottom - top >= 44, 'relay control below 44px');
        assert.ok(left >= Math.max(0, controlLeft) - 1 && right <= Math.min(state.width,controlRight) + 1 &&
          top >= controlTop - 1 && bottom <= controlBottom + 1, 'relay control exceeds its command rail');
      }
      if (!forced) await assertBrowserOutline(send,evaluate,{
        selector:'.arise-system-preview__exercise-frame',cuts:[10,0,10,0],stroke:1,
      });
      console.log('PASS: ' + width + 'px real keyboard relay exercise, progress, focus, reset and command rail');
    }
    await setMedia(false, false);

    // Visit actual lazy showcase routes; no generated replacement elements.
    await viewport(1440);
    async function visit(path, predicate) {
      const navigation=await send('Page.navigate',{url:origin+path});
      assert.ok(!navigation.errorText,navigation.errorText);
      await poll('real showcase '+path,()=>evaluate('location.pathname === '+JSON.stringify(path)+' && ('+predicate+')'));
      await delay(1800); // route/grid stagger and asynchronous lazy mounts
    }
    await assertHandlerLoadingMotion({ send, evaluate, poll, settle, setMedia, origin, heldLazyRequests, expectedFamilies: VERSIONS });
    console.log('PASS: genuine deferred family loading placeholder, finite pulse, reduced/forced static state and native mount');
    const families=await evaluate('[...document.querySelectorAll("[data-showcase-family]")].map(el=>el.dataset.showcaseFamily)');
    assert.deepEqual(families,[...VERSIONS],'native button gallery must expose every canonical family');
    assert.equal(await evaluate('document.body.textContent.includes("Failed to load")'),false,'failed gallery button');
    const angular='[data-showcase-family="angular-corner"] .arise-angular-button';
    await assertBrowserOutline(send,evaluate,{selector:angular,cuts:[12,12,12,12],stroke:2});
    await assertBrowserFont(evaluate,angular,'mono');
    console.log('PASS: 21 actual button family mounts and angular gallery perimeter with fallback font stack');
    const { assertDefaultSolidButtonInk } = await import('./default-button-ink-browser.mjs');
    const defaultSolidContrast = await assertDefaultSolidButtonInk({ evaluate, send, poll, settle });
    console.log('PASS: Default solid actual rest/hover/press contrast on four opaque variants (min ' + defaultSolidContrast.toFixed(2) + ':1)');
    const { assertGalleryTacticalSolidInk } = await import('./tactical-solid-button-browser.mjs');
    await assertGalleryTacticalSolidInk({ evaluate, send, poll, settle, click });
    await (await import('./matrix-button-browser.mjs')).assertGalleryMatrixButton({evaluate,send,poll,settle,click,viewport,setMedia});
    await (await import('./tech-panel-toggle-browser.mjs')).assertGalleryTechPanelToggle({send,evaluate,poll,settle,visit,viewport,setMedia});

    await visit('/ui/badge','!!document.querySelector(\'[data-showcase-family="holo-frame"] [data-holo-badge-visible-label]\')');
    await (await import('./holo-badge-solid-ink-browser.mjs')).assertGalleryHoloSolidBadge({send,evaluate,setMedia,poll,settle,viewport});
    await (await import('./tactical-badge-ink-browser.mjs')).assertGalleryTacticalBadgeInk({send,evaluate,setMedia,poll,settle,viewport});
    await (await import('./energy-shield-badge-ink-browser.mjs')).assertGalleryEnergyShieldBadgeInk({send,evaluate,setMedia,poll,settle,viewport});
    await (await import('./compact-badge-ink-browser.mjs')).assertGalleryCompactBadgeInk({send,evaluate,setMedia,poll,settle,viewport});

    await visit('/ui/input','!!document.querySelector(".arise-docs-showcase-controls.cyber-shape-frame")');
    await assertBrowserOutline(send,evaluate,{selector:'.arise-docs-showcase-controls.cyber-shape-frame',cuts:[12,12,12,12],stroke:1});
    console.log('PASS: input showcase header perimeter');
    await assertShowcasePreviewMotion({ evaluate, send, click, poll, settle, setMedia, expectedFamilies: VERSIONS });
    console.log('PASS: actual family motion previews preserve mounted inputs, focus, layout and media preferences');

    // Native keyboard navigation across actual header controls. The normal
    // contrast witness compares unchanged pixels with a paint-only peer,
    // not the diagnostic ring colors used by geometric acceptance.
    const navAnchor='nav[aria-label="Primary"] a[aria-current="page"]';
    const navFace=navAnchor+' > .arise-docs-nav-face';
    const typeField='.arise-docs-showcase-controls select';
    const effectsButton='.arise-docs-showcase-controls button[aria-label="Effects"]';
    await assertActualNormalPaint(send,evaluate,{selector:navFace,scroll:false});
    await assertActualNormalPaint(send,evaluate,{selector:typeField,pseudo:'',paint:'border-color'});
    async function headerKeyboard(forced) {
      await evaluate('document.querySelector('+JSON.stringify('nav[aria-label="Primary"] a[href="/elements"]')+').focus()');
      await tab();
      if(forced) await assertForcedFocus(evaluate,{selector:navAnchor});
      else await assertActualNormalPaint(send,evaluate,{selector:navAnchor,pseudo:'',paint:'outline-color',focused:true,minWidth:2,scroll:false});
      await tab(); // Type
      if(forced) await assertForcedFocus(evaluate,{selector:typeField});
      else await assertActualNormalPaint(send,evaluate,{selector:typeField,pseudo:'',paint:'outline-color',focused:true,minWidth:2});
      // Variant, Animation In, Animation Out, Effects. Genuine Tab events.
      for(let i=0;i<4;i++) await tab();
      assert.equal(await evaluate('document.querySelector('+JSON.stringify(effectsButton)+')?.getAttribute("aria-pressed")'),'false','focus must not toggle Effects');
      if(forced) await assertForcedFocus(evaluate,{selector:effectsButton,pseudo:'::before',minWidth:3});
      else {
        await assertBrowserOutline(send,evaluate,{selector:effectsButton,cuts:[6,0,6,0],stroke:3,focused:true});
        await assertActualNormalPaint(send,evaluate,{selector:effectsButton,focused:true,minWidth:3});
      }
    }
    await headerKeyboard(false);
    await setMedia(true,false);
    await assertForcedFocus(evaluate,{selector:navFace,pseudo:'::before',minWidth:2,focused:false});
    await headerKeyboard(true);
    await setMedia(false,false);
    console.log('PASS: natural paint/peer edge contrast and real keyboard focus for docs nav/header controls; forced-colors system-color cues');

    await assertVercelFieldControls({ send, evaluate, visit, viewport, setMedia, tab, click, poll });
    await visit('/ui/input','!!document.querySelector("#number-input-en [data-slot=number-input-control]")');
    await (await import('./number-input-browser.mjs')).assertNumberInputBrowser({send,evaluate,click,settle,viewport,poll});
    await (await import('./file-input-browser.mjs')).assertFileInputBrowser({send,evaluate,click,settle,viewport,poll,choosers:fileChoosers});
    await visit('/ui/progress','!!document.querySelector("#meter-resource-lab [role=meter]")');
    await assertMeterBrowser({send,evaluate,click,settle,viewport,poll,galleryStatus:true});

    const { assertDefaultFieldPlaceholderPaint } = await import('./default-field-placeholder-browser.mjs');
    const fieldContrast = await assertDefaultFieldPlaceholderPaint({ evaluate, visit, viewport, poll });
    console.log('PASS: Default Input and Textarea native placeholder contrast at 1440px and 320px (min '
      + fieldContrast.toFixed(2) + ':1)');
    await (await import('./terminal-window-input-browser.mjs')).assertGalleryTerminalInput({send,evaluate,poll,settle,click,visit,viewport,setMedia});
    const { assertGalleryDefaultCheckboxMark } = await import('./default-checkbox-mark-browser.mjs');
    await assertGalleryDefaultCheckboxMark({send,evaluate,poll,settle,click,visit,viewport,setMedia});
    console.log('PASS: real Default gallery Checkbox physical checkmark, checked ink and trusted Space at 1440px and 320px, forced/reduced marker');
    await (await import('./data-panel-checkbox-browser.mjs')).assertGalleryDataPanelCheckbox({send,evaluate,poll,settle,click,visit,viewport,setMedia});
    await (await import('./holo-checkbox-browser.mjs')).assertGalleryHoloCheckbox({send,evaluate,poll,settle,click,visit,viewport,setMedia});
    await (await import('./ghost-checkbox-browser.mjs')).assertGalleryGhostCheckbox({send,evaluate,poll,settle,click,viewport,setMedia});
    await (await import('./padding-checkbox-browser.mjs')).assertGalleryPaddingCheckbox({send,evaluate,poll,settle,click,visit,viewport,setMedia});
    await (await import('./quantum-radio-browser.mjs')).assertGalleryQuantumRadio({send,evaluate,poll,settle,click,visit,viewport,setMedia});
    await (await import('./raised-radio-browser.mjs')).assertGalleryRaisedRadio({send,evaluate,poll,settle,click,visit,viewport,setMedia});


    await visit('/ui/card','!!document.querySelector("[data-showcase-family=angular-corner] .cyber-shape-frame-after") && !!document.querySelector("[data-showcase-family=quantum-gate] .cyber-shape-frame-after") && !!document.querySelector("[data-showcase-family=honey-comb] .cyber-shape-frame-after")');
    await (await import('./tech-panel-power-entry-browser.mjs')).assertGalleryTechPowerEntry({evaluate,click,poll,settle,typeField,effectsButton});
    for(const [family,cuts,stroke] of [
      ['angular-corner',[12,12,12,12],2],
      ['quantum-gate',[20,0,20,0],1],
      ['honey-comb',[20,0,20,0],1],
    ]) {
      const selector='[data-showcase-family="'+family+'"] .cyber-shape-frame-after';
      if(family==='angular-corner'||family==='quantum-gate') {
        assert.equal(await evaluate('document.querySelector('+JSON.stringify(selector)+')?.dataset.type'),'outline','gallery must render the selected outline variant: '+family);
      }
      await assertBrowserOutline(send,evaluate,{selector,cuts,stroke,pseudo:'::after'});
    }
    console.log('PASS: actual symmetric and opposing cut card perimeters in three gallery families');

    // Effects is a real setting: folded shimmer changes while the structural
    // ring remains recognizable and normally painted in both states.
    const qg='[data-showcase-family="quantum-gate"] .cyber-shape-frame-after';
    const qgState=()=>evaluate('(()=>{const c=document.querySelector('+JSON.stringify(qg)+'),b=document.querySelector('+JSON.stringify(effectsButton)+'),fold=getComputedStyle(c,"::before"),ring=getComputedStyle(c,"::after");return {pressed:b.getAttribute("aria-pressed"),fold:fold.display,opacity:Number(fold.opacity),image:fold.backgroundImage,ring:ring.clipPath,color:ring.backgroundColor}})()');
    const off=await qgState();
    assert.equal(off.pressed,'false');assert.equal(off.fold,'none');assert.match(off.ring,/^polygon\(/);assert.ok(opaqueColor(off.color));
    await click(effectsButton);
    await poll('actual quantum card effects on',async()=>{const s=await qgState();return s.pressed==='true'&&s.fold!=='none'&&s.opacity>0&&s.image.startsWith('conic-gradient(')&&s.ring===off.ring&&s.color===off.color});
    await click(effectsButton);
    await poll('actual quantum card effects off',async()=>{const s=await qgState();return s.pressed==='false'&&s.fold==='none'&&s.ring===off.ring&&s.color===off.color});
    console.log('PASS: actual Quantum Card optional shimmer toggles without losing the structural contour');


    // Circuit Board: actual gallery hosts must own their background longhands;
    // the optional routed paint is a separate, noninteractive layer.
    const circuitCard='[data-showcase-family="circuit-board"] [data-type][data-size]';
    const callerUtility='bg-[linear-gradient(45deg,transparent_25%,rgba(0,255,85,0.05)_50%,transparent_75%)]';
    const circuitState = (custom = false) => evaluate(`(() => {
      const card=document.querySelector(${JSON.stringify(circuitCard)});
      const effects=document.querySelector(${JSON.stringify(effectsButton)});
      if(!card||!effects) return null;
      const style=getComputedStyle(card),paint=getComputedStyle(card,'::before'),child=card.querySelector('h3');
      const box=card.getBoundingClientRect(),childBox=child.getBoundingClientRect();
      const background=()=>['backgroundImage','backgroundSize','backgroundPosition','backgroundRepeat','backgroundOrigin',
        'backgroundClip','backgroundAttachment','backgroundColor'].map(key=>getComputedStyle(card)[key]);
      const edges=['Top','Right','Bottom','Left'].map(side=>[style['border'+side+'Width'],style['border'+side+'Style'],style['border'+side+'Color']]);
      const normal=background(),originalStyle=card.getAttribute('style'),originalClass=card.getAttribute('class');
      let inline,utility;
      if(${custom}) {
        try {
          // Supply only an image, exactly as an ordinary Card caller can.
          card.style.backgroundImage='linear-gradient(55deg, rgb(13,43,113), rgb(240,220,60))';
          inline=background();
          if(originalStyle===null) card.removeAttribute('style');else card.setAttribute('style',originalStyle);
          card.classList.add(${JSON.stringify(callerUtility)});
          utility=background();
        } finally {
          if(originalStyle===null) card.removeAttribute('style');else card.setAttribute('style',originalStyle);
          card.setAttribute('class',originalClass);
        }
      }
      return {type:card.dataset.type,pressed:effects.getAttribute('aria-pressed'),edges,normal,inline,utility,
        content:paint.content,display:paint.display,image:paint.backgroundImage,pointer:paint.pointerEvents,
        position:paint.position,z:paint.zIndex,isolation:style.isolation,
        hostPosition:style.position,hostOverflow:[style.overflowX,style.overflowY],
        size:[box.width,box.height],childBox:[childBox.left-box.left,childBox.top-box.top,childBox.width,childBox.height]};
    })()`);
    const noCircuitPaint=s=>s.image==='none'&&(s.content==='none'||s.content==='normal'||s.display==='none');
    const circuitEdges=s=>assert.ok(s.edges.every(([width,line,color])=>width==='2px'&&line==='solid'&&opaqueColor(color)),
      'Circuit Card native perimeter must remain visible: '+JSON.stringify(s.edges));

    // Compare visible natural pixels to the same frame with only its optional
    // pseudo hidden, at each pad and each leg of both L traces (DPR=1).
    async function circuitPixels() {
      await evaluate('document.querySelector('+JSON.stringify(circuitCard)+').scrollIntoView({block:"center",behavior:"instant"})');
      await settle();
      const geometry=await evaluate(`(() => {
        const r=document.querySelector(${JSON.stringify(circuitCard)}).getBoundingClientRect();
        return {box:[r.left,r.top,r.right,r.bottom],viewport:[innerWidth,innerHeight],dpr:devicePixelRatio};
      })()`);
      assert.equal(geometry.dpr,1);
      const [left,top,right,bottom]=geometry.box;
      const points=[[right-9.5,top+9.5],[right-22,top+9.5],[right-32.5,top+12.5],
        [left+9.5,bottom-9.5],[left+22,bottom-9.5],[left+32.5,bottom-12.5]];
      assert.ok(points.every(([x,y])=>x>=2&&y>=2&&x<geometry.viewport[0]-2&&y<geometry.viewport[1]-2));
      const screenshot=async()=>{const {data}=await send('Page.captureScreenshot',{format:'png',fromSurface:true,captureBeyondViewport:false});assert.ok(data);return data;};
      const actual=await screenshot();
      const marker='arise-circuit-probe-style';
      try {
        await evaluate(`(() => { const s=document.createElement('style');s.id=${JSON.stringify(marker)};
          s.textContent=${JSON.stringify(circuitCard+'::before{visibility:hidden!important}')};document.head.append(s); })()`);
        await settle();
        const peer=await screenshot();
        const deltas=await evaluate(`(async () => {
          const points=${JSON.stringify(points)},viewport=${JSON.stringify(geometry.viewport)};
          async function sample(png) {
            const bitmap=await createImageBitmap(new Blob([Uint8Array.from(atob(png),c=>c.charCodeAt(0))],{type:'image/png'}));
            try {
              if(bitmap.width!==viewport[0]||bitmap.height!==viewport[1]) throw Error('Circuit screenshot viewport mismatch');
              const canvas=document.createElement('canvas');canvas.width=bitmap.width;canvas.height=bitmap.height;
              const context=canvas.getContext('2d');context.drawImage(bitmap,0,0);
              return points.map(([x,y])=>Array.from(context.getImageData(Math.floor(x)-1,Math.floor(y)-1,3,3).data));
            } finally {bitmap.close();}
          }
          const [painted,plain]=await Promise.all([sample(${JSON.stringify(actual)}),sample(${JSON.stringify(peer)})]);
          return painted.map((colors,i)=>Math.max(...colors.map((value,j)=>j%4===3?0:Math.abs(value-plain[i][j]))));
        })()`);
        assert.equal(deltas.length,6);
        assert.ok(deltas.every(delta=>delta>=30),'Circuit trace/pad visible paint missing: '+JSON.stringify(deltas));
        assert.deepEqual(await evaluate(`(() => {const r=document.querySelector(${JSON.stringify(circuitCard)}).getBoundingClientRect();
          return [r.left,r.top,r.right,r.bottom];})()`),geometry.box,'paint probe must not alter host geometry');
      } finally {
        await evaluate('document.getElementById('+JSON.stringify(marker)+')?.remove()');
        await settle();
      }
    }

    async function selectCircuitType(type) {
      await evaluate(`(() => {const select=document.querySelector(${JSON.stringify(typeField)});select.value=${JSON.stringify(type)};
        select.dispatchEvent(new Event('change',{bubbles:true}));})()`);
      await poll('actual Circuit Card '+type,async()=>(await circuitState())?.type===type);
    }
    for(const type of ['outline','default']) {
      await selectCircuitType(type);
      const plain=await circuitState(true);
      assert.equal(plain.type,type);assert.equal(plain.pressed,'false');assert.ok(noCircuitPaint(plain));circuitEdges(plain);
      assert.equal(plain.normal[0],'none');
      assert.match(plain.inline[0],/^linear-gradient\(/);
      assert.match(plain.utility[0],/^linear-gradient\(/,'actual compiled caller image utility missing');
      assert.notEqual(plain.inline[0],plain.utility[0]);

      await click(effectsButton);
      await poll('actual Circuit Card paint on '+type,async()=>{const s=await circuitState();return s?.pressed==='true'&&s.content==='""'&&s.image.includes('radial-gradient(');});
      const routed=await circuitState(true);
      assert.equal(routed.pointer,'none');assert.equal(routed.position,'absolute');assert.equal(routed.z,'-1');assert.equal(routed.isolation,'isolate');
      assert.equal((routed.image.match(/radial-gradient\(/g)||[]).length,2);
      assert.equal((routed.image.match(/linear-gradient\(/g)||[]).length,4);
      circuitEdges(routed);assert.deepEqual(routed.edges,plain.edges);
      for(const key of ['normal','inline','utility','size','childBox','hostPosition','hostOverflow'])
        assert.deepEqual(routed[key],plain[key],'Circuit route changed caller-owned '+key);
      await circuitPixels();

      // This is the original rendered heading, not a replacement Card. A
      // trusted click must still reach the child through the painted surface.
      const circuitChild=circuitCard+' h3';
      await evaluate(`(() => {const child=document.querySelector(${JSON.stringify(circuitChild)});
        child.addEventListener('click',e=>{if(e.isTrusted&&child.contains(e.target))child.setAttribute('data-arise-circuit-hit','');},{once:true});})()`);
      await click(circuitChild);
      assert.equal(await evaluate('document.querySelector('+JSON.stringify(circuitChild)+').hasAttribute("data-arise-circuit-hit")'),true);
      await evaluate('document.querySelector('+JSON.stringify(circuitChild)+').removeAttribute("data-arise-circuit-hit")');

      await setMedia(true,false);
      const forcedCircuit=await circuitState();
      assert.equal(forcedCircuit.pressed,'true');assert.ok(noCircuitPaint(forcedCircuit));circuitEdges(forcedCircuit);
      await setMedia(false,false);
      await click(effectsButton);
      await poll('actual Circuit Card paint off '+type,async()=>{const s=await circuitState();return s?.pressed==='false'&&noCircuitPaint(s);});
      const restored=await circuitState(true);
      for(const key of ['edges','normal','inline','utility','size','childBox','hostPosition','hostOverflow'])
        assert.deepEqual(restored[key],plain[key],'Circuit effects off did not restore '+key);
    }
    await selectCircuitType('outline');
    console.log('PASS: actual Circuit Card routes with visible pad/leg pixels, intact native border and caller images, trusted child click and forced-colors opt-out');
    const cardNotice=await assertUnreservedGalleryPreviewNotice({evaluate,send},false);
    console.log('PASS: Data Panel gallery retains original unreserved normal preference notice',JSON.stringify(cardNotice));
    await (await import('./data-panel-header-browser.mjs')).assertDataPanelHeader({send,evaluate,setMedia,click,poll,viewport,typeField,variantField:'.arise-docs-showcase-controls select:has(option[value="neutral"])',effectsButton});
    await (await import('./tech-panel-lights-browser.mjs')).assertGalleryTechPanelLights({send,evaluate,click,poll,settle,viewport,setMedia,typeField,variantField:'.arise-docs-showcase-controls select:has(option[value="neutral"])',effectsButton});

    // Energy Shield: use the real gallery's solid Card, not a replacement
    // element or diagnostic dye, and hold the wrapper glow constant while
    // comparing the new plasma shadow with a same-host paint-only peer.
    const energyCard='[data-showcase-family="energy-shield"] [data-type][data-size]';
    const energyState=()=>evaluate(`(() => {
      const c=document.querySelector(${JSON.stringify(energyCard)}),b=document.querySelector(${JSON.stringify(effectsButton)});
      if(!c||!b) return null;
      const style=getComputedStyle(c),title=c.querySelector('h3'),rect=c.getBoundingClientRect();
      const canvas=document.createElement('canvas');canvas.width=canvas.height=1;
      const ctx=canvas.getContext('2d'),rgba=color=>{
        ctx.clearRect(0,0,1,1);ctx.fillStyle=color;ctx.fillRect(0,0,1,1);return Array.from(ctx.getImageData(0,0,1,1).data);
      };
      return {type:c.dataset.type,variant:c.dataset.variant,pressed:b.getAttribute('aria-pressed'),
        forced:matchMedia('(forced-colors: active)').matches,reduced:matchMedia('(prefers-reduced-motion: reduce)').matches,
        fill:style.backgroundColor,ink:style.color,titleInk:getComputedStyle(title).color,
        fillRgba:rgba(style.backgroundColor),titleRgba:rgba(getComputedStyle(title).color),
        shadow:style.boxShadow,twShadow:style.getPropertyValue('--tw-shadow').trim(),
        edges:['Top','Right','Bottom','Left'].map(side=>[style['border'+side+'Width'],style['border'+side+'Style'],style['border'+side+'Color']]),
        clip:style.clipPath,box:[rect.left,rect.top,rect.right,rect.bottom],size:[rect.width,rect.height],
        role:c.getAttribute('role'),tabIndex:c.getAttribute('tabindex')};
    })()`);
    const energyNativeEdge=s=>assert.ok(s.clip==='none'&&s.edges.every(([width,line,color])=>width==='1px'&&line==='solid'&&opaqueColor(color)),
      'Energy Card native perimeter missing: '+JSON.stringify(s.edges));
    const energyQuiet=s=>!/(?:^|\W)(?:12|16|24)px\b/.test(s.twShadow)&&!/(?:^|\W)(?:12|16|24)px\b/.test(s.shadow);
    function energyContrast(s) {
      assert.equal(s.fillRgba[3],255,'solid shield backing must be opaque');
      assert.equal(s.titleRgba[3],255,'solid shield title must be opaque');
      const lum=rgba=>rgba.slice(0,3).reduce((sum,byte,i)=>{
        const c=byte/255;return sum+(c<=.04045?c/12.92:((c+.055)/1.055)**2.4)*[.2126,.7152,.0722][i];
      },0);
      const values=[lum(s.fillRgba),lum(s.titleRgba)];
      const ratio=(Math.max(...values)+.05)/(Math.min(...values)+.05);
      assert.ok(ratio>=4.5,'actual Energy solid title contrast: '+ratio.toFixed(2)+':1');
      return ratio;
    }
    async function selectEnergyType(type) {
      await evaluate(`(() => {const select=document.querySelector(${JSON.stringify(typeField)});select.value=${JSON.stringify(type)};
        select.dispatchEvent(new Event('change',{bubbles:true}));})()`);
      await poll('actual Energy Card '+type,async()=>(await energyState())?.type===type);
    }
    const initialEnergy=await energyState();
    assert.equal(initialEnergy.type,'outline');assert.equal(initialEnergy.pressed,'false');
    assert.equal(initialEnergy.forced,false);assert.equal(initialEnergy.reduced,false);
    await selectEnergyType('solid');
    await delay(450); // the Card's existing 400ms paint transition
    const plainEnergy=await energyState();
    energyNativeEdge(plainEnergy);assert.ok(energyQuiet(plainEnergy));
    assert.equal(plainEnergy.role,null);assert.equal(plainEnergy.tabIndex,null,'static Card must not add a tab stop');
    const solidContrast=energyContrast(plainEnergy);

    await click(effectsButton);
    await poll('actual Energy solid plasma on',async()=>{const s=await energyState();return s?.pressed==='true'&&s.twShadow.includes('inset')&&s.twShadow.includes('24px');});
    await delay(450);
    const chargedEnergy=await energyState();
    energyNativeEdge(chargedEnergy);energyContrast(chargedEnergy);
    for(const value of [chargedEnergy.twShadow,chargedEnergy.shadow]) {
      assert.match(value,/\binset\b/);
      for(const length of ['16px','12px','24px']) assert.ok(value.includes(length),'missing solid plasma radius '+length);
    }
    for(const key of ['edges','fill','ink','titleInk','size','role','tabIndex']) assert.deepEqual(chargedEnergy[key],plainEnergy[key],'Energy plasma changed '+key);

    await evaluate('document.querySelector('+JSON.stringify(energyCard)+').scrollIntoView({block:"center",behavior:"instant"})');
    await settle();
    const energyBox=(await energyState()).box,[el,et,er,eb]=energyBox;
    const emx=(el+er)/2,emy=(et+eb)/2;
    const insetPoints=[[el+4,emy],[er-4,emy],[emx,et+4],[emx,eb-4]];
    const outerPoints=[[el-4,emy],[er+4,emy],[emx,et-4],[emx,eb+4]];
    const energyViewport=await evaluate('[innerWidth,innerHeight,devicePixelRatio]');
    assert.equal(energyViewport[2],1);
    const energyPoints=[...insetPoints,...outerPoints];
    assert.ok(energyPoints.every(([x,y])=>x>=2&&y>=2&&x<energyViewport[0]-2&&y<energyViewport[1]-2),'Energy paint probes must be onscreen');
    const energyShot=async()=>{const {data}=await send('Page.captureScreenshot',{format:'png',fromSurface:true,captureBeyondViewport:false});assert.ok(data);return data;};
    const actualEnergyPixels=await energyShot();
    const originalEnergyAttrs=await evaluate(`(() => {const c=document.querySelector(${JSON.stringify(energyCard)});
      return {style:c.getAttribute('style'),className:c.getAttribute('class')};})()`);
    async function restoreEnergyAttrs() {
      await evaluate(`(() => {const c=document.querySelector(${JSON.stringify(energyCard)}),attrs=${JSON.stringify(originalEnergyAttrs)};
        for(const [name,value] of [['style',attrs.style],['class',attrs.className]]) {
          if(value===null)c.removeAttribute(name);else c.setAttribute(name,value);
        }})()`);
      await settle();
    }
    try {
      await evaluate(`(() => {const c=document.querySelector(${JSON.stringify(energyCard)});
        c.style.transition='none';c.style.setProperty('--tw-shadow','0 0 #0000');})()`);
      await settle();
      const peer=await energyState();
      assert.ok(energyQuiet(peer));assert.deepEqual(peer.box,energyBox);assert.deepEqual(peer.edges,chargedEnergy.edges);assert.equal(peer.fill,chargedEnergy.fill);
      const peerEnergyPixels=await energyShot();
      const energyDeltas=await evaluate(`(async () => {
        const points=${JSON.stringify(energyPoints)},viewport=${JSON.stringify(energyViewport)};
        async function sample(png) {
          const bitmap=await createImageBitmap(new Blob([Uint8Array.from(atob(png),c=>c.charCodeAt(0))],{type:'image/png'}));
          try {
            if(bitmap.width!==viewport[0]||bitmap.height!==viewport[1]) throw Error('Energy screenshot viewport mismatch');
            const canvas=document.createElement('canvas');canvas.width=bitmap.width;canvas.height=bitmap.height;
            const ctx=canvas.getContext('2d');ctx.drawImage(bitmap,0,0);
            return points.map(([x,y])=>Array.from(ctx.getImageData(Math.floor(x)-1,Math.floor(y)-1,3,3).data));
          } finally {bitmap.close();}
        }
        const [on,off]=await Promise.all([sample(${JSON.stringify(actualEnergyPixels)}),sample(${JSON.stringify(peerEnergyPixels)})]);
        return on.map((colors,i)=>Math.max(...colors.map((value,j)=>j%4===3?0:Math.abs(value-off[i][j]))));
      })()`);
      assert.equal(energyDeltas.length,8);
      // The ordinary soft glow must change visible RGB channels in all four
      // inner and all four outer edge neighborhoods; no added diagnostic ink.
      assert.ok(energyDeltas.every(delta=>delta>=10),'Energy visible inset/edge pixels missing: '+JSON.stringify(energyDeltas));

      // Browser CSS probes complement the direct/public Card-prop SSR checks.
      // Apply the ordinary compiled shadow-none utility and then a caller
      // inline shadow on the same host, restoring all attributes afterward.
      await restoreEnergyAttrs();
      await evaluate(`(() => {const c=document.querySelector(${JSON.stringify(energyCard)});c.style.transition='none';c.classList.add('shadow-none');})()`);
      await settle();
      const callerNone=await energyState();
      assert.ok(energyQuiet(callerNone),'compiled caller shadow-none must suppress plasma');
      assert.deepEqual(callerNone.edges,chargedEnergy.edges);assert.equal(callerNone.fill,chargedEnergy.fill);
      await restoreEnergyAttrs();
      await evaluate(`(() => {const c=document.querySelector(${JSON.stringify(energyCard)});c.style.transition='none';
        c.style.boxShadow='rgb(12, 34, 56) 1px 2px 3px 4px';})()`);
      await settle();
      const callerInline=await energyState();
      assert.equal(callerInline.shadow,'rgb(12, 34, 56) 1px 2px 3px 4px','inline caller shadow must win');
      assert.deepEqual(callerInline.edges,chargedEnergy.edges);assert.equal(callerInline.fill,chargedEnergy.fill);
    } finally {
      await restoreEnergyAttrs();
      await delay(450);
    }

    await setMedia(true,false);
    await delay(450);
    try {
      const forcedEnergy=await energyState();
      assert.equal(forcedEnergy.pressed,'true');assert.equal(forcedEnergy.forced,true);assert.ok(energyQuiet(forcedEnergy));
      energyNativeEdge(forcedEnergy);
      // The static Card must itself receive the real native Tab after the
      // caller opts it into sequential focus. Keep the existing paint oracle.
      try {
        await withCardSequentialTab({evaluate,tab,selector:energyCard,effectsButton,
          focusClasses:['arise-forced-focus','focus-visible:ring-2','focus-visible:ring-[var(--es-plasma-1)]'],
          verify:async()=>{
            await assertForcedFocus(evaluate,{selector:energyCard});
            assert.ok(energyQuiet(await energyState()),'forced focus must not restore plasma decoration');
          }});
      } finally {await restoreEnergyAttrs();}
    } finally {
      await setMedia(false,false);
    }
    await click(effectsButton);
    await delay(450);
    await poll('actual Energy solid plasma off',async()=>{const s=await energyState();return s?.pressed==='false'&&energyQuiet(s);});
    const restoredEnergy=await energyState();
    energyNativeEdge(restoredEnergy);energyContrast(restoredEnergy);
    for(const key of ['edges','fill','ink','titleInk','size','role','tabIndex']) assert.deepEqual(restoredEnergy[key],plainEnergy[key],'Energy effects off did not restore '+key);
    await selectEnergyType(initialEnergy.type);
    const finalEnergy=await energyState();
    assert.deepEqual([finalEnergy.type,finalEnergy.variant,finalEnergy.pressed,finalEnergy.forced,finalEnergy.reduced],
      [initialEnergy.type,initialEnergy.variant,initialEnergy.pressed,initialEnergy.forced,initialEnergy.reduced]);
    console.log('PASS: actual Energy Shield solid text contrast '+solidContrast.toFixed(2)+':1, visible inset and outer plasma pixels, caller shadows, native border and forced-color focus');


    // The same actual gallery controls must select different structural and
    // semantic variants. A source token check cannot prove visible contrast on
    // the surrounding docs surface; inspect normal paint without diagnostic dye.
    const angularCard='[data-showcase-family="angular-corner"] .cyber-shape-frame-after';
    const honeyCard='[data-showcase-family="honey-comb"] .cyber-shape-frame-after';
    const variantField='.arise-docs-showcase-controls select:has(option[value="neutral"])';
    const cardSelection=()=>evaluate(`(() => {
      const type=document.querySelector(${JSON.stringify(typeField)}),variant=document.querySelector(${JSON.stringify(variantField)});
      const angular=document.querySelector(${JSON.stringify(angularCard)}),honey=document.querySelector(${JSON.stringify(honeyCard)});
      const a=getComputedStyle(angular),h=getComputedStyle(honey);
      return {controls:[type.value,variant.value],angularType:angular.dataset.type,angularVariant:angular.dataset.variant,
        honeyType:honey.dataset.type,angularSurface:a.backgroundColor,honeyGrid:h.backgroundImage};
    })()`);
    async function chooseCard(type,variant) {
      // Establish fixture state through the real controlled select events, not
      // class/style mutation or direct component state injection.
      for(const [selector,value] of [[typeField,type],[variantField,variant]]) {
        await evaluate(`(() => {
          const select=document.querySelector(${JSON.stringify(selector)}),value=${JSON.stringify(value)};
          if(!select||![...select.options].some(option=>option.value===value)) throw Error('Missing real card option: '+value);
          if(select.value!==value){select.value=value;select.dispatchEvent(new Event('change',{bubbles:true}));}
        })()`);
      }
      await poll('actual card '+type+' / '+variant,async()=>{
        const s=await cardSelection();
        return s.controls[0]===type&&s.controls[1]===variant&&s.angularType===type&&s.angularVariant===variant&&s.honeyType===type;
      });
      await delay(400); // allow the actual cards' 300ms color transitions
      const s=await cardSelection();
      assert.deepEqual(s.controls,[type,variant]);
      assert.equal(s.angularType,type);assert.equal(s.angularVariant,variant);assert.equal(s.honeyType,type);
      assert.equal(opaqueColor(s.angularSurface),type==='default','actual Angular structural surface');
      if(type==='outline') assert.equal(s.honeyGrid,'none','Honey outline must not retain the filled lattice');
      else assert.match(s.honeyGrid,/radial-gradient\(.*linear-gradient\(/,'Honey default must retain its actual lattice');
      await assertActualNormalPaint(send,evaluate,{selector:angularCard,pseudo:'::after',minWidth:2});
    }
    for(const variant of ['default','neutral']) for(const type of ['outline','default']) await chooseCard(type,variant);
    // Restore the original route settings before other independent witnesses.
    await chooseCard('outline','default');
    console.log('PASS: selected default/neutral Angular card natural edge contrast and distinct actual Honey card types');
    await (await import('./terminal-card-type-browser.mjs')).assertTerminalCardTypes({send,evaluate,setMedia,click,poll,viewport,typeField,variantField,effectsButton});
    await (await import('./tactical-card-brackets-browser.mjs')).assertTacticalCardBrackets({send,evaluate,setMedia,click,poll,tab,viewport,typeField,variantField,effectsButton});
    await (await import('./matrix-card-lattice-browser.mjs')).assertMatrixCardLattice({send,evaluate,setMedia,click,poll,settle,typeField,variantField,effectsButton});
    await (await import('./glass-card-default-browser.mjs')).assertGlassCardDefault({send,evaluate,setMedia,click,poll,viewport,typeField,variantField,effectsButton});
    await (await import('./neon-card-tube-browser.mjs')).assertNeonCardTube({send,evaluate,setMedia,click,poll,settle,typeField,variantField,effectsButton});
    await (await import('./compact-card-ink-browser.mjs')).assertCompactCardInk({send,evaluate,setMedia,click,poll,viewport,typeField,variantField,effectsButton});
    await (await import('./holo-frame-card-browser.mjs')).assertHoloFrameCard({send,evaluate,setMedia,click,poll,settle,tab,viewport,typeField,variantField,effectsButton});
    await (await import('./ghost-card-focus-browser.mjs')).assertGhostCardFocus({send,evaluate,setMedia,click,poll,viewport,typeField,effectsButton});

    // Actual pointerless gallery backdrops are not substitute hit masks.
    const backingLayout=await evaluate(`(() => {
      const card=document.querySelector('[data-showcase-family="angular-corner"]');
      const label=card.querySelector('.arise-docs-version-tag');
      const backing=card.querySelector('.arise-docs-version-backdrop');
      const parent=getComputedStyle(backing.parentElement);
      return {labelBottom:label.getBoundingClientRect().bottom,frameTop:backing.getBoundingClientRect().top,overflowX:parent.overflowX,overflowY:parent.overflowY};
    })()`);
    assert.ok(backingLayout.labelBottom<=backingLayout.frameTop+.5,'version tag must not cover the top perimeter');
    assert.equal(backingLayout.overflowX,'visible','decorative frame shell must not clip its outline');
    assert.equal(backingLayout.overflowY,'visible','decorative frame shell must not clip its outline');
    await assertBrowserOutline(send,evaluate,{selector:'[data-showcase-family="angular-corner"] .arise-docs-version-backdrop.cyber-shape-frame',cuts:[12,12,12,12],stroke:1});
    await viewport(1440);
    await visit('/ui','!!document.querySelector(".arise-docs-index-backdrop.cyber-shape-frame")');
    await assertBrowserOutline(send,evaluate,{selector:'.arise-docs-index-backdrop.cyber-shape-frame',cuts:[12,12,12,12],stroke:1});
    console.log('PASS: actual gallery index and version card backing perimeters');

    // The gallery filter is a real native field, not a synthetic directory.
    const catalogLinksSelector = '.arise-docs-index-link';
    const catalogLinks = await evaluate('[...document.querySelectorAll(' + JSON.stringify(catalogLinksSelector) + ')].map(link=>link.getAttribute("href"))');
    const catalogCount = catalogLinks.length;
    assert.ok(catalogCount > 20, 'expected complete source-backed gallery directory');
    assert.equal(new Set(catalogLinks).size,catalogCount,'duplicate canonical showcase route');
    assert.equal(catalogLinks.filter(link=>link==='/ui/toggle-group').length,1,'expected one original Toggle Group link');
    const searchSelector = '.arise-docs-search-controls input';
    const clearSelector = '.arise-docs-search-controls button';
    await assertBrowserOutline(send,evaluate,{
      selector:'.arise-docs-search-frame.cyber-shape-frame',cuts:[12,12,12,12],stroke:1,
    });
    const searchState = () => evaluate(`(() => {
      const search=document.querySelector('${searchSelector}');
      const clear=document.querySelector('${clearSelector}');
      const results=document.getElementById(search?.getAttribute('aria-controls') ?? '');
      const box=element => {
        const r=element?.getBoundingClientRect();
        return r && [r.left,r.right,r.height];
      };
      const hit=element => {
        const r=element?.getBoundingClientRect();
        return !!r && element.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2));
      };
      return {
        path:location.pathname, historyLength:history.length,
        query:search?.value,type:search?.type,label:search?.labels?.[0]?.textContent,
        linked:!!results, clearDisabled:clear?.disabled,
        resultCount:results?.querySelectorAll('${catalogLinksSelector}').length,
        links:[...(results?.querySelectorAll('${catalogLinksSelector}') ?? [])].map(link=>link.getAttribute('href')),
        empty:!!results?.querySelector('.arise-docs-search-empty'),
        status:document.querySelector('.arise-docs-search [role=status]')?.textContent,
        q:new URLSearchParams(location.search).get('q'), keep:new URLSearchParams(location.search).get('keep'), hash:location.hash,
        clientWidth:document.documentElement.clientWidth, docWidth:document.documentElement.scrollWidth,
        boxes:[box(search),box(clear)], hits:[hit(search),hit(clear)],
        focus:document.activeElement===search, focusVisible:search?.matches(':focus-visible'),
        outline:search && [getComputedStyle(search).outlineStyle,getComputedStyle(search).outlineWidth,getComputedStyle(search).outlineColor],
      };
    })()`);
    const checkSearch = (indexPath, query, count, links) => poll('actual gallery search '+indexPath+' '+query, async () => {
      const state=await searchState();
      assert.deepEqual(
        [state.path,state.query,state.type,state.label,state.linked,state.clearDisabled,state.resultCount,state.empty,state.status,state.q,state.keep,state.hash],
        [indexPath,query,'search','Find a showcase',true,!query,count,count===0,'Showing '+count+' of '+catalogCount+' showcases',query || null,'1','#catalog'],
      );
      if(links)assert.deepEqual(state.links,links);
      assert.ok(state.docWidth<=state.clientWidth+1,'gallery search overflows document');
      for(const [left,right,height] of state.boxes) {
        assert.ok(left>=-1&&right<=state.clientWidth+1&&right-left>=44&&height>=44,'gallery search control outside viewport or below 44px');
      }
      return state;
    });
    async function selectSearchText() {
      const params={key:'a',code:'KeyA',windowsVirtualKeyCode:65,nativeVirtualKeyCode:65,modifiers:2};
      await send('Input.dispatchKeyEvent',{type:'keyDown',...params});
      await send('Input.dispatchKeyEvent',{type:'keyUp',...params});
      assert.ok(await evaluate(`(() => {
        const input=document.querySelector('${searchSelector}');
        return input===document.activeElement && input.selectionStart===0 && input.selectionEnd===input.value.length;
      })()`),'Ctrl+A did not select the actual native search value');
    }
    async function typeSearchText(text) {
      for(const key of text) {
        const code='Key'+key.toUpperCase(), keyCode=key.toUpperCase().charCodeAt(0);
        const params={key,code,windowsVirtualKeyCode:keyCode,nativeVirtualKeyCode:keyCode};
        await send('Input.dispatchKeyEvent',{type:'keyDown',...params,text:key,unmodifiedText:key});
        await send('Input.dispatchKeyEvent',{type:'keyUp',...params});
      }
    }
    async function searchEnter() {
      // Reuse the characterized native Enter keydown/keypress protocol.
      for (const event of nativeButtonKeyEvents('Enter')) await send('Input.dispatchKeyEvent',event);
    }
    async function focusedAliasTarget(route) {
      assert.equal(await evaluate('document.activeElement?.getAttribute("href")'),route);
      await evaluate('document.activeElement.scrollIntoView({block:"center",behavior:"instant"})');
      await settle();
      const target=await evaluate(`(() => {
        const link=document.activeElement, r=link.getBoundingClientRect(), note=link.querySelector('span span');
        const caption=note.getBoundingClientRect();
        return {label:note.textContent,focus:link.matches(':focus-visible'), hit:link.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)),
          fits:r.left>=-1&&r.right<=document.documentElement.clientWidth+1&&r.height>=44&&
            caption.left>=r.left-1&&caption.right<=r.right+1&&caption.top>=r.top-1&&caption.bottom<=r.bottom+1};
      })()`);
      const {label,...usable}=target;
      assert.deepEqual(usable,{focus:true,hit:true,fits:true},route+' explanatory alias must fit and keep its native link usable');
      return label;
    }
    for(const [width,forced,indexPath] of [[1440,false,'/ui'],[320,true,'/showcases']]) {
      await viewport(width);
      await setMedia(forced,forced);
      const opened=await send('Page.navigate',{url:origin+indexPath+'?q=BUTTON+GROUP&keep=1#catalog'});
      assert.ok(!opened.errorText,opened.errorText);
      const initial=await checkSearch(indexPath,'BUTTON GROUP',1,['/ui/button-group']);
      await evaluate('document.querySelector('+JSON.stringify('nav[aria-label="Primary"] a[aria-current="page"]')+').focus()');
      await tab();
      await evaluate('document.querySelector('+JSON.stringify(searchSelector)+').scrollIntoView({block:"center",behavior:"instant"})');
      await settle();
      let filter=await searchState();
      assert.ok(filter.focus&&filter.focusVisible,'native search did not receive keyboard focus');
      assert.deepEqual(filter.hits,[true,true],'gallery search controls are obscured');
      assert.deepEqual(filter.outline.slice(0,2),['solid','2px']);
      assert.ok(opaqueColor(filter.outline[2]),'gallery input focus has no opaque paint');

      await selectSearchText();
      await typeSearchText('unmatchedzzarise');
      await checkSearch(indexPath,'unmatchedzzarise',0,[]);
      await selectSearchText();
      await typeSearchText('system');
      filter=await checkSearch(indexPath,'system',1,['/ui/system']);
      assert.equal(filter.historyLength,initial.historyLength,'typing must replace, not append history entries');
      // Tab through the clear button to a sole, real route. Back navigation
      // must recover the URL filter, not restore a blank internal state.
      if(!forced) {
        await tab();
        assert.equal(await evaluate('document.activeElement===document.querySelector('+JSON.stringify(clearSelector)+')'),true);
        await tab();
        assert.equal(await evaluate('document.activeElement?.getAttribute("href")'),'/ui/system');
        await searchEnter();
        await poll('filtered link route',()=>evaluate('location.pathname === "/ui/system" && !!document.querySelector(".arise-system-preview h1")'));
        await evaluate('history.back()');
        await checkSearch(indexPath,'system',1,['/ui/system']);
      }
      await evaluate('document.querySelector('+JSON.stringify(searchSelector)+').focus()');
      await tab();
      assert.equal(await evaluate('document.activeElement===document.querySelector('+JSON.stringify(clearSelector)+')'),true);
      const beforeClear=await searchState();
      await searchEnter();
      filter=await checkSearch(indexPath,'',catalogCount,catalogLinks);
      assert.equal(filter.historyLength,beforeClear.historyLength,'clear should not append a history entry');
      assert.ok(filter.focus&&filter.focusVisible,'clearing the gallery filter lost keyboard focus');
      console.log('PASS: '+width+'px real gallery URL search, native character typing, zero results and clear focus');

      // Eleven Vercel labs use ten original links; Input hosts two labs.
      const genericAlias='Vercel';
      const genericRoutes=['/ui/button-group','/ui/toggle-group','/ui/input','/ui/slider','/ui/select','/ui/tabs','/ui/pagination','/ui/navigation-menu','/ui/scroll-area','/ui/progress'];
      const generic=await send('Page.navigate',{url:origin+indexPath+'?q='+encodeURIComponent(genericAlias)+'&keep=1#catalog'});
      assert.ok(!generic.errorText,generic.errorText);
      await checkSearch(indexPath,genericAlias,genericRoutes.length,genericRoutes);

      await evaluate('document.querySelector('+JSON.stringify('nav[aria-label="Primary"] a[aria-current="page"]')+').focus()');
      await tab();
      filter=await searchState();
      assert.ok(filter.focus&&filter.focusVisible,'generic search input did not receive native keyboard focus');
      await tab();
      assert.equal(await evaluate('document.activeElement===document.querySelector('+JSON.stringify(clearSelector)+')'),true);
      for(const route of genericRoutes){
        await tab();
        const label=await focusedAliasTarget(route);
        assert.match(label,/Includes Vercel UI SDK/);
        for(const lab of ({
          '/ui/button-group':['Operations Toolbar'],
          '/ui/toggle-group':['Field Controls Lab'],
          '/ui/input':['Number Input','Resource Quantity Lab','File Input','Local Manifest Picker'],
          '/ui/slider':['Resonance Range Lab','Vercel Slider'],
          '/ui/select':['Signal Channel Lab','Vercel Combobox'],
          '/ui/tabs':['Relay Channels Lab','Vercel Tabs'],
          '/ui/pagination':['Archive Index Lab','Vercel Pagination'],
          '/ui/navigation-menu':['Dossier Tree Lab','Vercel Tree'],
          '/ui/scroll-area':['Dossier Split View Lab','Vercel Resizable'],
          '/ui/progress':['Resource Meter Lab'],
        })[route])assert.ok(label.includes(lab),route+' is missing its '+lab+' discovery label');
      }
      console.log('PASS: '+width+'px Vercel discovery exposes ten canonical usable routes and all eleven labs');

      // A named Dossier search resolves to one existing route; the later
      // actual Dossier browser witness covers its mounted interaction.
      const dossierAlias='Dossier Tree Lab';
      const openedDossierAlias=await send('Page.navigate',{url:origin+indexPath+'?q='+encodeURIComponent(dossierAlias)+'&keep=1#catalog'});
      assert.ok(!openedDossierAlias.errorText,openedDossierAlias.errorText);
      await checkSearch(indexPath,dossierAlias,1,['/ui/navigation-menu']);
      await evaluate('document.querySelector('+JSON.stringify('nav[aria-label="Primary"] a[aria-current="page"]')+').focus()');
      await tab();
      filter=await searchState();
      assert.ok(filter.focus&&filter.focusVisible,'Dossier search input did not receive native keyboard focus');
      await tab();
      assert.equal(await evaluate('document.activeElement===document.querySelector('+JSON.stringify(clearSelector)+')'),true);
      await tab();
      const dossierLabel=await focusedAliasTarget('/ui/navigation-menu');
      assert.match(await evaluate('document.activeElement?.textContent'), /^Navigation Menu/);
      assert.match(dossierLabel,/Dossier Tree Lab/);
      console.log('PASS: '+width+'px Dossier Tree discovery uses the original Navigation Menu link');

      // Narrow Field Controls remains a sole original Toggle Group link,
      // with the same trusted-key/route/return-focus witness.
      const alias='Field Controls';
      const openedLabAlias=await send('Page.navigate',{url:origin+indexPath+'?q='+encodeURIComponent(alias)+'&keep=1#catalog'});
      assert.ok(!openedLabAlias.errorText,openedLabAlias.errorText);
      await checkSearch(indexPath,alias,1,['/ui/toggle-group']);
      const aliasLabel=await evaluate('document.querySelector('+JSON.stringify(catalogLinksSelector)+')?.textContent');
      assert.match(aliasLabel,/Toggle Group/);
      assert.match(aliasLabel,/Includes Vercel UI SDK · Field Controls Lab/);

      await evaluate('document.querySelector('+JSON.stringify('nav[aria-label="Primary"] a[aria-current="page"]')+').focus()');
      await tab();
      filter=await searchState();
      assert.ok(filter.focus&&filter.focusVisible,'alias search input did not receive native keyboard focus');
      await tab();
      assert.equal(await evaluate('document.activeElement===document.querySelector('+JSON.stringify(clearSelector)+')'),true);
      await tab();
      await focusedAliasTarget('/ui/toggle-group');

      if(!forced) {
        // Start from the actual result route, then use the page's in-document
        // jump once the real lab has mounted. Do not assume a cold fragment.
        await searchEnter();
        await poll('alias link opens the existing Field Controls Lab route',()=>evaluate(
          'location.pathname === "/ui/toggle-group" && !!document.querySelector("#field-controls-lab .arise-field-lab") && !!document.querySelector('+JSON.stringify('a[href="#field-controls-lab"]')+')'
        ));
        await evaluate(`document.querySelector('a[href="#field-controls-lab"]').scrollIntoView({block:"center",behavior:"instant"})`);
        await poll('field-controls jump settled for native interaction',async()=>{
          const rect=()=>evaluate(`(() => {
            const link=document.querySelector('a[href="#field-controls-lab"]'), box=link.getBoundingClientRect();
            return {top:box.top,left:box.left,hit:link.contains(document.elementFromPoint(box.left+box.width/2,box.top+box.height/2))};
          })()`);
          const before=await rect(); await settle(); const after=await rect();
          return after.hit && Math.abs(before.top-after.top)<.25 && Math.abs(before.left-after.left)<.25;
        });
        await click('a[href="#field-controls-lab"]');
        await poll('alias result follows the existing field-controls jump',()=>evaluate(
          'location.hash === "#field-controls-lab" && !!document.querySelector("#field-controls-lab [role=radiogroup]")'
        ));
        await evaluate('history.back()');
        await poll('back from field lab jump',()=>evaluate('location.pathname === "/ui/toggle-group" && location.hash === ""'));
        await evaluate('history.back()');
        await checkSearch(indexPath,alias,1,['/ui/toggle-group']);
      }

      await evaluate('document.querySelector('+JSON.stringify(searchSelector)+').focus()');
      await tab();
      assert.equal(await evaluate('document.activeElement===document.querySelector('+JSON.stringify(clearSelector)+')'),true);
      const aliasBeforeClear=await searchState();
      await searchEnter();
      filter=await checkSearch(indexPath,'',catalogCount,catalogLinks);
      assert.equal(filter.historyLength,aliasBeforeClear.historyLength,'clearing an alias must not add history entries');
      assert.ok(filter.focus&&filter.focusVisible,'clearing the alias lost native keyboard focus');
      console.log('PASS: '+width+'px Vercel Field Controls discovery through the original Toggle Group link; canonical directory and URL focus preserved');
    }
    await setMedia(false,false);


    await viewport(1440);
    await setMedia(false,false);
    await visit('/panels','document.querySelectorAll("main [data-legacy-frame]").length === 7');
    const legacy=(width,forced)=>poll('legacy panels '+width+' forced='+forced,async()=>{
      const state=await evaluate('('+legacyPanelsSnapshot.toString()+')()');assertLegacyPanels(state,width,forced);return state;
    });
    const wide=await legacy(1440,false);
    const paintLegacyNotches=async()=>{
      for(const shape of ['v1','v3','v7']) await assertBrowserSvgStroke(send,evaluate,{
        selector:'[data-legacy-frame="'+shape+'"]',expectedPoints:(w,h)=>getLegacyFramePoints(shape,w,h),
      });
    };
    await paintLegacyNotches();
    await viewport(320);
    const narrow=await legacy(320,false);
    assert.ok(narrow.frames.every((row,i)=>row.width < wide.frames[i].width && row.points!==wide.frames[i].points),'legacy SVG did not resize after viewport change');
    await paintLegacyNotches();
    console.log('PASS: actual irregular legacy SVG stroke joins and notches at 1440px and 320px');
    await setMedia(true,false);
    await legacy(320,true);
    await setMedia(false,false);
    console.log('PASS: actual seven legacy SVG panels, ResizeObserver geometry and forced-color stroke');

    // Actual native focus ink, on a known gallery backing. Separate helper
    // keeps this late color witness independent of motion and overlay lanes.
    await viewport(1440);
    const { runFocusRingCanary } = await import('./focus-ring-browser-contract.mjs');
    await runFocusRingCanary({ visit, send, evaluate, poll, settle, tab, setMedia });

    const { assertGalleryDefaultCarouselMotion, assertGalleryAngularCarouselMotion, assertGalleryPillCarouselMotion, assertGalleryTacticalCarouselMotion, assertGalleryCompactCarouselMotion } = await import('./default-carousel-browser.mjs');
    await assertGalleryDefaultCarouselMotion({ send, evaluate, click, poll, settle, setMedia, visit, viewport });
    console.log('PASS: real Default gallery Carousel native controls, keyboard slide geometry, reduced/forced jump and 320px interaction');
    await assertGalleryAngularCarouselMotion({ send, evaluate, click, poll, settle, setMedia, visit, viewport });
    console.log('PASS: real Angular Corner gallery Carousel clipped native viewport/frames, trusted keyboard movement, preferences and 320px native controls');
    await assertGalleryPillCarouselMotion({ send, evaluate, click, poll, settle, setMedia, visit, viewport });
    console.log('PASS: real Pill gallery Carousel rounded native viewport, themed buttons, trusted keyboard movement, preferences and 320px native controls');
    const { assertGalleryDataPanelCarouselMotion } = await import('./default-carousel-browser.mjs');
    await assertGalleryDataPanelCarouselMotion({ send, evaluate, click, poll, settle, setMedia, visit, viewport });
    console.log('PASS: real Data Panel gallery Carousel native square controls and viewport, trusted motion, reduced/forced jump and 320px interaction');
    await assertGalleryTacticalCarouselMotion({ send, evaluate, click, poll, settle, setMedia, visit, viewport });
    console.log('PASS: real Tactical HUD gallery Carousel original unclipped viewport, bracket and scanline controls, trusted movement/preferences and 320px native controls');
    await assertGalleryCompactCarouselMotion({ send, evaluate, click, poll, settle, setMedia, visit, viewport });
    console.log('PASS: real Compact gallery Carousel plain viewport, square native 1px controls, trusted movement/preferences and 320px native controls');




    // Open actual gallery controls and validate portal ownership, accessible
    // modal content, exactly one painted backdrop, real dismissal and focus.
    await setMedia(false,true);
    await viewport(1440);
    async function overlayCase(family,config,closeText) {
      const trigger='[data-showcase-family="'+family+'"] button';
      const read=()=>evaluate('('+overlaySnapshot.toString()+')('+JSON.stringify(trigger)+')');
      await click(trigger);
      const first=await poll('first actual '+family+' '+config.title,async()=>{
        const state=await read();return state.open?state:null;
      });
      assertOverlaySnapshot(first,config);
      await poll('painted single '+family+' '+config.title,async()=>{
        const state=await read();assertOverlaySnapshot(state,{...config,paint:true});return true;
      });
      if(config.geometry){
        await assertBrowserOutline(send,evaluate,{selector:'[role="'+config.role+'"][data-state="open"]',...config.geometry,scroll:false});
      }
      if(closeText) {
        const point=await evaluate('(()=>{const options=[...document.querySelectorAll('+JSON.stringify('[role="'+config.role+'"][data-state="open"] button')+')];const el=options.find(b=>b.textContent.trim()==='+JSON.stringify(closeText)+');if(!el)throw Error("Missing modal close action");const r=el.getBoundingClientRect();const x=r.left+r.width/2,y=r.top+r.height/2;return {x,y,hit:el.contains(document.elementFromPoint(x,y))}})()');
        assert.equal(point.hit,true,'actual modal close action is obscured');
        const {x,y}=point;
        await send('Input.dispatchMouseEvent',{type:'mousePressed',x,y,button:'left',clickCount:1});
        await send('Input.dispatchMouseEvent',{type:'mouseReleased',x,y,button:'left',clickCount:1});
      } else {
        const esc={key:'Escape',code:'Escape',windowsVirtualKeyCode:27,nativeVirtualKeyCode:27};
        await send('Input.dispatchKeyEvent',{type:'keyDown',...esc});
        await send('Input.dispatchKeyEvent',{type:'keyUp',...esc});
      }
      await poll('close and restore '+family+' '+config.title,async()=>{
        const state=await read();assertOverlayClosed(state);return true;
      });
    }
    const dialog={role:'dialog',title:'Dialog Title',description:'This is a dialog description with some sample text.'};
    await visit('/ui/dialog','document.querySelectorAll("[data-showcase-family] button").length===21');
    await overlayCase('angular-corner',{...dialog,shape:'angular',geometry:{cuts:[20,20,20,20],stroke:1}});
    await overlayCase('pill',{...dialog,shape:'pill'},'Close');
    await overlayCase('honey-comb',dialog);
    await viewport(320);
    await overlayCase('angular-corner',{...dialog,shape:'angular',geometry:{cuts:[20,20,20,20],stroke:1}},'Close');
    await viewport(1440);
    const alert={role:'alertdialog',title:'Are you sure?',description:'This action cannot be undone. This will permanently delete the item.'};
    await visit('/ui/alert-dialog','document.querySelectorAll("[data-showcase-family] button").length===21');
    await overlayCase('angular-corner',{...alert,shape:'angular',geometry:{cuts:[16,16,16,16],stroke:2}},'Cancel');
    await overlayCase('pill',{...alert,shape:'pill'},'Cancel');
    await visit('/ui/drawer','document.querySelectorAll("[data-showcase-family] button").length===21');
    await overlayCase('angular-corner',{role:'dialog',title:'Drawer Title',description:'Drawer description and content.',handles:1,expectFocus:false});
    await visit('/ui/sheet','document.querySelectorAll("[data-showcase-family] button").length===21');
    await overlayCase('angular-corner',{role:'dialog',title:'Sheet Title',description:'Sheet description and content goes here.',shape:'angular'},'Close');
    await setMedia(false,false);
    console.log('PASS: real gallery dialogs, alerts, drawer and sheet portals, single backdrops, close actions and returned focus');

    await (await import('./context-menu-submenu-browser.mjs')).assertGalleryContextSubmenu({ send, evaluate, poll, settle, viewport, setMedia, visit });
    console.log('PASS: actual Angular Context Menu submenu native keys, portals, continuous cut perimeter and forced/reduced paint at 1440/320');
    await (await import('./honey-dropdown-focus-browser.mjs')).assertHoneyDropdownActions({send,evaluate,poll,settle,viewport,setMedia,visit});
    console.log('PASS: Honey native Dropdown action five-edge focus paint, trusted roving and forced colors at 1440/320');

    const { assertGallerySwitchMotion } = await import('./switch-motion-browser.mjs');
    await assertGallerySwitchMotion({ evaluate, click, poll, settle, setMedia, visit, families: VERSIONS });
    console.log('PASS: native gallery Switch checked states, retained track/thumb motion, Angular RTL and immediate reduced/forced state');
    const { assertGalleryCircuitSwitch } = await import('./circuit-switch-browser.mjs');
    await assertGalleryCircuitSwitch({send, evaluate, poll, settle, setMedia, viewport});
    const { assertGalleryNeonSwitch } = await import('./neon-switch-browser.mjs');
    await assertGalleryNeonSwitch({send, evaluate, poll, settle, setMedia, viewport});
    const { assertGalleryMatrixSwitch } = await import('./matrix-switch-browser.mjs');
    await assertGalleryMatrixSwitch({send, evaluate, poll, settle, setMedia, viewport});

    const { assertGalleryCollapsibleMotion } = await import('./collapsible-motion-browser.mjs');
    await assertGalleryCollapsibleMotion({ evaluate, click, poll, settle, setMedia, visit, families: VERSIONS });
    console.log('PASS: real native gallery Collapsible measured entry, immediate close and preference/cancellation lifecycle');
    await (await import('./angular-accordion-browser.mjs')).assertNativeAccordionFamilies({send,evaluate,poll,settle,viewport,setMedia,visit});
    console.log('PASS: actual Angular and Quantum Gate Accordion native disclosures, continuous 8px/2px and 12px/1px mixed cut rings, trusted focus and forced colors at 1440/320');
    await (await import('./pill-accordion-browser.mjs')).assertPillAccordion({send,evaluate,poll,settle,viewport,setMedia,visit});
    console.log('PASS: actual Pill native Accordion physical capsule/open shoulders and 2px border, trusted keyboard, forced and reduced at 1440/320');
    await (await import('./tech-panel-accordion-browser.mjs')).assertTechPanelAccordion({send,evaluate,poll,settle,viewport,setMedia,click});
    console.log('PASS: actual Tech Panel Accordion native rack seam, native disclosure and owned motion at 1440/320, reduced and forced');
    await (await import('./circuit-board-accordion-browser.mjs')).assertCircuitAccordion({send,evaluate,poll,settle,viewport,setMedia,click});
    console.log('PASS: actual Circuit Board native PCB disclosure seam, trusted focus/refs/keyboard and owned chevron at 1440/320, reduced and forced');
    await (await import('./default-popover-entry-browser.mjs')).assertGalleryDefaultPopoverEntry({send,evaluate,poll,settle,click,viewport,setMedia,visit});
    await (await import('./angular-hover-entry-browser.mjs')).assertGalleryAngularHoverEntry({send,evaluate,poll,settle,click,viewport,setMedia,visit});
    await visit('/ui/button-group','!!document.getElementById("op-toolbar-horizontal")');
    await (await import('./operations-toolbar-browser.mjs')).assertOperationsToolbar({send,evaluate,click,poll,settle,viewport,setMedia});
    console.log('PASS: actual public Operations Toolbar under Button Group, native roving focus, caret, disabled actions, form/link, vertical/RTL, 1440/320 and forced/reduced state');

    await (await import('./dossier-tree-browser.mjs')).assertDossierTreeBrowser({send,evaluate,poll,settle,viewport,setMedia,visit,click,tab});
    console.log('PASS: actual Vercel Dossier Tree, trusted disclosure and manual selection, stable linked native hosts, continuous perimeter, 1440/320 hit targets, reduced and forced');
    await (await import('./holo-navigation-browser.mjs')).assertGalleryHoloNavigation({send,evaluate,poll,settle,viewport,setMedia,visit,click});

    await (await import('./resonance-range-browser.mjs')).assertResonanceRangeBrowser({send,evaluate,poll,settle,viewport,setMedia,visit,click,tab});
    console.log('PASS: actual Vercel Resonance Range, native keys/drag and form, continuous focus and forced/reduced paint at 1440/320');

    await (await import('./signal-channel-browser.mjs')).assertSignalChannelBrowser({send,evaluate,poll,viewport,setMedia,visit,click,tab});
    console.log('PASS: actual Vercel Signal Channel, trusted editable combobox, local form/reset, popup focus and forced/reduced at 1440/320');

    await (await import('./relay-channels-browser.mjs')).assertRelayChannelsBrowser({send,evaluate,poll,settle,viewport,setMedia,visit,click,tab});
    console.log('PASS: actual Vercel Relay Channels, trusted manual focus and selection, linked tabs and panels, measured indicator at 1440/320 and forced/reduced');

    await (await import('./archive-index-browser.mjs')).assertArchiveIndexBrowser({send,evaluate,poll,settle,viewport,setMedia,visit,click,tab,families:VERSIONS});
    console.log('PASS: actual Vercel Archive Index, native button pagination, trusted page and endpoint presses, wrapped range, focus and current marker at 1440/320 and forced/reduced');

    await (await import('./dossier-split-view-browser.mjs')).assertDossierSplitViewBrowser({send,evaluate,poll,settle,viewport,setMedia,visit,click,tab,families:VERSIONS});
    console.log('PASS: actual Vercel Dossier Split View, native separator keyboard and drag, constrained RTL/orientation, 1440/320 forced/reduced and cleanup');

    // Verify the actual lazy Progress route, not the separate System metric bars.
    await visit('/ui/progress', `document.querySelectorAll("main [data-showcase-family] [role=progressbar]").length === ${VERSIONS.length}`);
    const progress = await evaluate(`[...document.querySelectorAll('main [data-showcase-family]')].map(tile => {
      const family = tile.dataset.showcaseFamily;
      const tracks = tile.querySelectorAll('[role="progressbar"]');
      const track = tracks[0], fill = track?.firstElementChild;
      const style = fill && ['angular-corner', 'default'].includes(family) ? getComputedStyle(fill) : null;
      const geometry = style ? {
        width: parseFloat(style.width),
        height: parseFloat(style.height),
        offset: new DOMMatrixReadOnly(style.transform === 'none' ? undefined : style.transform).m41,
        overflow: getComputedStyle(track).overflowX,
      } : null;
      return {
        family,
        tracks: tracks.length,
        aria: ['label', 'valuemin', 'valuemax', 'valuenow', 'valuetext'].map(name => track?.getAttribute('aria-' + name)),
        geometry,
      };
    })`);
    assert.deepEqual(progress.map(row => row.family), [...VERSIONS], 'Progress must mount every canonical family');
    for (const { family, tracks, aria, geometry } of progress) {
      assert.equal(tracks, 1, family + ': expected one progressbar role');
      assert.deepEqual(aria, [family.replaceAll('-', ' ') + ' objective progress', '0', '20', '13', '13 of 20 objectives'], family);
      if (family === 'angular-corner' || family === 'default') {
        assert.ok(geometry && geometry.width > 0 && geometry.height > 0 && geometry.overflow === 'hidden',
          family + ': missing clipped Progress fill geometry');
        assert.ok(Math.abs(geometry.offset + geometry.width * .35) <= 1,
          family + ': expected 65% visible fill: ' + JSON.stringify(geometry));
      }
    }
    console.log('PASS: real Progress ranges in 21 families and 65% fill geometry in Angular Corner and Default');

    const readProgressRails = ({ forced, testOverrides }) => evaluate(`(() => {
      const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
      const probe = document.createElement('span');
      probe.style.forcedColorAdjust = 'none';
      document.body.append(probe);
      const resolve = color => {
        probe.style.color = color;
        return getComputedStyle(probe).color;
      };
      const canvas = resolve('Canvas'), canvasText = resolve('CanvasText'), highlight = resolve('Highlight');
      probe.remove();
      return ['border', 'circuit-board'].map(family => {
        const track = document.querySelector('[data-showcase-family="' + family + '"] [role=progressbar]');
        const fill = track.firstElementChild, railStyle = getComputedStyle(track), fillStyle = getComputedStyle(fill);
        const rail = track.getBoundingClientRect(), range = fill.getBoundingClientRect();
        const parseEdges = sides => sides.map(side => parseFloat(railStyle['border' + side + 'Width']));
        const edges = parseEdges(['Top', 'Right', 'Bottom', 'Left']);
        const visibleFill = Math.max(0, Math.min(range.right, rail.right - edges[1]) - Math.max(range.left, rail.left + edges[3]));
        const expectedFill = .65 * (rail.width - edges[1] - edges[3]);
        const state = {
          family, rem, edges, visibleFill, expectedFill,
          height: rail.height, fillHeight: range.height, tabIndex: track.tabIndex,
          radius: parseFloat(railStyle.borderTopLeftRadius), overflow: railStyle.overflowX,
          borderStyle: railStyle.borderTopStyle, background: railStyle.backgroundColor,
          border: railStyle.borderTopColor, ink: fillStyle.backgroundColor, transition: fillStyle.transitionProperty,
          canvas, canvasText, highlight,
        };
        if (${testOverrides}) {
          const originalClass = track.className, originalStyle = track.getAttribute('style');
          try {
            track.classList.add('h-7');
            state.heightUtility = track.getBoundingClientRect().height;
            track.classList.remove('h-7');
            track.classList.add('size-9');
            state.sizeUtility = track.getBoundingClientRect().height;
            track.style.height = '19px';
            state.inlineHeight = track.getBoundingClientRect().height;
          } finally {
            track.className = originalClass;
            if (originalStyle === null) track.removeAttribute('style');
            else track.setAttribute('style', originalStyle);
          }
        }
        return state;
      });
    })()`).then(rows => {
      for (const row of rows) {
        const label = row.family + (forced ? ' forced' : ' normal') + ': ' + JSON.stringify(row);
        assert.ok(Math.abs(row.height - row.rem) <= 1 && Math.abs(row.fillHeight - (row.height - 2)) <= 1, label);
        assert.ok(row.visibleFill > 0 && Math.abs(row.visibleFill - row.expectedFill) <= 1, label);
        assert.ok(row.ink !== 'rgba(0, 0, 0, 0)' && row.ink !== row.background, label);
        assert.deepEqual(row.edges, [1, 1, 1, 1], label);
        assert.deepEqual([row.radius, row.overflow, row.borderStyle, row.tabIndex], [0, 'hidden', 'solid', -1], label);
        if (forced) assert.deepEqual([row.background, row.border, row.ink, row.transition],
          [row.canvas, row.canvasText, row.highlight, 'none'], label);
        if (testOverrides) {
          assert.ok(Math.abs(row.heightUtility - row.rem * 1.75) <= 1, label);
          assert.ok(Math.abs(row.sizeUtility - row.rem * 2.25) <= 1, label);
          assert.equal(row.inlineHeight, 19, label);
        }
      }
    });
    await readProgressRails({forced:false,testOverrides:true});
    try {
      await viewport(320);
      await setMedia(true,true);
      await readProgressRails({forced:true,testOverrides:false});
    } finally {
      await setMedia(false,false);
      await viewport(1440);
    }
    console.log('PASS: real Border and Circuit Board Progress tracks retain a visible 65% fill, caller sizing, native edges and forced-color geometry');

    const { assertGalleryProgressMotion } = await import('./progress-motion-browser.mjs');
    await assertGalleryProgressMotion({ evaluate, poll, setMedia, versions: VERSIONS });
    console.log('PASS: real 21-family generated Progress ranges keep transform-only cadence and static visible reduced/forced ranges');
    await (await import('./data-panel-progress-browser.mjs')).assertGalleryDataPanelProgress({send,evaluate,poll,settle,viewport,setMedia});
    await (await import('./compact-progress-browser.mjs')).assertGalleryCompactProgress({send,evaluate,poll,settle,viewport,setMedia});

    const { assertDigitalClockMotion } = await import('./digital-clock-motion-browser.mjs');
    await assertDigitalClockMotion({ send, evaluate, click, poll, setMedia, origin });
    console.log('PASS: native clock separator-only motion, Terminal FX toggle and real time ticks under reduced/forced display preferences');

    await (await import('./terminal-muted-foreground-browser.mjs')).assertGalleryTerminalMutedForeground({send,evaluate,poll,settle,click,origin});
    await (await import('./neon-choice-ink-browser.mjs')).assertGalleryNeonChoiceInk({send,evaluate,poll,settle,click,origin});

    await (await import('./default-tooltip-browser.mjs')).assertGalleryDefaultTooltip({send,evaluate,click,poll,viewport,setMedia,visit});
    await (await import('./neon-tooltip-browser.mjs')).assertGalleryNeonTooltip({send,evaluate,click,poll,settle,viewport,setMedia,visit});
    const { assertGallerySpinnerMotion } = await import('./spinner-motion-browser.mjs');
    await assertGallerySpinnerMotion({ send, evaluate, click, poll, settle, setMedia, origin, versions: VERSIONS });
    console.log('PASS: real 21-family Spinner statuses retain shape, live normal rotation and static reduced/forced indicators');
    await (await import('./default-skeleton-motion-browser.mjs')).assertGalleryDefaultSkeletonOwnership({evaluate,visit,click,poll,settle,setMedia,viewport});

    await delay(200);
    assert.deepEqual(errors, [], 'Unexpected browser errors');
    if (fontWarnings.length) console.log('Optional Google Fonts unavailable: ' + fontWarnings.join('; '));
  } catch (error) {
    testError = error;
    throw error;
  } finally {
    const failures = [];
    try {
      // Prefer a graceful Chrome close. CDP may close its socket before
      // replying, so actual process exit below is the cleanup authority.
      if (cdp) await cdp.send('Browser.close');
    } catch {} finally {
      try { cdp?.close(); } catch (error) { failures.push(error); }
    }
    const stopped = await Promise.allSettled([
      (async () => browser?.stop())(),
      (async () => preview?.stop())(),
    ]);
    for (const result of stopped) {
      if (result.status === 'rejected') failures.push(result.reason);
    }
    if (stopped[0].status === 'fulfilled') {
      try { await rm(profile, { recursive: true, force: true }); }
      catch (error) { failures.push(error); }
    } else {
      failures.push(Error('Browser termination unconfirmed; retaining temporary profile'));
    }
    if (failures.length) throw new AggregateError(testError ? [testError, ...failures] : failures, 'System smoke cleanup failed');
  }
});

test('focus ring witness rejects unreadable paint even when the mounted token exists', async () => {
  const { assertFocusRingPixels } = await import('./focus-ring-browser-contract.mjs');
  const ink = [248, 250, 252], muted = [51, 65, 85], backing = [28, 28, 34];
  const sample = { actual: ink, before: backing, adjacent: backing };
  const side = [sample, sample, sample];
  assert.doesNotThrow(() => assertFocusRingPixels([side, side], ink, 'valid fixture'));
  for (const bad of [
    { ...sample, actual: muted },
    { ...sample, before: ink },
    { ...sample, adjacent: ink },
    { ...sample, actual: [255, 0, 255] },
  ]) {
    assert.throws(() => assertFocusRingPixels([side, [bad, bad, bad]], ink, 'bad fixture'), /focus ring/);
  }
  const oldRing = { actual: muted, before: backing, adjacent: backing };
  // The original provider's real neutral #334155 must fail despite matching
  // its own token; token equality is insufficient without visible contrast.
  assert.throws(() => assertFocusRingPixels(Array.from({ length: 2 }, () => Array(3).fill(oldRing)), muted, 'old neutral ink'), /focus ring/);
  assert.throws(() => assertFocusRingPixels([side], ink, 'missing side'), /focus ring/);
});


test('focus ring sample geometry stays within paint at fractional rects and rejects clipped backing', async () => {
  const { focusRingSamplePositions } = await import('./focus-ring-browser-contract.mjs');
  const data = { box: [100.25, 60.25, 140.25, 90.25], frame: [60, 20, 200, 140], viewport: [240, 180] };
  assert.deepEqual(focusRingSamplePositions(data), [
    [[119, 57, 54], [120, 57, 54], [121, 57, 54]],
    [[119, 93, 96], [120, 93, 96], [121, 93, 96]],
  ]);
  assert.throws(() => focusRingSamplePositions({ ...data, frame: [90, 48, 160, 103] }), /visible interior gallery backing/);
  assert.throws(() => focusRingSamplePositions({ ...data, viewport: [240, 95] }), /visible interior gallery backing/);
});

test('focus ring witness accepts high-coverage antialias paint from the real Slider receipt, not unrelated colors', async () => {
  const { assertFocusRingPixels } = await import('./focus-ring-browser-contract.mjs');
  const ink = [226, 232, 240], backing = [28, 28, 34];
  const sample = actual => ({ actual, before: backing, adjacent: backing });
  const controlSide = Array(3).fill(sample(ink));
  // Chrome job 163079839152's actual failed circular Slider edge. These are
  // normal paint over the unchanged backing, not fabricated full-token RGB.
  const measured = [[217,223,230], [217,223,230], [198,204,212]].map(sample);
  const ratios = assertFocusRingPixels([controlSide, measured], ink, 'actual antialiased Slider side');
  assert.ok(ratios.every(value => value >= 3));
  for (const bad of [
    sample([157,161,168]), // high contrast but only about 65% token coverage
    sample([217,223,214]), // high contrast but not a shared-alpha token composite
    { ...sample([217,223,230]), before: [217,223,230] }, // pre-existing paint
    { ...sample([217,223,230]), adjacent: [217,223,230] }, // adjacent fill, not a distinct ring
  ]) {
    assert.throws(() => assertFocusRingPixels([controlSide, Array(3).fill(bad)], ink, 'wrong paint'), /focus ring/);
  }
});
