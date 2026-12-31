import assert from 'node:assert/strict';
import test from 'node:test';
import * as React from 'react';
import { renderToPipeableStream, renderToStaticMarkup } from 'react-dom/server';
import { compile } from 'tailwindcss';
import { readFileSync } from 'node:fs';
import PublicCard from '../../../handlers/card';
import { renderPipeableToString } from '../../../core/__tests__/render-pipeable';
import { createVariantCssVariables } from '../../../core/variant-style-provider';
import { Card } from '../card';

const child=<button type="button" data-tactical-child="yes">Telemetry</button>;
const content='<button type="button" data-tactical-child="yes">Telemetry</button>';

test('Tactical Card default corner and midpoint markings do not claim the ordinary caller host background longhands', () => {
  for(const effects of ['on','off'] as const) {
    const plain=renderToStaticMarkup(<Card effects={effects} className="bg-[linear-gradient(red,blue)]">{child}</Card>);
    const host=plain.slice(0,plain.indexOf('>')+1);
    assert.match(host,/bg-\[linear-gradient\(red,blue\)\]/);
    assert.doesNotMatch(host,/background-(?:image|position|size|repeat):/, 'the ordinary host may not carry generated bracket background properties');
    const custom=renderToStaticMarkup(<Card effects={effects} style={{backgroundImage:'linear-gradient(red,blue)',backgroundSize:'17px 19px',backgroundPosition:'2px 3px',backgroundRepeat:'repeat-x'}}>{child}</Card>);
    assert.match(custom,/style="background-image:linear-gradient\(red,blue\);background-size:17px 19px;background-position:2px 3px;background-repeat:repeat-x"/);
    const partial=renderToStaticMarkup(<Card effects={effects} style={{backgroundImage:'linear-gradient(red,blue)'}}>{child}</Card>);
    assert.match(partial,/style="background-image:linear-gradient\(red,blue\)"/);
    assert.ok(plain.includes(content)&&custom.includes(content)&&partial.includes(content));
  }
});

test('Tactical outline is clean corner-only rather than duplicating the default midpoint pips', () => {
  const standard=renderToStaticMarkup(<Card type="default">{child}</Card>);
  const outline=renderToStaticMarkup(<Card type="outline">{child}</Card>);
  assert.ok(standard.includes(content)&&outline.includes(content));
  assert.equal((standard.match(/data-tactical-corner=/g)||[]).length,4);
  assert.equal((standard.match(/data-tactical-pip=/g)||[]).length,4);
  assert.equal((outline.match(/data-tactical-corner=/g)||[]).length,4);
  assert.equal((outline.match(/data-tactical-pip=/g)||[]).length,0);
  assert.match(standard,/aria-hidden="true"/);
  assert.match(outline,/aria-hidden="true"/);
});

test('ordinary Tactical Card retains native content and semantics for marked types without changing effects-off geometry', () => {
  for(const type of ['default','outline'] as const) for(const effects of ['on','off'] as const) for(const size of ['sm','md','lg'] as const) {
    const html=renderToStaticMarkup(<Card type={type} effects={effects} size={size} className="w-full max-w-64 min-w-0">{child}</Card>);
    assert.match(html,/arise-tactical-card-brackets/);
    assert.equal((html.match(/data-tactical-corner=/g)||[]).length,4);
    assert.equal((html.match(/data-tactical-pip=/g)||[]).length,type==='default'?4:0);
    assert.ok(html.includes(content)&&html.indexOf(content)<html.indexOf('arise-tactical-card-markings'));
    const host=html.slice(0,html.indexOf('>')+1);
    assert.doesNotMatch(host,/role=|tabindex=|background-image:/);
    assert.match(host,new RegExp('data-size="'+size+'"'));
    assert.match(host,new RegExp(size==='sm'?'p-4':size==='md'?'p-6':'p-8'));
  }
  const clickable=renderToStaticMarkup(<Card clickable>{child}</Card>);
  assert.match(clickable,/role="button" tabindex="0"/);
  assert.match(clickable,/motion-reduce:transition-none/);
  for(const type of ['solid','ghost','flat','link','unstyled','contrast'] as const) {
    const html=renderToStaticMarkup(<Card type={type}>{child}</Card>);
    assert.doesNotMatch(html,/arise-tactical-card-markings/);
    assert.ok(html.includes(content));
    if(type==='solid')assert.match(html,/border border-\[var\(--th-primary\)\]/);
  }
});

