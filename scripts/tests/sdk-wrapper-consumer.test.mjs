import assert from 'node:assert/strict';
import test from 'node:test';
import { fixtureTemplateFiles } from '../sdk-consumer-fixture.mjs';
const contract=await import('../sdk-wrapper-consumer-contract.mjs').catch(error=>{
  if(error.code==='ERR_MODULE_NOT_FOUND')return {};
  throw error;
});

test('fresh wrapper fixture changes exactly two imports and preserves direct template contract',()=>{
  assert.equal(typeof contract.createWrapperTemplates,'function');
  const direct=fixtureTemplateFiles();
  const wrapper=contract.createWrapperTemplates(direct);
  assert.deepEqual([...wrapper.keys()],[...direct.keys()]);
  for(const name of direct.keys()) {
    if(name==='main.tsx'||name==='type-contract.tsx') assert.notEqual(wrapper.get(name),direct.get(name));
    else assert.equal(wrapper.get(name),direct.get(name));
  }
  assert.match(wrapper.get('main.tsx'),/import \{ SystemPanel \} from '\.\/generated\/SystemPanel';/);
  assert.match(wrapper.get('type-contract.tsx'),/import \{ SystemPanel, type SystemPanelProps \} from '\.\/generated\/SystemPanel';/);
  assert.match(wrapper.get('type-contract.tsx'),/Same<SystemPanelProps, WrapperComponentPropsWithoutRef<typeof SystemPanel>>/);
  assert.match(wrapper.get('main.tsx'),/VersionColorProvider/);
  assert.match(wrapper.get('main.tsx'),/@arise-ui\/sdk-preview\/styles.css/);
  assert.equal(direct.get('main.tsx').includes('./generated/SystemPanel'),false);
  const invalid=new Map(direct);
  invalid.set('main.tsx',direct.get('main.tsx').replace(', SystemPanel,',', Other,'));
  assert.throws(()=>contract.createWrapperTemplates(invalid),/exact one/);
  const duplicated=new Map(direct);
  duplicated.set('main.tsx',direct.get('main.tsx')+'\n, SystemPanel,');
  assert.throws(()=>contract.createWrapperTemplates(duplicated),/exact one/);
});

test('prepared target must be empty and generated wrapper must have exact bytes and identity',async t=>{
  const {mkdirSync,mkdtempSync,rmSync,writeFileSync,linkSync,symlinkSync,renameSync}=await import('node:fs');
  const {tmpdir}=await import('node:os');
  const path=await import('node:path');
  const root=mkdtempSync(path.join(tmpdir(),'arise-wrapper-consumer-test-'));
  t.after(()=>rmSync(root,{recursive:true,force:true}));
  const generated=path.join(root,'generated'), file=path.join(root,contract.wrapperPath);
  assert.throws(()=>contract.assertEmptyGeneratedDirectory(root));
  mkdirSync(generated);
  assert.doesNotThrow(()=>contract.assertEmptyGeneratedDirectory(root));
  writeFileSync(file,contract.wrapperContent);
  assert.throws(()=>contract.assertEmptyGeneratedDirectory(root),/must be empty/);
  const prior=contract.readGeneratedWrapper(root);
  assert.equal(prior.path,'generated/SystemPanel.tsx');
  assert.doesNotThrow(()=>contract.assertGeneratedWrapperUnchanged(root,prior));
  linkSync(file,path.join(root,'alias'));
  assert.throws(()=>contract.readGeneratedWrapper(root),/Unsafe generated wrapper/);
  rmSync(path.join(root,'alias'));
  renameSync(file,path.join(root,'original'));
  writeFileSync(file,contract.wrapperContent);
  assert.throws(()=>contract.assertGeneratedWrapperUnchanged(root,prior),/identity or content changed/);
  writeFileSync(file,'bad bytes');
  assert.throws(()=>contract.readGeneratedWrapper(root),/differs/);
  rmSync(file);
  writeFileSync(path.join(root,'actual'),contract.wrapperContent);
  symlinkSync(path.join(root,'actual'),file);
  assert.throws(()=>contract.readGeneratedWrapper(root),/Unsafe/);
});
