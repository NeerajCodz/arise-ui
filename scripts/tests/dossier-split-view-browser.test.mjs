import assert from 'node:assert/strict';
import test from 'node:test';
import { assertDossierSplitReceipt, assertDossierSplitPaint } from '../dossier-split-view-browser.mjs';
import * as split from '../dossier-split-view-browser.mjs';

const expected={width:320,orientation:'horizontal',rtl:false,locked:false,layout:[50,50],focused:true,receipt:'50% / 50%',reason:'initial'};
const fixture={
  same:true,original:true,path:'/ui/scroll-area',viewport:[320,900,1],client:320,pageScroll:320,sectionFit:true,
  sectionBox:[8,120,312,600],rootBox:[16,200,304,400],
  root:['DIV','resizable','horizontal','ltr',false,'row'],
  panels:[
    {name:'records',tag:'DIV',slot:'resizable-panel',id:'records-id',orientation:'horizontal',size:50,box:[16,200,138,400]},
    {name:'detail',tag:'DIV',slot:'resizable-panel',id:'detail-id',orientation:'horizontal',size:50,box:[182,200,304,400]},
  ],
  handle:{tag:'DIV',slot:'resizable-handle',id:'separator-id',role:'separator',label:'Resize dossier records',
    described:true,orientation:'vertical',controls:'records-id',value:50,min:30,max:70,tab:'0',disabled:false,
    box:[138,200,182,400],hit:true,touchAction:'none',focus:true,focusVisible:true,outline:['solid','2px','2px']},
  controls:[['stack','BUTTON','button',false],['mirror','BUTTON','button',false],['lock','BUTTON','button',false]],
  receipt:['OUTPUT','polite','50% / 50%','initial'],dragging:false,events:[],forced:false,reduced:false,
};
test('the split receipt rejects fake roles, stale hosts, false geometry and synthetic keyboard events',()=>{
  assert.doesNotThrow(()=>assertDossierSplitReceipt(fixture,expected));
  for(const mutate of [
    s=>s.same=false,s=>s.original=false,s=>s.path='/ui/resizable',
    s=>s.pageScroll=321+5,s=>s.sectionFit=false,s=>s.root[1]='fake',
    s=>s.panels[0].size=60,s=>s.panels[1].size=40,s=>s.panels[0].box[2]-=12,
    s=>s.panels[0].id=s.panels[1].id,s=>s.panels[0].orientation='vertical',
    s=>s.handle.role='slider',s=>s.handle.tag='BUTTON',s=>s.handle.controls='detail-id',
    s=>s.handle.value=55,s=>s.handle.min=0,s=>s.handle.max=100,s=>s.handle.tab='-1',
    s=>s.handle.hit=false,s=>s.handle.touchAction='auto',s=>s.handle.focusVisible=false,
    s=>s.handle.box[2]--,s=>s.handle.outline[2]='0px',s=>s.controls[1][3]=true,s=>s.receipt[2]='70% / 30%',
  ]) {const wrong=structuredClone(fixture);mutate(wrong);assert.throws(()=>assertDossierSplitReceipt(wrong,expected),{code:'ERR_ASSERTION'});}
  const after=structuredClone(fixture);
  after.events=[['keydown','handle','ArrowRight',false,true],['keyup','handle','ArrowRight',false,true]];
  const action={from:0,key:'ArrowRight',owner:'handle'};
  assert.doesNotThrow(()=>assertDossierSplitReceipt(after,{...expected,action}));
  for(const mutate of [
    s=>s.events[0][4]=false,s=>s.events[0][1]='stack',s=>s.events[1][2]='ArrowLeft',s=>s.events.push(s.events[1]),
  ]){const wrong=structuredClone(after);mutate(wrong);assert.throws(()=>assertDossierSplitReceipt(wrong,{...expected,action}),{code:'ERR_ASSERTION'});}
});

test('the locked separator leaves sequential focus and RTL geometry really reverses',()=>{
  const locked=structuredClone(fixture);
  locked.root[4]=locked.handle.disabled=locked.controls[2][3]=true;
  locked.handle.tab=null;locked.handle.focus=locked.handle.focusVisible=false;
  assert.doesNotThrow(()=>assertDossierSplitReceipt(locked,{...expected,locked:true,focused:false}));
  locked.handle.tab='0';
  assert.throws(()=>assertDossierSplitReceipt(locked,{...expected,locked:true,focused:false}),{code:'ERR_ASSERTION'});
  const rtl=structuredClone(fixture);rtl.root[3]='rtl';rtl.controls[1][3]=true;
  [rtl.panels[0].box,rtl.panels[1].box]=[rtl.panels[1].box,rtl.panels[0].box];
  assert.doesNotThrow(()=>assertDossierSplitReceipt(rtl,{...expected,rtl:true}));
  [rtl.panels[0].box,rtl.panels[1].box]=[rtl.panels[1].box,rtl.panels[0].box];
  assert.throws(()=>assertDossierSplitReceipt(rtl,{...expected,rtl:true}),{code:'ERR_ASSERTION'});
  const vertical=structuredClone(fixture);
  vertical.root[2]='vertical';vertical.root[5]='column';vertical.controls[0][3]=true;
  vertical.panels[0].orientation=vertical.panels[1].orientation='vertical';
  vertical.panels[0].box=[16,200,304,278];vertical.handle.box=[16,278,304,322];vertical.panels[1].box=[16,322,304,400];
  vertical.handle.orientation='horizontal';
  assert.doesNotThrow(()=>assertDossierSplitReceipt(vertical,{...expected,orientation:'vertical'}));
  vertical.handle.orientation='vertical';
  assert.throws(()=>assertDossierSplitReceipt(vertical,{...expected,orientation:'vertical'}),{code:'ERR_ASSERTION'});
});

