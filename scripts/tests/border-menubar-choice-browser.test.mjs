import assert from 'node:assert/strict';
import test from 'node:test';
import { assertBorderChoicePaint } from '../border-menubar-choice-browser.mjs';

const white=[255,255,255,255],black=[0,0,0,255],highlight=[5,0,72,204],actual=[55,51,109,255];
const makeRow=(id,state,kind,active=false)=>({id,state,role:id.startsWith('radio')?'menuitemradio':'menuitemcheckbox',active,ink:black,
  indicator:kind==='none'?null:{state},glyphs:kind==='none'?[]:[{kind,shown:true,ink:black}],
  outline:['solid','2px','-2px','rgba(5, 0, 72, 0.8)'],focusInk:highlight});
const rows=[
  makeRow('unchecked','unchecked','none',true),makeRow('checked','checked','check'),
  makeRow('mixed','indeterminate','mixed'),makeRow('locked','checked','check'),
  makeRow('radio-a','checked','radio'),makeRow('radio-b','unchecked','none'),
];
const before={same:true,hasFocus:true,dpr:1,active:'unchecked',forced:true,highlight:'rgba(5, 0, 72, 0.8)',highlightInk:highlight,ordinaryFocus:black,rows};
const mark=(id,kind,positions,predicate)=>({id,kind,peer:[...white],positions,pixels:positions.map((p,i)=>predicate(p,i)?[...black]:[...white])});
const matrix=(w,h)=>Array.from({length:w*h},(_,i)=>[i%w,Math.floor(i/w)]);
const proof=()=>({before:structuredClone(before),after:structuredClone(before),focusPeer:[...white],focusStrip:[white,actual,actual,white,white].map(x=>[...x]),marks:[
  mark('unchecked','none',matrix(3,3),()=>false),
  mark('checked','check',matrix(8,8),([x,y])=>x===y),
  mark('mixed','mixed',matrix(10,5),([x,y])=>y===2&&x>1&&x<9),
  mark('radio-a','radio',matrix(8,8),([x,y])=>x>=2&&x<=5&&y>=2&&y<=5),
  mark('radio-b','none',matrix(3,3),()=>false),
]});
test('Border actual two inset forced focus pixels and real check, mixed, dot and quiet unchecked loci',()=>{
  const actual=assertBorderChoicePaint(proof());
  assert.ok(actual.focus>11);assert.deepEqual(actual.counts,{unchecked:0,checked:8,mixed:7,'radio-a':16,'radio-b':0});
  const ordinary=proof(),blue=[0,217,255,255],dark=[10,14,20,255];
  for(const s of [ordinary.before,ordinary.after]){s.forced=false;s.ordinaryFocus=dark;s.rows[0].focusInk=dark;s.rows[0].ink=dark;}
  ordinary.focusPeer=blue;ordinary.focusStrip=[black,dark,dark,blue,blue];
  ordinary.marks[0].peer=blue;ordinary.marks[0].pixels=ordinary.marks[0].pixels.map(()=>blue);
  assert.ok(assertBorderChoicePaint(ordinary).focus>10);
});
test('Border physical receipt rejects leaked unchecked marks, wrong mixed/radio shape, missing checks, low contrast, wrong state/role and stale host/focus',()=>{
  const mutants=[
    p=>{p.after.same=false},
    p=>{p.before.rows[0].active=p.after.rows[0].active=false},
    p=>{p.before.rows[0].focusInk=p.after.rows[0].focusInk=black},
    p=>{p.before.rows[0].outline[2]=p.after.rows[0].outline[2]='-1px'},
    p=>{p.focusStrip[1]=white},
    p=>{p.focusStrip[3]=actual},
    p=>{p.focusStrip[4]=[254,254,254,255]},
    p=>{p.before.rows[0].indicator=p.after.rows[0].indicator={state:'checked'}},
    p=>{p.marks[0].pixels[4]=black},
    p=>{p.marks[4].pixels[2]=black},
    p=>{p.marks[1].pixels=p.marks[1].pixels.map(()=>white)},
    p=>{p.marks[2].pixels=p.marks[2].positions.map(([x,y])=>x===y?black:white)},
    p=>{p.marks[3].pixels=p.marks[3].positions.map(([x,y])=>y===3?black:white)},
    p=>{p.before.rows[2].glyphs[0].kind=p.after.rows[2].glyphs[0].kind='check'},
    p=>{p.before.rows[3].state=p.after.rows[3].state='unchecked';p.before.rows[1].glyphs[0].ink=p.after.rows[1].glyphs[0].ink=highlight},
    p=>{p.marks[1].peer=[0,0,0,255]},
  ];
  for(const mutate of mutants){const p=proof();mutate(p);assert.throws(()=>assertBorderChoicePaint(p),{code:'ERR_ASSERTION'});}
});
