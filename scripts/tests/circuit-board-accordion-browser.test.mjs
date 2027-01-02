import assert from 'node:assert/strict';
import test from 'node:test';
import { assertCircuitStrip } from '../circuit-board-accordion-browser.mjs';

const white=[255,255,255,255], black=[0,0,0,255], highlight=[5,0,72,204], actual=[55,51,109,255];
const nativeForced={
  sameHost:true,focused:true,active:true,dpr:1,forced:true,
  shape:['none','0px','solid','1px','0px','0px','0px'],focus:['solid','2px','-3px','rgba(5, 0, 72, 0.8)'],
  focusInk:highlight,edge:black,roles:['rgba(5, 0, 72, 0.8)','rgb(0, 0, 0)'],systemInk:[highlight,black],
};
const proof=(kind='focus')=>({kind,before:structuredClone(nativeForced),after:structuredClone(nativeForced),peer:[...white],
  pixels:kind==='focus'?[white,white,actual,actual,white].map(x=>[...x]):[white,white,black,white,white].map(x=>[...x]),label:'original native strip'});

test('PCB native seam is one exact physical role cell and native forced inset focus is two',()=>{
  assert.ok(assertCircuitStrip(proof())>11);
  assert.equal(assertCircuitStrip(proof('seam')),21);
  const ordinary=proof('seam'),peer=[28,28,34,255],edge=[6,169,92,255];
  ordinary.before.forced=ordinary.after.forced=false;
  ordinary.before.edge=ordinary.after.edge=edge;
  ordinary.peer=peer;ordinary.pixels=[peer,peer,edge,peer,peer];
  assert.ok(assertCircuitStrip(ordinary)>5);
});

test('PCB physical oracle rejects shifted, missing, extra, wrong and low-contrast paint and stale native receipts',()=>{
  const mutants=[
    p=>{p.pixels[2]=white},
    p=>{p.pixels[2]=white;p.pixels[1]=actual},
    p=>{p.pixels[4]=actual},
    p=>{p.pixels[3]=[52,48,105,255]},
    p=>{p.pixels[0]=[254,254,254,255]},
    p=>{p.after.sameHost=false},
    p=>{p.before.active=p.after.active=false},
    p=>{p.before.focus[2]=p.after.focus[2]='-1px'},
    p=>{p.before.focusInk=p.after.focusInk=black},
    p=>{p.before.systemInk[0]=p.after.systemInk[0]=[255,255,255,10];p.before.focusInk=p.after.focusInk=[255,255,255,10];},
    p=>{p.before.edge=p.after.edge=[20,20,20,255]},
    p=>{p.peer=[255,255,255,200]},
    p=>{p.pixels[2]=[55,51,109,200]},
  ];
  for(const mutate of mutants){const p=proof();mutate(p);assert.throws(()=>assertCircuitStrip(p),{code:'ERR_ASSERTION'});}
  const low=proof('seam');low.before.forced=low.after.forced=false;low.before.edge=low.after.edge=[80,80,80,255];
  low.peer=[65,65,65,255];low.pixels=[low.peer,low.peer,[80,80,80,255],low.peer,low.peer];
  assert.throws(()=>assertCircuitStrip(low),{code:'ERR_ASSERTION'});
});
