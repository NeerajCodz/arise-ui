import assert from 'node:assert/strict';
import test from 'node:test';
import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { compile } from 'tailwindcss';
import { Checkbox } from '../../../src/ui/components/data-panel/checkbox';
import { createVariantCssVariables } from '../../../src/ui/core/variant-style-provider';

const values=[false,true,'indeterminate'] as const;
const types=['default','solid','outline'] as const;
const sizes=['sm','md','lg'] as const;
const attribute=(tag:string,name:string)=>tag.match(new RegExp('\\s'+name+'="([^"]*)"'))?.[1];
const candidateClasses=(html:string)=>[...html.matchAll(/class="([^"]*)"/g)].flatMap(m=>m[1].replaceAll('&amp;','&').split(/\s+/)).filter(Boolean);
const cssFor=async(html:string)=>(await compile('@theme { --spacing: .25rem; --radius-lg: .5rem; --default-transition-duration: 150ms; } @tailwind utilities;')).build([...new Set(candidateClasses(html))]);
const rgb=(value:string)=>{assert.match(value,/^#[0-9a-f]{6}$/i,'known opaque provider color');return [1,3,5].map(i=>parseInt(value.slice(i,i+2),16));};
const luminance=(color:number[])=>color.reduce((sum,byte,i)=>{const channel=byte/255;return sum+[.2126,.7152,.0722][i]*(channel<=.04045?channel/12.92:((channel+.055)/1.055)**2.4);},0);
const contrast=(a:number[],b:number[])=>{const x=luminance(a),y=luminance(b);return(Math.max(x,y)+.05)/(Math.min(x,y)+.05);};
const backings=[[10,14,20],[28,28,34],[25,49,59]];
const variants=['default','primary','secondary','neutral','accent','inverse','success','warning','destructive','info'] as const;

test('Data Panel native stock check and mixed keep their distinct visible marker selectors',async()=>{
  const html=renderToStaticMarkup(<form>{types.flatMap(visualType=>sizes.flatMap(size=>values.map(checked=>{
    const id=visualType+'-'+size+'-'+checked;
    return <div key={id}><label htmlFor={id}>Choose {id}</label><Checkbox id={id} name={id} value="ready" required visualType={visualType} size={size} defaultChecked={checked}/></div>;
  })))}</form>);
  const buttons=[...html.matchAll(/<button\b[^>]*>[\s\S]*?<\/button>/g)].map(m=>m[0]);
  const inputs=[...html.matchAll(/<input\b[^>]*>/g)].map(m=>m[0]);
  assert.equal(buttons.length,27);assert.equal(inputs.length,27);
  for(const visualType of types)for(const size of sizes)for(const checked of values){
    const id=visualType+'-'+size+'-'+checked;
    const button=buttons.find(markup=>attribute(markup.match(/^<button\b[^>]*>/)![0],'id')===id);
    assert.ok(button,id);
    const tag=button.match(/^<button\b[^>]*>/)![0],state=checked==='indeterminate'?'indeterminate':checked?'checked':'unchecked';
    assert.deepEqual(['type','role','aria-checked','aria-required','data-state','data-size','data-type'].map(n=>attribute(tag,n)),['button','checkbox',checked==='indeterminate'?'mixed':String(checked),'true',state,size,visualType],id);
    assert.match(html,new RegExp('<label for="'+id+'">'),id+' label association');
    const proxy=inputs.filter(input=>attribute(input,'name')===id);
    assert.equal(proxy.length,1,id+' one native form proxy');
    assert.deepEqual(['type','aria-hidden','required','tabindex','value','checked'].map(n=>attribute(proxy[0],n)),['checkbox','true','','-1','ready',checked===true?'':undefined],id);
    const icons=[...button.matchAll(/<svg\b[^>]*>[\s\S]*?<\/svg>/g)].map(m=>m[0]);
    if(!checked){assert.equal(icons.length,0,id+' no unchecked mark');continue;}
    assert.equal(icons.length,2,id+' native checked/mixed both use distinct mutually toggled SVGs');
    assert.match(button,/class="[^"]*group\/choice-indicator/);
    assert.ok(icons.every(svg=>attribute(svg.match(/^<svg\b[^>]*>/)![0],'aria-hidden')==='true'),id+' generated marks decorative');
    const check=icons.find(svg=>svg.includes('lucide-check')),minus=icons.find(svg=>svg.includes('lucide-minus'));
    assert.ok(check&&minus,id+' distinct actual check and dash SVG');
    assert.match(check,/M20 6 9 17l-5-5/);assert.match(minus,/M5 12h14/);
    assert.match(check,/hidden group-data-\[state=checked\]\/choice-indicator:block/);
    assert.match(minus,/hidden group-data-\[state=indeterminate\]\/choice-indicator:block/);
  }
  const css=await cssFor(html);
  assert.match(css,/:where\(\.group\\\/choice-indicator\)\[data-state="checked"\] \*\)\s*\{\s*display: block;/);
  assert.match(css,/:where\(\.group\\\/choice-indicator\)\[data-state="indeterminate"\] \*\)\s*\{\s*display: block;/);
  assert.match(css,/\.hidden\s*\{\s*display: none;/);
});

test('Data Panel stock native fill and qualified edge contrast across actual opaque provider palettes',async()=>{
  const html=renderToStaticMarkup(<main>{types.flatMap(visualType=>sizes.flatMap(size=>variants.map(variant=><Checkbox key={visualType+size+variant} visualType={visualType} size={size} variant={variant} defaultChecked id={visualType+size+variant} />)))}</main>);
  const css=await cssFor(html);
  const paired=css.includes('color: var(--df-accent-foreground,var(--dp-bg,#060810));');
  assert.ok(paired||css.includes('color: var(--dp-bg);'),'actual compiled selected ink role');
  assert.ok(css.includes('background-color: var(--dp-accent);'),'actual compiled selected fill');
  const ratios=[],edgeRatios=[];
  for(const variant of variants){
    const v=createVariantCssVariables(variant,'data-panel'),fill=rgb(v['--dp-accent']);
    const ink=rgb(paired?v['--df-accent-foreground']:v['--dp-bg']);
    const score=contrast(fill,ink);ratios.push(score);
    assert.ok(score>=4.5,variant+' actual stock selected contrast '+score.toFixed(3)+':1');
    const edge=rgb(v['--df-ring']);
    for(const backing of backings){const ratio=contrast(edge,backing);edgeRatios.push(ratio);assert.ok(ratio>=3,variant+' qualified outside edge');}
  }
  assert.ok(Math.min(...ratios)>=4.75);
  assert.ok(Math.min(...edgeRatios)>=3.3);
  assert.match(css,/:where\(&\[data-state=unchecked\]\)\s*\{\s*background-color: var\(--dp-surface\);/);
  assert.match(css,/:where\(&\[data-state=unchecked\]\)\s*\{\s*background-color: transparent;/);
  assert.match(css,/:where\(&:is\(\[data-state=checked\],\[data-state=indeterminate\]\)\)\s*\{\s*background-color: var\(--dp-accent\);/);
  assert.match(css,/:where\(&:is\(\[data-state=checked\],\[data-state=indeterminate\]\)\)\s*\{\s*color: var\(--df-accent-foreground,var\(--dp-bg,#060810\)\);/);
  assert.match(css,/:where\(&\)\s*\{\s*border-color: var\(--df-ring,var\(--dp-border,#1e2a44\)\);/);
  assert.match(css,/:where\(&\)\s*\{\s*border-radius: 0;/);
  assert.match(css,/:where\(&\)\s*\{\s*border-width: 1px;/);
  assert.match(css,/:where\(&\)\s*\{\s*border-style: solid;/);
  for(const value of [4,5,6])for(const axis of ['height','width'])assert.match(css,new RegExp(':where\\(&\\)\\s*\\{\\s*'+axis+': calc\\(var\\(--spacing\\) \\* '+value+'\\);'));
  console.log('Data Panel Checkbox stock minimum authored mark '+Math.min(...ratios).toFixed(3)+' and edge '+Math.min(...edgeRatios).toFixed(3)+':1');
});

test('Data Panel stock caller ownership, native disabled, focus and media remain independent',async()=>{
  const markup=renderToStaticMarkup(<form>
    <Checkbox asChild defaultChecked="indeterminate" name="slot" value="ready" className="h-7 w-7 rounded-lg bg-[#123456] text-[#abcdef] [border-width:4px] [border-color:#334455]" style={{marginLeft:3}}><button id="own" type="button" style={{marginLeft:7,backgroundColor:'#112233',color:'#abcdef'}}><span data-own-marker="">Own marker</span></button></Checkbox>
    <Checkbox asChild defaultChecked name="raw" value="yes"><button id="raw" type="button" dangerouslySetInnerHTML={{__html:'<i>Raw owner</i>'}}/></Checkbox>
    <Checkbox id="direct" name="direct" visualType="outline" defaultChecked invalid disabled required className="h-7 rounded-lg [outline-color:#440088]" style={{backgroundColor:'#445566',color:'#eeffee'}}/>
    <Checkbox id="legacy-ghost" visualType={'ghost' as never} defaultChecked />
    <Checkbox id="legacy-unstyled" visualType="unstyled" defaultChecked />
  </form>);
  const buttons=[...markup.matchAll(/<button\b[^>]*>[\s\S]*?<\/button>/g)].map(m=>m[0]);
  const byId=(id:string)=>buttons.find(markup=>attribute(markup.match(/^<button\b[^>]*>/)![0],'id')===id)!;
  const caller=byId('own'),raw=byId('raw'),direct=byId('direct'),ghost=byId('legacy-ghost'),unstyled=byId('legacy-unstyled');
  assert.ok(caller&&raw&&direct&&ghost&&unstyled);
  assert.match(caller,/role="checkbox"/);assert.match(caller,/aria-checked="mixed"/);assert.match(caller,/margin-left:7px;background-color:#112233;color:#abcdef/);
  assert.match(caller,/h-7 w-7 rounded-lg bg-\[#123456\] text-\[#abcdef\] \[border-width:4px\] \[border-color:#334455\]/);
  assert.equal((caller.match(/data-own-marker=/g)??[]).length,1);assert.doesNotMatch(caller,/<svg\b|choice-indicator/);
  assert.match(raw,/>?<i>Raw owner<\/i><\/button>$/);assert.doesNotMatch(raw,/<svg\b|choice-indicator/);
  const native=direct.match(/^<button\b[^>]*>/)![0];
  assert.deepEqual(['disabled','data-disabled','data-invalid','aria-required','aria-checked'].map(n=>attribute(native,n)),['','','','true','true']);
  assert.match(direct,/background-color:#445566;color:#eeffee/);
  assert.match(ghost,/bg-\[var\(--dp-surface\)\]\/50/);assert.doesNotMatch(ghost,/--df-ring|choice-indicator/);
  assert.match(unstyled,/transition-all/);assert.doesNotMatch(unstyled,/--df-ring|choice-indicator/);
  const css=await cssFor(markup);
  assert.match(css,/background-color: #123456;/);assert.match(css,/color: #abcdef;/);assert.match(css,/border-width: 4px;/);assert.match(css,/border-color: #334455;/);assert.match(css,/outline-color: #440088;/);
  assert.match(css,/:where\(&:focus-visible\)\s*\{\s*outline-width: 2px;/);
  assert.match(css,/:where\(&:focus-visible\)\s*\{\s*outline-offset: 2px;/);
  assert.match(css,/:where\(&:focus-visible\)\s*\{\s*outline-color: var\(--df-ring,var\(--dp-accent,#38bdf8\)\);/);
  assert.match(css,/@media \(prefers-reduced-motion: reduce\)\s*\{\s*:where\(&\)\s*\{\s*transition-property: none;/);
  assert.match(css,/@media \(forced-colors: active\)\s*\{\s*:where\(&\)\s*\{\s*transition-property: none;/);
  for(const [property,role] of [['background-color','ButtonFace'],['border-color','ButtonText'],['color','ButtonText']])
    assert.match(css,new RegExp('@media \\(forced-colors: active\\)\\s*\\{\\s*:where\\(&\\)\\s*\\{\\s*'+property+': '+role+';'));
  assert.match(css,/@media \(forced-colors: active\)\s*\{\s*:where\(&:focus-visible\)\s*\{\s*outline-color: Highlight;/);
  assert.match(css,/@media \(forced-colors: active\)\s*\{\s*:where\(&\[data-state=unchecked\]\)\s*\{\s*background-color: ButtonFace;/);
  assert.match(css,/@media \(forced-colors: active\)\s*\{\s*:where\(&:is\(\[data-state=checked\],\[data-state=indeterminate\]\)\)\s*\{\s*background-color: ButtonFace;/);
  assert.match(css,/@media \(forced-colors: active\)\s*\{\s*:where\(&:is\(\[data-state=checked\],\[data-state=indeterminate\]\)\)\s*\{\s*color: ButtonText;/);
  // The same zero-specificity state declaration must win in the forced
  // variant, not rely on an earlier generic ButtonFace rule.
  const normalSelected=css.indexOf('background-color: var(--dp-accent);');
  const forcedSelected=css.search(/@media \(forced-colors: active\)\s*\{\s*:where\(&:is\(\[data-state=checked\],\[data-state=indeterminate\]\)\)\s*\{\s*background-color: ButtonFace;/);
  const normalInk=css.indexOf('color: var(--df-accent-foreground,var(--dp-bg,#060810));');
  const forcedInk=css.search(/@media \(forced-colors: active\)\s*\{\s*:where\(&:is\(\[data-state=checked\],\[data-state=indeterminate\]\)\)\s*\{\s*color: ButtonText;/);
  assert.ok(normalSelected>=0&&forcedSelected>normalSelected&&normalInk>=0&&forcedInk>normalInk,'compiled forced state role overrides exact normal selector');
  assert.doesNotMatch(css,/!important|forced-color-adjust: none/);
});