test('Tactical native caller geometry, Slot and raw HTML retain original legacy decoration without adding native children', () => {
  const fallback=(html:string)=>{
    assert.doesNotMatch(html,/arise-tactical-card-markings/);
    assert.match(html,/background-image:/);
  };
  const slot=renderToStaticMarkup(<Card asChild><section data-caller="yes">{child}</section></Card>);
  fallback(slot);assert.match(slot,/^<section/);assert.match(slot,/data-caller="yes"/);assert.ok(slot.endsWith(content+'</section>'));
  const img=renderToStaticMarkup(<Card asChild><img alt="Caller artwork"/></Card>);
  fallback(img);assert.match(img,/^<img\b[^>]*alt="Caller artwork"/);
  for(const style of [{borderWidth:4},{clipPath:'none'},{padding:0},{position:'static' as const},{display:'contents' as const},{outline:'none'}]){
    const html=renderToStaticMarkup(<Card style={style}>{child}</Card>);
    fallback(html);assert.ok(html.includes(content));
  }
  for(const cls of ['border-4','sm:rounded-lg','p-0','static','contents','ring-2','caller-geometry']){
    const html=renderToStaticMarkup(<Card className={cls}>{child}</Card>);
    fallback(html);assert.ok(html.includes(content));
    assert.ok(html.match(/class="([^"]*)"/)?.[1].endsWith(cls));
  }
  const raw=renderToStaticMarkup(<Card dangerouslySetInnerHTML={{__html:'<p>Caller raw content</p>'}}/>);
  fallback(raw);assert.match(raw,/<p>Caller raw content<\/p>/);
});

test('actual public Tactical dispatcher keeps default vs outline geometry and native Slot/background ownership', {timeout:30_000}, async()=>{
  for(const type of ['default','outline'] as const) for(const effects of ['on','off'] as const) {
    const html=await renderPipeableToString(<PublicCard version="tactical-hud" type={type} effects={effects} style={{backgroundImage:'linear-gradient(red,blue)'}}>{child}</PublicCard>,renderToPipeableStream);
    assert.equal((html.match(/data-tactical-corner=/g)||[]).length,4);
    assert.equal((html.match(/data-tactical-pip=/g)||[]).length,type==='default'?4:0);
    assert.match(html,/style="background-image:linear-gradient\(red,blue\)"/);
    assert.ok(html.includes(content));assert.doesNotMatch(html,/Failed to load card/);
  }
  const slot=await renderPipeableToString(<PublicCard version="tactical-hud" asChild><section data-caller="yes">{child}</section></PublicCard>,renderToPipeableStream);
  assert.match(slot,/<section\b[^>]*data-caller="yes"/);assert.ok(slot.includes(content+'</section>'));assert.doesNotMatch(slot,/arise-tactical-card-markings/);
});

test('locked Tailwind compiler preserves true L-shaped native markers, bounded pips, pointerless paint and forced-color focus',async()=>{
  const css=readFileSync(new URL('../card-brackets.css',import.meta.url),'utf8');
  const index=readFileSync(new URL('../../../../index.css',import.meta.url),'utf8');
  assert.equal(index.split('@import "./ui/components/tactical-hud/card-brackets.css";').length,2);
  const normalized=(await compile(css+'\n@tailwind utilities;')).build([]).replace(/\s+/g,' ');
  assert.match(normalized,/position:\s*absolute/);
  assert.match(normalized,/pointer-events:\s*none/);
  assert.match(normalized,/width:\s*min\(15px,\s*25%\)/);
  assert.match(normalized,/height:\s*min\(15px,\s*25%\)/);
  for(const [corner,vertical,horizontal] of [['tl','top','left'],['tr','top','right'],['bl','bottom','left'],['br','bottom','right']]){
    const block=normalized.match(new RegExp('data-tactical-corner="'+corner+'"\\]\\s*\\{([^}]+)\\}'))?.[1]||'';
    assert.match(block,new RegExp('border-'+vertical+'-width:\\s*2px'));
    assert.match(block,new RegExp('border-'+horizontal+'-width:\\s*2px'));
  }
  assert.match(normalized,/width:\s*min\(4px,\s*10%\)/);
  assert.match(normalized,/height:\s*min\(4px,\s*10%\)/);
  assert.match(normalized,/var\(--th-bracket\)/);assert.match(normalized,/var\(--th-pip\)/);
  assert.match(normalized,/@media \(forced-colors:\s*active\)/);
  assert.match(normalized,/border-color:\s*CanvasText/);
  assert.match(normalized,/background-color:\s*CanvasText/);
  assert.match(normalized,/outline-color:\s*Highlight/);
  assert.match(normalized,/forced-color-adjust:\s*none/);
  assert.doesNotMatch(normalized,/linear-gradient|animation:/);
});

