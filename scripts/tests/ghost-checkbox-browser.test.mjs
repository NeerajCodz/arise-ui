import assert from 'node:assert/strict';
import test from 'node:test';
import { ghostCheckboxProbes, verifyGhostCheckboxPaint, verifyGhostCheckboxState } from '../ghost-checkbox-browser.mjs';

const rgb=(r,g,b,a=255)=>[r,g,b,a],quad=n=>Array(4).fill(n);
const white=rgb(250,250,250),dark=rgb(28,28,34),ring=rgb(148,163,184),edge=rgb(71,85,105);
const compose=(fg,bg)=>[...bg.slice(0,3).map((v,i)=>Math.round(v+(fg[i]-v)*fg[3]/255)),255];
const copy=o=>structuredClone(o);

function state(kind='unchecked',{width=1440,variant='default',forced=false,reduced=false,powered=false,typed=false}={}){
  const checked=kind==='checked',mixed=kind==='indeterminate',selected=checked||mixed;
  const nativeEdge=forced?rgb(0,0,0):ring,nativeInk=forced?rgb(0,0,0):white,focus=forced?rgb(5,0,72,204):ring;
  const background=forced?rgb(255,255,255):checked?rgb(255,255,255,13):rgb(0,0,0,0);
  const mark=(name,visible,path)=>({kind:name,visible,hidden:'true',path,display:visible?'block':'none',stroke:nativeInk,strokeWidth:2,strokeOpacity:'1',opacity:'1',cap:'round',join:'round',matrix:[.6,0,0,.6,101,101],box:[101,101,115.4,115.4]});
  return {same:true,tag:'BUTTON',type:'button',nativeTypeAttribute:'button',typed,aliases:typed?['button','button']:['default','default'],privateMarker:false,role:'checkbox',ref:'BUTTON',linked:true,form:true,
    proxy:[true,'checkbox','ghost-selection','ready',checked,mixed,false,true],data:checked?[['ghost-selection','ready']]:[],locked:[true,true,true],
    warning:'true',disabled:false,state:kind,checked:mixed?'mixed':String(checked),nativeFocus:true,hit:true,pending:false,hovered:false,box:[100,100,116,116],dpr:1,width,height:800,page:width,
    variant,forced,reduced,powered,transition:forced||reduced?'none':'all',duration:powered?'0.15s':'0s',
    border:quad(1),borderStyle:quad('solid'),radii:quad(4),outline:['solid',2,2],edge:nativeEdge,edgeRoles:quad(nativeEdge),focusInk:focus,ink:nativeInk,background,
    roles:{edge,reveal:rgb(255,255,255,13),ink:white,ring},system:{ButtonFace:rgb(255,255,255),ButtonText:rgb(0,0,0),Highlight:rgb(5,0,72,204),Canvas:rgb(255,255,255)},
    indicator:selected?kind:null,named:selected,marks:selected?[mark('check',checked,'M20 6 9 17l-5-5'),mark('minus',mixed,'M5 12h14')]:[],events:[]};
}

function syntheticOriginal(s){
  const probes=ghostCheckboxProbes(s),back=s.forced?s.system.Canvas:dark,face=compose(s.background,back),outline=compose(s.focusInk,back);
  // Independently rasterize the known fixture's fixture-only SVG path at
  // sixteen subpixel centers; these arrays exercise the validator, not a
  // claim of actual screenshot or browser acceptance.
  const points=s.state==='checked'?[[113,104.6],[106.4,111.2],[103.4,108.2]]:s.state==='indeterminate'?[[104,108.2],[112.4,108.2]]:[];
  const distance=(x,y,[a,b],[c,d])=>{
    const dx=c-a,dy=d-b,along=Math.max(0,Math.min(1,((x-a)*dx+(y-b)*dy)/(dx*dx+dy*dy)));
    return Math.hypot(x-a-along*dx,y-b-along*dy);
  };
  const interior=probes.interior.map(([x,y])=>{
    let coverage=0;
    for(let i=0;i<4;i++)for(let j=0;j<4;j++){
      const sx=x+(i+.5)/4,sy=y+(j+.5)/4;
      if(points.slice(1).some((p,k)=>distance(sx,sy,points[k],p)<=.6))coverage++;
    }
    return compose([...s.ink.slice(0,3),Math.round(coverage/16*255)],face);
  });
  return {interior,edges:probes.edges.map(g=>[...g.slice(0,-1).map(()=>s.edge),back]),focus:[outline,outline],gap:[back,back],quiet:[back,back,back]};
}
const baseline=opts=>{const s=state('unchecked',opts),pixels=syntheticOriginal(s);return{state:s,pixels};};

