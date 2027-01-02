import assert from 'node:assert/strict';
import test from 'node:test';
import { verifyTechTogglePaint, nativeEntryPredecessor } from '../tech-panel-toggle-browser.mjs';

const black=[0,0,0,255],white=[255,255,255,255],cyan=[6,182,212,255],edge=[148,163,184,255],quiet=[25,49,59,255];
const highlight=[5,0,72,204],highlightPaint=[55,51,109,255];
const fixture=(forced=false,grouped=false)=>{
  const label=grouped?'Underline':'Bold',width=forced?320:1440,back=forced?white:quiet;
  const border=forced?black:edge,fill=forced?highlightPaint:cyan,ink=forced?white:black,focus=forced?highlightPaint:edge;
  const settings={width,label,grouped,forced,reduced:forced};
  const s={same:true,events:[['keydown',' ',true,label],['click',null,true,label]],focus:true,hit:true,dpr:1,
    viewport:[width,900],page:width,native:['BUTTON','button','BUTTON',false,'true','on'],accessible:[label,'svg','true'],
    media:[forced,forced],pending:false,opacity:'1',group:grouped?['group','true','false','true']:null,
    bounds:[100,200,142,240],icon:[113,212,129,228],radius:Array(4).fill('0px'),edge:Array.from({length:4},()=>['1px','solid',border]),
    outline:['solid','2px','2px',forced?highlight:edge],transition:forced?'none':'color',fill:forced?highlight:cyan,ink,iconInk:ink,
    palette:[cyan,black,edge],system:{Canvas:white,ButtonFace:white,ButtonText:black,Highlight:highlight,HighlightText:white},adjust:forced?'none':'auto'};
  const p={edge:Array.from({length:4},()=>({samples:[back,border,fill],quiet:back})),
    focus:[back,focus,focus,back,back],quiet:back,fill,glyph:[...Array(8).fill(ink),...Array(60).fill(fill)]};
  return structuredClone({s,p,after:s,settings});
};
const verify=({s,p,after,settings})=>verifyTechTogglePaint(s,p,after,settings);

test('Tech Toggle physical oracle accepts native opaque and native forced Highlight against independent Canvas',()=>{
  for(const forced of [false,true])for(const group of [false,true]){
    const result=verify(fixture(forced,group));
    assert.ok(result.edge>=3&&result.focus>=3&&result.glyph>=4.5&&result.legible===8);
  }
});

test('Tech Toggle physical oracle rejects wrong native identity, keyboard, geometry, roles and compromised paint',()=>{
  const mutants=[
    f=>{f.s.same=false;f.after.same=false;},
    f=>{f.s.native[4]='false';f.after.native[4]='false';},
    f=>{f.s.group=['group','false','false','true'];f.after.group=f.s.group;},
    f=>{f.s.events[0][2]=false;f.after.events=f.s.events;},
    f=>{f.after.focus=false;},
    f=>{f.s.bounds[3]=241;f.after.bounds=f.s.bounds;},
    f=>{f.s.edge[0][0]='0px';f.after.edge=f.s.edge;},
    f=>{f.p.edge[1].samples[1]=white;},
    f=>{f.p.edge[1].samples[0]=black;},
    f=>{f.p.edge[1].quiet=black;},
    f=>{f.p.focus[2]=white;},
    f=>{f.p.focus[4]=highlightPaint;},
    f=>{f.p.focus[4]=[50,50,50,255];},
    f=>{f.p.quiet=[240,240,240,255];},
    f=>{f.p.fill=[127,127,127,255];},
    f=>{f.p.glyph=Array(70).fill(highlightPaint);},
    f=>{f.p.glyph[0]=[255,255,255,204];},
    f=>{f.s.ink=black;f.s.iconInk=black;f.after.ink=black;f.after.iconInk=black;},
    f=>{f.s.outline[3]=black;f.after.outline=f.s.outline;},
    f=>{f.s.transition='color';f.after.transition='color';},
  ];
  for(const [index,mutate] of mutants.entries()){
    const f=fixture(true,true);mutate(f);assert.throws(()=>verify(f),'adverse actual receipt '+index);
  }
});

test('Tech Toggle native roving entry uses the root both before and after a member gets tabindex zero',()=>{
  const before={},root={},first={},last={},after={};
  const initial=[before,root,after],roved=[before,root,last,after];
  // Locked Radix root has tabIndex=0 after its focusable items mount, while
  // initially all items are -1; after arrows one item is also 0. Directly
  // using a child as the tab entry would either miss or focus the root itself.
  assert.equal(initial[initial.indexOf(first)-1],undefined);
  assert.equal(roved[roved.indexOf(last)-1],root);
  assert.equal(nativeEntryPredecessor(initial,first,root),before);
  assert.equal(nativeEntryPredecessor(roved,last,root),before);
  assert.equal(nativeEntryPredecessor([before,first],first),before);
  assert.throws(()=>nativeEntryPredecessor([root,last],last,root));
  assert.throws(()=>nativeEntryPredecessor([before,root],root,root));
});