test('independent Tactical actual-pixel oracle rejects missing L arms, unwanted outline pips and unrestored paint',async()=>{
  const { tacticalMarkProbes, assertTacticalNaturalPixels }=await import('../../../../../scripts/tactical-card-brackets-browser.mjs');
  const normal=tacticalMarkProbes([20,30,276,170],true);
  const outline=tacticalMarkProbes([20,30,276,170],false);
  assert.equal(normal.filter(p=>p.kind==='thickness'&&p.ink==='corner').length,8);
  assert.equal(normal.filter(p=>p.kind==='thickness'&&p.ink==='pip').length,8);
  assert.equal(outline.filter(p=>p.kind==='mark'&&p.ink==='pip').length,0);
  assert.equal(outline.filter(p=>p.kind==='clear'&&p.label.endsWith('midpoint')).length,4);
  assert.equal(outline.filter(p=>p.kind==='clear'&&p.label.endsWith('midpoint surroundings')).length,4);
  const inks={corner:[0,255,170,255],pip:[0,204,136,255]};
  const peer=[15,20,30];
  function fixture(probes:ReturnType<typeof tacticalMarkProbes>,colors:typeof inks) {
    const plain=probes.map(p=>p.points.map(()=>peer.slice()));
    const painted=probes.map(p=>p.points.map((_,i)=>{
      if(p.kind==='clear'||(p.kind==='thickness'&&(i<2||i>=2+p.width)))return peer.slice();
      const ink=colors[p.ink as 'corner'|'pip'];
      return ink.slice(0,3).map((v,j)=>Math.round(ink[3]/255*v+(1-ink[3]/255)*peer[j]));
    }));
    return {plain,painted};
  }
  const data=fixture(normal,inks);
  assert.doesNotThrow(()=>assertTacticalNaturalPixels(normal,data.painted,data.plain,structuredClone(data.painted),inks));
  const broken=structuredClone(data.painted);const arm=normal.findIndex(p=>p.kind==='mark'&&p.ink==='corner');
  broken[arm]=data.plain[arm].map(p=>p.slice());
  assert.throws(()=>assertTacticalNaturalPixels(normal,broken,data.plain,structuredClone(broken),inks),/gap/);
  const unwanted=fixture(outline,inks);const midpoint=outline.findIndex(p=>p.kind==='clear'&&p.label.includes('midpoint'));
  unwanted.painted[midpoint][0]=inks.pip.slice(0,3);
  assert.throws(()=>assertTacticalNaturalPixels(outline,unwanted.painted,unwanted.plain,structuredClone(unwanted.painted),inks),/unexpected/);
  const restored=structuredClone(data.painted);restored[arm][0][0]+=1;
  assert.throws(()=>assertTacticalNaturalPixels(normal,data.painted,data.plain,restored,inks),/restored/);
  const system={corner:[255,255,255,204],pip:[255,255,255,204]};
  const forced=fixture(normal,system);
  assert.doesNotThrow(()=>assertTacticalNaturalPixels(normal,forced.painted,forced.plain,structuredClone(forced.painted),system));
  assert.throws(()=>assertTacticalNaturalPixels(normal,forced.painted,forced.plain,structuredClone(forced.painted),{...system,pip:[255,255,255,0]}),/alpha/);
});

test('ordinary Tactical Card keeps the keyed React caller-child boundary when optional markers enter and leave',()=>{
  // A stable fragment around the original caller array is necessary even
  // when the native fallback/solid path has no separately painted marks.
  const keyed=[<input key="edit" defaultValue="caller"/>,<button key="action">Caller action</button>];
  type ChildProps={children?:React.ReactNode};
  const render=(Card as unknown as {render(props:React.ComponentProps<typeof Card>,ref:React.ForwardedRef<HTMLDivElement>):React.ReactElement<ChildProps>}).render;
  const states=[
    render({children:keyed,type:'default'},null),
    render({children:keyed,type:'outline'},null),
    render({children:keyed,style:{padding:8}},null),
    render({children:keyed,type:'solid'},null),
    render({children:keyed,type:'default'},null),
  ];
  for(const state of states){
    assert.equal(state.type,states[0].type);
    const body=state.props.children;
    assert.ok(React.isValidElement<ChildProps>(body),'ordinary Tactical body must keep its React Fragment boundary');
    assert.equal(body.type,React.Fragment);
    assert.ok(Array.isArray(body.props.children));
    assert.equal(body.props.children[0],keyed,'original keyed caller array must keep its same fragment position');
  }
  const slotChild=<section>{keyed}</section>;
  assert.equal(render({asChild:true,children:slotChild},null).props.children,slotChild);
  assert.equal(render({dangerouslySetInnerHTML:{__html:'<p>Caller markup</p>'}},null).props.children,undefined);
});

