import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { lstatSync, readFileSync, readdirSync, realpathSync } from 'node:fs';
import path from 'node:path';

export const wrapperPath = 'generated/SystemPanel.tsx';
// Independent acceptance expectation, not an import from the CLI implementation.
export const wrapperContent = '// Generated local import wrapper; requires the installed private Arise SDK.\n'
  + '// Import @arise-ui/sdk-preview/styles.css and configure UIProvider explicitly.\n'
  + "export { SystemPanel, type SystemPanelProps } from '@arise-ui/sdk-preview';\n";
const digest=bytes=>createHash('sha256').update(bytes).digest('hex');

function replaceOnce(text, from, to) {
  assert.equal(typeof text,'string');
  assert.ok(text.includes(from) && text.indexOf(from) === text.lastIndexOf(from),'Expected exact one template occurrence: '+from);
  return text.replace(from,to);
}

/** New fixture source variant, not editing the direct template or prior build. */
export function createWrapperTemplates(direct) {
  const variant=new Map(direct);
  let main=replaceOnce(direct.get('main.tsx'),', SystemPanel,',',');
  main=replaceOnce(main,"} from '@arise-ui/sdk-preview';","} from '@arise-ui/sdk-preview';\nimport { SystemPanel } from './generated/SystemPanel';");
  let types=replaceOnce(direct.get('type-contract.tsx'),', SystemPanel,',',');
  types=replaceOnce(types,"} from '@arise-ui/sdk-preview';","} from '@arise-ui/sdk-preview';\nimport { SystemPanel, type SystemPanelProps } from './generated/SystemPanel';\nimport type { ComponentPropsWithoutRef as WrapperComponentPropsWithoutRef } from 'react';");
  types=replaceOnce(types,'type Assert<T extends true> = T;','type Assert<T extends true> = T;\nexport type WrapperPanelProps = Assert<Same<SystemPanelProps, WrapperComponentPropsWithoutRef<typeof SystemPanel>>>;');
  variant.set('main.tsx',main);
  variant.set('type-contract.tsx',types);
  return variant;
}

export function assertEmptyGeneratedDirectory(fixture) {
  const dir=path.join(fixture,'generated');
  assert.ok(lstatSync(dir).isDirectory() && realpathSync(dir)===dir,'Expected canonical existing generated directory');
  assert.deepEqual(readdirSync(dir),[],'Generated target directory must be empty');
}

export function readGeneratedWrapper(fixture) {
  const dir=path.join(fixture,'generated'), file=path.join(fixture,wrapperPath);
  assert.ok(lstatSync(dir).isDirectory()&&realpathSync(dir)===dir,'Unsafe generated directory');
  assert.deepEqual(readdirSync(dir),['SystemPanel.tsx'],'Unexpected generated entries');
  const info=lstatSync(file,{bigint:true});
  assert.ok(info.isFile()&&info.nlink===1n&&realpathSync(file)===file,'Unsafe generated wrapper');
  const bytes=readFileSync(file);
  assert.ok(bytes.equals(Buffer.from(wrapperContent)),'Generated wrapper differs from exact expected SDK re-export');
  return {path:wrapperPath,sha256:digest(bytes),size:bytes.length,device:info.dev,inode:info.ino,mode:info.mode};
}

export function assertGeneratedWrapperUnchanged(fixture, prior) {
  assert.deepEqual(readGeneratedWrapper(fixture),prior,'Generated wrapper identity or content changed');
}

/** Verify the full installed SDK member observations in the wrapper fixture.
 * The caller independently verifies the real pack receipt and lock first.
 */
export function verifyExactInstalledSdk(fixture, receipt) {
  assert.equal(receipt.manifest?.name,'@arise-ui/sdk-preview');
  const sdk=path.join(fixture,'node_modules',receipt.manifest.name);
  assert.ok(lstatSync(sdk).isDirectory() && realpathSync(sdk)===sdk,'Unsafe installed SDK directory');
  const expected=new Map(receipt.files.map(file=>[file.path,file]));
  assert.equal(expected.size,receipt.files.length,'Duplicate expected SDK archive member');
  const directories=new Set();
  for(const name of expected.keys()) {
    const parts=name.split('/');
    for(let i=1;i<parts.length;i++) directories.add(parts.slice(0,i).join('/'));
  }
  const seen=new Set();
  function visit(dir,prefix='') {
    for(const name of readdirSync(dir).sort()) {
      const file=path.join(dir,name), relative=prefix+name;
      const status=lstatSync(file);
      assert.equal(realpathSync(file),file,'Unsafe alias installed SDK path '+relative);
      if(status.isDirectory()) {
        assert.ok(directories.has(relative),'Unexpected installed SDK directory '+relative);
        visit(file,relative+'/');
      } else {
        assert.ok(status.isFile()&&status.nlink===1,'Unsafe installed SDK member '+relative);
        const member=expected.get(relative);
        assert.ok(member,'Unexpected installed SDK member '+relative);
        const bytes=readFileSync(file);
        assert.ok(bytes.length===member.size&&digest(bytes)===member.sha256,'Changed installed SDK member '+relative);
        seen.add(relative);
      }
    }
  }
  visit(sdk);
  assert.deepEqual([...seen].sort(),[...expected.keys()].sort(),'Missing installed SDK archive member');
}