test('Dossier split paint must contain exact native focus and independent grip against quiet measured backing',()=>{
  const canvas=[255,255,255,255],mark=[0,0,0,255],highlight=[5,0,72,204],focused=[55,51,109,255];
  const state={same:true,forced:true,reduced:false,viewport:[320,900,1],orientation:'horizontal',
    focus:true,focusVisible:true,outline:['solid','2px','2px'],handleBox:[138,200,182,400],gripBox:[158,284,162,316],
    gripPointer:'none',gripVisible:true,focusInk:highlight,gripInk:mark,focusBacking:canvas,gripBacking:canvas,
    system:[highlight,mark,canvas],roles:[true,true,true,true],nativeAdjust:['auto','none']};
  const good={before:state,after:structuredClone(state),points:{
    focus:[[160,194],[160,195],[160,196],[160,197],[160,198],[160,199]],
    grip:[[157,300],[158,300],[159,300],[160,300],[161,300],[162,300]],
  },focusPixels:[canvas,canvas,focused,focused,canvas,canvas],gripPixels:[canvas,mark,mark,mark,mark,canvas]};
  const result=assertDossierSplitPaint(good);assert.ok(result.focus>=3&&result.grip>=3);
  for(const mutate of [
    r=>r.after.focus=false,r=>{r.before.roles[0]=false;r.after=structuredClone(r.before);},
    r=>{r.before.gripBox[2]++;r.after=structuredClone(r.before);},
    r=>{r.before.gripPointer='auto';r.after=structuredClone(r.before);},
    r=>r.points.focus[3][1]++,r=>r.focusPixels[2]=canvas,r=>r.focusPixels[0]=focused,
    r=>r.gripPixels[1]=canvas,r=>r.gripPixels[5]=mark,
  ]){const wrong=structuredClone(good);mutate(wrong);assert.throws(()=>assertDossierSplitPaint(wrong),{code:'ERR_ASSERTION'});}
  const weak=structuredClone(good);weak.before.gripInk=weak.before.system[1]=[210,210,210,255];
  weak.after=structuredClone(weak.before);weak.gripPixels=[canvas,...Array(4).fill(weak.before.gripInk),canvas];
  assert.throws(()=>assertDossierSplitPaint(weak),/3:1/);
});


test('original Scroll Area route is all 21 actual native viewport item sequences, not a Pagination nav',()=>{
  const families=['angular-corner','border','circuit-board','compact','data-panel','default','energy-shield','ghost','glass-morphism','holo-frame',
    'honey-comb','large','matrix-grid','neon','padding','quantum-gate','pill','raised','tactical-hud','tech-panel','terminal-window'];
  function fixture(){
    return families.map(family=>{
      const items=Array.from({length:20},(_,i)=>({tagName:'DIV',textContent:'Item '+(i+1)}));
      const viewport={tagName:'DIV',clientHeight:166,scrollHeight:580,overflowY:'scroll',items,
        querySelectorAll(selector){assert.equal(selector,'div.text-sm');return this.items;}};
      const tile={dataset:{showcaseFamily:family},viewports:[viewport],
        querySelectorAll(selector){assert.equal(selector,'[data-showcase-preview] [data-radix-scroll-area-viewport]');return this.viewports;}};
      return tile;
    });
  }
  const styleOf=node=>({overflowY:node.overflowY});
  assert.equal(typeof split.hasOriginalScrollAreaGallery,'function');
  assert.equal(split.hasOriginalScrollAreaGallery(fixture(),families,styleOf),true);
  for(const mutate of [
    tiles=>tiles.pop(),tiles=>tiles[0].dataset.showcaseFamily='default',
    tiles=>tiles[0].viewports=[],tiles=>tiles[0].viewports.push(tiles[0].viewports[0]),
    tiles=>tiles[0].viewports[0].tagName='SPAN',tiles=>tiles[0].viewports[0].items.pop(),
    tiles=>tiles[0].viewports[0].items[2].textContent='Item 4',tiles=>tiles[0].viewports[0].items[0].tagName='SPAN',
    tiles=>tiles[0].viewports[0].scrollHeight=166,tiles=>tiles[0].viewports[0].overflowY='hidden',
  ]){const tiles=fixture();mutate(tiles);assert.equal(split.hasOriginalScrollAreaGallery(tiles,families,styleOf),false);}
});