test('Tactical physical marker tokens remain source-owned and visible against known default dark gallery backing',()=>{
  const t=createVariantCssVariables('default','tactical-hud');
  assert.equal(t['--th-bracket'],'hsl(160 100% 50%)');
  assert.equal(t['--th-pip'],'hsl(160 100% 40%)');
  const rgb=(hex:string)=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255);
  const backdrop=rgb('#19313b'),surface=rgb(t['--th-surface']);
  const filled=surface.map((v,i)=>v*.8+backdrop[i]*.2);
  const lum=(values:number[])=>values.reduce((sum,v,i)=>sum+[.2126,.7152,.0722][i]*(v<=.04045?v/12.92:((v+.055)/1.055)**2.4),0);
  const ratio=(a:number[],b:number[])=>{const l=[lum(a),lum(b)];return (Math.max(...l)+.05)/(Math.min(...l)+.05);};
  const bracket=[0,1,2/3],pip=[0,.8,8/15];
  assert.ok(ratio(bracket,filled)>=3&&ratio(pip,filled)>=3&&ratio(bracket,backdrop)>=3);
  // The existing fixed family marker tokens are deliberately not a claim of
  // contrast on arbitrary bright/caller-owned surfaces or other role fills.
});

test('Tactical receipt permits only A-local distant paired extent while B/A-prime keep raw context',async()=>{
  const {assertTacticalCaptureState,assertTacticalPeerState}=await import('../../../../../scripts/tactical-card-brackets-browser.mjs');
  // Controlled modern synthetic geometry, not a claimed Tactical browser
  // recording. Every clipping/compositing guard is explicitly supplied.
  const guard={overflowX:'visible',overflowY:'visible',filter:'none',transform:'none',translate:'none',rotate:'none',scale:'none',
    offsetPath:'none',contentVisibility:'visible',opacity:'1',clipPath:'none',maskImage:'none',backdropFilter:'none',perspective:'none',
    contain:'none',clip:'auto',position:'relative'};
  const a={
    viewport:[1440,900],scroll:[0,1000,1425,2800],box:[80,400,336,580],type:'default',
    layer:{box:[80,400,336,580],visibility:'visible',nodeId:5},
    host:{nodeId:4,fill:'rgb(30,41,59)'},marks:[{nodeId:6,box:[80,400,95,415]}],
    content:[{nodeId:7,box:[110,430,310,480]}],focus:{active:8,visible:false,within:false},
    ancestors:[
      {nodeId:1,tag:'DIV',box:[80,400,443,580],scroll:[0,0,363,180],...guard},
      {nodeId:2,tag:'DIV',box:[48,-500,1377,1600],scroll:[0,0,1329,2100],...guard},
      {nodeId:3,tag:'HTML',box:[0,-1000,1425,1800],scroll:[0,0,1425,2800],...guard},
    ],
    motion:{fonts:'loaded',finite:[]},
  };
  const after=structuredClone(a);after.scroll[3]-=2;
  for(const ancestor of after.ancestors.slice(1)){ancestor.box[3]-=2;ancestor.scroll[3]-=2;}
  const b=structuredClone(after);b.layer.visibility='hidden';
  const original=structuredClone(a),originalAfter=structuredClone(after);
  assert.doesNotThrow(()=>assertTacticalCaptureState('A',a,after));
  assert.doesNotThrow(()=>assertTacticalPeerState(a,b,after));
  assert.deepEqual(a,original);assert.deepEqual(after,originalAfter);
  for(const kind of ['B','A-prime'] as const) assert.throws(()=>assertTacticalCaptureState(kind,a,after),/geometry\/paint changed/);
  const moved=structuredClone(after);moved.content[0].box[0]+=1;
  assert.throws(()=>assertTacticalCaptureState('A',a,moved),/geometry\/paint changed/);
  const active=structuredClone(after);active.ancestors[1].contentVisibility='auto';
  assert.throws(()=>assertTacticalCaptureState('A',a,active),/geometry\/paint changed/);
  const missing=structuredClone(after);delete (missing.ancestors[1] as Partial<typeof guard>).translate;
  assert.throws(()=>assertTacticalCaptureState('A',a,missing),/geometry\/paint changed/);
  assert.throws(()=>assertTacticalPeerState(a,b,a),/raw paint-only peer and restored context differ/);
});

test('Tactical powered halo grid keeps the exact fixed clear-L point',async()=>{
  const {tacticalMarkProbes,tacticalHaloGrid}=await import('../../../../../scripts/tactical-card-brackets-browser.mjs');
  const box:[number,number,number,number]=[20,30,276,170];
  const probe=tacticalMarkProbes(box,false).find(p=>p.label==='tl open L interior')!;
  const grid=tacticalHaloGrid(probe,box);
  assert.deepEqual(probe.points,[[25,35]]);assert.equal(grid.points.length,25);
  assert.deepEqual(grid.points[0],[23,33]);assert.deepEqual(grid.points[12],[25,35]);assert.deepEqual(grid.points[24],[27,37]);
});

