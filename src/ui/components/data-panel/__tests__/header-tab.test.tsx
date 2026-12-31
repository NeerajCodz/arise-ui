import assert from 'node:assert/strict';
import test from 'node:test';
import * as React from 'react';
import { readFileSync } from 'node:fs';
import { compile } from 'tailwindcss';
import { createVariantCssVariables } from '../../../core/variant-style-provider';
import { renderToPipeableStream, renderToStaticMarkup } from 'react-dom/server';
import PublicCard,{CardHeader as PublicHeader,CardTitle as PublicTitle,CardDescription as PublicDescription,CardContent as PublicContent} from '../../../handlers/card';
import { renderPipeableToString } from '../../../core/__tests__/render-pipeable';
import { CardHeader } from '../card';

const paint='class="arise-data-panel-header-tab__paint"';
const caller=<button type="button" data-header-caller="yes">Telemetry</button>;
const callerMarkup='<button type="button" data-header-caller="yes">Telemetry</button>';

test('ordinary Data Panel Header exposes one independent trapezoid paint without clipping or replacing caller content',()=>{
  const html=renderToStaticMarkup(<CardHeader id="data-header" aria-label="Telemetry header">{caller}</CardHeader>);
  assert.match(html,/^<div[^>]*id="data-header"/);
  assert.match(html,/aria-label="Telemetry header"/);
  assert.match(html,/arise-data-panel-header-tab/);
  assert.match(html,/\bgap-1.5\b/);assert.doesNotMatch(html,/space-y-1.5/);
  assert.equal(html.split(paint).length,2);
  assert.match(html,/aria-hidden="true" class="arise-data-panel-header-tab__paint"/);
  assert.ok(html.includes(callerMarkup)&&html.indexOf(callerMarkup)<html.indexOf(paint));
  assert.doesNotMatch(html,/clip-path:|transform:skew/);
});

