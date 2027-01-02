import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import * as meter from '../meter-browser-contract.mjs';

const initial={
  same:true,inside:true,outsideMeter:true,connected:true,count:1,
  status:['P','meter-resource-status','status','polite','true',null,'sr-only',false,true,''],
  meter:['DIV','meter','40','40%',-1,'true'],
  focus:'',events:[],
};
test('Resource Meter requires the same accessible quiet result outside the original passive native meter',()=>{
  assert.equal(typeof meter.assertMeterResourceStatusSnapshot,'function');
  assert.doesNotThrow(()=>meter.assertMeterResourceStatusSnapshot(initial,40,{initial:true}));
  const result=structuredClone(initial);result.status[9]='Mana reserve: 68%';
  result.meter=['DIV','meter','68','68%',-1,'true'];result.focus='meter-set-68';
  result.events=[['keydown','meter-set-68','Enter',true,null],['click','meter-set-68',null,true,0]];
  const expected={focus:'meter-set-68',action:{from:0,key:'Enter',button:'meter-set-68'}};
  assert.doesNotThrow(()=>meter.assertMeterResourceStatusSnapshot(result,68,expected));
  for(const mutate of [
    s=>s.same=false,s=>s.inside=false,s=>s.outsideMeter=false,s=>s.connected=false,s=>s.count=2,
    s=>s.status[2]='meter',s=>s.status[3]='off',s=>s.status[4]='false',s=>s.status[5]='0',
    s=>s.status[6]='hidden',s=>s.status[7]=true,s=>s.status[8]=false,s=>s.status[9]='Mana reserve: 40%',
    s=>s.meter[1]='slider',s=>s.meter[2]='40',s=>s.meter[4]=0,s=>s.meter[5]='false',
    s=>s.focus='meter-resource',s=>s.events[0][3]=false,s=>s.events[1][3]=false,s=>s.events[1][4]=1,
    s=>s.events[1][1]='meter-set-100',s=>s.events.push(s.events[1]),
  ]){const wrong=structuredClone(result);mutate(wrong);assert.throws(()=>meter.assertMeterResourceStatusSnapshot(wrong,68,expected),{code:'ERR_ASSERTION'});}
});
test('Resource Meter accessible result is the same AX live status with its actual updated text',()=>{
  assert.equal(typeof meter.assertMeterResourceStatusAX,'function');
  const ax={backend:42,axBackend:42,role:'status',ignored:false,live:'polite',atomic:true,childCount:1,linkedChildren:true,text:['Mana reserve: 68%']};
  assert.doesNotThrow(()=>meter.assertMeterResourceStatusAX(ax,42,68));
  for(const mutate of [
    s=>s.backend++,s=>s.axBackend++,s=>s.axBackend=null,s=>s.role='meter',s=>s.ignored=true,s=>s.live='off',s=>s.atomic=false,
    s=>s.childCount=2,s=>s.linkedChildren=false,
    s=>s.text=['Mana reserve: 40%'],s=>s.text=['Mana reserve: 68%','Mana reserve: 68%'],
  ]){const wrong=structuredClone(ax);mutate(wrong);assert.throws(()=>meter.assertMeterResourceStatusAX(wrong,42,68),{code:'ERR_ASSERTION'});}
});


test('Resource Meter gallery SSR regression is enrolled once in the existing native range SSR run',()=>{
  const file='packages/ui/tests/slider-ssr.test.tsx',source=readFileSync(file,'utf8');
  const previous="import '../../../src/ui/components/default/__tests__/meter.test.tsx';";
  const added="import './meter-resource-lab-ssr.test.tsx';";
  const assertEnrollment=text=>{
    assert.equal(text.split(added).length-1,1,'gallery result SSR regression must run once in ordinary native SSR');
    assert.ok(text.includes(previous+'\n'+added),'existing Meter SSR stays enrolled beside gallery result');
  };
  assertEnrollment(source);
  assert.throws(()=>assertEnrollment(source.replace(added,'')),{code:'ERR_ASSERTION'});
  assert.throws(()=>assertEnrollment(source.replace(added,added+'\n'+added)),{code:'ERR_ASSERTION'});
  assert.throws(()=>assertEnrollment(source.replace(added,'')+'\n'+added),{code:'ERR_ASSERTION'});
});