test('Ghost native geometry/state validator distinguishes check and mixed, preserves forced roles and powered preferences',()=>{
  for(const opts of [{},{width:320,reduced:true},{width:320,forced:true,reduced:true},{powered:true},{powered:true,reduced:true},{powered:true,forced:true,reduced:true},{typed:true},{width:320,typed:true,forced:true,reduced:true}]){
    for(const kind of ['unchecked','checked','indeterminate'])verifyGhostCheckboxState(state(kind,opts),{state:kind,width:opts.width??1440,variant:'default',...opts});
  }
  for(const mutate of [s=>s.same=false,s=>s.tag='DIV',s=>s.proxy[5]=false,s=>s.data=[['ghost-selection','ready']],s=>s.marks[0].visible=true,s=>s.marks[1].path='M20 6 9 17l-5-5',s=>s.radii[0]=0,s=>s.border[0]=0,s=>s.nativeFocus=false,s=>s.outline[2]=0,s=>s.hovered=true,s=>s.background=rgb(255,255,255,13),s=>s.edge=rgb(71,85,105),s=>s.nativeTypeAttribute='submit',s=>s.typed=true,s=>s.aliases=['button','button'],s=>s.privateMarker=true]){
    const s=state('indeterminate');mutate(s);assert.throws(()=>verifyGhostCheckboxState(s,{state:'indeterminate',width:1440,variant:'default'}));
  }
  const f=state('checked',{forced:true,reduced:true});f.focusInk=ring;assert.throws(()=>verifyGhostCheckboxState(f,{state:'checked',width:1440,variant:'default',forced:true,reduced:true}));
});

test('Ghost original-coordinate verifier requires qualified original rim, measured reveal and exact native glyph paths in ordinary/forced fixtures',()=>{
  for(const opts of [{},{width:320,reduced:true},{width:320,forced:true,reduced:true},{width:320,forced:true,reduced:true,typed:true}]){
    const b=baseline(opts);
    assert.ok(verifyGhostCheckboxPaint(b.state,b.pixels).insideContrast>=3);
    for(const kind of ['checked','indeterminate']){
      const s=state(kind,opts),result=verifyGhostCheckboxPaint(s,syntheticOriginal(s),b);
      assert.ok(result.edgeContrast>=3&&result.focusContrast>=3&&result.insideContrast>=3&&result.markContrast>=3&&result.markPixels>=3);
    }
  }
});

test('Ghost original-coordinate verifier rejects absent/wrong marks, fake reveal, spill, rim or focus and mismatched backing or geometry',()=>{
  const b=baseline({}),s=state('checked'),original=syntheticOriginal(s),mixed=syntheticOriginal(state('indeterminate'));
  const face=compose(s.background,dark),probes=ghostCheckboxProbes(s);
  const adverse=[
    p=>p.interior=p.interior.map(()=>face),
    p=>p.interior=copy(mixed.interior),
    p=>p.interior=p.interior.map(v=>v.every((n,i)=>n===face[i])?dark:v),
    p=>p.interior[probes.interior.findIndex(([x,y])=>x===103&&y===103)]=white,
    p=>p.interior=p.interior.map(()=>white),
    p=>p.interior=p.interior.map(v=>v.every((n,i)=>n===face[i])?v:rgb(255,0,0)),
    p=>p.edges[0]=p.edges[0].map(()=>dark),
    p=>p.focus[0]=dark,
    p=>p.gap[0]=ring,
    p=>p.quiet[0]=ring,
    p=>p.interior.pop(),
  ];
  for(const mutate of adverse){const p=copy(original);mutate(p);assert.throws(()=>verifyGhostCheckboxPaint(s,p,b));}
  const wrong=copy(b);wrong.state.box[0]+=.25;assert.throws(()=>verifyGhostCheckboxPaint(s,original,wrong));
  const wrongType=copy(b);wrongType.state.typed=true;wrongType.state.aliases=['button','button'];assert.throws(()=>verifyGhostCheckboxPaint(s,original,wrongType));
  const wrongBacking=copy(b);wrongBacking.pixels.interior=wrongBacking.pixels.interior.map(()=>rgb(10,14,20));assert.throws(()=>verifyGhostCheckboxPaint(s,original,wrongBacking));
  const wrongRole=copy(s);wrongRole.marks[0].stroke=rgb(255,0,0);assert.throws(()=>verifyGhostCheckboxPaint(wrongRole,original,b));
});
