import assert from 'node:assert/strict';
import test from 'node:test';
import * as React from 'react';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { compile } from 'tailwindcss';
import { renderToPipeableStream, renderToStaticMarkup } from 'react-dom/server';
import { Checkbox } from '../../../src/ui/components/holo-frame/checkbox';
import PublicCheckbox from '../../../src/ui/handlers/checkbox';
import { createVariantCssVariables, VariantStyleProvider } from '../../../src/ui/core/variant-style-provider';
import { renderPipeableToString } from '../../../src/ui/core/__tests__/render-pipeable';

const requireTheme = createRequire(import.meta.url);
const baseTheme = readFileSync(requireTheme.resolve('tailwindcss/theme.css'), 'utf8');
const galleryTheme = readFileSync(new URL('../../../src/index.css', import.meta.url), 'utf8').match(/@theme\s*\{[^}]*\}/)?.[0];
assert.ok(galleryTheme, 'actual gallery Tailwind theme');
const cssFor = async (classes: string[]) => (await compile(baseTheme+'\n'+galleryTheme+'\n@tailwind utilities;')).build([...new Set(classes)]);
const attrs = (tag:string, name:string) => tag.match(new RegExp('\\s'+name+'="([^"]*)"'))?.[1];
const classes = (tag:string) => (attrs(tag,'class')??'').replaceAll('&amp;','&').split(/\s+/);
const host = (html:string) => {
  const tag=html.match(/<button\b[^>]*>/)?.[0]; assert.ok(tag,'actual native Checkbox button'); return tag;
};
const marks=(html:string)=>Array.from(html.matchAll(/<svg\b[^>]*>/g),m=>m[0]);
const stockTypes=['default','solid','outline'] as const;
const roles=['default','info','success','warning','destructive','primary','secondary','accent','neutral','inverse'] as const;
const bgGrid=[25,49,59];
function color(value:string):number[]{
  if(/^#[0-9a-f]{6}$/i.test(value))return [1,3,5].map(i=>parseInt(value.slice(i,i+2),16));
  const match=/^hsl\(([-\d.]+)\s+([\d.]+)%\s+([\d.]+)%\)$/.exec(value);
  assert.ok(match,'actual authored opaque color: '+value);
  const [h,s,l]=match.slice(1).map(Number),L=l/100,A=s/100*Math.min(L,1-L);
  return [0,8,4].map(n=>{const k=(n+h/30)%12;return 255*(L-A*Math.max(-1,Math.min(k-3,9-k,1)));});
}
const lum=(rgb:number[])=>rgb.map(v=>v/255).reduce((sum,v,i)=>sum+[.2126,.7152,.0722][i]*(v<=.04045?v/12.92:((v+.055)/1.055)**2.4),0);
const ratio=(a:number[],b:number[])=>{const x=lum(a),y=lum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);};
const selected=':where(&:is([data-state=checked],[data-state=indeterminate]))';
const weak=':where(&)';
const renderLazy=(node:React.ReactElement)=>renderPipeableToString(node,renderToPipeableStream);

