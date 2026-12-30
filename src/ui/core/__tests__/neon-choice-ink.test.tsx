import assert from 'node:assert/strict';
import test from 'node:test';
import { compile } from 'tailwindcss';
import { renderToPipeableStream } from 'react-dom/server';
import type { CSSProperties, ReactElement } from 'react';
import Checkbox from '../../handlers/checkbox';
import Tabs from '../../handlers/tabs';
import { ColorProvider } from '../../providers/ColorProvider';
import { useColors } from '../../hooks/useColorTheme';
import { VARIANT_OPTIONS } from '../../config/variants';
import { getVariantColors } from '../handler-factory';
import { VariantStyleProvider, createVariantCssVariables } from '../variant-style-provider';
import { renderPipeableToString } from './render-pipeable';

const render=(element:ReactElement)=>renderPipeableToString(element,renderToPipeableStream);
function tag(html:string,id:string) {
  const nodes=[...html.matchAll(/<[\w-]+\b[^>]+>/g)].map(m=>m[0]).filter(t=>t.includes('id="'+id+'"'));
  assert.equal(nodes.length,1,id+' exact native host');
  return nodes[0];
}
function classes(html:string,id:string) {
  const result=tag(html,id).match(/\bclass="([^"]*)"/)?.[1];
  assert.ok(result,id);
  return result.replaceAll('&amp;','&').replaceAll('&quot;','"').split(/\s+/);
}
const compiled=new Map<string,Promise<string>>();
function cssFor(items:string[]) {
  const key=items.join(' ');
  if(!compiled.has(key))compiled.set(key,compile('@tailwind utilities;').then(c=>c.build(items)));
  return compiled.get(key)!;
}
async function role(items:string[],property:'color'|'background-color',state?:'active'|'checked') {
  const candidates=items.filter(c=>state?c.startsWith('data-[state='+state+']:'):!c.startsWith('data-['));
  const css=await cssFor(candidates);
  const match=[...css.matchAll(new RegExp('^\\s*'+property+': var\\((--ne-[\\w-]+)\\);$','gm'))];
  assert.equal(match.length,1,property+' '+state+' '+css);
  if(state)assert.ok(css.includes('&[data-state="'+state+'"]'),css);
  return match[0][1];
}
function tokens(html:string) {
  return Object.fromEntries([...html.matchAll(/(--ne-[\w-]+):([^;"]+)/g)].map(([,key,value])=>[key,value]));
}
function resolve(vars:Record<string,string>,name:string): string|undefined {
  const visited=new Set<string>();
  let value=vars[name];
  while(value?.startsWith('var(')) {
    const alias=/^var\((--[\w-]+)\)$/.exec(value)?.[1];
    if(!alias||visited.has(alias))return undefined;
    visited.add(alias);value=vars[alias];
  }
  return value;
}
function relativeLuminance(hex:string|undefined) {
  if(!hex||!/^#[0-9a-f]{6}$/i.test(hex))return undefined;
  return [1,3,5].reduce((sum,i,index)=>{
    const v=parseInt(hex.slice(i,i+2),16)/255;
    return sum+[.2126,.7152,.0722][index]*(v<=.04045?v/12.92:((v+.055)/1.055)**2.4);
  },0);
}
function contrast(a:string|undefined,b:string|undefined) {
  const x=relativeLuminance(a),y=relativeLuminance(b);
  return x===undefined||y===undefined?undefined:(Math.max(x,y)+.05)/(Math.min(x,y)+.05);
}
function RootTokenScope({children}:{children:ReactElement}) {
  const {variables}=useColors();
  return <section id="root-token-scope" style={variables as CSSProperties}>{children}</section>;
}
function Choices({variant='default',effects='off'}:{variant?:typeof VARIANT_OPTIONS[number],effects?:'on'|'off'}) {
  return <>
    <Checkbox version="neon" variant={variant} effects={effects} id="checked" defaultChecked aria-label="Checked"/>
    <Checkbox version="neon" variant={variant} effects={effects} id="unchecked" aria-label="Unchecked"/>
    <Checkbox version="neon" variant={variant} effects={effects} id="disabled-choice" disabled defaultChecked aria-label="Disabled choice"/>
    <Tabs version="neon" variant={variant} effects={effects} defaultValue="a">
      <Tabs.List id="list">
        <Tabs.Trigger id="selected" value="a">Current</Tabs.Trigger>
        <Tabs.Trigger id="inactive" value="b">Other</Tabs.Trigger>
        <Tabs.Trigger id="disabled-tab" value="c" disabled>Blocked</Tabs.Trigger>
      </Tabs.List>
      <Tabs.Content value="a">Current pane</Tabs.Content>
      <Tabs.Content value="b">Other pane</Tabs.Content>
    </Tabs>
  </>;
}
const opaqueVariants=VARIANT_OPTIONS.filter(v=>!v.endsWith('-soft'));
test('public Neon default and ten opaque gallery variants have readable actual selected and inactive native choices', {timeout:60000}, async()=>{
  const failures:string[]=[];
  const scopes:Array<['root'|'gallery',string,ReactElement]>=[
    ...(['cyan','dark'] as const).map(theme=>['root',theme,<ColorProvider defaultTheme={theme}><RootTokenScope><Choices/></RootTokenScope></ColorProvider>] as ['root',string,ReactElement]),
    ...opaqueVariants.map(variant=>['gallery',variant,<VariantStyleProvider version="neon" variant={variant}><Choices variant={variant}/></VariantStyleProvider>] as ['gallery',string,ReactElement]),
  ];
  for(const [kind,name,element] of scopes) {
    const html=await render(element);assert.doesNotMatch(html,/Failed to load/);
    const vars=tokens(html),base=kind+' '+name;
    const list=classes(html,'list'),selected=classes(html,'selected'),checked=classes(html,'checked'),inactive=classes(html,'inactive');
    assert.match(tag(html,'list'),/\brole="tablist"/);
    assert.match(tag(html,'selected'),/^<button\b.*\brole="tab".*\baria-selected="true"/);
    assert.match(tag(html,'inactive'),/^<button\b.*\brole="tab".*\baria-selected="false"/);
    assert.match(tag(html,'disabled-tab'),/\bdisabled=""/);
    assert.match(tag(html,'checked'),/^<button\b.*\brole="checkbox".*\baria-checked="true"/);
    assert.match(tag(html,'unchecked'),/\baria-checked="false"/);
    assert.match(tag(html,'disabled-choice'),/\bdisabled=""/);
    const selectedButton=[...html.matchAll(/<button\b[^>]*>[\s\S]*?<\/button>/g)].map(m=>m[0]).find(t=>t.includes('id="checked"'));
    assert.match(selectedButton??'',/<svg\b[^>]*stroke="currentColor"/);
    for(const id of ['selected','inactive','checked','unchecked'])assert.match(tag(html,id),/\btype="button"/);
    const selectedFg=await role(selected,'color','active'),selectedBg=await role(selected,'background-color','active');
    const checkedFg=await role(checked,'color','checked'),checkedBg=await role(checked,'background-color','checked');
    const listBg=await role(list,'background-color'),listFg=await role(list,'color');
    assert.equal(selectedBg,'--ne-primary');assert.equal(checkedBg,'--ne-primary');assert.equal(listBg,'--ne-bg');
    // The inactive button has only a conditional selected color. Its resting
    // paint is inherited from the actual list backing, not a guessed palette.
    assert.ok(!inactive.some(c=>c.startsWith('text-[')||c.startsWith('[:where(&)]:text-[')));
    for(const [label,fg,bg,min] of [
      ['selected label',selectedFg,selectedBg,4.5],
      ['checked indicator',checkedFg,checkedBg,3],
      ['inactive label',listFg,listBg,4.5],
    ] as const) {
      const a=resolve(vars,fg),b=resolve(vars,bg),r=contrast(a,b);
      if(r===undefined||r<min)failures.push(base+' '+label+': '+(r===undefined?'unresolved '+fg:r.toFixed(2)+':1'));
    }
    if(kind==='gallery') {
      const color=getVariantColors(name as typeof VARIANT_OPTIONS[number]);
      assert.equal(vars['--ne-primary'],color.accent?.primary||color.base||'#06b6d4');
      assert.equal(vars['--ne-bg'],color.background||'#0a0b14');
      assert.equal(vars['--ne-text'],color.foreground||color.text||'#ffffff');
    }
    const marker=await cssFor(selected.filter(x=>x.includes('underline')||x.includes('decoration-')));
    if(!marker.includes('&[data-state="active"]')||!marker.includes('text-decoration-line: underline;')||
       !marker.includes('text-decoration-thickness: 2px;')||!marker.includes('text-underline-offset: 4px;')) {
      failures.push(base+' missing selected-only underline independent of equal fill');
    }
    assert.ok(selected.includes('arise-forced-focus')&&selected.includes('disabled:opacity-50'));
    assert.ok(checked.includes('disabled:opacity-50'));
  }
  assert.deepEqual(failures,[]);
});


test('Neon native choices preserve explicit selected-state caller utilities, list Slot ownership and inline ink',async()=>{
  const markup=await render(<>
    <Checkbox version="neon" id="caller-check" defaultChecked aria-label="Caller check"
      className="data-[state=checked]:text-[#123456] outline-2" />
    <Checkbox version="neon" id="caller-important" defaultChecked aria-label="Important choice"
      className="data-[state=checked]:text-[#abcdef]!" />
    <Checkbox version="neon" id="caller-inline" defaultChecked aria-label="Inline choice" style={{color:'#334455'}} />
    <Tabs version="neon" defaultValue="a">
      <Tabs.List asChild className="text-[#112233]">
        <section id="caller-list" className="text-[#aabbcc]" style={{color:'#ddeeff'}}>
          <Tabs.Trigger value="a" asChild>
            <button id="caller-child" type="button" className="data-[state=active]:text-[var(--aaa-ink)] no-underline"
              style={{'--aaa-ink':'#123456'} as CSSProperties}>Choice</button>
          </Tabs.Trigger>
          <Tabs.Trigger value="b" id="caller-other" className="text-[#abcdef]">Other</Tabs.Trigger>
        </section>
      </Tabs.List>
    </Tabs>
    <Tabs version="neon" defaultValue="a">
      <Tabs.List>
        <Tabs.Trigger id="caller-parent" value="a" className="data-[state=active]:text-[#123456]">Parent</Tabs.Trigger>
      </Tabs.List>
    </Tabs>
  </>);
  assert.match(tag(markup,'caller-list'),/^<section\b.*\brole="tablist"/);
  assert.match(tag(markup,'caller-list'),/color:#ddeeff/);
  for(const value of ['text-[#112233]','text-[#aabbcc]','[:where(&)]:text-[var(--ne-choice-surface-foreground)]'])
    assert.ok(classes(markup,'caller-list').includes(value));
  const ordinary=await cssFor(classes(markup,'caller-list').filter(c=>c.includes('text-[')));
  assert.match(ordinary,/:where\(&\)\s*\{\s*color: var\(--ne-choice-surface-foreground\);/);
  assert.ok(ordinary.includes('color: #112233;')&&ordinary.includes('color: #aabbcc;'));
  const cases=[['caller-check','checked','data-[state=checked]:text-[#123456]'],
    ['caller-parent','active','data-[state=active]:text-[#123456]'],
    ['caller-child','active','data-[state=active]:text-[var(--aaa-ink)]']] as const;
  for(const [id,state,requested] of cases) {
    const items=classes(markup,id);
    assert.ok(items.includes(requested),id);
    assert.ok(!items.includes('data-[state='+state+']:text-[var(--ne-choice-selected-foreground)]'),id+' explicit same-state caller must win');
    assert.match(tag(markup,id),/^<button\b.*\btype="button"/);
    const css=await cssFor(items.filter(c=>c===requested));
    assert.match(css,/color: (?:#123456|var\(--aaa-ink\));/);
  }
  assert.ok(classes(markup,'caller-check').includes('outline-2'));
  assert.match(tag(markup,'caller-child'),/--aaa-ink:#123456/);
  assert.ok(classes(markup,'caller-child').includes('no-underline'));
  const marker=await cssFor(classes(markup,'caller-child').filter(c=>c.includes('underline')||c.includes('decoration-')));
  assert.match(marker,/&\[data-state="active"\]\s*\{\s*:where\(&\)\s*\{\s*text-decoration-line: underline;/);
  assert.match(marker,/text-decoration-line: none;/);
  assert.match(tag(markup,'caller-inline'),/color:#334455/);
  const important=await cssFor(classes(markup,'caller-important').filter(c=>c.startsWith('data-[state=checked]:text-')));
  assert.match(important,/color: #abcdef !important;/);
  // An ordinary text override on the trigger retains the former selected-state
  // cascade; only a same-state override or inline color replaces selected ink.
  assert.ok(classes(markup,'caller-other').includes('text-[#abcdef]'));
  assert.ok(classes(markup,'caller-other').includes('data-[state=active]:text-[var(--ne-choice-selected-foreground)]'));
});

test('Neon unknown translucent soft fills retain authored text without an opaque contrast promise or foreign-family token changes',()=>{
  for(const variant of VARIANT_OPTIONS.filter(v=>v.endsWith('-soft'))) {
    const vars=createVariantCssVariables(variant,'neon');
    assert.equal(relativeLuminance(vars['--ne-primary']),undefined);
    assert.equal(relativeLuminance(vars['--ne-bg']),undefined);
    assert.equal(vars['--ne-choice-selected-foreground'],vars['--ne-text']);
    assert.equal(vars['--ne-choice-surface-foreground'],vars['--ne-text']);
  }
  for(const version of ['default','quantum-gate','tactical-hud','terminal-window'] as const)
    for(const variant of VARIANT_OPTIONS) {
      const vars=createVariantCssVariables(variant,version);
      assert.equal(vars['--ne-choice-selected-foreground'],undefined);
      assert.equal(vars['--ne-choice-surface-foreground'],undefined);
    }
});


test('Neon native browser oracle rejects equal-fill invisible text, missing marker and unrelated physical pixels',async()=>{
  const {assertNeonChoicePaint,assertNeonUnderlinePixels}=await import('../../../../scripts/neon-choice-ink-browser.mjs');
  const fill=[6,182,212,255],ink=[0,0,0,255];
  const base={tag:'BUTTON',type:'button',visible:true,disabled:false,forced:false,opacity:'1',
    color:ink,background:fill,fill,selectedInk:ink,surface:fill,surfaceInk:ink,
    role:'tab',state:'active',selected:'true',
    decoration:{line:'underline',thickness:'2px',offset:'4px',color:ink}};
  assert.ok(assertNeonChoicePaint(base,'selected')>=4.5);
  assert.throws(()=>assertNeonChoicePaint({...base,color:fill,selectedInk:fill,decoration:{...base.decoration,color:fill}},'selected'),/ratio/);
  assert.throws(()=>assertNeonChoicePaint({...base,decoration:{...base.decoration,line:'none'}},'selected'));
  const inactive={...base,state:'inactive',selected:'false',background:[0,0,0,0],
    list:{role:'tablist',color:ink,background:fill},decoration:{...base.decoration,line:'none'}};
  assert.ok(assertNeonChoicePaint(inactive,'inactive')>=4.5);
  assert.throws(()=>assertNeonChoicePaint({...inactive,color:[255,255,255,255],surfaceInk:[255,255,255,255],list:{...inactive.list,color:[255,255,255,255]}},'inactive'),/ratio/);
  const checked={...base,role:'checkbox',state:'checked',checked:'true',indicator:{stroke:ink,strokeOpacity:'1',opacity:'1'}};
  assert.ok(assertNeonChoicePaint(checked,'checkbox')>=3);
  assert.throws(()=>assertNeonChoicePaint({...checked,indicator:{...checked.indicator,stroke:fill}},'checkbox'));
  const width=12,height=4,backing=fill.slice(0,3),foreground=ink.slice(0,3);
  const make=(marker:number[]|null)=>({width,height,pixels:Array.from({length:width*height},(_,i)=>
    [...(marker&&Math.floor(i/width)===2&&i%width>=1&&i%width<=10?marker:backing),255]).flat()});
  const a=make(foreground),b=make(null);
  const valid=assertNeonUnderlinePixels(a,b,a,foreground,backing,'actual marker model');
  assert.ok(valid.longest>=4&&valid.min>=3);
  assert.throws(()=>assertNeonUnderlinePixels(a,a,a,foreground,backing,'unchanged image'),/underline pixels/);
  const unrelated=make([255,0,255]);
  assert.throws(()=>assertNeonUnderlinePixels(unrelated,b,unrelated,foreground,backing,'wrong ink'),/underline pixels/);
  assert.throws(()=>assertNeonUnderlinePixels(a,b,make([255,255,255]),foreground,backing,'drift'),/drift/);
  const tooLow=make([5,150,180]);
  assert.throws(()=>assertNeonUnderlinePixels(tooLow,b,tooLow,foreground,backing,'too little coverage'),/underline pixels/);
});

test('forced Neon state preserves actual system ink/focus and permits only decoration-line hide, not computed decoration-color equality',async()=>{
  const {assertNeonForcedState,assertNeonForcedMarkerPeer}=await import('../../../../scripts/neon-choice-ink-browser.mjs');
  const black=[0,0,0,255],authored=[5,5,8,255],highlight=[5,0,72,204];
  const a={tag:'BUTTON',type:'button',role:'tab',state:'active',selected:'true',visible:true,disabled:false,ref:'BUTTON',
    focus:true,focusVisible:true,forced:true,forcedAdjust:'auto',opacity:'1',color:black,
    decoration:{line:'underline',thickness:'2px',offset:'4px',color:authored},
    forcedWitness:{sameHost:true,systemInk:black,systemHighlight:highlight,
      outline:{style:'solid',width:'2px',offset:'2px',color:highlight},
      raw:{filter:'none',textDecorationStyle:'solid'},styleAttribute:null,inline:[]},
    box:[4,4,100,32],textBox:[18,10,86,25]};
  // Actual Chrome receipt: authored CSSOM decorationColor is not its forced
  // used-value. It must not stand in for the physical marker comparison.
  assert.doesNotThrow(()=>assertNeonForcedState(a,true));
  const inactive={...a,state:'inactive',selected:'false',focus:false,focusVisible:false,
    decoration:{...a.decoration,line:'none'}};
  assert.doesNotThrow(()=>assertNeonForcedState(inactive,false));
  assert.throws(()=>assertNeonForcedState({...inactive,decoration:a.decoration},false));
  assert.throws(()=>assertNeonForcedState({...a,focusVisible:false},true));
  assert.throws(()=>assertNeonForcedState({...a,forcedWitness:{...a.forcedWitness,sameHost:false}},true));
  assert.throws(()=>assertNeonForcedState({...a,forcedWitness:{...a.forcedWitness,systemInk:[255,255,255,255]}},true));
  assert.throws(()=>assertNeonForcedState({...a,forcedWitness:{...a.forcedWitness,outline:{...a.forcedWitness.outline,color:authored}}},true));
  assert.throws(()=>assertNeonForcedState({...a,decoration:{...a.decoration,color:[5,5,8,0]}},true));
  const b={...a,decoration:{...a.decoration,line:'none'},forcedWitness:{...a.forcedWitness,
    styleAttribute:'text-decoration-line: none !important;',inline:[['text-decoration-line','none','important']]}};
  assert.doesNotThrow(()=>assertNeonForcedMarkerPeer(a,b));
  assert.throws(()=>assertNeonForcedMarkerPeer(a,a));
  assert.throws(()=>assertNeonForcedMarkerPeer(a,{...b,color:authored}));
  assert.throws(()=>assertNeonForcedMarkerPeer(a,{...b,box:[5,4,100,32]}));
  assert.throws(()=>assertNeonForcedMarkerPeer(a,{...b,focus:false}));
  assert.throws(()=>assertNeonForcedMarkerPeer(a,{...b,decoration:{...b.decoration,color:black}}));
  assert.throws(()=>assertNeonForcedMarkerPeer(a,{...b,forcedWitness:{...b.forcedWitness,inline:[...b.forcedWitness.inline,['color','red','important']]}}));
});

test('forced Neon underline physical oracle uses actual quiet button backing and independent system ink',async()=>{
  const {assertForcedNeonUnderlinePixels}=await import('../../../../scripts/neon-choice-ink-browser.mjs');
  const width=14,height=5,systemInk=[0,0,0,255],backing=[255,255,255];
  const bounds={left:0,right:13,start:2,end:12};
  const make=(marker:number[]|null,span=10)=>({width,height,pixels:Array.from({length:width*height},(_,i)=>
    [...(marker&&Math.floor(i/width)===2&&i%width>=2&&i%width<2+span?marker:backing),255]).flat()});
  const a=make(systemInk.slice(0,3)),b=make(null);
  const valid=assertForcedNeonUnderlinePixels(a,b,a,systemInk,bounds,'system used paint');
  assert.ok(valid.count>=6&&valid.longest>=4&&valid.min>=3);
  assert.throws(()=>assertForcedNeonUnderlinePixels(a,a,a,systemInk,bounds,'unchanged marker'),/underline pixels/);
  const unrelated=make([255,0,255]);
  assert.throws(()=>assertForcedNeonUnderlinePixels(unrelated,b,unrelated,systemInk,bounds,'wrong ink'),/underline pixels/);
  const narrow=make([0,0,0],3);
  assert.throws(()=>assertForcedNeonUnderlinePixels(narrow,b,narrow,systemInk,bounds,'short run'),/underline pixels/);
  const faint=make([90,90,90]);
  assert.throws(()=>assertForcedNeonUnderlinePixels(faint,b,faint,systemInk,bounds,'low coverage'),/underline pixels/);
  assert.throws(()=>assertForcedNeonUnderlinePixels(a,b,make([255,0,255]),systemInk,bounds,'A prime drift'),/drift/);
  const quietChanged={...b,pixels:[...b.pixels]};quietChanged.pixels[(2*width)*4]=0;
  assert.throws(()=>assertForcedNeonUnderlinePixels(a,quietChanged,a,systemInk,bounds,'quiet peer changed'),/quiet backing/);
  const fakeBacking=make([200,200,200]);
  assert.throws(()=>assertForcedNeonUnderlinePixels(a,fakeBacking,a,systemInk,bounds,'not actual quiet backing'),/underline pixels/);
  assert.throws(()=>assertForcedNeonUnderlinePixels(a,b,a,[0,0,0,0],bounds,'transparent system ink'));
  // A real OS alpha can be nonopaque. Coverage is relative to the expected
  // system color composited over the actual backing, not impossible full ink.
  const alphaInk=[0,0,0,204],alphaPaint=make([51,51,51]);
  assert.ok(assertForcedNeonUnderlinePixels(alphaPaint,b,alphaPaint,alphaInk,bounds,'system alpha').min>=3);
});

test('real Neon gallery uses only offered default/primary/secondary choices, with accent retained only in opaque source coverage',async()=>{
  const {NEON_GALLERY_CHOICES}=await import('../../../../scripts/neon-choice-ink-browser.mjs');
  assert.deepEqual(NEON_GALLERY_CHOICES.map(([variant]:[string,number[],number[]])=>variant),['default','primary','secondary']);
  const secondary=createVariantCssVariables('secondary','neon');
  assert.equal(secondary['--ne-primary'],'#475569');
  assert.equal(secondary['--ne-bg'],'#475569');
  assert.ok((contrast(secondary['--ne-choice-selected-foreground'],secondary['--ne-primary'])??0)>=4.5);
  assert.ok((contrast(secondary['--ne-choice-surface-foreground'],secondary['--ne-bg'])??0)>=4.5);
  assert.ok(opaqueVariants.includes('accent'));
});