test('caller-owned Data Panel Header paint/geometry/raw HTML preserves original native attributes and content',()=>{
  for(const style of [{backgroundColor:'red'},{padding:0},{clipPath:'none'},{borderWidth:5},{color:'black'},{position:'static' as const}]){
    const html=renderToStaticMarkup(<CardHeader style={style}>{caller}</CardHeader>);
    assert.doesNotMatch(html,/arise-data-panel-header-tab/);assert.ok(html.includes(callerMarkup));assert.match(html,/style="/);
  }
  for(const className of ['bg-red-500','text-red-500','p-0','border-4','static','caller-custom']){
    const html=renderToStaticMarkup(<CardHeader className={className}>{caller}</CardHeader>);
    assert.doesNotMatch(html,/arise-data-panel-header-tab/);assert.ok(html.includes(callerMarkup));
    assert.ok(html.match(/class="([^"]*)"/)?.[1].endsWith(className));
  }
  const raw=renderToStaticMarkup(<CardHeader dangerouslySetInnerHTML={{__html:'<p>Caller markup</p>'}}/>);
  assert.doesNotMatch(raw,/arise-data-panel-header-tab/);assert.match(raw,/<p>Caller markup<\/p>/);
});

test('actual public compound Data Panel default and outline Headers attach their own tab while body keeps the native border', {timeout:30_000},async()=>{
  for(const type of ['default','outline'] as const)for(const effects of ['on','off'] as const){
    const html=await renderPipeableToString(<PublicCard version="data-panel" type={type} effects={effects}>
      <PublicHeader><PublicTitle>Telemetry title</PublicTitle><PublicDescription>Native description</PublicDescription>{caller}</PublicHeader>
      <PublicContent>Native data body</PublicContent>
    </PublicCard>,renderToPipeableStream);
    assert.match(html,new RegExp('data-type="'+type+'"'));
    assert.match(html,/\bborder border-\[var\(--dp-(?:border|accent)\)\]/);
    assert.equal(html.split(paint).length,2);
    assert.match(html,new RegExp('data-data-panel-header-type="'+type+'"'));
    assert.match(html,/<h3[^>]*>Telemetry title<\/h3>/);assert.match(html,/<p[^>]*>Native description<\/p>/);
    assert.ok(html.includes(callerMarkup)&&html.includes('Native data body'));assert.doesNotMatch(html,/Failed to load card/);
  }
  const solid=await renderPipeableToString(<PublicCard version="data-panel" type="solid"><PublicHeader>{caller}</PublicHeader></PublicCard>,renderToPipeableStream);
  assert.doesNotMatch(solid,/arise-data-panel-header-tab/);
  assert.match(solid,/space-y-1.5/);assert.ok(solid.includes(callerMarkup));
});

test('actual Card gallery composes public Data Panel Header rather than a substitute plain div, without replacing other families',()=>{
  const text=readFileSync(new URL('../../../../../src/pages/showcases/layout/CardShowcase.tsx',import.meta.url),'utf8');
  assert.match(text,/version === 'data-panel'/);
  assert.match(text,/<CardHeader>/);assert.match(text,/<CardTitle/);assert.match(text,/<CardDescription/);assert.match(text,/<CardContent/);
  assert.match(text,/<div className="p-6">/);
});

test('ordinary Data Panel Header keeps the keyed child boundary through tab/native/type changes and raw HTML remains bare',()=>{
  const keyed=[<input key="edit" defaultValue="caller"/>,<button key="action">Caller action</button>];
  type ChildProps={children?:React.ReactNode};
  const render=(CardHeader as unknown as {render(props:React.ComponentProps<typeof CardHeader>,ref:React.ForwardedRef<HTMLDivElement>):React.ReactElement<ChildProps>}).render;
  const states=[render({children:keyed,type:'default'},null),render({children:keyed,type:'outline'},null),
    render({children:keyed,style:{backgroundColor:'red'}},null),render({children:keyed,type:'solid'},null),render({children:keyed},null)];
  for(const state of states){
    assert.equal(state.type,states[0].type);
    const body=state.props.children;
    assert.ok(React.isValidElement<ChildProps>(body),'ordinary header must keep one stable caller fragment');
    assert.equal(body.type,React.Fragment);assert.ok(Array.isArray(body.props.children));
    assert.equal(body.props.children[0],keyed);
  }
  assert.equal(render({dangerouslySetInnerHTML:{__html:'<p>Caller markup</p>'}},null).props.children,undefined);
});

test('locked Tailwind retains pointerless trapezoid paint, native unskewed host, true normal ring and forced system ink',async()=>{
  const css=readFileSync(new URL('../header-tab.css',import.meta.url),'utf8');
  const index=readFileSync(new URL('../../../../index.css',import.meta.url),'utf8');
  assert.equal(index.split('@import "./ui/components/data-panel/header-tab.css";').length,2);
  const compiled=(await compile(css+'\n@tailwind utilities;')).build([]).replace(/\s+/g,' ');
  assert.match(compiled,/\.arise-data-panel-header-tab__paint\s*\{\s*display:\s*none/);
  const host=compiled.match(/\.arise-data-panel-header-tab\s*\{([^}]+)\}/)?.[1]??'';
  assert.match(host,/position:\s*relative/);assert.match(host,/isolation:\s*isolate/);
  assert.match(host,/min-height:\s*28px/);assert.match(host,/padding:\s*6px 22px 6px 10px/);
  assert.match(host,/color:\s*var\(--dp-data\)/);
  assert.doesNotMatch(host,/clip-path|overflow|transform/);
  assert.match(compiled,/--_dp-tab-fill:\s*var\(--dp-header-bg\)/);
  assert.match(compiled,/data-data-panel-header-type="outline"\]\s*\{\s*--_dp-tab-fill:\s*transparent/);
  assert.match(compiled,/container-type:\s*size/);assert.match(compiled,/z-index:\s*-1/);assert.match(compiled,/pointer-events:\s*none/);
  assert.match(compiled,/--_dp-tab-skew:\s*min\(16px,\s*25cqw\)/);
  assert.match(compiled,/--_dp-tab-line:\s*min\(1px,\s*5cqw,\s*20cqh\)/);
  assert.match(compiled,/--_dp-tab-angle:\s*atan2\(max\(1px,\s*100cqh\),\s*var\(--_dp-tab-skew\)\)/);
  assert.match(compiled,/--_dp-tab-near:\s*calc\(var\(--_dp-tab-line\) \* tan\(calc\(var\(--_dp-tab-angle\) \/ 2\)\)\)/);
  assert.match(compiled,/--_dp-tab-far:\s*calc\(var\(--_dp-tab-line\) \/ tan\(calc\(var\(--_dp-tab-angle\) \/ 2\)\)\)/);
  assert.match(compiled,/clip-path:\s*polygon\(evenodd,\s*var\(--_dp-tab-outer\),\s*var\(--_dp-tab-inner\)\)/);
  assert.match(compiled,/@media \(forced-colors:\s*active\)/);
  assert.match(compiled,/--_dp-tab-edge:\s*CanvasText/);assert.match(compiled,/forced-color-adjust:\s*none/);
  assert.doesNotMatch(compiled,/transform:\s*skew|animation:/);
});

type Point=[number,number];
const distance=(p:Point,a:Point,b:Point)=>Math.abs((b[0]-a[0])*(a[1]-p[1])-(a[0]-p[0])*(b[1]-a[1]))/Math.hypot(b[0]-a[0],b[1]-a[1]);

test('Data trapezoid true normal ring has a positive aperture on short and narrow native headers',()=>{
  for(const [width,height] of [[480,48],[160,72],[93,28],[40,28],[20,12],[8,4],[80,1]]){
    const skew=Math.min(16,width/4),line=Math.min(1,width*.05,height*.2);
    const half=Math.atan2(Math.max(1,height),skew)/2,near=line*Math.tan(half),far=line/Math.tan(half);
    const outer:Point[]=[[0,0],[width-skew,0],[width,height],[0,height]];
    const inner:Point[]=[[line,line],[width-skew-near,line],[width-far,height-line],[line,height-line]];
    for(let i=0;i<4;i++){
      assert.ok(Math.abs(distance(inner[i],outer[(i+3)%4],outer[i])-line)<1e-8);
      assert.ok(Math.abs(distance(inner[i],outer[i],outer[(i+1)%4])-line)<1e-8);
    }
    assert.ok(inner[0][0]<inner[1][0]&&inner[3][0]<inner[2][0]&&inner[0][1]<inner[3][1]);
  }
});

test('Data Header uses existing source header and data ink with high known default contrast',()=>{
  const t=createVariantCssVariables('default','data-panel');
  assert.equal(t['--dp-header-bg'],'hsl(220 43% 11%)');assert.equal(t['--dp-data'],'hsl(213 100% 70%)');
  const hsl=(h:number,s:number,l:number)=>{
    const c=(1-Math.abs(2*l-1))*s,x=c*(1-Math.abs(h/60%2-1)),m=l-c/2;
    const a=h<60?[c,x,0]:h<120?[x,c,0]:h<180?[0,c,x]:h<240?[0,x,c]:h<300?[x,0,c]:[c,0,x];
    return a.map(v=>v+m);
  };
  const lum=(rgb:number[])=>rgb.reduce((sum,v,i)=>sum+[.2126,.7152,.0722][i]*(v<=.04045?v/12.92:((v+.055)/1.055)**2.4),0);
  const contrast=(a:number[],b:number[])=>{const v=[lum(a),lum(b)];return (Math.max(...v)+.05)/(Math.min(...v)+.05);};
  const ink=hsl(213,1,.7),fill=hsl(220,.43,.11),back=[25/255,49/255,59/255];
  assert.ok(contrast(ink,fill)>=4.5&&contrast(ink,back)>=4.5);
});

test('independent Data Header pixel oracle recognizes trapezoid ring and actual clear cut/fill, rejects missing slant or unrestored paint',async()=>{
  const {dataHeaderProbes,assertDataHeaderPixels}=await import('../../../../../scripts/data-panel-header-browser.mjs');
  const geometry=dataHeaderProbes([20,30,220,90],1);
  assert.equal(geometry.skew,16);assert.equal(dataHeaderProbes([0,0,40,28],1).skew,10);
  const probes=geometry.probes;
  assert.equal(probes.filter(p=>p.kind==='join').length,4);
  assert.ok(probes.filter(p=>p.kind==='edge'&&p.edge===1).length>=60);
  assert.equal(probes.filter(p=>p.kind==='thickness').length,4);
  const ink=[102,170,255,255],fill=[16,24,40,255],surface=[30,41,59];
  const peer=probes.map(p=>p.points.map(()=>p.kind==='cut'?surface.slice():fill.slice(0,3)));
  const on=probes.map((p,i)=>p.points.map((_,j)=>p.kind==='clear'||p.kind==='fill'||p.kind==='cut'||(p.kind==='thickness'&&j!==Math.floor(p.points.length/2))?peer[i][j].slice():ink.slice(0,3)));
  assert.doesNotThrow(()=>assertDataHeaderPixels(probes,on,peer,structuredClone(on),ink,fill,true,false));
  const slant=probes.findIndex(p=>p.kind==='edge'&&p.edge===1),broken=structuredClone(on);
  broken[slant]=peer[slant].map(pixel=>pixel.slice());
  assert.throws(()=>assertDataHeaderPixels(probes,broken,peer,structuredClone(broken),ink,fill,true,false),/gap/);
  const cut=probes.findIndex(p=>p.kind==='cut'),flooded=structuredClone(peer);
  flooded[cut]=flooded[cut].map(()=>fill.slice(0,3));
  const withFlood=structuredClone(on);withFlood[cut]=flooded[cut].map(v=>v.slice());
  assert.throws(()=>assertDataHeaderPixels(probes,withFlood,flooded,structuredClone(withFlood),ink,fill,true,false),/cut corner/);
  const restored=structuredClone(on);restored[slant][0][0]+=1;
  assert.throws(()=>assertDataHeaderPixels(probes,on,peer,restored,ink,fill,true,false),/restored/);
});

test('Data Header modern A-local receipt preserves body/header content and raw B/A-prime context',async()=>{
  const {assertDataHeaderCaptureState,assertDataHeaderPeerState}=await import('../../../../../scripts/data-panel-header-browser.mjs');
  // Synthetic modern layout; actual Data browser captures all these fields
  // independently. There is no claim this is a historical Data receipt.
  const guard={overflowX:'visible',overflowY:'visible',filter:'none',transform:'none',translate:'none',rotate:'none',scale:'none',
    offsetPath:'none',contentVisibility:'visible',opacity:'1',clipPath:'none',maskImage:'none',backdropFilter:'none',perspective:'none',contain:'none',clip:'auto',position:'relative'};
  const a={viewport:[1440,900],scroll:[0,900,1425,2800],box:[80,400,250,460],type:'default',
    body:{nodeId:3,box:[56,376,274,520]},host:{nodeId:4,clip:'none'},layer:{nodeId:5,box:[80,400,250,460]},
    fill:{rgba:[16,24,40,255],visibility:'visible'},ring:{rgba:[102,171,255,255],visibility:'visible'},
    content:[{nodeId:6,box:[90,406,228,430]},{nodeId:7,box:[90,436,228,454]}],
    ancestors:[{nodeId:3,tag:'DIV',box:[56,376,274,520],scroll:[0,0,218,144],...guard},
      {nodeId:1,tag:'DIV',box:[48,-500,1377,1600],scroll:[0,0,1329,2100],...guard},
      {nodeId:2,tag:'HTML',box:[0,-900,1425,1900],scroll:[0,0,1425,2800],...guard}],
    motion:{fonts:'loaded',finite:[]},
  };
  const after=structuredClone(a);after.scroll[3]-=2;
  for(const ancestor of after.ancestors.slice(1)){ancestor.box[3]-=2;ancestor.scroll[3]-=2;}
  const b=structuredClone(after);b.ring.visibility='hidden';
  assert.doesNotThrow(()=>assertDataHeaderCaptureState('A',a,after));
  assert.doesNotThrow(()=>assertDataHeaderPeerState(a,b,after));
  assert.throws(()=>assertDataHeaderCaptureState('B',a,after),/geometry\/paint changed/);
  assert.throws(()=>assertDataHeaderCaptureState('A-prime',a,after),/geometry\/paint changed/);
  const wrong=structuredClone(after);wrong.fill.rgba[0]++;
  assert.throws(()=>assertDataHeaderCaptureState('A',a,wrong),/geometry\/paint changed/);
  const clipped=structuredClone(after);clipped.ancestors[1].clipPath='inset(0)';
  assert.throws(()=>assertDataHeaderCaptureState('A',a,clipped),/geometry\/paint changed/);
  assert.throws(()=>assertDataHeaderPeerState(a,b,a),/raw B\/A-prime state changed/);
});

test('powered Data outline demands equal-alpha physical trapezoid coverage and separates real contrast from the halo',async()=>{
  const {dataHeaderProbes,assertDataHeaderPoweredPixels}=await import('../../../../../scripts/data-panel-header-browser.mjs');
  const {probes}=dataHeaderProbes([20,30,220,90],1);
  // Controlled synthetic Data pixels. The 4-level ambient change is modeled
  // on the independently observed Tactical gallery filter, not a Data receipt.
  const ink=[102,170,255,255],replacement=[255,0,0,255],base=[28,28,34],ambient=[28,31,38];
  const fixture=(naturalInk:number[],otherInk:number[],quiet:number[],halo:number[])=>{
    const blend=(rgba:number[])=>rgba.slice(0,3).map((v,j)=>Math.round(v*rgba[3]/255+halo[j]*(1-rgba[3]/255)));
    const marked=(p:typeof probes[number],j:number)=>p.kind==='edge'||p.kind==='join'||(p.kind==='thickness'&&j===Math.floor(p.points.length/2));
    return {natural:probes.map(p=>p.points.map((_,j)=>marked(p,j)?blend(naturalInk):halo.slice())),
      colorPeer:probes.map(p=>p.points.map((_,j)=>marked(p,j)?blend(otherInk):halo.slice())),
      hidden:probes.map(p=>p.points.map(()=>quiet.slice()))};
  };
  const f=fixture(ink,replacement,base,ambient),restored=structuredClone(f.natural);
  const pass=assertDataHeaderPoweredPixels(probes,f.natural,f.colorPeer,f.hidden,restored,ink,replacement);
  assert.equal(pass.physicalClearMax,0);assert.equal(pass.ambientClearMax,4);
  assert.ok(pass.edgeContrast.every(r=>r>=3));assert.equal(pass.thickness.length,4);
  const clear=probes.findIndex(p=>p.kind==='cut'),wrongClear=structuredClone(f.colorPeer);wrongClear[clear][0][0]+=3;
  assert.throws(()=>assertDataHeaderPoweredPixels(probes,f.natural,wrongClear,f.hidden,restored,ink,replacement),/physical paint/);
  const slant=probes.findIndex(p=>p.kind==='edge'&&p.edge===1),missing=structuredClone(f.natural),missingPeer=structuredClone(f.colorPeer);
  missing[slant]=missing[slant].map(()=>ambient.slice());missingPeer[slant]=missingPeer[slant].map(()=>ambient.slice());
  assert.throws(()=>assertDataHeaderPoweredPixels(probes,missing,missingPeer,f.hidden,structuredClone(missing),ink,replacement),/gap/);
  const scan=probes.findIndex(p=>p.kind==='thickness'),wrongWidth=structuredClone(f.colorPeer),wide=structuredClone(f.natural);
  const index=Math.floor(probes[scan].points.length/2)+1;wrongWidth[scan][index]=replacement.slice(0,3);wide[scan][index]=ink.slice(0,3);
  assert.throws(()=>assertDataHeaderPoweredPixels(probes,wide,wrongWidth,f.hidden,structuredClone(wide),ink,replacement),/thickness/);
  const lowContrast=structuredClone(f.hidden);for(const [i,p] of probes.entries())if(p.kind==='edge'&&p.edge===0)lowContrast[i]=structuredClone(f.natural[i]);
  assert.throws(()=>assertDataHeaderPoweredPixels(probes,f.natural,f.colorPeer,lowContrast,restored,ink,replacement),/contrast/);
  restored[slant][0][0]++;
  assert.throws(()=>assertDataHeaderPoweredPixels(probes,f.natural,f.colorPeer,f.hidden,restored,ink,replacement),/restored/);
  assert.throws(()=>assertDataHeaderPoweredPixels(probes,f.natural,f.colorPeer,f.hidden,f.natural,ink,[255,0,0,204]),/same positive alpha/);
  const forcedInk=[5,0,72,204],forcedReplacement=[255,255,0,204],system=fixture(forcedInk,forcedReplacement,[255,255,255],[250,250,250]);
  assert.doesNotThrow(()=>assertDataHeaderPoweredPixels(probes,system.natural,system.colorPeer,system.hidden,structuredClone(system.natural),forcedInk,forcedReplacement));
});

test('powered Data Header color-only peer preserves caller nodes, layer, fill, measured alpha and raw B/C/A-prime context',async()=>{
  const {assertDataHeaderPoweredPeerState}=await import('../../../../../scripts/data-panel-header-browser.mjs');
  const ink=[102,170,255,255],replacement=[255,0,0,255];
  const a={viewport:[1440,900],scroll:[0,900,1425,2800],type:'outline',box:[80,400,250,460],
    body:{nodeId:3,box:[56,376,274,520]},host:{nodeId:4,clip:'none'},layer:{nodeId:5,box:[80,400,250,460]},
    fill:{rgba:[0,0,0,0],visibility:'visible'},ring:{color:'rgb(102,170,255)',rgba:ink,visibility:'visible',clip:'polygon(evenodd,...)'},
    content:[{nodeId:6,box:[90,406,228,430]}],ancestors:[],focus:{active:2,within:false,visible:false},motion:{fonts:'loaded',finite:[]}};
  const color=structuredClone(a);color.ring.color='rgb(255,0,0)';color.ring.rgba=replacement;
  const hidden=structuredClone(a);hidden.ring.visibility='hidden';
  assert.doesNotThrow(()=>assertDataHeaderPoweredPeerState(a,color,hidden,a,replacement));
  const badAlpha=structuredClone(color);badAlpha.ring.rgba=[255,0,0,204];
  assert.throws(()=>assertDataHeaderPoweredPeerState(a,badAlpha,hidden,a,replacement),/alpha|RGBA/);
  const badClip=structuredClone(color);badClip.ring.clip='none';
  assert.throws(()=>assertDataHeaderPoweredPeerState(a,badClip,hidden,a,replacement),/local|raw/);
  const badFill=structuredClone(hidden);badFill.fill.rgba[0]++;
  assert.throws(()=>assertDataHeaderPoweredPeerState(a,color,badFill,a,replacement),/local|raw/);
});

test('Data restoration diagnostic retains exact per-probe coordinates, signed changed channels and bounded 5x5 neighborhoods',async()=>{
  const {dataHeaderProbes,dataHeaderDiagnosticDifference,dataHeaderDiagnosticNeighborhoods}=await import('../../../../../scripts/data-panel-header-browser.mjs');
  const {probes}=dataHeaderProbes([20,30,220,90],1);
  const a=probes.map(p=>p.points.map(()=>[233,80,90]));const restored=structuredClone(a);
  const edge=probes.findIndex(p=>p.kind==='edge'),clear=probes.findIndex(p=>p.kind==='clear'),cut=probes.findIndex(p=>p.kind==='cut');
  restored[edge][0][0]=226;restored[edge][0][1]=79;restored[clear][0][2]=88;restored[cut][0][0]=232;
  const diff=dataHeaderDiagnosticDifference(probes,a,restored);
  assert.equal(diff.changedChannels,4);assert.equal(diff.changedSamples,3);assert.equal(diff.maxDelta,7);
  assert.deepEqual(diff.changes[0],{probe:edge,kind:'edge',edge:probes[edge].edge,point:probes[edge].points[0],from:[233,80,90],to:[226,79,90],signed:[-7,-1,0],maxDelta:7});
  assert.equal(diff.byKind.edge.changedChannels,2);assert.equal(diff.byKind.clear.changedChannels,1);assert.equal(diff.byKind.cut.changedChannels,1);
  assert.equal(dataHeaderDiagnosticDifference(probes,a,structuredClone(a)).changedChannels,0);
  const grids=dataHeaderDiagnosticNeighborhoods(probes,diff,[320,900]);assert.deepEqual(grids.map(p=>p.label),['greatest','edge','clear','cut']);
  for(const grid of grids){assert.equal(grid.points.length,25);assert.deepEqual(grid.points[12],grid.center);assert.deepEqual(grid.points[0],grid.center.map(v=>v-2));assert.deepEqual(grid.points[24],grid.center.map(v=>v+2));}
  assert.deepEqual(grids[0].center,probes[edge].points[0]);
  assert.throws(()=>dataHeaderDiagnosticNeighborhoods(probes,diff,[1,1]),/outside/);
});

test('unconditional narrow Data conditioning preserves both first physical oracles and accepts only the measured fractional slant neighborhood',async()=>{
  const {dataHeaderProbes,assertDataHeaderNarrowConditioning}=await import('../../../../../scripts/data-panel-header-browser.mjs');
  // The box is the exact historical 320px Chromium receipt. RGB arrays are
  // controlled synthetic physical samples, not fabricated browser captures.
  const {probes}=dataHeaderProbes([53,482.09375,252,562.09375],1),ink=[102,171,255,255],fill=[16,24,40,255],surface=[30,41,59];
  const quiet=probes.map(p=>p.points.map(()=>p.kind==='cut'?surface.slice():fill.slice(0,3)));
  const initial=probes.map((p,i)=>p.points.map((_,j)=>p.kind==='clear'||p.kind==='fill'||p.kind==='cut'||(p.kind==='thickness'&&j!==Math.floor(p.points.length/2))?quiet[i][j].slice():ink.slice(0,3)));
  const firstRestored=structuredClone(initial),join=probes.findIndex(p=>p.kind==='join'&&p.edge===2),point=probes[join].points.find(p=>p[0]===251&&p[1]===561);
  assert.ok(point,'historical slant/bottom shared endpoint sample must exist');
  let fromStraight=false;
  for(const [i,p] of probes.entries())for(const [j,xy] of p.points.entries())if(xy[0]===point[0]&&xy[1]===point[1]){
    if(p.kind==='edge'&&p.edge===2)fromStraight=true;
    firstRestored[i][j]=[100,167,248];
  }
  assert.equal(fromStraight,true);const result=assertDataHeaderNarrowConditioning(probes,initial,quiet,firstRestored,ink,fill);
  assert.ok(result.initialPhysical.edgeContrast.every(v=>v>=3)&&result.firstRestoredPhysical.edgeContrast.every(v=>v>=3));
  assert.ok(result.initialRestoration.changedChannels>0&&result.initialRestoration.maxDelta===7);
  assert.equal(assertDataHeaderNarrowConditioning(probes,initial,quiet,initial,ink,fill).initialRestoration.changedChannels,0);
  const clear=probes.findIndex(p=>p.kind==='clear'),wrongQuiet=structuredClone(firstRestored);wrongQuiet[clear][0][0]++;
  assert.throws(()=>assertDataHeaderNarrowConditioning(probes,initial,quiet,wrongQuiet,ink,fill),/outside measured fractional slant/);
  const axis=probes.findIndex(p=>p.kind==='edge'&&p.edge===3),wrongAxis=structuredClone(firstRestored);wrongAxis[axis][0][0]--;
  assert.throws(()=>assertDataHeaderNarrowConditioning(probes,initial,quiet,wrongAxis,ink,fill),/outside measured fractional slant/);
  const unrelatedBottom=probes.findIndex(p=>p.kind==='edge'&&p.edge===2&&p.points.every(xy=>xy[0]<200)),wrongBottom=structuredClone(firstRestored);wrongBottom[unrelatedBottom][0][0]--;
  assert.throws(()=>assertDataHeaderNarrowConditioning(probes,initial,quiet,wrongBottom,ink,fill),/outside measured fractional slant/);
  const slant=probes.findIndex(p=>p.kind==='edge'&&p.edge===1),missing=structuredClone(firstRestored);missing[slant]=quiet[slant].map(v=>v.slice());
  assert.throws(()=>assertDataHeaderNarrowConditioning(probes,initial,quiet,missing,ink,fill),/gap/);
  assert.throws(()=>assertDataHeaderNarrowConditioning(probes,missing,quiet,firstRestored,ink,fill),/gap/);
});

test('narrow Data conditioning and steady primary must keep exact raw original host, viewport, focus and context',async()=>{
  const {assertDataHeaderNarrowRawContext}=await import('../../../../../scripts/data-panel-header-browser.mjs');
  const a={type:'default',headerType:'default',pressed:'false',forced:false,reduced:false,dpr:1,viewport:[320,900],scroll:[0,1449,305,6648],
    box:[53,482.09375,252,562.09375],host:{nodeId:1},body:{nodeId:2},ring:{visibility:'visible',rgba:[102,171,255,255]},fill:{rgba:[16,24,40,255]},
    focus:{active:3,visible:false,within:false},content:[{nodeId:4,box:[63,488,230,550]}],ancestors:[],motion:{finite:[],fonts:'loaded'}};
  const hidden=structuredClone(a);hidden.ring.visibility='hidden';
  assert.doesNotThrow(()=>assertDataHeaderNarrowRawContext(a,a,hidden,a));
  const stale=structuredClone(a);stale.scroll[3]-=2;assert.throws(()=>assertDataHeaderNarrowRawContext(a,stale,hidden,a),/raw/);
  const wrong=structuredClone(a);wrong.viewport[0]=1440;assert.throws(()=>assertDataHeaderNarrowRawContext(wrong,wrong,hidden,wrong),/320/);
  const powered=structuredClone(a);powered.pressed='true';assert.throws(()=>assertDataHeaderNarrowRawContext(powered,powered,hidden,powered),/unpowered/);
  const moved=structuredClone(a);moved.content[0].box[0]++;assert.throws(()=>assertDataHeaderNarrowRawContext(a,a,hidden,moved),/raw/);
});

test('narrow Data steady A is exactly the first-restored RGB baseline rather than a second raster shift',async()=>{
  const {assertDataHeaderNarrowSteadyPixels}=await import('../../../../../scripts/data-panel-header-browser.mjs');
  const firstRestored=[[[90,151,226]],[[32,46,67],[16,24,40]]];
  assert.doesNotThrow(()=>assertDataHeaderNarrowSteadyPixels(firstRestored,structuredClone(firstRestored)));
  const shifted=structuredClone(firstRestored);shifted[0][0][0]++;
  assert.throws(()=>assertDataHeaderNarrowSteadyPixels(firstRestored,shifted),/steady A.*first-restored/);
});