test('powered Tactical outline keeps strict physical L coverage with equal-alpha RGB peer and actual natural contrast',async()=>{
  const {tacticalMarkProbes,assertTacticalPoweredOutlinePixels}=await import('../../../../../scripts/tactical-card-brackets-browser.mjs');
  const probes=tacticalMarkProbes([20,30,276,170],false);
  // The historical observed clear sample was [28,31,38] vs hidden
  // [28,28,34]. Only those RGB values are historical; the color-replacement
  // peer and all marked samples here are controlled synthetic test inputs.
  const quiet=[28,28,34],halo=[28,31,38],ink=[0,255,170,255],replacement=[255,0,255,255];
  const fixture=(base:number[],ambient:number[],original:number[],alternate:number[])=>{
    const blend=(color:number[])=>color.slice(0,3).map((v,j)=>Math.round(v*color[3]/255+ambient[j]*(1-color[3]/255)));
    const visible=(p:typeof probes[number],j:number)=>p.kind==='mark'||(p.kind==='thickness'&&j>=2&&j<2+p.width);
    const hidden=probes.map(p=>p.points.map(()=>base.slice()));
    const natural=probes.map(p=>p.points.map((_,j)=>visible(p,j)?blend(original):ambient.slice()));
    const colorPeer=probes.map(p=>p.points.map((_,j)=>visible(p,j)?blend(alternate):ambient.slice()));
    return {hidden,natural,colorPeer};
  };
  const f=fixture(quiet,halo,ink,replacement);
  const result=assertTacticalPoweredOutlinePixels(probes,f.natural,f.colorPeer,f.hidden,structuredClone(f.natural),ink,replacement);
  assert.equal(result.physicalClearMax,0);assert.equal(result.ambientClearMax,4);
  const clear=probes.findIndex(p=>p.kind==='clear'),wrongClear=structuredClone(f.colorPeer);
  wrongClear[clear][0][0]+=3;
  assert.throws(()=>assertTacticalPoweredOutlinePixels(probes,f.natural,wrongClear,f.hidden,structuredClone(f.natural),ink,replacement),/unexpected physical paint/);
  assert.throws(()=>assertTacticalPoweredOutlinePixels(probes,f.natural,f.colorPeer,f.hidden,structuredClone(f.natural),ink,[255,0,255,204]),/same positive alpha/);
  const arm=probes.findIndex(p=>p.kind==='mark'),missing=structuredClone(f.natural),missingPeer=structuredClone(f.colorPeer);
  missing[arm]=missing[arm].map(()=>halo.slice());missingPeer[arm]=missingPeer[arm].map(()=>halo.slice());
  assert.throws(()=>assertTacticalPoweredOutlinePixels(probes,missing,missingPeer,f.hidden,structuredClone(missing),ink,replacement),/gap/);
  const lowContrast=structuredClone(f.hidden);lowContrast[arm]=f.natural[arm].map(v=>v.slice());
  assert.throws(()=>assertTacticalPoweredOutlinePixels(probes,f.natural,f.colorPeer,lowContrast,structuredClone(f.natural),ink,replacement),/contrast/);
  const restored=structuredClone(f.natural);restored[arm][0][0]+=1;
  assert.throws(()=>assertTacticalPoweredOutlinePixels(probes,f.natural,f.colorPeer,f.hidden,restored,ink,replacement),/restored/);
  const forcedInk=[5,0,72,204],forcedReplacement=[255,0,255,204],system=fixture([255,255,255],[250,250,250],forcedInk,forcedReplacement);
  assert.doesNotThrow(()=>assertTacticalPoweredOutlinePixels(probes,system.natural,system.colorPeer,system.hidden,structuredClone(system.natural),forcedInk,forcedReplacement));
});

test('powered Tactical color peer changes only actual mark RGB with identical alpha and raw B/C/A-prime context',async()=>{
  const {assertTacticalPoweredPeerState}=await import('../../../../../scripts/tactical-card-brackets-browser.mjs');
  const ink=[0,255,170,255],replacement=[255,0,255,255];
  const a={
    type:'outline',viewport:[1440,900],scroll:[0,1917,1425,2817],box:[80,600,336,788],
    layer:{nodeId:1,visibility:'visible',box:[80,600,336,788]},
    marks:[{nodeId:2,kind:'corner',color:'rgb(0,255,170)',rgba:ink,paintedSides:[{side:'Top',rgba:ink},{side:'Left',rgba:ink}],box:[80,600,95,615],widths:['2px','0px','0px','2px']}],
    host:{nodeId:3,fill:'rgba(0,0,0,0)'},ancestors:[],motion:{finite:[],fonts:'loaded'},
  };
  const color=structuredClone(a);color.marks[0].color='rgb(255,0,255)';color.marks[0].rgba=replacement;
  for(const side of color.marks[0].paintedSides)side.rgba=replacement;
  const hidden=structuredClone(a);hidden.layer.visibility='hidden';
  assert.doesNotThrow(()=>assertTacticalPoweredPeerState(a,color,hidden,a,replacement));
  const wrongAlpha=structuredClone(color);wrongAlpha.marks[0].rgba=[255,0,255,204];
  assert.throws(()=>assertTacticalPoweredPeerState(a,wrongAlpha,hidden,a,replacement),/alpha|RGBA/);
  const wrongSide=structuredClone(color);wrongSide.marks[0].paintedSides[1].rgba=[255,0,255,204];
  assert.throws(()=>assertTacticalPoweredPeerState(a,wrongSide,hidden,a,replacement),/painted-side alpha/);
  const wrongBox=structuredClone(color);wrongBox.marks[0].box[0]++;
  assert.throws(()=>assertTacticalPoweredPeerState(a,wrongBox,hidden,a,replacement),/other local|raw/);
  const wrongHidden=structuredClone(hidden);wrongHidden.host.nodeId=999;
  assert.throws(()=>assertTacticalPoweredPeerState(a,color,wrongHidden,a,replacement),/other local|raw/);
});

