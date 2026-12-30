import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { lstatSync, readFileSync, readdirSync, realpathSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { readGeneratedWrapper, wrapperPath } from './sdk-wrapper-consumer-contract.mjs';

const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const hash = value => typeof value === 'string' && /^[a-f0-9]{64}$/.test(value);
function readRegular(file) {
  assert.ok(lstatSync(file).isFile() && realpathSync(file) === file, 'Not a regular non-symlink file: ' + file);
  return readFileSync(file);
}
function directory(dir) {
  assert.ok(lstatSync(dir).isDirectory() && realpathSync(dir) === dir, 'Not a regular non-symlink directory: ' + dir);
}
function safeRelative(name) {
  return typeof name === 'string' && name.split('/').every(s => s !== '.' && s !== '..' && /^[A-Za-z0-9._-]+$/.test(s));
}
function inventory(dir) {
  directory(dir);
  const found = [], assets = new Map();
  function visit(base, prefix = '') {
    for (const name of readdirSync(base)) {
      const relative = prefix + name;
      assert.ok(safeRelative(relative), 'Unsafe dist inventory path: ' + relative);
      const file = path.join(base, name);
      if (lstatSync(file).isDirectory()) { directory(file); visit(file, relative + '/'); }
      else {
        const bytes = readRegular(file);
        found.push({ path: relative, sha256: sha(bytes), size: bytes.length });
        assets.set(relative, bytes);
      }
    }
  }
  visit(dir);
  return { records: found.sort((a,b) => a.path.localeCompare(b.path)), assets };
}

/** Recheck only a caller-verified, explicitly selected consumer build receipt.
 * This cannot manufacture proof of npm installation or compilation; the caller
 * binds those completed operations with the receipt digest. No filesystem
 * writes, installs or build commands occur here.
 */
export function verifyConsumerFixture(root, receiptSha256) {
  assert.ok(path.isAbsolute(root) && path.normalize(root) === root, 'Explicit canonical absolute fixture directory required');
  directory(root);
  const repository = realpathSync(fileURLToPath(new URL('../',import.meta.url)));
  function within(parent,child) {
    const relative=path.relative(parent,child);
    return relative === '' || (!path.isAbsolute(relative) && relative !== '..' && !relative.startsWith('..'+path.sep));
  }
  assert.ok(!within(repository,root)&&!within(root,repository),'Consumer fixture must be outside and separate from the repository');
  assert.ok(hash(receiptSha256), 'Expected caller-verified receipt SHA256');
  const receipt = readRegular(path.join(root, 'consumer-build-receipt.json'));
  assert.equal(sha(receipt), receiptSha256, 'Consumer receipt digest mismatch');
  const r = JSON.parse(receipt.toString('utf8'));
  assert.equal(r.version, 1, 'Unsupported consumer receipt schema');
  assert.equal(r.typecheck, 'pass', 'Consumer typecheck has not passed');
  assert.equal(r.build, 'pass', 'Consumer build has not passed');
  assert.deepEqual([r.sdk?.name,r.sdk?.version], ['@arise-ui/sdk-preview','0.0.0'], 'Unexpected SDK receipt identity');
  assert.ok(hash(r.sdk?.tarballSha256) && hash(r.rootLockSha256), 'Missing SDK tarball/root lock receipt digest');
  assert.equal(r.peers?.react,'19.2.4');
  assert.equal(r.peers?.['react-dom'],'19.2.4');
  assert.equal(sha(readRegular(path.join(root,'package.json'))),r.fixtureManifestSha256,'Fixture manifest digest mismatch');
  assert.equal(sha(readRegular(path.join(root,'package-lock.json'))),r.fixtureLockSha256,'Fixture lock digest mismatch');
  directory(path.join(root,'node_modules'));
  const manifest = JSON.parse(readRegular(path.join(root,'node_modules/@arise-ui/sdk-preview/package.json')).toString('utf8'));
  assert.deepEqual([manifest.name,manifest.version,manifest.private],['@arise-ui/sdk-preview','0.0.0',true]);
  const records = r.distFiles;
  assert.ok(Array.isArray(records) && records.length > 0, 'Missing dist inventory');
  const names = new Set();
  for (const record of records) {
    assert.ok(record && safeRelative(record.path) && hash(record.sha256) && Number.isSafeInteger(record.size) && record.size > 0
      && !names.has(record.path), 'Malformed or duplicate dist inventory record');
    names.add(record.path);
  }
  assert.ok(names.has('index.html'),'Consumer dist inventory lacks index.html');
  assert.ok([...names].some(name=>/\.m?js$/.test(name)),'Consumer receipt has no JS output');
  assert.ok([...names].some(name=>name.endsWith('.css')),'Consumer receipt has no CSS styles');
  const actual=inventory(path.join(root,'dist'));
  assert.deepEqual(actual.records, records.map(({path,sha256,size})=>({path,sha256,size})).sort((a,b)=>a.path.localeCompare(b.path)),
    'Consumer dist inventory or bytes changed');
  for(const name of names) contentType(name);
  return { root, assets:actual.assets, receiptSha256, tarballSha256:r.sdk.tarballSha256 };
}

/** Link the actual generated file and trusted CLI receipt to the newly built
 * wrapper consumer. Does not authenticate an arbitrary receipt producer. */
export function verifyWrapperConsumerFixture(root, buildReceiptSha256, wrapperReceiptSha256) {
  const fixture=verifyConsumerFixture(root,buildReceiptSha256);
  assert.ok(hash(wrapperReceiptSha256),'Expected caller-verified wrapper receipt SHA256');
  const bytes=readRegular(path.join(root,'wrapper-build-receipt.json'));
  assert.equal(sha(bytes),wrapperReceiptSha256,'Wrapper receipt digest mismatch');
  const r=JSON.parse(bytes.toString('utf8'));
  const build=JSON.parse(readRegular(path.join(root,'consumer-build-receipt.json')).toString('utf8'));
  assert.equal(r.version,1);
  assert.equal(r.variant,'generated-system-panel');
  assert.equal(r.consumerBuildReceiptSha256,buildReceiptSha256);
  assert.equal(r.typecheck,'pass');
  assert.equal(r.build,'pass');
  assert.equal(r.rootLockSha256,build.rootLockSha256);
  assert.equal(r.fixtureLockSha256,build.fixtureLockSha256);
  assert.equal(r.fixtureManifestSha256,build.fixtureManifestSha256);
  assert.equal(r.sdkTarballSha256,fixture.tarballSha256);
  assert.equal(r.sdkPackReceiptSha256,sha(readRegular(path.join(root,'sdk-pack-receipt.json'))));
  assert.equal(r.sdkTarballSha256,sha(readRegular(path.join(root,'arise-ui-sdk-preview-0.0.0.tgz'))));
  assert.deepEqual([r.cli?.package,r.cli?.files,r.cli?.executable,r.cli?.commands],
    ['@arise-ui/cli-preview',13,'dist/cli/src/cli.js',8]);
  assert.ok(hash(r.cli.tarballSha256)&&hash(r.cli.fixtureLockSha256),'Missing verified private CLI identity');
  const wrapper=readGeneratedWrapper(root);
  assert.equal(wrapper.path,wrapperPath);
  assert.deepEqual(r.wrapper,{path:wrapper.path,size:wrapper.size,sha256:wrapper.sha256});
  const main=readRegular(path.join(root,'main.tsx')),types=readRegular(path.join(root,'type-contract.tsx'));
  assert.equal(r.mainSha256,sha(main));
  assert.equal(r.typeContractSha256,sha(types));
  assert.ok(main.toString('utf8').includes("import { SystemPanel } from './generated/SystemPanel';"));
  assert.ok(types.toString('utf8').includes("import { SystemPanel, type SystemPanelProps } from './generated/SystemPanel';"));
  assert.deepEqual(r.execution,['dry-run-pass','write-pass','repeat-refused']);
  return {...fixture,wrapperReceiptSha256};
}

const mime=new Map([
  ['.html','text/html; charset=utf-8'],['.js','application/javascript; charset=utf-8'],['.mjs','application/javascript; charset=utf-8'],
  ['.css','text/css; charset=utf-8'],['.json','application/json; charset=utf-8'],['.map','application/json; charset=utf-8'],
  ['.svg','image/svg+xml'],['.png','image/png'],['.jpeg','image/jpeg'],['.jpg','image/jpeg'],['.webp','image/webp'],
  ['.gif','image/gif'],['.ico','image/x-icon'],['.woff','font/woff'],['.woff2','font/woff2'],['.ttf','font/ttf'],
]);
function contentType(name) {
  const type=mime.get(path.extname(name));
  assert.ok(type,'Unsupported consumer dist content type: '+name);
  return type;
}
const securityHeaders={
  'content-security-policy': "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self' data:; connect-src 'self'; frame-src 'none'; worker-src 'none'; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'",
  'x-content-type-options':'nosniff','cache-control':'no-store','referrer-policy':'no-referrer',
};
/** Exact origin-form allowlist. Serve retained verified bytes; never resolve a
 * request URL against the filesystem, execute a fixture server, or SPA-fallback.
 */
export function resolveConsumerStaticResponse(assets,{url,method,host}) {
  function response(status,bytes,type) {
    return {status,headers:{...securityHeaders,'content-type':type,'content-length':bytes.length},
      body:method==='HEAD'?Buffer.alloc(0):bytes};
  }
  const reject=(status,message)=>response(status,Buffer.from(message),'text/plain; charset=utf-8');
  if(host!=='127.0.0.1:4174')return reject(400,'Invalid Host');
  if(method!=='GET'&&method!=='HEAD')return reject(405,'Method not allowed');
  if(typeof url!=='string'||!url.startsWith('/'))return reject(400,'Origin-form path required');
  const name=url==='/'?'index.html':url.slice(1);
  if(!safeRelative(name)||!assets.has(name))return reject(404,'Not found');
  return response(200,assets.get(name),contentType(name));
}

export function assertFamilyButton(button, family) {
  assert.equal(button?.tag,'BUTTON','expected real native family button');
  assert.equal(button.type,'button');
  const classes = family === 'default' ? ['rounded-md','bg-[var(--df-surface)]'] : ['font-mono','bg-[var(--ac-bg)]'];
  assert.ok(Array.isArray(button.classes) && classes.every(name=>button.classes.includes(name)), 'incorrect lazy family class: ' + family);
  if (family === 'default') assert.equal(button.clipPath,'none','default family clip path');
  else assert.match(button.clipPath,/^polygon\(/,'angular family clip path');
  assert.ok(opaqueColor(button.background),'family background is transparent or missing: ' + family);
  if (family === 'angular') {
    assert.equal(button.border,0,'angular family must not paint a redundant rectangle');
    assert.ok(button.frame?.content === '""' && /^polygon\(/.test(button.frame.clipPath) && opaqueColor(button.frame.background), 'angular family visible polygon stroke is missing');
  } else {
    assert.ok(Number.isFinite(button.border) && button.border > 0 && visibleLineStyle(button.borderStyle)
      && opaqueColor(button.borderColor), 'family visible border is missing');
  }
}

export function assertInitialConsumer(state) {
  const expected = {
    path:'/',theme:'cyan',colorTheme:'cyan',colorData:'present',version:'default',panelRef:'SECTION',
    panelTitle:'Consumer System panel',panelLabelMatches:true,noticeRole:'group',
    submitType:'submit',resetType:'reset',disabled:true,customType:'button',customVisual:'outline',customHasPopup:'dialog',
    slotType:'button',slotAnchorType:null,slotAnchorHref:'#slot-target',noticeLive:false,input:'initial',selected:'alpha',selectLabel:'Alpha',radio:'first',
    submits:'0',resets:'0',disabledClicks:'0',spinnerRole:'status',spinnerLabel:'Consumer loading',
    namedTypographyTag:'H2',namedTypographyMono:true,fallbackTypographyTag:'H2',fallbackTypographyMono:false,
    typographyParts:'H2-present',nativeHref:'#target',routerHref:'/second',routerLocation:'/first',cardTitle:'Card from packed SDK',cardTitleTag:'H3',cardTag:'DIV',cardBodyTag:'DIV',
    cardContainsTitleAndBody:true,cardBodyContainsForm:true,
  };
  for (const [key,value] of Object.entries(expected)) assert.equal(state[key],value,'consumer canary: '+key);
  assert.ok(typeof state.accent === 'string' && state.accent.trim(),'provider accent token missing');
  assertFamilyButton(state.defaultButton,'default');
  assertFamilyButton(state.angularButton,'angular');
  assertFamilyButton(state.inheritedButton,'default');
}

export function assertConsumerWidth(state,width,expectedBounds) {
  const describe=(message,extra={})=>message+': '+JSON.stringify({requestedWidth:width,
    viewport:state.viewport,client:state.client,scroll:state.scroll,...extra,diagnostics:state.diagnostics??null});
  assert.equal(state.viewport,width,state.viewport===width?'consumer viewport mismatch':describe('consumer viewport mismatch'));
  const pageFits=Number.isFinite(state.client) && state.client > 0 && state.client <= width+1 && state.scroll <= state.client+1;
  assert.ok(pageFits,pageFits?'consumer horizontal overflow':describe('consumer horizontal overflow',{
    offenders:(state.offenders??[]).slice(0,12),
  }));
  assert.equal(state.bounds.length,expectedBounds,state.bounds.length===expectedBounds?'missing responsive consumer controls':
    describe('missing responsive consumer controls',{expectedBounds,actualBounds:state.bounds.length}));
  for (const [index,[left,right]] of state.bounds.entries()) {
    const fits=Number.isFinite(left) && Number.isFinite(right) && left >= -1 && right <= state.client+1 && right > left;
    assert.ok(fits,fits?'consumer control outside viewport':describe('consumer control outside viewport',{
      id:state.boundIds?.[index]??state.diagnostics?.controls?.[index]?.id??index,index,left,right,
    }));
  }
}
export function assertRouterNavigation({before,after,location}) {
  assert.equal(location,'/second','Router context did not update');
  assert.equal(after,before,'Router navigation changed the document URL');
}
// Computed CSS may serialize a color as legacy comma-separated rgb(a),
// modern slash-alpha rgb(), or another computed color space. Fail closed on
// unknown/malformed tokens and compare the numerical alpha (including %).
const colorFunction = /(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\([^()]*\)/i;
const numberPattern = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i;
const channelPattern = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?(?:%|deg|rad|grad|turn)?$/i;
export function opaqueColor(value) {
  if (typeof value !== 'string') return false;
  const source=value.trim(), match=source.match(colorFunction);
  if (!match || match[0]!==source) return false;
  const open=source.indexOf('('), kind=source.slice(0,open).toLowerCase();
  const args=source.slice(open+1,-1).trim();
  let channels, alpha;
  if (args.includes(',')) {
    if (!['rgb','rgba','hsl','hsla'].includes(kind) || args.includes('/')) return false;
    const parts=args.split(',').map(part=>part.trim());
    if (parts.length!==3 && parts.length!==4) return false;
    channels=parts.slice(0,3);
    alpha=parts[3];
  } else {
    const parts=args.split('/').map(part=>part.trim());
    if (parts.length>2) return false;
    channels=parts[0].split(/\s+/);
    alpha=parts[1];
    if (kind==='color') {
      if (!/^(?:srgb(?:-linear)?|display-p3(?:-linear)?|a98-rgb|prophoto-rgb|rec2020|xyz(?:-d50|-d65)?)$/i.test(channels.shift()??'')) return false;
    }
  }
  if (channels.length!==3 || !channels.every(channel=>channel==='none'||channelPattern.test(channel))) return false;
  if (alpha===undefined) return true;
  const numeric=alpha.endsWith('%')?alpha.slice(0,-1):alpha;
  return numberPattern.test(numeric)&&Number.isFinite(Number(numeric))&&Number(numeric)>0;
}
const visibleLineStyle = style => ['solid','dashed','dotted','double','groove','ridge','inset','outset','auto'].includes(style);
const pixelsPattern = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?px$/i;

export function assertFrameEffect(state,reduced) {
  assert.equal(state.reduced,reduced,'reduced-motion emulation not observed');
  if (reduced) { assert.equal(state.filter,'none','reduced motion must suppress decorative glow'); return; }
  const shadow=typeof state.filter==='string'&&state.filter.match(/^drop-shadow\((.*)\)$/);
  const color=shadow&&shadow[1].match(colorFunction)?.[0];
  const lengths=color?shadow[1].replace(color,' ').trim().split(/\s+/):[];
  // The System Frame contract uses a blurred glow, not an unblurred
  // silhouette/offset. Computed filter includes two offsets and a blur.
  assert.ok(opaqueColor(color)&&lengths.length===3&&lengths.every(length=>pixelsPattern.test(length)
    &&Number.isFinite(Number.parseFloat(length)))&&Number.parseFloat(lengths[2])>0,
    'decorative glow lacks a nontransparent color and positive blur radius');
}

export function assertVisibleKeyboardFocus(state) {
  assert.equal(state.active,true);
  assert.equal(state.visible,true);
  const outline=visibleLineStyle(state.outlineStyle)&&Number.parseFloat(state.outlineWidth)>0&&opaqueColor(state.outlineColor);
  const ring=state.boxShadow!==state.beforeShadow&&typeof state.boxShadow==='string'&&state.boxShadow!=='none'
    && state.boxShadow.split(/,(?![^()]*\))/).some(part=>{
      const color=part.match(colorFunction)?.[0];
      const lengths=part.replace(color??'','').match(/-?\d+(?:\.\d+)?px/g)||[];
      return opaqueColor(color)&&lengths.some(length=>Math.abs(Number.parseFloat(length))>0);
    });
  assert.ok(outline||ring,'keyboard focus lacks a visible nonzero outline or changed ring');
}

export function assertCommandCanary(state, query, match, count) {
  assert.equal(state.value,query);
  assert.equal(state.query,query);
  assert.equal(state.role,'combobox');
  assert.equal(state.focused,true);
  assert.equal(state.listLinked,true);
  assert.equal(state.count,count);
  assert.deepEqual(state.visibleOptions,match===null?[]:[match]);
  if (match===null) {
    assert.equal(state.emptyVisible,true,'missing visible empty state');
    assert.equal(state.activeDescendant,null,'empty command result must not keep a stale active descendant ID');
    assert.equal(state.activeOption,null);
    assert.equal(state.activeLinked,false);
  } else {
    assert.ok(typeof state.activeDescendant==='string'&&state.activeDescendant.trim(),'selected command must expose an actual nonblank active-descendant ID');
    assert.equal(state.activeOption,match,'active-descendant must identify the visible matching option');
    assert.equal(state.activeLinked,true,'active option must be linked and selected in the actual list');
    assert.equal(state.emptyVisible,false);
  }
}

export function assertContextMenuCanary(state, focus, count) {
  assert.equal(state.role,'menu');
  assert.equal(state.open,true);
  assert.deepEqual(state.labels,['First action','Blocked action','Last action']);
  assert.equal(state.disabled,true);
  assert.equal(state.hasDisabledMarker,true);
  if(focus!==null) assert.equal(state.focus,focus);
  assert.equal(state.count,count);
}


// Verify actual document-root inline declarations, not just computed colors or
// React toggle state. No scoped embedding claim: the public provider is global.
export function assertVersionColorLeaseCanary(state, phase, primary, priority, secondary, palette, secondaryPriority='') {
  assert.ok(['off-off','on-off','on-on','off-on'].includes(phase),'invalid lease phase');
  const [a,b]=phase.split('-');
  const value=(text,p='') => text===null ? {present:false,value:'',priority:''} : {present:true,value:text,priority:p};
  assert.equal(state.phase,phase,'provider passive-effect phase not observed');
  assert.equal(state.aMounted,a==='on','lease A mount mismatch');
  assert.equal(state.bMounted,b==='on','lease B mount mismatch');
  assert.deepEqual(state.primary,value(primary,priority),'primary inline token or priority mismatch');
  assert.deepEqual(state.secondary,value(secondary,secondaryPriority),'secondary inline token or absence mismatch');
  assert.deepEqual(state.unrelated,value('unrelated-host','important'),'unrelated inline token changed');
  assert.ok(palette?.present===true&&typeof palette.value==='string'&&palette.value.trim(),'UIProvider palette must be present');
  assert.deepEqual(state.palette,palette,'UIProvider palette changed during lease fixture');
}

/** Exact data and native selection witnesses for real exported System compositions. */
export function assertPackedSystemCompositions(state, selected, changes) {
  assert.deepEqual(state.quest,{tag:'SECTION',label:'Consumer quest',states:['complete','active'],titles:['Read checklist','Confirm sample'],
    progress:{min:'0',max:'100',now:'50',text:'1 of 2 tasks complete'}});
  assert.deepEqual(state.metrics,{tag:'DL',rows:[['Consumer tier','03'],['Consumer capacity','2 / 5'],['Consumer readiness','37%']],
    progress:{min:'0',max:'100',now:'37'},display:'grid'});
  const inventory=state.inventory;
  assert.equal(inventory.label,'Consumer inventory preview');
  assert.deepEqual(inventory.radios,['map','markers'].map(id=>({id,type:'radio',name:'consumer-inventory-item',value:id,checked:id===selected,labelLinked:true,detailLinked:true})));
  assert.equal(inventory.title,selected==='map'?'Map reference':'2 sample markers');
  assert.equal(inventory.description,selected==='map'?'Map preview only.':'Markers preview only.');
  assert.deepEqual(inventory.formValues,[selected]);
  assert.equal(inventory.changes,changes);
  assert.equal(inventory.display,'grid');
}
