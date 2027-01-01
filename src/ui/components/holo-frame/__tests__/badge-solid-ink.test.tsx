import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import * as React from 'react';
import { renderToPipeableStream, renderToStaticMarkup } from 'react-dom/server';
import { compile } from 'tailwindcss';
import PublicBadge from '@/ui/handlers/badge';
import { renderPipeableToString } from '@/ui/core/__tests__/render-pipeable';
import { VariantStyleProvider, createVariantCssVariables } from '@/ui/core/variant-style-provider';
import { VARIANTS } from '@/ui/types/common';
import { Badge } from '../badge';

const marker = 'arise-holo-solid-badge-ink';
const rules = (names: string[]) => [...new Set(names.filter(Boolean))];
const classes = (html: string, id: string) => {
  const host = [...html.matchAll(/<div\b[^>]*>/g)].find(([tag]) => tag.includes('id="'+id+'"'))?.[0];
  assert.ok(host, 'native badge DIV missing');
  return (host.match(/\bclass="([^"]*)"/)?.[1] ?? '').replaceAll('&amp;', '&').split(/\s+/);
};
const source = () => {
  try { return readFileSync(new URL('../badge-solid-ink.css', import.meta.url), 'utf8'); }
  catch (error) { if ((error as NodeJS.ErrnoException).code === 'ENOENT') return ''; throw error; }
};
const rgb = (value: string) => {
  if (/^#[0-9a-f]{6}$/i.test(value)) return [1,3,5].map(i=>parseInt(value.slice(i,i+2),16)/255);
  const match=/^hsl\(([\d.]+) ([\d.]+)% ([\d.]+)%\)$/.exec(value);
  assert.ok(match,'expected an authored opaque color');
  const [h,s,l]=match.slice(1).map(Number);const L=l/100,A=s/100*Math.min(L,1-L);
  return [0,8,4].map(n=>{const k=(n+h/30)%12;return L-A*Math.max(-1,Math.min(k-3,9-k,1));});
};
const luminance=(color:string)=>rgb(color).reduce((s,v,i)=>s+[.2126,.7152,.0722][i]*(v<=.04045?v/12.92:((v+.055)/1.055)**2.4),0);
const contrast=(a:string,b:string)=>{const x=luminance(a),y=luminance(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);};

test('Holo Frame solid status ink contrasts with the actual opaque scanline fill', async()=>{
  const html=await renderPipeableToString(<VariantStyleProvider version="holo-frame" variant="default">
    <PublicBadge id="holo-stock" version="holo-frame" type="solid" variant="default">Ready</PublicBadge>
  </VariantStyleProvider>,renderToPipeableStream);
  const names=classes(html,'holo-stock');
  const css=(await compile(source()+'\n@layer utilities { @tailwind utilities; }')).build(rules(names));
  assert.match(css,/background-color: var\(--hf-scanline\);/);
  assert.match(css,/border-color: var\(--hf-border-main\);/);
  assert.match(css,/border-width: 1px;/);
  const owned=names.includes(marker)&&css.match(/:where\(\.arise-holo-solid-badge-ink\[data-type="solid"\]\)\s*\{\s*color:\s*(#[\da-f]{6});/i);
  const previous=names.includes('text-[var(--hf-scanline)]')&&css.includes('color: var(--hf-scanline);');
  assert.ok(owned||previous,'expected the real stock ink declaration');
  for(const role of VARIANTS){
    const tokens=createVariantCssVariables(role,'holo-frame'),fill=tokens['--hf-scanline'];
    assert.equal(fill,'hsl(193 100% 50%)','the actual authored Holo scanline remains the solid fill');
    const ink=owned?owned[1]:fill;
    const value=contrast(ink,fill);
    assert.ok(value>=4.5,role+' Holo stock solid small text contrast '+value.toFixed(3));
  }
  assert.ok(!previous,'stock solid no longer sets text to its own scanline fill');
  assert.match(css,/@layer components\s*\{\s*:where\(/,'component paint yields before ordinary caller utilities');
});

test('Holo solid default remains a native removable host with caller ink and geometry intact',()=>{
  const style={color:'#112233',backgroundColor:'#ddeeff',borderWidth:3};
  const ref=React.createRef<HTMLDivElement>();
  const html=renderToStaticMarkup(<Badge id="caller" type="solid" role="status" style={style} ref={ref}
    className="text-white bg-black text-lg caller-owned" removable>Ready</Badge>);
  assert.match(html,/role="status" tabindex="0" data-type="solid"/);
  assert.match(html,/style="color:#112233;background-color:#ddeeff;border-width:3px"/);
  assert.ok(classes(html,'caller').join(' ').includes('text-white bg-black text-lg caller-owned'));
  assert.match(html,/<button type="button"[^>]*>[\s\S]*stroke="currentColor"[\s\S]*>Remove<\/span><\/button>/);
  type Leaf = React.ComponentProps<typeof Badge>;
  const render=(Badge as unknown as {render(props:Leaf, ref:React.Ref<HTMLDivElement>):React.ReactElement<{style?:React.CSSProperties,ref?:React.Ref<HTMLDivElement>}>}).render;
  const base=render({type:'solid',style,children:'Ready'},ref);
  assert.equal(base.props.ref,ref);
  assert.equal(base.props.style,style);
});

test('Holo ordinary non-solid and explicit semantic fills do not use stock solid ink',()=>{
  for(const type of ['default','outline','inverse','disabled','unstyled'] as const){
    const html=renderToStaticMarkup(<Badge id="other" type={type}>Other</Badge>);
    assert.ok(!classes(html,'other').includes(marker),type);
  }
  for(const variant of ['destructive','success','warning']){
    const html=renderToStaticMarkup(<Badge id="semantic" type="solid" variant={variant}>Other</Badge>);
    const names=classes(html,'semantic');
    assert.ok(!names.includes(marker),variant);
    assert.ok(names.some(name=>name.startsWith('data-[type=solid]:bg-')),variant);
  }
  const raw=renderToStaticMarkup(<Badge id="raw" type="unstyled" style={{color:'#112233'}}>Raw</Badge>);
  assert.match(raw,/style="color:#112233"/);
});

test('physical native Holo oracle rejects missing low-contrast glyph, changed fill and stale restoration',async()=>{
  const {assertHoloBadgeGlyphPixels}=await import('../../../../../scripts/holo-badge-solid-ink-browser.mjs');
  const fill=[0,200,255],ink=[10,14,20];
  const quiet=Array.from({length:40},()=>fill.slice());
  const natural=quiet.map((p,i)=>i<8?ink.slice():p.slice());
  assert.equal(assertHoloBadgeGlyphPixels(natural,quiet,structuredClone(natural),fill,ink,quiet).contrasting,8);
  assert.throws(()=>assertHoloBadgeGlyphPixels(quiet,quiet,quiet,fill,ink,quiet),/physically contrasting/);
  const weak=quiet.map((p,i)=>i<8?[3,145,195]:p.slice());
  assert.throws(()=>assertHoloBadgeGlyphPixels(weak,quiet,structuredClone(weak),fill,ink,quiet),/physically contrasting/);
  const dirty=structuredClone(quiet);dirty[39]=[33,88,133];
  assert.throws(()=>assertHoloBadgeGlyphPixels(natural,dirty,structuredClone(natural),fill,ink,dirty),/changed the opaque badge fill/);
  assert.throws(()=>assertHoloBadgeGlyphPixels(natural,quiet,quiet,fill,ink,quiet),/did not restore/);
  assert.throws(()=>assertHoloBadgeGlyphPixels(natural,quiet,natural,fill,fill,quiet),/do not contrast/);
});

test('physical native Holo oracle accepts actual channel-dependent edge colors, not unrelated paint',async()=>{
  const {assertHoloBadgeGlyphPixels}=await import('../../../../../scripts/holo-badge-solid-ink-browser.mjs');
  const fill=[0,200,255],ink=[10,14,20];
  const quiet=Array.from({length:40},()=>fill.slice());
  // First twelve divergent LCD-edge RGB samples from the real 1440px
  // System New badge on the opaque fill (normal PR CI). Five of these
  // pixels physically meet 4.5:1. Fill-only padding is a unit fixture,
  // not a substitute for the complete original browser crop.
  const fringe=[[0,200,225],[3,72,34],[9,48,122],[0,194,218],[4,60,34],[9,66,166],
    [0,182,188],[6,37,20],[7,118,218],[0,153,115],[7,112,210],[0,200,232]];
  const natural=quiet.map((p,i)=>fringe[i]?.slice()??p.slice());
  assert.equal(assertHoloBadgeGlyphPixels(natural,quiet,structuredClone(natural),fill,ink,quiet).contrasting,5);
  const outside=structuredClone(natural);outside[1]=[40,72,34];
  assert.throws(()=>assertHoloBadgeGlyphPixels(outside,quiet,structuredClone(outside),fill,ink,quiet),/unrelated paint/);
});

test('physical native Holo oracle requires independent ink-only quiet, including same-gamut decoration',async()=>{
  const {assertHoloBadgeGlyphPixels}=await import('../../../../../scripts/holo-badge-solid-ink-browser.mjs');
  const fill=[0,200,255],ink=[10,14,20];
  const quiet=Array.from({length:40},()=>fill.slice());
  const natural=quiet.map((p,i)=>i<8?ink.slice():p.slice());
  // An in-gamut decoration that disappears on whole-span hide but
  // persists when only text fill is made transparent must still fail.
  const decorated=structuredClone(quiet);decorated[1]=ink.slice();
  assert.throws(()=>assertHoloBadgeGlyphPixels(natural,quiet,structuredClone(natural),fill,ink,decorated),/ink-only quiet/);
  assert.throws(()=>assertHoloBadgeGlyphPixels(natural,quiet,structuredClone(natural),fill,ink,quiet.slice(1)),/ink-only quiet/);
  assert.throws(()=>assertHoloBadgeGlyphPixels(natural,quiet,structuredClone(natural),fill,ink),/ink-only quiet/);
});

test('physical native Holo oracle retains actual contrast on a forced system black/white pair',async()=>{
  const {assertHoloBadgeGlyphPixels}=await import('../../../../../scripts/holo-badge-solid-ink-browser.mjs');
  const fill=[255,255,255],ink=[0,0,0];
  const quiet=Array.from({length:40},()=>fill.slice());
  const natural=quiet.map((p,i)=>i<6?[12,45,80]:p.slice());
  assert.equal(assertHoloBadgeGlyphPixels(natural,quiet,structuredClone(natural),fill,ink,quiet).contrasting,6);
  const weak=quiet.map((p,i)=>i<8?[170,190,220]:p.slice());
  assert.throws(()=>assertHoloBadgeGlyphPixels(weak,quiet,structuredClone(weak),fill,ink,quiet),/physically contrasting/);
});

test('forced Holo glyph witness requires same-node system paint and restores every control',async context=>{
  const {assertGalleryHoloSolidBadge}=await import('../../../../../scripts/holo-badge-solid-ink-browser.mjs');
  const report=context.mock.method(console,'log',()=>{});
  const diagnostic=context.mock.method(console,'error',()=>{});
  for(const fault of ['none','system-pixel','system-role','system-capture','quiet-pixel'] as const){
    let width=1440,forced=false,reduced=false;
    const style=new Map<string,string>(),frames:string[]=[],crop:number[][][]=[];
    const text={style:{
      getPropertyValue:(key:string)=>style.get(key)??'',
      setProperty:(key:string,value:string,priority:string)=>{assert.equal(priority,'important');style.set(key,value);},
      removeProperty:(key:string)=>style.delete(key),
    }};
    const document={querySelector:()=>({querySelector:()=>text,scrollIntoView:()=>{}})};
    const fill=()=>forced?[255,255,255,255]:[0,200,255,255];
    const ink=()=>forced?[0,0,0,255]:[10,14,20,255];
    const commit='-webkit-text-fill-color',stock=[10,14,20,255];
    const evaluate=async(expression:string)=>{
      if(expression.startsWith('!!document.querySelector'))return true;
      if(expression.startsWith('(async function extractPng'))return crop.at(-1);
      if(expression.startsWith('(function state')){
        const value=style.get(commit),textFill=value==='transparent'?[0,0,0,0]:
          value==='CanvasText'&&fault!=='system-role'?ink():stock;
        return {host:1,text:2,tag:'DIV',role:null,kind:'solid',label:'New',visibility:style.get('visibility')??'visible',
          display:'inline-flex',bgImage:'none',clip:'none',radius:'0px',widths:Array(4).fill('1px'),
          box:[1,1,52,25],glyph:[6,4,46,22],fill:fill(),ink:ink(),textFill,labelFill:[0,0,0,0],
          forcedColorAdjust:style.get('forced-color-adjust')??'auto',
          glyphSource:{plainText:true,pseudos:['none','none'],shadow:'none',stroke:'0px',opacity:'1',filter:'none',blend:'normal'},
          system:[fill(),ink()],ancestors:[['1','none','normal','visible','none']],
          viewport:[width,900],width,dpr:1,hit:true,forced,reduced,pending:false,ref:null};
      }
      return Function('document','return '+expression)(document);
    };
    const observation=assertGalleryHoloSolidBadge({
      evaluate,viewport:async(w:number)=>{width=w;},
      setMedia:async(f:boolean,r:boolean)=>{forced=f;reduced=r;},
      settle:async()=>{},poll:async(_label:string,read:()=>Promise<unknown>)=>read(),
      send:async(method:string)=>{
        assert.equal(method,'Page.captureScreenshot');
        const value=style.get(commit),mode=style.has('visibility')?'hidden':value??'natural';
        frames.push(`${width}/${forced}/${mode}`);
        if(mode==='CanvasText'){assert.equal(style.size,1);if(fault==='system-capture')throw Error('capture fault');}
        if(mode==='transparent'&&forced)assert.deepEqual([...style.entries()],
          [[commit,'transparent'],['forced-color-adjust','none'],['color','CanvasText']]);
        const foreground=mode==='natural'||mode==='CanvasText'||mode==='transparent'&&forced&&fault==='quiet-pixel';
        crop.push(Array.from({length:36},(_,i)=>foreground&&i<8?
          (i===7&&mode==='CanvasText'&&fault==='system-pixel'?[1,0,0]:ink().slice(0,3)):fill().slice(0,3)));
        return {data:'actual-capture-placeholder'};
      },
    });
    if(fault==='none'){
      await observation;
      assert.deepEqual(frames,[[1440,false],[320,false],[320,true]].flatMap(([w,f])=>
        ['natural',...(f?['CanvasText']:[]),'transparent','hidden','natural'].map(mode=>`${w}/${f}/${mode}`)));
      assert.equal(report.mock.callCount(),1);
    } else {
      await assert.rejects(observation,{none:/unreachable/,'system-pixel':/differs from explicit CanvasText/,
        'system-role':/host or layout changed before/,'system-capture':/capture fault/,'quiet-pixel':/ink-only quiet/}[fault]);
      if(fault==='system-pixel'){
        assert.equal(diagnostic.mock.callCount(),1);
        assert.match(String(diagnostic.mock.calls[0].arguments[0]),/"difference":7,"natural":\[0,0,0\],"explicit":\[1,0,0\]/);
        assert.deepEqual(frames.slice(-2),['320/true/natural','320/true/CanvasText']);
      }
    }
    assert.deepEqual([...style],[],'all local control inline styles restored');
    assert.deepEqual([width,forced,reduced],[1440,false,false],'media and viewport restored even on failure');
  }
});
