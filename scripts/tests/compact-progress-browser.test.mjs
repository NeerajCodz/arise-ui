import assert from 'node:assert/strict';
import test from 'node:test';
import { verifyCompactRail, compactRailPoints, verifyCompactRailPixels } from '../compact-progress-browser.mjs';

function fixture({width=320,variant='default',forced=false,reduced=false,sample='13',fractional=false}={}) {
  const unknown=sample==='unknown',value=unknown?0:Number(sample),offset=198*(value/20-1);
  // Classified synthetic controls from the actual opaque provider colors; no
  // constructed pixels below are represented as browser captures.
  const roles={
    default:[[100,116,139,255],[30,41,59,255],[255,255,255,255],[148,163,184,255]],
    primary:[[6,182,212,255],[6,182,212,255],[0,0,0,255],[8,145,178,255]],
    neutral:[[30,41,59,255],[30,41,59,255],[255,255,255,255],[248,250,252,255]]
  };
  const [normalAccent,background,neutral,normalEdge]=roles[variant];
  const mixed=[...background.slice(0,3).map((n,i)=>Math.round(n*.15+neutral[i]*.85)),255];
  const track=forced?[255,255,255,255]:mixed,fill=forced?[5,0,72,204]:normalAccent,edge=forced?[0,0,0,255]:normalEdge;
  const state=unknown?'indeterminate':value===20?'complete':'loading';
  const s={
    width,height:900,dpr:1,scrollWidth:width-5,forced,reduced,variant,variantOptions:['default','primary','secondary','success','warning','destructive','info','neutral'],
    sample,sampleOptions:['0','13','20','unknown'],select:['SELECT','Compact objective state',0],same:true,effects:false,
    native:['DIV','DIV','progressbar',-1,true,'DIV',false],counts:[1,1,false],
    aria:['compact objective progress','0','20',unknown?null:sample,unknown?null:sample+' of 20 objectives'],
    state:[state,state],bounds:[40,50,240,66],fillBounds:[41+offset,51,239+offset,65],offset,
    edges:Array.from({length:4},()=>[1,'solid',edge]),radii:[0,0,0,0],overflow:'hidden',
    track,fill,fillVisibility:unknown?'hidden':'visible',transition:unknown||forced||reduced?'none':'transform',
    duration:unknown||forced||reduced?'0s':'0.15s',adjust:forced?'none':'auto',pending:false,
    roles:{accent:normalAccent,bg:background,neutral,edge:normalEdge},
    system:{Canvas:[255,255,255,255],CanvasText:[0,0,0,255],Highlight:[5,0,72,204]},
  };
  if(fractional){
    s.bounds=s.bounds.map((n,i)=>n+(i%2?.59375:.25));
    s.fillBounds=s.fillBounds.map((n,i)=>n+(i%2?.59375:.25));
  }
  const points=compactRailPoints(s),quiet=track.slice(0,3),full=forced?[55,51,109]:normalAccent.slice(0,3),outside=forced?quiet:[25,49,59];
  const pixels=[[sample==='13'||sample==='20'?full:quiet,sample==='20'?full:quiet],...points.slice(1).map(group=>[...group.slice(0,-1).map(()=>edge.slice(0,3)),outside])];
  return {s,pixels,options:{width,variant,sample,forced,reduced}};
}

test('Compact rail rejects false native state and real-paint receipt substitutes', () => {
  for(const options of [{width:1440},{width:1440,variant:'primary'},{variant:'neutral',reduced:true,fractional:true},{variant:'neutral',forced:true,reduced:true},{sample:'0'},{sample:'20'},{sample:'unknown'}]){
    const {s,pixels,options:args}=fixture(options);
    verifyCompactRail(s,args);const measured=verifyCompactRailPixels(s,pixels);
    if(args.sample==='13')assert.ok(measured.ratio>=3);
    if(args.forced)assert.ok(Math.abs(measured.ratio-11.309774587)<.0001);
  }
  const {s,pixels,options}=fixture();
  for(const mutate of [
    x=>{x.same=false;},x=>{x.native[3]=0;},x=>{x.native[6]=true;},x=>{x.native[1]='SPAN';},x=>{x.effects=true;},x=>{x.counts[0]=2;},x=>{x.aria[3]='20';},
    x=>{x.fillBounds[2]-=12;},x=>{x.radii[2]=4;},x=>{x.edges[0][0]=0;},x=>{x.pending=true;},
    x=>{x.track=[100,116,139,255];},x=>{x.fill=[100,116,139,204];},x=>{x.transition='all';},
  ]){const bad=structuredClone(s);mutate(bad);assert.throws(()=>verifyCompactRail(bad,options),{code:'ERR_ASSERTION'});}
  for(const mutate of [
    p=>{p[0][0]=p[0][1];},p=>{p[0][1]=p[0][0];},p=>{p[1][0]=p[1].at(-1);},p=>{p[2][0]=[1,2,3];},
    p=>{p[3][p[3].length-1]=p[3][0];},p=>{p[4].pop();},p=>{p[0][0]=[100,116,139.5];},
  ]){const bad=structuredClone(pixels);mutate(bad);assert.throws(()=>verifyCompactRailPixels(s,bad),{code:'ERR_ASSERTION'});}
  const forced=fixture({forced:true,reduced:true});
  for(const mutate of [
    x=>{x.fill=[5,0,73,204];},x=>{x.track=[0,0,0,255];},x=>{x.fill=[5,0,72,0];},
  ]){const bad=structuredClone(forced.s);mutate(bad);assert.throws(()=>verifyCompactRail(bad,forced.options),{code:'ERR_ASSERTION'});}
  const uncomposited=structuredClone(forced.pixels);uncomposited[0][0]=[5,0,72];
  assert.throws(()=>verifyCompactRailPixels(forced.s,uncomposited),/physical range/);
  const unknown=fixture({sample:'unknown'});unknown.s.fillVisibility='visible';
  assert.throws(()=>verifyCompactRail(unknown.s,unknown.options),{code:'ERR_ASSERTION'});
});

test('Compact native fractional legal edge, passive identity, exact state and real opaque outside contrast remain fail-closed',()=>{
  const f=fixture({variant:'neutral',reduced:true,fractional:true}),points=compactRailPoints(f.s);
  assert.ok(verifyCompactRail(f.s,f.options)>0);
  const measured=verifyCompactRailPixels(f.s,f.pixels);assert.equal(measured.edgeRatios.length,4);
  assert.ok(measured.edgeRatios.every(ratio=>ratio>=3));
  for(const i of [1,2,3,4]){
    const missing=structuredClone(f.pixels);
    missing[i]=missing[i].map(()=>missing[i].at(-1));
    assert.throws(()=>verifyCompactRailPixels(f.s,missing),/physical square edge/);
    const low=structuredClone(f.pixels);low[i][low[i].length-1]=f.s.edges[0][2].slice(0,3);
    assert.throws(()=>verifyCompactRailPixels(f.s,low),/physical square edge/);
  }
  for(const mutate of [
    s=>{s.bounds[0]=-1;},s=>{s.scrollWidth=321;},s=>{s.roles.edge=[1,1,1,255];},
    s=>{s.fillVisibility='hidden';},s=>{s.sample='20';},s=>{s.variant='primary';},s=>{s.native[2]='button';},
    s=>{s.radii[0]=2;},s=>{s.select[0]='DIV';},s=>{s.state[1]='indeterminate';},
  ]){const bad=structuredClone(f.s);mutate(bad);assert.throws(()=>verifyCompactRail(bad,f.options));}
  assert.ok(points.slice(1).every(group=>group.length>=2));
});
