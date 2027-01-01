import './operations-toolbar-browser.test.mjs';
import './number-input-browser.test.mjs';
import './file-input-browser.test.mjs';
import './default-tooltip-browser.test.mjs';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import * as contract from '../sdk-consumer-browser-contract.mjs';
import { assertInitialConsumer, assertConsumerWidth, assertRouterNavigation, assertFrameEffect, verifyConsumerFixture } from '../sdk-consumer-browser-contract.mjs';

const sha = bytes => createHash('sha256').update(bytes).digest('hex');

function fixture(t) {
  const root = mkdtempSync(path.join(tmpdir(), 'arise-browser-contract-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const save = (relative, body) => {
    const file = path.join(root, relative);
    mkdirSync(path.dirname(file), { recursive: true });
    writeFileSync(file, body);
    return { path: relative, sha256: sha(readFileSync(file)), size: Buffer.byteLength(body) };
  };
  const pkg = save('package.json', '{"name":"fixture","private":true}');
  const lock = save('package-lock.json', '{"lockfileVersion":3}');
  save('node_modules/@arise-ui/sdk-preview/package.json','{"name":"@arise-ui/sdk-preview","version":"0.0.0","private":true}');
  save('node_modules/vite/bin/vite.js', '// fixture only');
  const files = [save('dist/index.html','<html></html>'), save('dist/assets/index.js','export {}'), save('dist/assets/index.css','body{}')];
  const document = {
    version: 1, sdk: { name: '@arise-ui/sdk-preview', version: '0.0.0', tarballSha256: '1'.repeat(64) },
    rootLockSha256: '2'.repeat(64), fixtureLockSha256: lock.sha256, fixtureManifestSha256: pkg.sha256,
    typecheck: 'pass', build: 'pass', peers: { react: '19.2.4', 'react-dom': '19.2.4' },
    distFiles: files.map(file => ({ ...file, path: file.path.slice(5) })),
  };
  function receipt(value = document) { return save('consumer-build-receipt.json', JSON.stringify(value)).sha256; }
  return { root, save, document, receipt };
}

test('an explicitly bound receipt must describe the exact isolated dist, manifest and lock', t => {
  const f = fixture(t);
  const hash = f.receipt();
  assert.equal(verifyConsumerFixture(f.root, hash).root, f.root);
  assert.throws(() => verifyConsumerFixture(f.root, '0'.repeat(64)), /receipt digest/i);
  assert.throws(() => verifyConsumerFixture(f.root, f.receipt({ ...f.document, typecheck: 'not-run' })), /typecheck/i);
  assert.throws(() => verifyConsumerFixture(f.root, f.receipt({ ...f.document, distFiles: [{ path: '../outside.js', sha256: 'a'.repeat(64), size: 1 }] })), /inventory/i);
  f.receipt();
  f.save('package-lock.json','changed');
  assert.throws(() => verifyConsumerFixture(f.root, hash), /fixture lock digest/i);
});

test('dist additions, modified bytes and links do not pass a previously verified receipt', t => {
  const f = fixture(t);
  const hash = f.receipt();
  f.save('dist/extra.css','*{}');
  assert.throws(() => verifyConsumerFixture(f.root, hash), /dist inventory/i);
  rmSync(path.join(f.root,'dist/extra.css'));
  f.save('dist/index.html','modified');
  assert.throws(() => verifyConsumerFixture(f.root, hash), /dist inventory/i);
  f.save('dist/index.html','<html></html>');
  symlinkSync(path.join(f.root,'package.json'),path.join(f.root,'dist','outside.js'));
  assert.throws(() => verifyConsumerFixture(f.root, hash), /regular|symlink/i);
});

const button = (kind, clipPath) => ({
  tag: 'BUTTON', type: 'button', classes: kind === 'default' ? ['rounded-md','bg-[var(--df-surface)]'] : ['font-mono','bg-[var(--ac-bg)]'],
  clipPath, background: 'rgb(12, 25, 36)', border: 1, borderStyle:'solid', borderColor:'rgb(5, 7, 9)',
  ...(kind==='angular'?{border:0,frame:{content:'""',clipPath,background:'rgb(5, 7, 9)'}}:{}),
});
function initial() {
  return {
    path: '/', theme: 'cyan', colorTheme: 'cyan', colorData: 'present', accent: 'rgb(0, 217, 255)', version: 'default',
    panelRef: 'SECTION', panelTitle: 'Consumer System panel', panelLabelMatches: true, noticeRole: 'group',
    defaultButton: button('default','none'), angularButton: button('angular','polygon(1px 0px, 0px 1px, 0px 0px)'),
    inheritedButton: button('default','none'), submitType: 'submit', resetType: 'reset', disabled: true,
    customType: 'button', customVisual: 'outline', customHasPopup: 'dialog', slotType: 'button', slotAnchorType: null,
    slotAnchorHref: '#slot-target', noticeLive: false, input: 'initial', selected: 'alpha', selectLabel:'Alpha', radio: 'first', submits: '0', resets: '0', disabledClicks: '0',
    spinnerRole: 'status', spinnerLabel: 'Consumer loading', namedTypographyTag: 'H2', namedTypographyMono: true,
    fallbackTypographyTag: 'H2', fallbackTypographyMono: false, typographyParts: 'H2-present',
    nativeHref: '#target', routerHref: '/second', routerLocation: '/first', cardTitle: 'Card from packed SDK', cardTitleTag:'H3', cardTag:'DIV', cardBodyTag:'DIV', cardContainsTitleAndBody:true, cardBodyContainsForm:true,
  };
}
test('consumer canary requires actual styled family nodes and complete accessible controls', () => {
  const good = initial();
  assert.doesNotThrow(() => assertInitialConsumer(good));
  for (const bad of [
    {...good,colorData:'missing'}, {...good,accent:''}, {...good,panelLabelMatches:false},
    {...good,angularButton:{...good.angularButton,clipPath:'none'}},
    {...good,angularButton:{...good.angularButton,frame:undefined}},
    {...good,angularButton:{...good.angularButton,border:2}},
    {...good,angularButton:{...good.angularButton,frame:{...good.angularButton.frame,background:'rgba(0, 0, 0, 0)'}}},
    {...good,angularButton:{...good.angularButton,frame:{...good.angularButton.frame,content:'none'}}},
    {...good,defaultButton:{...good.defaultButton,classes:[]}},
    {...good,defaultButton:{...good.defaultButton,background:'rgba(0, 0, 0, 0)'}},
    {...good,customType:null}, {...good,slotAnchorType:'submit'}, {...good,noticeLive:true}, {...good,selectLabel:''}, {...good,routerHref:'#target'},
    {...good,spinnerRole:'div'}, {...good,namedTypographyMono:false}, {...good,cardTitle:null},
    {...good,noticeRole:'unexpected-live'}, {...good,cardTitleTag:'DIV'}, {...good,cardTag:null},
    {...good,cardBodyTag:null}, {...good,cardContainsTitleAndBody:false}, {...good,cardBodyContainsForm:false},
  ]) assert.throws(() => assertInitialConsumer(bad));
});

test('width, Router context and effect assertions reject clipped controls, document navigation and fake glow', () => {
  const good = { viewport: 320, client: 320, scroll: 320, bounds: [[5,315],[20,110],[12,200]] };
  assert.doesNotThrow(() => assertConsumerWidth(good,320,3));
  assert.throws(() => assertConsumerWidth({...good,scroll:350},320,3));
  assert.throws(() => assertConsumerWidth({...good,scroll:350,offenders:[{id:'quantum-iris-list',right:350}]},320,3), /consumer horizontal overflow: .*"scroll":350.*quantum-iris-list/);
  assert.doesNotThrow(() => assertConsumerWidth({...good,scroll:321},320,3));
  assert.throws(() => assertConsumerWidth({...good,scroll:322},320,3));
  assert.throws(() => assertConsumerWidth({...good,boundIds:['quantum-iris-list','b','c'],bounds:[[5,330],[20,110],[12,200]]},320,3),/consumer control outside viewport: .*quantum-iris-list.*330/);
  assert.throws(() => assertConsumerWidth({...good,bounds:[]},320,3));
  assert.doesNotThrow(() => assertRouterNavigation({ before:'http://127.0.0.1:4174/#target', after:'http://127.0.0.1:4174/#target', location:'/second' }));
  assert.throws(() => assertRouterNavigation({ before:'http://127.0.0.1:4174/#target', after:'http://127.0.0.1:4174/second', location:'/second' }));
  assert.throws(() => assertRouterNavigation({ before:'same', after:'same', location:'/first' }));
  assert.doesNotThrow(() => assertFrameEffect({ reduced:false, filter:'drop-shadow(rgb(1, 2, 3) 0px 0px 5px)' },false));
  assert.doesNotThrow(() => assertFrameEffect({ reduced:true, filter:'none' },true));
  assert.throws(() => assertFrameEffect({ reduced:false, filter:'none' },false));
  assert.throws(() => assertFrameEffect({ reduced:false, filter:'none' },true));
});


test('consumer static server contract serves exact verified bytes only and enforces local host/CSP', t => {
  const f = fixture(t);
  const receipt = f.receipt();
  const verified = verifyConsumerFixture(f.root, receipt);
  assert.equal(typeof contract.resolveConsumerStaticResponse, 'function');
  const response = (url, method='GET', host='127.0.0.1:4174') => contract.resolveConsumerStaticResponse(verified.assets, { url, method, host });
  const html = response('/');
  assert.equal(html.status, 200);
  assert.equal(html.body.toString(), '<html></html>');
  assert.match(html.headers['content-type'], /^text\/html/);
  const css = response('/assets/index.css');
  assert.equal(css.body.toString(), 'body{}');
  assert.match(css.headers['content-type'], /^text\/css/);
  assert.match(response('/assets/index.js').headers['content-type'], /javascript/);
  assert.match(html.headers['content-security-policy'], /connect-src 'self'/);
  assert.match(html.headers['content-security-policy'], /frame-src 'none'/);
  assert.match(html.headers['content-security-policy'], /worker-src 'none'/);
  assert.equal(response('/assets/index.js','HEAD').body.length, 0);
  for (const url of ['/package.json','/../package.json','/assets/../index.html','/%69ndex.html','/index.html?x=1','http://evil.test/index.html','//index.html','/missing.js']) {
    assert.notEqual(response(url).status, 200, url);
  }
  assert.notEqual(response('/','POST').status,200);
  assert.notEqual(response('/','GET','evil.test').status,200);
  // Serving reads retained receipt-verified bytes, not a file that could change
  // after verification; final recheck will reject the changed fixture.
  f.save('dist/assets/index.js','changed after verification');
  assert.equal(response('/assets/index.js').body.toString(),'export {}');
  assert.throws(()=>verifyConsumerFixture(f.root,receipt),/dist inventory/i);
});

test('a receipt without actual JS or CSS cannot admit a browser run', t => {
  const f = fixture(t);
  rmSync(path.join(f.root,'dist/assets/index.css'));
  const noCss = {...f.document,distFiles:f.document.distFiles.filter(x=>!x.path.endsWith('.css'))};
  assert.throws(()=>verifyConsumerFixture(f.root,f.receipt(noCss)),/styles|CSS/i);
});


test('focus witness rejects lost focus, invisible or zero-width outlines and unchanged/transparent rings', () => {
  const flag={active:true,visible:true,outlineStyle:'solid',outlineWidth:'0px',outlineColor:'rgba(0, 0, 0, 0)',beforeShadow:'none',boxShadow:'none'};
  assert.throws(()=>contract.assertVisibleKeyboardFocus(flag));
  const outline={...flag,outlineWidth:'2px',outlineColor:'rgb(0, 255, 255)'};
  assert.doesNotThrow(()=>contract.assertVisibleKeyboardFocus(outline));
  assert.throws(()=>contract.assertVisibleKeyboardFocus({...outline,visible:false}));
  const ring={...flag,boxShadow:'rgb(1, 2, 3) 0px 0px 0px 2px'};
  assert.doesNotThrow(()=>contract.assertVisibleKeyboardFocus(ring));
  assert.throws(()=>contract.assertVisibleKeyboardFocus({...ring,beforeShadow:ring.boxShadow}));
  assert.throws(()=>contract.assertVisibleKeyboardFocus({...ring,boxShadow:'rgba(0, 0, 0, 0) 0px 0px 0px 2px'}));
});

test('computed family background, focus and decorative glow reject modern zero-alpha and zero-radius witnesses', () => {
  const transparentColors = [
    'transparent', 'rgba(1, 2, 3, 0)', 'rgba(1, 2, 3, 0.000)',
    'rgb(1 2 3 / 0)', 'rgba(1 2 3 / 0%)', 'oklch(0.5 0.2 120 / 0.0%)',
    'color(srgb 1 0 0 / 0e0)', 'color(display-p3 1 0 0 / -0)',
    'hsl(0 100% 50% / .0)', 'not-a-color',
  ];
  const focus = {active:true,visible:true,outlineStyle:'solid',outlineWidth:'2px',beforeShadow:'none',boxShadow:'none'};
  const enabled = filter => assertFrameEffect({reduced:false,filter},false);
  for (const color of transparentColors) {
    assert.throws(()=>contract.assertFamilyButton({...button('default','none'),background:color},'default'), undefined, color);
    assert.throws(()=>contract.assertFamilyButton({...button('default','none'),borderColor:color},'default'), undefined, color);
    assert.throws(()=>contract.assertVisibleKeyboardFocus({...focus,outlineWidth:'0px',boxShadow:color+' 0px 0px 0px 2px'}), undefined, color);
    assert.throws(()=>contract.assertVisibleKeyboardFocus({...focus,outlineColor:color}), undefined, color);
    assert.throws(()=>enabled(`drop-shadow(${color} 0px 0px 5px)`), undefined, color);
  }
  for (const filter of ['drop-shadow(rgb(1, 2, 3) 0px 0px 0px)','drop-shadow(rgb(1, 2, 3) 1px 1px 0px)',
    'drop-shadow(rgb(1, 2, 3) 0px 0px -1px)','drop-shadow(rgb(1, 2, 3) 0px 0px)',
    'drop-shadow(rgb(1, 2, 3) invalid 0px 5px)','drop-shadow(rgb(1, 2, 3) 0px 0px 5px) blur(3px)']) {
    assert.throws(()=>enabled(filter), undefined, filter);
  }
  for (const color of ['rgb(1, 2, 3)', 'rgba(1, 2, 3, 0.01)', 'rgb(1 2 3 / 10%)',
    'oklch(0.5 0.2 120 / .5)', 'color(display-p3 1 0 0 / 25%)']) {
    assert.doesNotThrow(()=>contract.assertFamilyButton({...button('default','none'),background:color},'default'));
    assert.doesNotThrow(()=>contract.assertVisibleKeyboardFocus({...focus,outlineColor:color}));
    assert.doesNotThrow(()=>enabled(`drop-shadow(${color} 0px 0px 5px)`));
    assert.doesNotThrow(()=>enabled(`drop-shadow(0px 0px 5px ${color})`));
  }
});

test('browser snapshot reads live role on the actual notice root and Card containment, not globally matching text', async () => {
  const {initialSnapshot}=await import('../sdk-consumer-browser-smoke.mjs');
  const roleSelector='[role="alert" i],[role="status" i]';
  const group={getAttribute:name=>name==='role'?'group':null};
  const notice={role:'group',liveChild:false,
    matches(selector){return selector===roleSelector&&['alert','status'].includes(this.role)||selector==='[role="group"]'&&this.role==='group';},
    querySelector(selector){return selector===roleSelector&&this.liveChild?{}:selector==='[role="group"]'?group:null;},
    getAttribute(name){return name==='role'?this.role:null;}};
  const title={tagName:'H3',textContent:'Card from packed SDK'};
  const form={tagName:'FORM'};
  const body={tagName:'DIV',contains:element=>element===form};
  const card={tagName:'DIV',contains:element=>element===title||element===body};
  const nodes={'notice':notice,'consumer-card':card,'consumer-card-title':title,'consumer-card-body':body,'fixture-form':form};
  const document={getElementById:id=>nodes[id]};
  const snapshot=()=>initialSnapshot(document,{pathname:'/'},()=>{throw Error('unexpected style request');});
  assert.equal(snapshot().noticeRole,'group');
  assert.equal(snapshot().cardContainsTitleAndBody,true);
  assert.equal(snapshot().cardBodyContainsForm,true);
  for (const role of ['alert','status']) {
    notice.role=role;
    assert.equal(snapshot().noticeRole,'unexpected-live');
  }
  notice.role='group';notice.liveChild=true;
  assert.equal(snapshot().noticeRole,'unexpected-live');
  card.contains=element=>element===body;
  assert.equal(snapshot().cardTitle,'Card from packed SDK');
  assert.equal(snapshot().cardContainsTitleAndBody,false);
  body.contains=()=>false;
  assert.equal(snapshot().cardBodyContainsForm,false);
});

test('Command and ContextMenu acceptance rejects false focus, selection and hidden results', () => {
  const command = { value:'rename', query:'rename', role:'combobox', focused:true, listLinked:true,
    visibleOptions:['rename'], activeDescendant:'actual-rename', activeOption:'rename', activeLinked:true, emptyVisible:false, count:'0' };
  assert.doesNotThrow(() => contract.assertCommandCanary(command, 'rename', 'rename', '0'));
  for (const bad of [{...command,focused:false},{...command,listLinked:false},{...command,activeLinked:false},
    {...command,visibleOptions:['rename','archive']},{...command,count:'1'},{...command,activeOption:'archive'},{...command,activeDescendant:null}]) {
    assert.throws(() => contract.assertCommandCanary(bad,'rename','rename','0'));
  }
  const empty = {...command, value:'zzzzzzzz', query:'zzzzzzzz', visibleOptions:[], activeDescendant:null, activeOption:null,
    activeLinked:false, emptyVisible:true, count:'1'};
  assert.doesNotThrow(() => contract.assertCommandCanary(empty,'zzzzzzzz',null,'1'));
  assert.throws(() => contract.assertCommandCanary({...empty,emptyVisible:false},'zzzzzzzz',null,'1'));
  assert.throws(() => contract.assertCommandCanary({...empty,activeDescendant:'stale-id'},'zzzzzzzz',null,'1'), /stale active descendant/);

  const menu = { role:'menu', open:true, labels:['First action','Blocked action','Last action'],
    disabled:true, hasDisabledMarker:true, focus:'context-last', count:'0' };
  assert.doesNotThrow(() => contract.assertContextMenuCanary(menu,'context-last','0'));
  for (const bad of [{...menu,open:false},{...menu,disabled:false},{...menu,hasDisabledMarker:false},
    {...menu,labels:['First action','Last action']},{...menu,focus:'context-disabled'},{...menu,count:'1'}]) {
    assert.throws(() => contract.assertContextMenuCanary(bad,'context-last','0'));
  }
});

test('VersionColorProvider canary requires real mount phases, exact inline priority/absence and unchanged unrelated/palette tokens', () => {
  const property = (value, priority='', present=true) => ({present,value,priority});
  const palette = property('hsl(189 100% 50%)');
  const baseline = {aMounted:false,bMounted:false,phase:'off-off',
    primary:property('host-baseline','important'),secondary:property('','',false),
    unrelated:property('unrelated-host','important'),palette};
  const a = {...baseline,aMounted:true,phase:'on-off',primary:property('lease-a'),secondary:property('lease-a-secondary')};
  const ab = {...a,bMounted:true,phase:'on-on',primary:property('lease-b'),secondary:property('lease-b-secondary')};
  const b = {...ab,aMounted:false,phase:'off-on'};
  const external = {...baseline,primary:property('host-external','important'),secondary:property('host-external-secondary','important')};
  assert.doesNotThrow(() => contract.assertVersionColorLeaseCanary(baseline,'off-off','host-baseline','important',null,palette));
  assert.doesNotThrow(() => contract.assertVersionColorLeaseCanary(a,'on-off','lease-a','','lease-a-secondary',palette));
  assert.doesNotThrow(() => contract.assertVersionColorLeaseCanary(ab,'on-on','lease-b','','lease-b-secondary',palette));
  assert.doesNotThrow(() => contract.assertVersionColorLeaseCanary(b,'off-on','lease-b','','lease-b-secondary',palette));
  assert.doesNotThrow(() => contract.assertVersionColorLeaseCanary(external,'off-off','host-external','important','host-external-secondary',palette,'important'));
  for (const damage of [
    {aMounted:true}, {bMounted:true}, {phase:'on-off'},
    {primary:property('host-baseline')}, {primary:property('host-baseline','important',false)},
    {secondary:property('','',true)}, {secondary:property('stale')},
    {unrelated:property('changed','important')}, {unrelated:property('unrelated-host')},
    {palette:property('hsl(0 0% 0%)')},
  ]) assert.throws(() => contract.assertVersionColorLeaseCanary({...baseline,...damage},'off-off','host-baseline','important',null,palette));
  const noPalette=property('','',false);
  assert.throws(() => contract.assertVersionColorLeaseCanary({...baseline,palette:noPalette},'off-off','host-baseline','important',null,noPalette), /palette/);
});


test('packed System compositions require genuine exported content, linked native selections and exact consumer data', () => {
  const state={quest:{tag:'SECTION',label:'Consumer quest',states:['complete','active'],titles:['Read checklist','Confirm sample'],
      progress:{min:'0',max:'100',now:'50',text:'1 of 2 tasks complete'}},
    metrics:{tag:'DL',rows:[['Consumer tier','03'],['Consumer capacity','2 / 5'],['Consumer readiness','37%']],
      progress:{min:'0',max:'100',now:'37'},display:'grid'},
    inventory:{label:'Consumer inventory preview',radios:[{id:'map',type:'radio',name:'consumer-inventory-item',value:'map',checked:true,labelLinked:true,detailLinked:true},
      {id:'markers',type:'radio',name:'consumer-inventory-item',value:'markers',checked:false,labelLinked:true,detailLinked:true}],
      title:'Map reference',description:'Map preview only.',formValues:['map'],changes:'0',display:'grid'}};
  assert.doesNotThrow(()=>contract.assertPackedSystemCompositions(state,'map','0'));
  for(const bad of [{...state,quest:{...state.quest,label:''}}, {...state,quest:{...state.quest,progress:{...state.quest.progress,now:'72'}}},
    {...state,metrics:{...state.metrics,rows:[...state.metrics.rows].reverse()}},
    {...state,inventory:{...state.inventory,description:'Markers preview only.'}},
    {...state,inventory:{...state.inventory,formValues:['markers']}},
    {...state,inventory:{...state.inventory,formValues:['map','map']}},
    {...state,inventory:{...state.inventory,radios:[state.inventory.radios[0],{...state.inventory.radios[1],labelLinked:false}]}}]) {
      assert.throws(()=>contract.assertPackedSystemCompositions(bad,'map','0'));
  }
});

test('wrapper browser receipt binds fresh consumer build, exact generated bytes and both package identities', async t => {
  const {wrapperContent,wrapperPath}=await import('../sdk-wrapper-consumer-contract.mjs');
  const f=fixture(t);
  const buildHash=f.receipt();
  const pack=f.save('sdk-pack-receipt.json','{"synthetic":true}');
  const tar=f.save('arise-ui-sdk-preview-0.0.0.tgz','synthetic verified fixture marker');
  f.document.sdk.tarballSha256=tar.sha256;
  const linkedBuildHash=f.receipt();
  const main=f.save('main.tsx',"import { SystemPanel } from './generated/SystemPanel';");
  const types=f.save('type-contract.tsx',"import { SystemPanel, type SystemPanelProps } from './generated/SystemPanel';");
  const wrapper=f.save(wrapperPath,wrapperContent);
  const r={version:1,variant:'generated-system-panel',consumerBuildReceiptSha256:linkedBuildHash,
    sdkPackReceiptSha256:pack.sha256,sdkTarballSha256:tar.sha256,rootLockSha256:f.document.rootLockSha256,
    fixtureLockSha256:f.document.fixtureLockSha256,fixtureManifestSha256:f.document.fixtureManifestSha256,
    cli:{package:'@arise-ui/cli-preview',files:13,tarballSha256:'a'.repeat(64),fixtureLockSha256:'b'.repeat(64),executable:'dist/cli/src/cli.js',commands:8},
    wrapper:{path:wrapperPath,size:wrapper.size,sha256:wrapper.sha256},mainSha256:main.sha256,typeContractSha256:types.sha256,
    execution:['dry-run-pass','write-pass','repeat-refused'],typecheck:'pass',build:'pass'};
  const write=value=>f.save('wrapper-build-receipt.json',JSON.stringify(value)).sha256;
  assert.doesNotThrow(()=>contract.verifyWrapperConsumerFixture(f.root,linkedBuildHash,write(r)));
  assert.throws(()=>contract.verifyWrapperConsumerFixture(f.root,buildHash,write(r)));
  for(const bad of [{...r,sdkTarballSha256:'c'.repeat(64)},{...r,wrapper:{...r.wrapper,path:'other.tsx'}},
    {...r,cli:{...r.cli,files:11}},{...r,execution:['dry-run-pass','write-pass']}]) {
    assert.throws(()=>contract.verifyWrapperConsumerFixture(f.root,linkedBuildHash,write(bad)));
  }
  const digest=write(r);
  f.save(wrapperPath,'wrong code');
  assert.throws(()=>contract.verifyWrapperConsumerFixture(f.root,linkedBuildHash,digest));
});

test('native focus preconditions distinguish an absent menu from completed trigger focus restoration', async () => {
  const {nativeFocusPreconditionSnapshot}=await import('../sdk-consumer-browser-smoke.mjs');
  const node=(tagName,id,attributes={})=>({tagName,id,getAttribute:name=>attributes[name]??null});
  const trigger=node('SPAN','',{'data-canary':'context-trigger'});
  const setter=node('BUTTON','slider-set-controlled');
  const menu=node('DIV','',{role:'menu'});
  const thumb=node('SPAN','',{role:'slider'});
  const selectors={'[data-canary="context-trigger"]':trigger,'[data-canary="context-menu"]':menu,'#slider-set-controlled':setter};
  const document={activeElement:thumb,querySelector:selector=>selectors[selector]??null};
  const menuOptions={anchor:'[data-canary="context-trigger"]',absent:'[data-canary="context-menu"]'};
  assert.deepEqual(nativeFocusPreconditionSnapshot(menuOptions,document),{
    focused:false,dismissed:false,active:{tag:'SPAN',id:null,role:'slider',canary:null}
  });
  delete selectors[menuOptions.absent];
  assert.deepEqual(nativeFocusPreconditionSnapshot(menuOptions,document),{
    focused:false,dismissed:true,active:{tag:'SPAN',id:null,role:'slider',canary:null}
  });
  document.activeElement=trigger;
  assert.deepEqual(nativeFocusPreconditionSnapshot(menuOptions,document),{
    focused:true,dismissed:true,active:{tag:'SPAN',id:null,role:null,canary:'context-trigger'}
  });
  const sliderOptions={anchor:'#slider-set-controlled'};
  assert.equal(nativeFocusPreconditionSnapshot(sliderOptions,document).focused,false);
  document.activeElement=setter;
  assert.deepEqual(nativeFocusPreconditionSnapshot(sliderOptions,document),{
    focused:true,dismissed:true,active:{tag:'BUTTON',id:'slider-set-controlled',role:null,canary:null}
  });
  document.activeElement=null;
  delete selectors[sliderOptions.anchor];
  assert.deepEqual(nativeFocusPreconditionSnapshot(sliderOptions,document),{
    focused:false,dismissed:true,active:null
  });
});

test('packed browser waits for both ContextMenu restorations and proves native Slider Tab origin', () => {
  const browser=readFileSync(new URL('../sdk-consumer-browser-smoke.mjs',import.meta.url),'utf8');
  assert.match(browser,/const closeContext=\(\)=>poll\('context menu dismissed and trigger focus restored',\s*\(\)=>assertNativeFocus\(contextTrigger,[^\n]+contextMenu\),health\)/);
  assert.match(browser,/await key\('Escape','Escape',27\);\s*await closeContext\(\);\s*assert.equal\(await text\('context-action'\),'none'\)/);
  assert.match(browser,/await waitText\('context-count','1'\);\s*await closeContext\(\)/);
  assert.match(browser,/await assertNativeFocus\('#slider-set-controlled',[^\n]+\);\s*await key\('Tab','Tab',9\);\s*await sliderValues\('slider-controlled',\[10,50,90\],0\);\s*await key\('Tab','Tab',9\);\s*await sliderValues\('slider-controlled',\[10,50,90\],1\);/);
});

test('packed width snapshot retains the first viewport measurement and bounded actual overflow/indicator evidence', async () => {
  const { widthSnapshot } = await import('../sdk-consumer-browser-smoke.mjs');
  assert.equal(typeof widthSnapshot,'function','the real browser width snapshot must be testable');
  const node=({id='',left=0,right=768,height=44,clientWidth=right-left,scrollWidth=clientWidth,
    attrs={},inline={},computed={},children={},animations=[]}={})=>({
    id, tagName:'DIV',clientWidth,scrollWidth,
    getBoundingClientRect:()=>({left,right,top:10,bottom:10+height,width:right-left,height}),
    getAttribute:name=>attrs[name]??null,
    hasAttribute:name=>Object.hasOwn(attrs,name),
    querySelector:selector=>children[selector]??null,
    style:{getPropertyValue:name=>inline[name]??''},
    computed:{display:'block',position:'static',overflowX:'visible',overflowY:'visible',...computed},
    getAnimations:()=>animations,
  });
  const target={'--segmented-control-indicator-top':'4px','--segmented-control-indicator-left':'4px',
    '--segmented-control-indicator-width':'320px','--segmented-control-indicator-height':'44px'};
  const indicator=node({id:'segment-indicator',left:20,right:1020,clientWidth:1000,
    attrs:{'data-visible':'','data-activation-direction':'right','data-slot':'segmented-control-indicator'},
    inline:target,computed:{...target,position:'absolute',width:'1000px',height:'44px',top:'4px',left:'4px',
      transitionProperty:'top, left, width, height',transitionDuration:'0.16s, 0.16s, 0.16s, 0.16s',
      transitionDelay:'0s',transitionTimingFunction:'ease-out'},
    animations:[{transitionProperty:'width',playState:'running',pending:false,currentTime:32,startTime:68,playbackRate:1,
      effect:{getComputedTiming:()=>({duration:160,activeDuration:160,delay:0,progress:.2,localTime:32})}}]});
  const selected=node({id:'segment-scan',left:20,right:340});
  const root=node({id:'segment-mode',left:16,right:752,children:{
    '[role="radio"][aria-checked="true"]':selected,'.arise-segmented-control__indicator':indicator,
  },attrs:{'aria-orientation':'horizontal'}});
  const main=node({id:'consumer-main',computed:{display:'grid',gridTemplateColumns:'736px'}});
  const provider=node({id:'root'});
  const others=Array.from({length:9},(_,i)=>node({id:'wide-'+i,right:780+i*7}));
  let scrollReads=0;
  const doc={
    documentElement:{clientWidth:768,get scrollWidth(){return ++scrollReads===1?1020:768;}},
    body:{clientWidth:768,scrollWidth:1020},
    getElementById:id=>({root:provider,'segment-mode':root})[id]??null,
    querySelector:selector=>selector==='main'?main:null,
    querySelectorAll:selector=>selector==='.arise-segmented-control'?[root]:[provider,main,root,indicator,selected,...others],
  };
  const style=element=>({...element.computed,getPropertyValue:name=>element.computed[name]??''});
  const state=widthSnapshot(['segment-mode'],doc,{innerWidth:768,scrollX:14,scrollY:80,performance:{now:()=>100}},style);
  assert.deepEqual([state.viewport,state.client,state.scroll,scrollReads],[768,768,1020,1]);
  assert.deepEqual(state.bounds,[[16,752]]);
  assert.equal(state.diagnostics.page.scrollX,14);
  assert.equal(state.diagnostics.page.scrollWidth,1020);
  assert.equal(state.diagnostics.offenders.length,6);
  assert.equal(state.diagnostics.offenders[0].id,'segment-indicator');
  const measured=state.diagnostics.segmented[0];
  assert.equal(measured.root.id,'segment-mode');
  assert.equal(measured.selected.id,'segment-scan');
  assert.equal(measured.indicator.box.rect.width,1000);
  assert.equal(measured.indicator.direction,'right');
  assert.equal(measured.indicator.current.width,'1000px');
  assert.equal(measured.indicator.target.inline.width,'320px');
  assert.equal(measured.indicator.target.computed.width,'320px');
  assert.equal(measured.indicator.transition.duration,'0.16s, 0.16s, 0.16s, 0.16s');
  assert.equal(measured.indicator.activeAnimations[0].transitionProperty,'width');
  assert.equal(measured.indicator.activeAnimations[0].progress,.2);
  assert.throws(()=>assertConsumerWidth(state,768,1),error=>
    error.message.includes('consumer horizontal overflow')&&error.message.includes('segment-indicator')&&
    error.message.includes('"width":"320px"')&&error.message.includes('"scrollX":14'));
});

test('packed width diagnostics retain the original strict thresholds for page and control bounds', () => {
  const good={viewport:768,client:768,scroll:769,bounds:[[5,769]],
    diagnostics:{controls:[{id:'actual-control'}],page:{scrollX:0},offenders:[],segmented:[]}};
  assert.doesNotThrow(()=>assertConsumerWidth(good,768,1));
  assert.throws(()=>assertConsumerWidth({...good,scroll:770},768,1),
    /consumer horizontal overflow[\s\S]*"scroll":770/);
  assert.throws(()=>assertConsumerWidth({...good,bounds:[[5,770]]},768,1),
    /consumer control outside viewport[\s\S]*actual-control/);
});


test('combined width snapshot preserves first bounds and independently ranks native overflow witnesses', async () => {
  const { widthSnapshot } = await import('../sdk-consumer-browser-smoke.mjs');
  const node=(id,right,clientWidth=right,scrollWidth=clientWidth,parentElement=null)=>({
    id,tagName:'DIV',clientWidth,scrollWidth,parentElement,
    getBoundingClientRect:()=>({left:0,right,top:0,bottom:44,width:right,height:44}),
    getAttribute:()=>null,
  });
  const body=node('body',920,768,920);
  const shallow=node('shallow',900,900,900,body);
  const deep=node('deep',900,900,900,shallow);
  const own=node('own-overflow',750,750,1500,body);
  const fillers=Array.from({length:15},(_,i)=>node('spill-'+i,780+i,780+i,780+i,body));
  let reads=0, scroll=920;
  const control={...node('control',760,755,755,body),
    getBoundingClientRect:()=>({left:5,right:++reads===1?760:950,top:0,bottom:44,width:755,height:44})};
  const descendants=[control,shallow,deep,own,...fillers];
  const doc={documentElement:{clientWidth:768,get scrollWidth(){return scroll;}},body,
    getElementById:id=>id==='control'?control:null,querySelector:()=>null,
    querySelectorAll:selector=>selector==='.arise-segmented-control'?[]:
      selector==='body, body *'?[body,...descendants]:descendants};
  const view={innerWidth:768,scrollX:0,scrollY:0};
  const getStyle=()=>({position:'static',display:'block',overflowX:'visible',overflowY:'visible'});
  const state=widthSnapshot(['control'],doc,view,getStyle);
  assert.deepEqual(state.boundIds,['control']);
  assert.deepEqual(state.bounds,[[5,760]]);
  assert.equal(reads,1,'diagnostic passes must reuse the first synchronous control rect');
  assert.equal(state.offenders.length,12);
  assert.deepEqual(state.offenders.slice(0,3).map(entry=>entry.id),['body','deep','shallow']);
  assert.equal(state.diagnostics.offenders.length,6);
  assert.equal(state.diagnostics.offenders[0].id,'own-overflow','retain the original detailed excess ranking');
  assert.ok(!state.diagnostics.offenders.some(entry=>entry.id==='body'));
  assert.throws(()=>assertConsumerWidth(state,768,1),error=>error.message.includes('body')&&error.message.includes('own-overflow'));
  scroll=769; reads=0;
  const good=widthSnapshot(['control'],doc,view,getStyle);
  assert.deepEqual(good.offenders,[],'native offender records must only be collected on page overflow');
  assert.equal(good.diagnostics.offenders.length,6,'preserve detailed measurements independently');
  assert.equal(reads,1);
  assert.doesNotThrow(()=>assertConsumerWidth(good,768,1));
});


test('caller Select popup witness accepts only listbox semantics and a real controlled popup', async () => {
  const { assertSelectTriggerPopup } = await import('../select-trigger-slot-browser.mjs');
  const closed = { role:'combobox', popup:null, controls:'select-popup', expanded:'false', linked:null };
  const open = {
    ...closed, expanded:'true', linked:{ id:'select-popup', role:'listbox', state:'open' },
  };
  for (const popup of [null, 'listbox']) {
    assert.doesNotThrow(() => assertSelectTriggerPopup({...closed,popup},'caller'));
    assert.doesNotThrow(() => assertSelectTriggerPopup({...open,popup},'caller',true));
  }
  for (const popup of ['', 'menu', 'true', undefined]) {
    assert.throws(() => assertSelectTriggerPopup({...closed,popup},'caller'), /popup type/);
  }
  assert.throws(() => assertSelectTriggerPopup({...closed,role:'button'},'caller'), /combobox/);
  for (const controls of [null, '', ' ', 'select-popup other-popup']) {
    assert.throws(() => assertSelectTriggerPopup({...closed,controls},'caller'), /aria-controls/);
  }
  for (const linked of [null, {...open.linked,id:'different-popup'}, {...open.linked,role:'menu'}, {...open.linked,state:'closed'}]) {
    assert.throws(() => assertSelectTriggerPopup({...open,linked},'caller',true), /linked open listbox/);
  }
  assert.throws(() => assertSelectTriggerPopup({...open,expanded:'false'},'caller',true), /linked open listbox/);
});

test('packed browser cleanup preserves original failure alongside cleanup errors and removes only after confirmed stop',async()=>{
  const {cleanupConsumerSession}=await import('../sdk-consumer-browser-smoke.mjs');
  const primary=new Error('actual packed Neon assertion');
  const cleanup=new Error('ENOTEMPTY: profile cleanup');
  let stop=false,removed=false;
  const browser={async stop(){stop=true;}};
  const remove=async()=>{assert.equal(stop,true);removed=true;throw cleanup;};
  await assert.rejects(cleanupConsumerSession({browser,scratch:'/test-owned-profile',remove,primary}),error=>{
    assert.ok(error instanceof AggregateError);assert.deepEqual(error.errors,[primary,cleanup]);return true;
  });
  assert.equal(removed,true);
  const exitFailure=new Error('process close unconfirmed');
  let removedAfterFailedStop=false;
  await assert.rejects(cleanupConsumerSession({browser:{async stop(){throw exitFailure;}},scratch:'/test-owned-profile',
    remove:async()=>{removedAfterFailedStop=true;},primary}),error=>{
    assert.ok(error instanceof AggregateError);assert.deepEqual(error.errors,[primary,exitFailure]);return true;
  });
  assert.equal(removedAfterFailedStop,false);
  await assert.rejects(cleanupConsumerSession({browser,scratch:'/test-owned-profile',remove:async()=>{},primary}),error=>error===primary);
  let successfulCleanup=false;
  await assert.doesNotReject(cleanupConsumerSession({browser,scratch:'/test-owned-profile',remove:async()=>{assert.equal(stop,true);successfulCleanup=true;}}));
  assert.equal(successfulCleanup,true);
  await assert.rejects(cleanupConsumerSession({browser,scratch:'/test-owned-profile',remove}),error=>{
    assert.ok(error instanceof AggregateError);assert.deepEqual(error.errors,[cleanup]);return true;
  });
});

test('Angular Accordion oracle rejects unresolved native links, false focus, decorative interactivity, and broken geometry',async ()=>{
  const {assertAngularAccordionState,isAngularAccordionFocusPaintReady}=await import('../angular-accordion-browser.mjs');
  const row=(id,open,focused)=>({
    tag:'DIV',header:'H3',buttons:1,button:'BUTTON',type:'button',
    expanded:String(open),state:open?'open':'closed',id,controls:id+'-panel',
    panel:['DIV','region',id,true,!open,open],marker:[['svg','true','false']],
    focused,focusVisible:focused,focus:['solid',2,-7,'rgb(0, 105, 194)'],frame:true,
    cuts:['8px','8px','8px','8px'],size:'2px',ring:['""','rgb(255, 255, 255)'],box:[10,288,278,56],
    refs:['DIV','BUTTON','DIV'],
  });
  const sample=()=>({width:320,client:305,scroll:305,forced:true,documentFocused:true,items:[row('alpha',true,true),row('beta',false,false)]});
  const scope={forced:true,systemFocus:'rgb(0, 105, 194)',refs:true};
  assertAngularAccordionState(sample(),320,0,0,scope);
  assert.equal(isAngularAccordionFocusPaintReady(sample(),0,scope.systemFocus),true);
  for(const partial of [
    ['solid',1,-3,scope.systemFocus],['solid',2,-6,scope.systemFocus],
    ['solid',2,-7,'rgb(0, 0, 0)'],['none',2,-7,scope.systemFocus],
  ]){
    const active=sample();active.items[0].focus=partial;
    assert.equal(active.items[0].focused,true,'trusted focus alone does not imply settled ink');
    assert.equal(isAngularAccordionFocusPaintReady(active,0,scope.systemFocus),false);
  }
  for(const mutation of [
    s=>s.items[0].panel[2]='wrong',s=>s.items[0].panel[4]=true,s=>s.items[1].controls='alpha-panel',
    s=>s.items[0].buttons=2,s=>s.items[0].marker[0][2]='true',s=>s.items[0].cuts[2]='0px',
    s=>s.items[0].size='1px',s=>s.items[0].ring[1]='transparent',s=>s.items[0].focus[3]='rgb(0, 0, 0)',
    s=>s.items[0].focusVisible=false,s=>s.items[0].refs[1]='SPAN',s=>s.scroll=320,
  ]){
    const a=sample();mutation(a);assert.throws(()=>assertAngularAccordionState(a,320,0,0,scope));
  }
});

test('Quantum Gate Accordion oracle rejects the wrong mixed contour, focus offset, or native identity',async()=>{
  const {assertQuantumAccordionState,isQuantumAccordionFocusPaintReady}=await import('../angular-accordion-browser.mjs');
  const row=(id,open,focused)=>({
    tag:'DIV',header:'H3',buttons:1,button:'BUTTON',type:'button',
    expanded:String(open),state:open?'open':'closed',id,controls:id+'-panel',
    panel:['DIV','region',id,true,!open,open],marker:[['svg','true','false']],
    focused,focusVisible:focused,focus:['solid',2,-9,'rgb(0, 105, 194)'],frame:true,
    cuts:['12px','0px','12px','0px'],size:'1px',ring:['""','rgb(255, 255, 255)'],box:[10,288,278,56],
    refs:['DIV','BUTTON','DIV'],
  });
  const sample=()=>({width:320,client:305,scroll:305,forced:true,documentFocused:true,items:[row('alpha',true,true),row('beta',false,false)]});
  const scope={forced:true,systemFocus:'rgb(0, 105, 194)',refs:true};
  assertQuantumAccordionState(sample(),320,0,0,scope);
  assert.equal(isQuantumAccordionFocusPaintReady(sample(),0,scope.systemFocus),true);
  for(const partial of [
    ['solid',1,-9,scope.systemFocus],['solid',2,-7,scope.systemFocus],
    ['solid',2,-9,'rgb(0, 0, 0)'],['none',2,-9,scope.systemFocus],
  ]){
    const active=sample();active.items[0].focus=partial;
    assert.equal(isQuantumAccordionFocusPaintReady(active,0,scope.systemFocus),false);
    assert.throws(()=>assertQuantumAccordionState(active,320,0,0,scope));
  }
  for(const mutation of [
    s=>s.items[0].cuts=['8px','8px','8px','8px'],s=>s.items[0].cuts=['12px','12px','12px','0px'],
    s=>s.items[0].size='2px',s=>s.items[0].panel[2]='wrong',s=>s.items[0].marker[0][2]='true',
    s=>s.items[0].refs[0]='SPAN',s=>s.scroll=320,
  ]){
    const a=sample();mutation(a);assert.throws(()=>assertQuantumAccordionState(a,320,0,0,scope));
  }
});

test('Pill Accordion oracle requires actual rounded 2px arcs and clear square corners in both states',async()=>{
  const {capsuleProbes,assertCapsulePixels}=await import('../pill-accordion-browser.mjs');
  const box={x:10.25,y:11.625,w:278,h:64};
  const inside=(x,y,r,offset)=>{
    const left=box.x+offset,right=box.x+box.w-offset,top=box.y+offset,bottom=box.y+box.h-offset;
    if(x<left||x>=right||y<top||y>=bottom)return false;
    return Math.hypot(x-Math.max(left+r,Math.min(x,right-r)),y-Math.max(top+r,Math.min(y,bottom-r)))<=r;
  };
  const draw=(probes,radius,width)=>{
    const cover=([x,y])=>{
      let painted=0;
      for(let u=0;u<12;u++)for(let v=0;v<12;v++){
        const xx=x+(u+.5)/12,yy=y+(v+.5)/12;
        if(inside(xx,yy,radius,0)&&!inside(xx,yy,Math.max(0,radius-width),width))painted++;
      }
      return painted*255/144;
    };
    return probes.map(({points,want})=>want==='width'?points.map(cover).reduce((a,b)=>a+b,0):Math.max(...points.map(cover)));
  };
  for(const r of [28,32]){
    const probes=capsuleProbes(box,r),good=draw(probes,r,2);
    assert.doesNotThrow(()=>assertCapsulePixels(probes,good,'analytic independent paint'));
    for(const wrong of [draw(probes,0,2),draw(probes,r,1),draw(probes,r,4),good.map((n,i)=>i===4?0:n)])
      assert.throws(()=>assertCapsulePixels(probes,wrong,'deliberate negative'));
    const exterior=probes.findIndex(x=>x.want==='clear');
    assert.throws(()=>assertCapsulePixels(probes,good.map((n,i)=>i===exterior?255:n),'flooded corner'));
  }
});