function stockDefaultClasses(markup:string) {
  const tags: string[] = markup.match(/<(?:div|section)\b[^>]*>/g) ?? [];
  const hosts=tags.filter(tag=>tag.includes('data-default-ink-case='));
  assert.equal(hosts.length,1,'one actual native default Card host');
  const classes=hosts[0].match(/\bclass="([^"]*)"/)?.[1];assert.ok(classes);
  return {host:hosts[0],list:classes.split(/\s+/)};
}
const defaultBackings=['#0a0e14','#1c1c22','#19313b'];
const defaultRgb=(hex:string):number[]=>{
  assert.match(hex,/^#[\da-f]{6}$/i);
  return [1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255);
};
const defaultLum=(rgb:number[])=>rgb.reduce((sum,v,i)=>sum+[.2126,.7152,.0722][i]*(v<=.04045?v/12.92:((v+.055)/1.055)**2.4),0);
const defaultRatio=(a:number[],b:number[])=>{const x=defaultLum(a),y=defaultLum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);};

test('stock Tactical default Card pairs inherited ink and the actual four L/pip paints on known opaque dark composites', {timeout:30_000},async()=>{
  const {VariantStyleProvider}=await import('../../../core/variant-style-provider');
  const {VARIANT_OPTIONS}=await import('../../../config/variants');
  let emitted:string[]|undefined;const failures:string[]=[],soft:string[]=[];
  for(const variant of VARIANT_OPTIONS){
    const html=await renderPipeableToString(<VariantStyleProvider version="tactical-hud" variant={variant}>
      <PublicCard data-default-ink-case={variant} version="tactical-hud" type="default" variant={variant} effects="off" clickable><h3>Telemetry</h3><p>Caller content</p></PublicCard>
    </VariantStyleProvider>,renderToPipeableStream);
    const {host,list}=stockDefaultClasses(html);emitted??=list;assert.deepEqual(list,emitted);
    assert.match(host,/role="button" tabindex="0"/);assert.match(html,/<h3>Telemetry<\/h3><p>Caller content<\/p>/);
    assert.equal((html.match(/data-tactical-corner=/g)||[]).length,4);assert.equal((html.match(/data-tactical-pip=/g)||[]).length,4);
    const vars=createVariantCssVariables(variant,'tactical-hud'),surface=vars['--th-surface'];
    const inkToken=vars['--th-card-default-foreground'],cornerToken=vars['--th-card-default-bracket'],pipToken=vars['--th-card-default-pip'];
    const actualInk=list.some(c=>c.includes('--th-card-default-foreground'))&&inkToken!=='initial'?inkToken:vars['--th-primary'];
    const greenL=defaultRgb('#00ffaa'),greenPip=defaultRgb('#00cc88');
    assert.equal(vars['--th-bracket'],'hsl(160 100% 50%)');assert.equal(vars['--th-pip'],'hsl(160 100% 40%)');
    const actualCorner=html.includes('arise-tactical-card-default-bracket')&&cornerToken!=='initial'?defaultRgb(cornerToken):greenL;
    const actualPip=html.includes('arise-tactical-card-default-pip')&&pipToken!=='initial'?defaultRgb(pipToken):greenPip;
    if(!/^#[\da-f]{6}$/i.test(surface)){
      assert.match(surface,/^rgba\(/);soft.push(variant);
      assert.equal(actualInk,vars['--th-primary']);assert.deepEqual(actualCorner,greenL);assert.deepEqual(actualPip,greenPip);
      continue;
    }
    const fills=defaultBackings.map(back=>defaultRgb(surface).map((v,i)=>v*.8+defaultRgb(back)[i]*.2));
    const hovers=list.includes('hover:bg-[var(--th-primary)]/5')?defaultBackings.map(back=>defaultRgb(vars['--th-primary']).map((v,i)=>v*.05+defaultRgb(back)[i]*.95)):fills;
    for(const [label,paint,threshold] of [['ink',defaultRgb(actualInk),4.5],['L',actualCorner,3],['pip',actualPip,3]] as const){
      const min=Math.min(...fills.concat(hovers).map(back=>defaultRatio(paint,back)));
      if(min<threshold)failures.push(variant+'/'+label+' '+min.toFixed(3));
    }
    if(Math.min(...fills.map(b=>defaultRatio(greenL,b)))>=3)assert.deepEqual(actualCorner,greenL,variant+' preserve readable authored L');
    if(Math.min(...fills.map(b=>defaultRatio(greenPip,b)))>=3)assert.deepEqual(actualPip,greenPip,variant+' preserve readable authored pip');
    const installed:Record<string,[string,string,string,string,string]>={default:['#1e293b','#64748b','#e2e8f0','#00ffaa','#00cc88'],primary:['#06b6d4','#06b6d4','#000000','#000000','#000000'],accent:['#8b5cf6','#8b5cf6','#ffffff','#00ffaa','#ffffff'],inverse:['#f8fafc','#f8fafc','#0f172a','#0f172a','#0f172a']};
    if(Object.hasOwn(installed,variant)) {
      const toHex=(rgb:number[])=>'#'+rgb.map(v=>Math.round(v*255).toString(16).padStart(2,'0')).join('');
      // Pair table independently seeds the installed screenshot fixture below.
      if(!failures.some(x=>x.startsWith(variant+'/')))assert.deepEqual([surface,vars['--th-primary'],actualInk,toHex(actualCorner),toHex(actualPip)],installed[variant],variant);
    }
  }
  assert.deepEqual(soft,['danger-soft','warning-soft','success-soft']);
  assert.deepEqual(failures,[],'stock default inherited text and physical L/pips must be visible at rest and hover');
  assert.ok(emitted);
  const css=(await compile(readFileSync(new URL('../card-brackets.css',import.meta.url),'utf8')+'\n@tailwind utilities;')).build(emitted);
  assert.match(css,/background-color:\s*color-mix\(in oklab,\s*var\(--th-surface\) 80%, transparent\)/);
  assert.match(css,/color:\s*var\(--th-card-default-foreground,var\(--th-primary\)\)/);
  assert.match(css,/border-color:\s*var\(--th-card-default-bracket,\s*var\(--th-bracket\)\)/);
  assert.match(css,/background-color:\s*var\(--th-card-default-pip,\s*var\(--th-pip\)\)/);
  assert.ok(!emitted.includes('hover:bg-[var(--th-primary)]/5'));
  assert.ok(emitted.includes('cursor-pointer')&&emitted.includes('active:scale-[0.99]'));
});

test('Tactical default Card retains native caller and Slot ink/fill/hover ownership without claiming either marker token',()=>{
  const native=stockDefaultClasses(renderToStaticMarkup(<Card data-default-ink-case="classes" clickable className="text-[#123456] bg-[#abcdef] hover:bg-[#fedcba] text-lg">{child}</Card>));
  assert.ok(native.list.includes('text-[#123456]')&&native.list.includes('bg-[#abcdef]')&&native.list.includes('hover:bg-[#fedcba]')&&native.list.includes('text-lg'));
  assert.ok(!native.list.some(t=>t.includes('--th-card-default-foreground')||t.includes('--th-surface')||t==='hover:bg-[var(--th-primary)]/5'));
  const inline=renderToStaticMarkup(<Card data-default-ink-case="inline" style={{'--th-bracket':'#123456',backgroundColor:'#ddeeff',color:'#012345'} as React.CSSProperties}>{child}</Card>);
  assert.match(inline,/--th-bracket:#123456;background-color:#ddeeff;color:#012345/);
  assert.doesNotMatch(inline,/arise-tactical-card-default-bracket/);assert.match(inline,/arise-tactical-card-default-pip/);
  const pipOverride=renderToStaticMarkup(<Card style={{'--th-pip':'#654321'} as React.CSSProperties}>{child}</Card>);
  assert.match(pipOverride,/arise-tactical-card-default-bracket/);assert.doesNotMatch(pipOverride,/arise-tactical-card-default-pip/);
  const slot=renderToStaticMarkup(<Card asChild className="font-bold text-lg" style={{backgroundColor:'#112233',borderWidth:3}}><section data-default-ink-case="slot" className="text-[#253746] bg-[#abcdef]" style={{color:'#334455'}}>{child}</section></Card>);
  const sl=stockDefaultClasses(slot);assert.ok(slot.startsWith('<section'));assert.ok(slot.endsWith('</button></section>'));
  assert.match(sl.host,/color:#334455/);assert.match(sl.host,/border-width:3px/);
  assert.ok(sl.list.includes('text-[#253746]')&&sl.list.includes('font-bold')&&sl.list.includes('text-lg'));
  assert.ok(!sl.list.some(t=>t.includes('--th-card-default-foreground')||t.includes('--th-surface')));assert.doesNotMatch(slot,/arise-tactical-card-markings/);
  const outline=renderToStaticMarkup(<Card type="outline">{child}</Card>);
  assert.doesNotMatch(outline,/arise-tactical-card-default-(?:bracket|pip)|--th-card-default-foreground/);
  assert.equal((outline.match(/data-tactical-corner=/g)||[]).length,4);assert.equal((outline.match(/data-tactical-pip=/g)||[]).length,0);
});

test('new Tactical default provider paint aliases do not rewrite authored family marks, other families or translucent roles',()=>{
  for(const variant of ['default','primary','accent','inverse','success-soft'] as const){
    const vars=createVariantCssVariables(variant,'tactical-hud');
    assert.equal(vars['--th-bracket'],'hsl(160 100% 50%)');assert.equal(vars['--th-pip'],'hsl(160 100% 40%)');
    assert.equal(vars['--_arise-tactical-stock-bracket'],vars['--th-bracket']);
    assert.equal(vars['--_arise-tactical-stock-pip'],vars['--th-pip']);
    for(const version of ['default','angular-corner','neon','honey-comb'] as const)assert.ok(!Object.keys(createVariantCssVariables(variant,version)).some(k=>k.startsWith('--th-card-default-')||k.startsWith('--_arise-tactical-stock-')));
  }
  const t=createVariantCssVariables('success-soft','tactical-hud');
  assert.deepEqual([t['--th-card-default-foreground'],t['--th-card-default-bracket'],t['--th-card-default-pip']],['initial','initial','initial']);
});

test('only stock raw marks enter the independent adaptive scopes; legacy raw and forced colors survive without style queries',async()=>{
  const input=readFileSync(new URL('../card-brackets.css',import.meta.url),'utf8');
  const css=(await compile(input+'\n@tailwind utilities;')).build([]);
  const scopes=[...css.matchAll(/@container style\((--th-(?:bracket|pip)):\s*var\((--_arise-tactical-stock-(?:bracket|pip))\)\)\s*\{\s*([^{}]+\S)\s*\{\s*([^{}]+)\}\s*\}/g)];
  assert.deepEqual(scopes.map(([,raw,stock,selector,paint])=>[raw,stock,selector.trim(),paint.trim()]),[
    ['--th-bracket','--_arise-tactical-stock-bracket','.arise-tactical-card-default-bracket > [data-tactical-corner]',
      'border-color: var(--th-card-default-bracket, var(--th-bracket));'],
    ['--th-pip','--_arise-tactical-stock-pip','.arise-tactical-card-default-pip > [data-tactical-pip]',
      'background-color: var(--th-card-default-pip, var(--th-pip));'],
  ]);
  const legacy=scopes.reduce((rest,[scope])=>rest.replace(scope,''),css);
  assert.doesNotMatch(legacy,/--th-card-default-(?:bracket|pip)/);
  assert.match(legacy,/border: 0 solid var\(--th-bracket\)/);
  assert.match(legacy,/background-color: var\(--th-pip\)/);
  const forced=legacy.slice(legacy.indexOf('@media (forced-colors: active)'));
  assert.match(forced,/border-color: CanvasText/);
  assert.match(forced,/background-color: CanvasText/);
});

test('default browser state oracle rejects faded fill, nonnative owner, and missing or low-contrast mark roles',async()=>{
  const {assertTacticalDefaultNativeState}=await import('../../../../../scripts/tactical-default-card-browser.mjs');
  const surface=[6,182,212],ink=[0,0,0],rgba=[0,0,0,255];
  const widths=[['2px','0px','0px','2px'],['2px','2px','0px','0px'],['0px','0px','2px','2px'],['0px','2px','2px','0px']];
  const marks=[...['tl','tr','bl','br'].map((part,i)=>({kind:'corner',part,pointer:'none',paint:rgba,widths:widths[i]})),
    ...['top','right','bottom','left'].map(part=>({kind:'pip',part,pointer:'none',paint:rgba}))];
  const box=[20,30,276,130];
  const valid={tag:'DIV',role:'button',tabIndex:'0',type:'default',variant:'primary',ref:'DIV',connected:true,filter:'none',opacity:'1',clip:'none',
    forced:false,layerPointer:'none',hidden:'true',ink:rgba,glyphInk:rgba,back:[10,14,20,255],fill:[...surface,204],marks,box,layerBox:box};
  const verify=(state:typeof valid)=>assertTacticalDefaultNativeState(state,'primary',surface,ink,ink,ink,'synthetic controlled state');
  assert.ok(verify(valid).contrast>=4.5);
  for(const mutation of [{tag:'BUTTON'},{fill:[...surface,13]},{glyphInk:[6,182,212,255]},
    {marks:marks.slice(0,-1)},{marks:marks.map(m=>m.kind==='pip'?{...m,paint:[0,204,136,255]}:m)},
    {marks:marks.map((m,i)=>i===0?{...m,widths:['0px','0px','0px','2px']}:m)}])
    assert.throws(()=>verify({...valid,...mutation}),/native|physical|ink|surface|paint|dimensions/);
});
