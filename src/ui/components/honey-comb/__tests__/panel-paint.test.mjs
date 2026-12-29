import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { honeyCardType, honeyCardPaint, honeyCardHasGrid, honeyBadgeVariant, honeyAlertVariant, honeyPanelGrid } from '../_panel-paint.ts';

test('existing public Honey Card types resolve to actual paint, no unsupported type is invented',()=>{
  const types=['default','solid','outline','ghost','flat','inverse','contrast','soft','elevated'];
  for(const type of types) {
    assert.equal(honeyCardType(type),type);
    assert.match(honeyCardPaint(type),/\[--cyber-border-width:/);
    assert.match(honeyCardPaint(type),/\bbg-/);
  }
  assert.equal(new Set(types.filter(t=>t!=='flat').map(honeyCardPaint)).size,8);
  for(const value of ['unstyled','bogus',undefined,null])assert.equal(honeyCardType(value),'default');
  assert.match(honeyCardPaint('outline'),/bg-transparent/);
  assert.match(honeyCardPaint('solid'),/--cyber-border-width:2px/);
  for(const type of ['outline','ghost','flat','inverse'])assert.equal(honeyCardHasGrid(type),false);
  for(const type of ['default','solid','soft','contrast','elevated'])assert.equal(honeyCardHasGrid(type),true);
});
test('Honey Badge existing four variants and Alert semantic aliases resolve safely',()=>{
  for(const v of ['default','secondary','destructive','outline'])assert.equal(honeyBadgeVariant(v),v);
  for(const v of ['primary','warning','success','danger-soft',undefined,null])assert.equal(honeyBadgeVariant(v),'default');
  for(const [v,w] of [['default','default'],['info','info'],['success','success'],['success-soft','success'],['warning','warning'],['warning-soft','warning'],['destructive','destructive'],['danger-soft','destructive'],['inverse','default'],[undefined,'default']])assert.equal(honeyAlertVariant(v),w);
});
test('Honey panel grid preserves exact geometry while attenuating alpha',()=>{
  const src=readFileSync(new URL('../_effects.ts',import.meta.url),'utf8');
  const pattern=src.match(/'radial-gradient\(circle at 50% 50%[^\n]+'/)[0].slice(1,-1);
  const toned=honeyPanelGrid(pattern);
  assert.equal(toned,pattern.replace('rgba(255,209,102,0.22)','rgba(255,209,102,0.07)').replaceAll('rgba(255,209,102,0.14)','rgba(255,209,102,0.045)'));
  assert.equal(toned.replace('rgba(255,209,102,0.07)','rgba(255,209,102,0.22)').replaceAll('rgba(255,209,102,0.045)','rgba(255,209,102,0.14)'),pattern);
});