test('native Holo stock filled checkbox ink contrasts on the actual static cyan in every opaque variant',async()=>{
  for(const visualType of stockTypes){
    const html=renderToStaticMarkup(<Checkbox visualType={visualType} defaultChecked/>);
    const tokens=classes(host(html)), css=await cssFor(tokens);
    assert.match(css,/background-color:\s*var\(--hf-border-main\)/,visualType+' original cyan selected fill');
    assert.ok(css.includes('color: #0a0e14;')||css.includes('color: var(--hf-bg);'),'real compiled selected ink');
    for(const role of roles){
      const vars=createVariantCssVariables(role,'holo-frame');
      const fill=color(vars['--hf-border-main']);
      const ink=color(css.includes('color: #0a0e14;')?'#0a0e14':vars['--hf-bg']);
      assert.ok(ratio(ink,fill)>=4.5,role+' '+visualType+' actual stock selected glyph contrast '+ratio(ink,fill).toFixed(3));
      assert.deepEqual(fill.map(Math.round),[0,221,255],role+' static source-authored Holo cyan');
      if(visualType==='default'){
        const dim=color(vars['--hf-border-dim']);
        const qualified=dim.map((v,i)=>v*.85+fill[i]*.15);
        assert.ok(ratio(qualified,bgGrid)>=3,'stock dim edge qualification on brightest bundled gallery grid');
      }
    }
    assert.ok(tokens.includes('['+selected+']:[color:#0a0e14]'),'weak selected ink applies to checked and mixed');
    assert.ok(tokens.includes('['+selected+']:[background-color:var(--hf-border-main)]'),'weak selected fill applies to checked and mixed');
    assert.doesNotMatch(css,/&\[data-state="checked"\]\s*\{\s*color:\s*var\(--hf-bg\)/,'no old dynamic checked-only ink');
  }
});

test('public Holo native tri-state checkbox retains the real form proxy and selects check or minus via its Indicator ancestor',async()=>{
  for(const checked of [false,true,'indeterminate'] as const)for(const disabled of [false,true]){
    const html=await renderLazy(<VariantStyleProvider version="holo-frame" variant="primary">
      <form><label htmlFor="holo-check">Authorize</label><PublicCheckbox version="holo-frame" id="holo-check" defaultChecked={checked} disabled={disabled} required name="holo" value="yes"/></form>
    </VariantStyleProvider>);
    const tag=host(html),state=checked==='indeterminate'?'indeterminate':checked?'checked':'unchecked';
    assert.deepEqual([attrs(tag,'type'),attrs(tag,'role'),attrs(tag,'aria-checked'),attrs(tag,'data-state'),attrs(tag,'aria-required'),attrs(tag,'disabled')],
      ['button','checkbox',checked==='indeterminate'?'mixed':String(checked),state,'true',disabled?'':undefined]);
    assert.match(html,/<label for="holo-check">/);
    const inputs=Array.from(html.matchAll(/<input\b[^>]*>/g),m=>m[0]);
    assert.equal(inputs.length,1);const proxy=inputs[0];
    assert.deepEqual([attrs(proxy,'type'),attrs(proxy,'name'),attrs(proxy,'value'),attrs(proxy,'checked'),attrs(proxy,'required'),attrs(proxy,'disabled')],
      ['checkbox','holo','yes',checked===true?'':undefined,'',disabled?'':undefined]);
    const glyphs=marks(html);
    if(!checked){assert.equal(glyphs.length,0);continue;}
    const indicator=html.match(/<span\b[^>]*data-state="[^"]+"[^>]*>/)?.[0];
    assert.ok(indicator);assert.equal(attrs(indicator,'data-state'),state);
    assert.ok(classes(indicator).includes('group/choice-indicator'),'real named native state owner');
    assert.equal(glyphs.length,2,'generated checked and mixed glyphs');
    for(const [i,wanted] of ['checked','indeterminate'].entries()){
      const glyph=glyphs[i],names=classes(glyph);
      assert.equal(attrs(glyph,'aria-hidden'),'true');
      assert.equal(attrs(glyph,'data-state'),undefined);
      assert.ok(names.includes(i===0?'lucide-check':'lucide-minus'));
      assert.ok(names.includes('hidden'));
      assert.ok(names.includes('group-data-[state='+wanted+']/choice-indicator:block'));
      assert.ok(names.includes('h-4')&&names.includes('w-4'),'existing Holo mark geometry');
      const css=await cssFor(names);
      assert.match(css,/\.hidden\s*\{\s*display:\s*none/);
      assert.ok(css.includes('&:is(:where(.group\\/choice-indicator)[data-state="'+wanted+'"] *)'));
      assert.doesNotMatch(css,/&\[data-state="(?:checked|indeterminate)"\]\s*\{\s*display:\s*block/,'not a nonexistent SVG self-state');
    }
    assert.match(html,/d="M20 6 9 17l-5-5"/);
    assert.match(html,/d="M5 12h14"/);
  }
});

test('native Holo stock same-owner classes and inline paint retain precedence without changing caller Slot or raw host',async()=>{
  for(const [size,units] of [['sm','4'],['md','5'],['lg','6']] as const){
    const html=renderToStaticMarkup(<Checkbox size={size} defaultChecked="indeterminate"/>);
    const tokens=classes(host(html));
    assert.ok(tokens.includes('['+weak+']:h-'+units)&&tokens.includes('['+weak+']:w-'+units),size+' same native geometry');
  }
  const html=renderToStaticMarkup(<Checkbox asChild defaultChecked="indeterminate" className="bg-black text-white border-2 rounded-md h-8 w-8"
    style={{color:'#112233',marginLeft:3}}>
    <button type="button" id="holo-owned" style={{color:'#334455',marginLeft:7}}><span data-own-mark="">Caller marker</span></button>
  </Checkbox>);
  const tag=host(html), tokens=classes(tag);
  assert.equal(attrs(tag,'id'),'holo-owned');assert.equal(attrs(tag,'aria-checked'),'mixed');
  assert.match(attrs(tag,'style')??'',/color:#334455/);assert.match(attrs(tag,'style')??'',/margin-left:7px/);
  assert.equal((html.match(/data-own-mark=/g)??[]).length,1);
  assert.doesNotMatch(html,/lucide-check|lucide-minus|<span data-state=/);
  for(const utility of ['bg-black','text-white','border-2','rounded-md','h-8','w-8'])assert.ok(tokens.includes(utility));
  const css=await cssFor(tokens);
  assert.ok(css.includes(':where(&)')&&css.includes(':where(&:is([data-state="checked"],[data-state="indeterminate"]))')||
    css.includes(':where(&:is([data-state=checked],[data-state=indeterminate]))'),'stock paint selectors zero specificity, caller utilities direct');
  assert.ok(css.includes('color: #0a0e14;')&&css.includes('background-color: var(--hf-border-main);'));
  const raw=renderToStaticMarkup(<Checkbox visualType="unstyled" className="border-4 text-white" style={{color:'#112233'}} defaultChecked="indeterminate"/>);
  assert.match(attrs(host(raw),'style')??'',/color:#112233/);
  assert.ok(!classes(host(raw)).some(c=>c.includes('[color:#0a0e14]')),'legacy raw does not acquire stock paint');
  assert.equal(marks(raw).length,1,'raw legacy mark contract unchanged');
  const ghost=renderToStaticMarkup(<Checkbox visualType={'ghost' as never} defaultChecked="indeterminate"/>);
  assert.ok(!classes(host(ghost)).some(c=>c.includes('[color:#0a0e14]')),'legacy nonstock paint unchanged');
});

test('Holo stock native outline and forced/reduced appearance use actual system roles without a root-wide forced opt-out',async()=>{
  const html=renderToStaticMarkup(<Checkbox visualType="default" defaultChecked="indeterminate"/>);
  const tokens=classes(host(html)), css=await cssFor(tokens);
  assert.ok(tokens.includes('['+weak+']:[border-width:1px]')&&tokens.includes('['+weak+']:[border-style:solid]'));
  assert.ok(tokens.includes('[:where(&[data-state=unchecked])]:[border-color:color-mix(in_srgb,var(--hf-border-dim)_85%,var(--hf-border-main))]'));
  assert.match(css,/border-color:\s*color-mix\(in srgb,\s*var\(--hf-border-dim\)\s*85%,\s*var\(--hf-border-main\)\)/);
  assert.ok(css.includes('outline-width: 2px;')&&css.includes('outline-offset: 2px;')&&css.includes('outline-color: var(--hf-border-main);'));
  assert.ok(css.includes('@media (prefers-reduced-motion: reduce)')&&css.includes('@media (forced-colors: active)')&&css.includes('transition-property: none;'));
  assert.match(css,/background-color: ButtonFace;/);
  assert.match(css,/color: ButtonText;/);
  assert.match(css,/border-color: ButtonText;/);
  assert.match(css,/outline-color: Highlight;/);
  const selectedPaint=await cssFor(tokens.filter(c=>c.includes(selected)&&c.includes('[background-color:')));
  assert.ok(selectedPaint.lastIndexOf('background-color: ButtonFace;')>selectedPaint.lastIndexOf('background-color: var(--hf-border-main);'),'forced selected role follows matching weak ordinary state');
  const selectedInk=await cssFor(tokens.filter(c=>c.includes(selected)&&c.includes('[color:')));
  assert.ok(selectedInk.lastIndexOf('color: ButtonText;')>selectedInk.lastIndexOf('color: #0a0e14;'),'forced selected ink follows matching weak ordinary state');
  assert.ok(!tokens.some(c=>c.includes('forced-color-adjust:none')),'host keeps native forced adaptation');
});
