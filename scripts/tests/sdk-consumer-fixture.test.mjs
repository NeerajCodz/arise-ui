import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import test from 'node:test';

const fixture = new URL('../fixtures/sdk-consumer/', import.meta.url);
const read = file => readFileSync(new URL(file + '.template', fixture), 'utf8');

test('consumer examples are template-only outside root TypeScript, with strict fixture-owned compiler settings', () => {
  assert.deepEqual(readdirSync(fixture).sort(), [
    'README.md', 'index.html.template', 'main.tsx.template', 'tsconfig.json.template',
    'type-contract.tsx.template', 'verify-resolution.mjs.template',
  ]);
  const config = JSON.parse(read('tsconfig.json'));
  assert.equal(config.compilerOptions.moduleResolution, 'Bundler');
  assert.equal(config.compilerOptions.strict, true);
  assert.equal(config.compilerOptions.skipLibCheck, false);
  assert.equal(config.compilerOptions.paths, undefined);
  assert.equal(config.compilerOptions.baseUrl, undefined);
  assert.equal(config.extends, undefined);
  assert.deepEqual(config.include, ['main.tsx', 'type-contract.tsx']);
});

test('the runnable fixture imports only the provisional SDK package, CSS, React and Router, never checkout aliases', () => {
  const source = read('main.tsx');
  const imports = [...source.matchAll(/(?:from\s+|^import\s*)['"]([^'"]+)['"]/gm)].map(match => match[1]);
  assert.deepEqual(new Set(imports), new Set([
    '@arise-ui/sdk-preview', '@arise-ui/sdk-preview/styles.css', 'react', 'react-dom/client', 'react-router-dom',
  ]));
  assert.match(source, /<MemoryRouter initialEntries=\{\['\/first'\]\}>/);
  assert.match(source, /<Pagination version="angular-corner"/);
  assert.match(source, /<Button asChild version="default" visualType="outline">/);
  assert.match(source, /<Button id="default-button" version="default"/);
  assert.match(source, /<Button id="angular-button" version="angular-corner"/);
  assert.match(source, /<UIProvider defaultMode="cyan"/);
  assert.match(source, /<Select.Item\b/);
  assert.match(source, /<SystemQuestPanel\b[^>]*items=\{consumerQuest\}/);
  assert.match(source, /<SystemMetricList\b[^>]*items=\{consumerMetrics\}/);
  assert.match(source, /<SystemInventory\b[^>]*name="consumer-inventory-item"[^>]*selectedId=\{inventorySelection\}/);
  assert.match(source, /<CommandInput\b[^>]*onValueChange=\{setQuery\}/);
  assert.match(source, /<ContextMenuTrigger\b[^>]*tabIndex=\{0\}/);
  assert.match(source, /<ContextMenuItem\b[^>]*disabled=\{action==='disabled'\}/);
  assert.match(source, /<RadioGroupItem\b/);
  assert.match(source, /<Typography.H2 version="border"/);
  assert.doesNotMatch(source, /from ['"](?:@\/|\.\.|@arise-ui\/ui)/);
});

test('documented acceptance requires an isolated fixture dependency tree and a real browser, not the source contracts', () => {
  const readme = readFileSync(new URL('README.md', fixture), 'utf8');
  assert.match(readme, /npm ci --offline --ignore-scripts/);
  assert.match(readme, /react-router-dom@7\.13\.1/);
  assert.match(readme, /same.*realpath/i);
  assert.match(readme, /not.*browser acceptance/i);
  const resolution = read('verify-resolution.mjs');
  assert.match(resolution, /createRequire/);
  assert.match(resolution, /realpathSync/);
  assert.match(resolution, /react-router/);
  assert.match(resolution, /node_modules/);
});

test('identity script rejects duplicates anchored in ReactDOM or Router core, checks both conditions and lock versions', async t => {
  const { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } = await import('node:fs');
  const { spawnSync } = await import('node:child_process');
  const { tmpdir } = await import('node:os');
  const path = await import('node:path');
  const root = mkdtempSync(path.join(tmpdir(), 'arise-fixture-identity-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const nm = path.join(root, 'node_modules');
  const save = (file, data) => { mkdirSync(path.dirname(file), { recursive: true }); writeFileSync(file, data); };
  function pkg(dir, name, version, sub = {}) {
    const exports = { '.': { import: './index.mjs', require: './index.cjs' } };
    for (const key of Object.keys(sub)) exports['./' + key] = { import: './' + key + '.mjs', require: './' + key + '.cjs' };
    save(path.join(dir, 'package.json'), JSON.stringify({ name, version, exports }));
    for (const name of ['index', ...Object.keys(sub)]) for (const extension of ['mjs', 'cjs']) save(path.join(dir, name + '.' + extension), '// no runtime module execution\n');
  }
  pkg(path.join(nm, '@arise-ui/sdk-preview'), '@arise-ui/sdk-preview', '0.0.0');
  pkg(path.join(nm, 'react'), 'react', '19.2.4', { 'jsx-runtime': true });
  pkg(path.join(nm, 'react-dom'), 'react-dom', '19.2.4', { client: true });
  pkg(path.join(nm, 'react-router-dom'), 'react-router-dom', '7.13.1');
  pkg(path.join(nm, 'react-router'), 'react-router', '7.13.1');
  const vendorPin = '0.1.0-beta.26';
  pkg(path.join(nm, '@types/react'), '@types/react', '19.2.14');
  pkg(path.join(nm, '@ui-sdk/react'), '@ui-sdk/react', vendorPin, { 'segmented-control': true, meter: true });
  pkg(path.join(nm, '@ui-sdk/core'), '@ui-sdk/core', vendorPin, { 'segmented-control': true, meter: true });
  function updateManifest(name, fields) {
    const file = path.join(nm, name, 'package.json');
    save(file, JSON.stringify({ ...JSON.parse(readFileSync(file,'utf8')), ...fields }));
  }
  updateManifest('@arise-ui/sdk-preview', { dependencies: { '@ui-sdk/react': vendorPin, '@ui-sdk/core': vendorPin } });
  updateManifest('@ui-sdk/react', { peerDependencies: { '@ui-sdk/core': '^' + vendorPin } });

  const lock = { lockfileVersion: 3, packages: { '': {}, 'node_modules/react': { version: '19.2.4' }, 'node_modules/react-dom': { version: '19.2.4' },
    'node_modules/@types/react': { version:'19.2.14' },
    'node_modules/@ui-sdk/core': { version: vendorPin },
    'node_modules/@ui-sdk/react': { version: vendorPin, peerDependencies: { '@ui-sdk/core': '^' + vendorPin } },
  } };
  save(path.join(root, 'package-lock.json'), JSON.stringify(lock));
  save(path.join(root, 'verify-resolution.mjs'), read('verify-resolution.mjs'));
  function run(flag = true) {
    return spawnSync(process.execPath, [...(flag ? ['--experimental-import-meta-resolve'] : []), path.join(root, 'verify-resolution.mjs')],
      { cwd: root, encoding: 'utf8', env: { PATH: process.env.PATH, NODE_OPTIONS: '' } });
  }
  assert.equal(run().status, 0, run().stderr);
  for (const name of ['@ui-sdk/react', '@ui-sdk/core']) {
    const file=path.join(nm,name,'package.json');
    const original=readFileSync(file,'utf8');
    const manifest=JSON.parse(original);
    delete manifest.exports['./meter'];
    save(file,JSON.stringify(manifest));
    assert.notEqual(run().status,0,name+' missing Meter ESM entry was accepted');
    save(file,original);
  }
  for (const owner of ['react-dom', 'react-router']) {
    const duplicate = path.join(nm, owner, 'node_modules', 'react');
    pkg(duplicate, 'react', '19.2.4', { 'jsx-runtime': true });
    assert.notEqual(run().status, 0, owner + ' nested React was accepted');
    rmSync(path.join(nm, owner, 'node_modules'), { recursive: true });
  }
  const vendorNested = path.join(nm,'@ui-sdk/react','node_modules');
  pkg(path.join(vendorNested,'@ui-sdk/core'),'@ui-sdk/core',vendorPin,{'segmented-control':true,meter:true});
  const duplicateCore = run();
  assert.notEqual(duplicateCore.status, 0);
  assert.match(duplicateCore.stderr, /installed peer is duplicated: @ui-sdk\/core/);
  rmSync(vendorNested,{recursive:true});
  updateManifest('@arise-ui/sdk-preview', { dependencies: { '@ui-sdk/react': vendorPin } });
  const missingCompanion = run();
  assert.notEqual(missingCompanion.status,0);
  assert.match(missingCompanion.stderr, /SDK lacks an exact vendor companion/);
  updateManifest('@arise-ui/sdk-preview', { dependencies: { '@ui-sdk/react':vendorPin,'@ui-sdk/core':vendorPin } });
  const sdkNested = path.join(nm,'@arise-ui/sdk-preview','node_modules');
  pkg(path.join(sdkNested,'react-router-dom'),'react-router-dom','7.13.1');
  const duplicateRouter = run();
  assert.notEqual(duplicateRouter.status,0);
  assert.match(duplicateRouter.stderr,/duplicate ESM import resolution for react-router-dom/);
  rmSync(sdkNested,{recursive:true});
  const reactEntry = path.join(nm,'react','index.mjs');
  rmSync(reactEntry);
  save(path.join(nm,'react','real-index.mjs'),'// same package target');
  symlinkSync('real-index.mjs',reactEntry);
  const link = run();
  assert.notEqual(link.status,0);
  assert.match(link.stderr,/symlink inside installed package/);
  rmSync(reactEntry);
  save(reactEntry,'// normal ESM entry');
  const phantom = { ...lock, packages: { ...lock.packages, 'node_modules/other/node_modules/react': { version: '19.2.4' } } };
  save(path.join(root, 'package-lock.json'), JSON.stringify(phantom));
  assert.notEqual(run().status, 0, 'duplicate lock React was accepted');
  save(path.join(root, 'package-lock.json'), JSON.stringify(lock));
  assert.notEqual(run(false).status, 0, 'missing parent-aware ESM flag was accepted');
  assert.equal(run().status, 0, run().stderr);
});

test('Slot anchor and routerless Pagination have distinct actual fragment targets without a network favicon', () => {
  const source=read('main.tsx');
  assert.match(source, /id="slot-anchor" href="#slot-target"/);
  assert.match(source, /<p id="slot-target">/);
  assert.match(source, /href="#target" id="native-pagination"/);
  assert.match(source, /<p id="target">/);
  assert.match(read('index.html'), /rel="icon" href="data:,"/);
});

test('real packed Card composition has distinct root, title and content witnesses around the fixture form', () => {
  assert.match(read('main.tsx'), /<Card id="consumer-card" version="default">\s*<CardHeader><CardTitle id="consumer-card-title">Card from packed SDK<\/CardTitle><\/CardHeader>\s*<CardContent id="consumer-card-body">\s*<form id="fixture-form"/);
});


test('packed Dialog canary nests real title and description in Header for coordinated first-open semantics', () => {
  const app=readFileSync(new URL('../fixtures/sdk-consumer/main.tsx.template',import.meta.url),'utf8');
  const browser=readFileSync(new URL('../sdk-consumer-browser-smoke.mjs',import.meta.url),'utf8');
  assert.match(app,/<Dialog.Content>\s*<Dialog.Header>\s*<Dialog.Title>Consumer dialog<\/Dialog.Title>\s*<Dialog.Description>Check Escape and focus return.<\/Dialog.Description>\s*<\/Dialog.Header>/);
  assert.match(browser,/first real opening snapshot/);
  assert.match(browser,/aria-labelledby/);
  assert.match(browser,/aria-describedby/);
  assert.match(browser,/assert.deepEqual\(opened,/);
});

test('packed VersionColorProvider fixture mounts sibling public providers and reads actual root inline ownership', () => {
  const source = read('main.tsx');
  assert.match(source, /<VersionColorProvider initialTheme=\{LEASE_A\}>/);
  assert.match(source, /<VersionColorProvider initialTheme=\{LEASE_B\}>/);
  assert.match(source, /{leaseA && <VersionColorProvider/);
  assert.match(source, /{leaseB && <VersionColorProvider/);
  assert.match(source, /document\.documentElement\.style\.setProperty\(LEASE_TOKEN, 'host-baseline', 'important'\)/);
  assert.match(source, /document\.documentElement\.style\.removeProperty\(LEASE_SECONDARY\)/);
  assert.match(source, /style\.setProperty\(LEASE_TOKEN, 'host-external', 'important'\)/);
  assert.match(source, /useEffect\(\(\) => \{ setLeasePhase/);
  const browser = readFileSync(new URL('../sdk-consumer-browser-smoke.mjs',import.meta.url),'utf8');
  assert.match(browser, /function versionColorLeaseSnapshot\(\)/);
  assert.match(browser, /document\.documentElement\.style/);
  assert.match(browser, /getPropertyPriority\(name\)/);
  assert.match(browser, /await click\('#lease-toggle-a'\)/);
  assert.match(browser, /await click\('#lease-toggle-b'\)/);
  assert.match(browser, /await click\('#lease-host-overwrite'\)/);
});

test('narrow segmented-control witness rejects page, ancestor and item overflow with useful geometry', async () => {
  const { assertSegmentViewport } = await import('../segmented-control-browser-contract.mjs');
  assert.equal(typeof assertSegmentViewport,'function','actual packed witness must enforce the narrow host layout');
  const bounds={left:16,right:304,width:288};
  const good={
    viewport:320,root:{...bounds},buttons:[
      {left:20,right:112,height:44},{left:114,right:204,height:44},{left:206,right:300,height:44},
    ],
    layout:{
      page:{innerWidth:320,clientWidth:320,scrollWidth:320,bodyScrollWidth:320,scrollX:0},
      hosts:{provider:{left:0,right:320,width:320},main:{left:0,right:320,width:320,gridTracks:'288px'},section:{...bounds},form:{...bounds},root:{...bounds}},
      offenders:[],
    },
  };
  assert.doesNotThrow(()=>assertSegmentViewport(good));
  const page=structuredClone(good);
  page.layout.page.scrollWidth=380;page.layout.offenders=[{id:'wide-control',right:380,scrollWidth:380}];
  assert.throws(()=>assertSegmentViewport(page),/page horizontal overflow[\s\S]*wide-control/);
  const shifted=structuredClone(good);shifted.layout.page.scrollX=21;
  assert.throws(()=>assertSegmentViewport(shifted),/horizontal viewport offset/);
  const form=structuredClone(good);form.layout.hosts.form.right=380;
  assert.throws(()=>assertSegmentViewport(form),/form escapes viewport/);
  const root=structuredClone(good);root.root.right=380;
  assert.throws(()=>assertSegmentViewport(root),/segmented root escapes viewport/);
  const tiny=structuredClone(good);tiny.buttons[0].height=43;
  assert.throws(()=>assertSegmentViewport(tiny),/segmented item escapes viewport or is too short/);
  const missing=structuredClone(good);delete missing.layout.hosts.provider;
  assert.throws(()=>assertSegmentViewport(missing),/provider escapes viewport/);
});

test('immediate segmented layout witness rejects the actual stale width, local overflow and still-running geometry transition', async()=>{
  const { assertSegmentResizeSnap }=await import('../segmented-control-browser-contract.mjs');
  const checked={id:'segment-hold',selected:true,disabled:false,tab:0,focus:true,focusVisible:true,
    outline:'solid',outlineWidth:2,left:503,right:732,top:50,bottom:94,width:229,height:44};
  const good={innerWidth:768,viewport:753,pageScrollWidth:753,reduced:false,forced:false,
    root:{left:16,right:737,clientWidth:719,scrollWidth:719},
    buttons:[{id:'segment-scan',selected:false,disabled:false,tab:-1,left:21,right:255,height:44},
      {id:'segment-blocked',selected:false,disabled:true,tab:-1,left:259,right:499,height:44},checked],
    value:'hold',inputs:[{checked:true,value:'hold'}],
    indicator:{...checked,visible:true,hidden:'true',current:{top:4,left:482,width:229,height:44},
      target:{top:4,left:482,width:229,height:44},geometryAnimations:[]}};
  assert.doesNotThrow(()=>assertSegmentResizeSnap(good,'hold',768));
  const stale=structuredClone(good);
  stale.indicator.right=816.72;stale.indicator.width=313.72;stale.indicator.current.width=313.72;
  assert.throws(()=>assertSegmentResizeSnap(stale,'hold',768),/not aligned to radio/);
  const overflow=structuredClone(good);overflow.root.scrollWidth=800;
  assert.throws(()=>assertSegmentResizeSnap(overflow,'hold',768),/local scroll overflow/);
  const oldTarget=structuredClone(good);oldTarget.indicator.target.width=796;
  assert.throws(()=>assertSegmentResizeSnap(oldTarget,'hold',768),/stale width geometry/);
  const running=structuredClone(good);running.indicator.geometryAnimations=['width'];
  assert.throws(()=>assertSegmentResizeSnap(running,'hold',768),/resize started a geometric transition/);
  const page=structuredClone(good);page.pageScrollWidth=817;
  assert.throws(()=>assertSegmentResizeSnap(page,'hold',768),/document horizontal overflow/);
});

test('Meter browser oracle rejects misleading accessible readings, geometry, colors, motion and responsive overflow', async () => {
  const { assertMeterLabSnapshot } = await import('../meter-browser-contract.mjs');
  const box=(left,right,height=14)=>({left,right,width:right-left,height,top:0,bottom:height});
  const make=(name,value,min,max,text,visible,percent)=>({
    root:{...box(16,300,50),tag:'DIV',role:'meter',tab:-1,now:String(value),min:String(min),max:String(max),
      valueText:text,labelId:'generated-label',name,computedPercentage:percent,clientWidth:284,scrollWidth:284,interactive:0,direction:'ltr'},
    label:{tag:'SPAN',id:'generated-label',name,linked:true},
    value:{tag:'SPAN',text:visible,hidden:'true'},
    track:{...box(16,300),tag:'DIV',clip:'polygon(0px 0px, 100% 0px, 100% 100%, 0px 100%)',background:'rgb(0, 0, 0)'},
    indicator:{...box(16,16+284*percent/100),tag:'DIV',hidden:'true',display:'block',visibility:'visible',
      inlinePercent:percent,background:'rgb(0, 150, 255)',duration:[.18],properties:['width'],animations:[]},
  });
  const good={
    viewport:320,client:320,scroll:320,scrollX:0,forced:false,reduced:false,refs:'DIV/SPAN/SPAN/DIV/DIV',
    section:box(10,310,140),controls:[0,68,100].map(value=>({...box(16,76,44),id:'meter-set-'+value,type:'button',tag:'BUTTON'})),
    resource:make('Mana reserve',68,0,100,'68%','68%',68),
    sensor:make('Sensor temperature',12.5,-20,45,'Temperature 12,5 °C','12,5',50),systemColors:null,
  };
  const verify=(state,options={})=>assertMeterLabSnapshot(state,68,{width:320,...options});
  assert.doesNotThrow(()=>verify(good));
  for(const wrong of [
    state=>{state.resource.label.linked=false;},
    state=>{state.resource.root.valueText='wrong';},
    state=>{state.resource.root.role='progressbar';},
    state=>{state.resource.value.hidden=null;},
    state=>{state.resource.indicator.width=200;},
    state=>{state.resource.indicator.background=state.resource.track.background;},
    state=>{state.resource.indicator.animations=['width'];},
    state=>{state.resource.indicator.properties=['color'];},
    state=>{state.scroll=340;},
    state=>{state.controls[0].height=30;},
    state=>{state.refs='DIV/SPAN/DIV';},
  ]) {const state=structuredClone(good);wrong(state);assert.throws(()=>verify(state));}
  const reduced=structuredClone(good);reduced.reduced=true;
  assert.throws(()=>verify(reduced,{reduced:true}));
  for(const meter of [reduced.resource,reduced.sensor]){meter.indicator.duration=[0];meter.indicator.properties=['none'];}
  assert.doesNotThrow(()=>verify(reduced,{reduced:true}));
  const forced=structuredClone(reduced);forced.forced=true;
  forced.systemColors={highlight:'rgb(255, 255, 0)',canvas:'rgb(0, 0, 0)'};
  assert.throws(()=>verify(forced,{reduced:true,forced:true}));
  for(const meter of [forced.resource,forced.sensor])meter.indicator.background=forced.systemColors.highlight;
  assert.doesNotThrow(()=>verify(forced,{reduced:true,forced:true}));
});

test('reserved Meter runtime oracle rejects replaced hosts, fake values, broken names and hidden focusable content', async()=>{
  const {assertMeterReservedSnapshot}=await import('../meter-browser-contract.mjs');
  const good={slots:['meter','meter-label','meter-value','meter-track','meter-indicator'].map((slot,i)=>({
    slot,tag:['DIV','SPAN','SPAN','DIV','DIV'][i],tab:-1,tabAttr:null,editAttr:null,editable:false,focused:false,
    role:i===0?'meter':null,skin:true,callerClass:true,caller:['root','label','value','track','indicator'][i],
  })),role:'meter',now:'5',min:'0',max:'100',valueText:'Reserve 5%',label:'Actual reserve',
    labelId:'ui-generated-label',linked:true,labelHidden:null,value:'5%',valueHidden:'true',valueChildren:0,
    rootPercent:'5%',callerOpacity:'0.9',indicatorDisplay:'',indicatorMaxWidth:'',
    indicatorHidden:'true',indicatorChildren:0,indicatorText:'',inlinePercent:5,trackWidth:200,fillWidth:10,
    imposters:0,interactive:0,focusBefore:true,focusRemains:true,refs:'DIV/SPAN/SPAN/DIV/DIV'};
  assert.doesNotThrow(()=>assertMeterReservedSnapshot(good));
  for(const mutate of [
    s=>{s.slots[0].tag='BUTTON';},
    s=>{s.slots[1].tabAttr='0';},
    s=>{s.slots[2].focused=true;},
    s=>{s.slots[2].editAttr='plaintext-only';},
    s=>{s.slots[4].editable=true;},
    s=>{s.slots[3].tab=-1;s.slots[3].tabAttr='-1';},
    s=>{s.slots[2].role='slider';},
    s=>{s.slots[2].skin=false;},
    s=>{s.slots[2].callerClass=false;},
    s=>{s.slots[2].caller=null;},
    s=>{s.labelHidden='true';},
    s=>{s.rootPercent='97%';},
    s=>{s.callerOpacity='';},
    s=>{s.indicatorDisplay='none';},
    s=>{s.indicatorMaxWidth='0px';},
    s=>{s.role='slider';},
    s=>{s.valueText='forged';},
    s=>{s.linked=false;},
    s=>{s.labelId='forged-label';},
    s=>{s.value='97%';},
    s=>{s.valueChildren=1;},
    s=>{s.indicatorChildren=1;},
    s=>{s.indicatorText='Injected';},
    s=>{s.fillWidth=194;},
    s=>{s.imposters=1;},
    s=>{s.interactive=1;},
    s=>{s.focusBefore=false;},
    s=>{s.focusRemains=false;},
    s=>{s.refs='BUTTON/SPAN/SPAN/DIV/DIV';},
  ]){const bad=structuredClone(good);mutate(bad);assert.throws(()=>assertMeterReservedSnapshot(bad));}
});
