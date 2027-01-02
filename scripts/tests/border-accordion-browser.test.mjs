import assert from 'node:assert/strict';
import test from 'node:test';
import * as paint from '../border-accordion-browser.mjs';

const white=[255,255,255,255],black=[0,0,0,255],highlight=[5,0,72,204],focus=[55,51,109,255];
const nativeInk=[148,163,184,255],nativeText=[228,228,231,255],nativeContent=[136,149,184,255],dark=[28,28,34,255];
const fixture=(forced=false,open=true)=>{
  const peer=forced?white:dark,seamRole=forced?black:nativeInk,focusRole=forced?highlight:nativeInk,paintedFocus=forced?focus:nativeInk;
  const textRole=forced?black:nativeText,contentRole=forced?black:nativeContent;
  const before={same:true,focused:true,active:true,width:forced?320:1440,dpr:1,forced,reduced:forced,effects:forced,
    open,seamBorder:['solid','1px'],seamRole,focusOutline:['solid','2px','-4px'],focusRole,ring:nativeInk,
    system:[black,highlight,white],textRole,contentRole,box:[36,120,280,170],button:[36,80,280,120],textBox:[36,96,108,116],contentBox:open?[36,128,180,144]:null};
  const rows=role=>Array.from({length:4},()=>({peers:[peer,peer],pixels:[peer,role,role,peer,role,peer,peer,peer]}));
  return {before:structuredClone(before),after:structuredClone(before),
    seams:Array.from({length:3},()=>({inside:[...peer],outside:[...peer],pixels:[peer,seamRole,peer,peer].map(x=>[...x])})),
    focus:{peer:[...peer],pixels:[peer,paintedFocus,paintedFocus,peer,peer].map(x=>[...x])},
    glyphs:{trigger:rows(textRole),content:open?rows(contentRole):null}};
};
const prove=c=>{assert.equal(typeof paint.assertBorderAccordionPaint,'function','native Border physical oracle required');return paint.assertBorderAccordionPaint(c);};
test('Border native original separated 1px seam and 2px focus, measured glyphs and forced source-over prove actual qualified paint',()=>{
  for(const input of [fixture(false,false),fixture(false,true),fixture(true,true)]){
    const v=prove(input);assert.ok(v.seam>=3&&v.focus>=3&&v.trigger.count>=5&&v.trigger.minimum>=4.5);
    if(input.before.open)assert.ok(v.content.count>=5&&v.content.minimum>=4.5);
    if(input.before.forced){assert.equal(v.seam,21);assert.ok(v.focus>11);}
  }
});
test('Border native original witness rejects wrong roles, stale/disjoint native geometry, weak or leaked physical paint and absent visible glyphs',()=>{
  for(const [mutate,message] of [
    [c=>{c.after.box[0]++;},/same native/],
    [c=>{c.before.same=c.after.same=false;},/native focused/],
    [c=>{c.before.active=c.after.active=false;},/native focused/],
    [c=>{c.before.dpr=c.after.dpr=2;},/native focused/],
    [c=>{c.before.seamBorder[1]=c.after.seamBorder[1]='2px';},/seam\/focus geometry/],
    [c=>{c.before.focusOutline[2]=c.after.focusOutline[2]='0px';},/seam\/focus geometry/],
    [c=>{c.before.seamRole=c.after.seamRole=nativeText;},/authored\/system/],
    [c=>{c.seams.pop();},/three native seam/],
    [c=>{c.seams[0].pixels[1]=dark;},/physical seam/],
    [c=>{c.seams[0].pixels[2]=nativeInk;},/physical seam/],
    [c=>{c.focus.pixels[2]=dark;},/physical focus/],
    [c=>{c.focus.pixels[2]=dark;c.focus.pixels[3]=nativeInk;},/physical focus/],
    [c=>{c.seams[0].inside=[148,163,184,200];},/opaque native backing/],
    [c=>{c.glyphs.trigger[0].peers[1]=[80,80,80,255];},/local native glyph backing/],
    [c=>{c.glyphs.trigger=c.glyphs.trigger.map(row=>({...row,pixels:row.pixels.map(()=>dark)}));},/physical native glyph/],
    [c=>{c.glyphs.trigger=c.glyphs.trigger.map(row=>({...row,pixels:row.pixels.map(()=>[220,100,200,255])}));},/physical native glyph/],
    [c=>{c.glyphs.content=null;},/visible linked content/],
  ]){
    const c=fixture();mutate(c);assert.throws(()=>prove(c),message);
  }
  const forced=fixture(true,true);forced.focus.pixels[1]=black;forced.focus.pixels[2]=black;
  assert.throws(()=>prove(forced),/physical focus/);
  const gap=fixture(true,true);gap.focus.pixels[0]=[254,254,254,255];
  assert.throws(()=>prove(gap),/quiet forced backing/);
  const weak=fixture();weak.before.ring=weak.after.ring=weak.before.focusRole=weak.after.focusRole=weak.before.seamRole=weak.after.seamRole=[60,60,60,255];
  for(const s of weak.seams)s.pixels[1]=[60,60,60,255];
  assert.throws(()=>prove(weak),/native contrast/);
});

test('Border native seam/focus raster positions derive only from original integral or fractional geometry and reject shifted matching-role cells',()=>{
  const moveSeam=(c,index)=>{
    for(const s of c.seams){s.pixels=Array.from({length:4},()=>[...s.inside]);s.pixels[index]=[...c.before.seamRole];}
  };
  const moveFocus=(c,index)=>{
    const ink=c.before.forced?focus:nativeInk;
    c.focus.pixels=Array.from({length:5},()=>[...c.focus.peer]);c.focus.pixels[index]=[...ink];c.focus.pixels[index+1]=[...ink];
  };
  const fractional=c=>{
    for(const s of [c.before,c.after]){s.box[3]+=.59375;s.button[1]+=.59375;}
    return c;
  };
  for(const forced of [false,true]){
    const integral=fixture(forced,true);assert.ok(prove(integral).seam>=3&&prove(integral).focus>=3);
    const floor=fractional(fixture(forced,true));assert.ok(prove(floor).seam>=3&&prove(floor).focus>=3);
    const ceil=fractional(fixture(forced,true));moveSeam(ceil,2);moveFocus(ceil,2);
    assert.ok(prove(ceil).seam>=3&&prove(ceil).focus>=3);
    for(const index of [0,2,3]){
      const bad=fixture(forced,true);moveSeam(bad,index);assert.throws(()=>prove(bad),/legal native raster seam/);
    }
    for(const index of [0,2,3]){
      const bad=fixture(forced,true);moveFocus(bad,index);assert.throws(()=>prove(bad),/legal native raster focus/);
    }
    for(const index of [0,3]){
      const bad=fractional(fixture(forced,true));moveSeam(bad,index);assert.throws(()=>prove(bad),/legal native raster seam/);
      const badFocus=fractional(fixture(forced,true));moveFocus(badFocus,index);assert.throws(()=>prove(badFocus),/legal native raster focus/);
    }
  }
});
