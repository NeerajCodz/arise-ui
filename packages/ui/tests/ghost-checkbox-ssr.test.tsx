import assert from 'node:assert/strict';
import test from 'node:test';
import * as React from 'react';
import { renderToStaticMarkup, renderToPipeableStream } from 'react-dom/server';
import { compile } from 'tailwindcss';
import { Checkbox as GhostCheckbox } from '../../../src/ui/components/ghost/checkbox';
import { Checkbox as PublicCheckbox } from '../../../src/ui/handlers/checkbox';
import { createVariantCssVariables } from '../../../src/ui/core/variant-style-provider';
import { renderPipeableToString } from '../../../src/ui/core/__tests__/render-pipeable';
import { VersionContext } from '../../../src/ui/core/version-context';

const variants=['default','primary','secondary','neutral','accent','inverse','success','warning','destructive','info'] as const;
const states=[false,true,'indeterminate'] as const;
const props=(extra:Record<string,unknown>)=>extra as React.ComponentProps<typeof GhostCheckbox>;
const attr=(tag:string,name:string)=>tag.match(new RegExp('\\s'+name+'="([^"]*)"'))?.[1];
const button=(html:string)=>{const b=html.match(/<button\b[^>]*>[\s\S]*?<\/button>/)?.[0];assert.ok(b,'actual native button');return b;};
const tag=(html:string)=>button(html).match(/^<button\b[^>]*>/)![0];
const classes=(html:string)=>[...html.matchAll(/class="([^"]*)"/g)].flatMap(m=>m[1].replaceAll('&gt;','>').replaceAll('&amp;','&').split(/\s+/)).filter(Boolean);
const cssFor=async(html:string)=>(await compile('@theme { --spacing: .25rem; --radius-sm: .25rem; --radius-lg: .5rem; --default-transition-duration: 150ms; } @tailwind utilities;')).build([...new Set(classes(html))]);
const renderPublic=(node:React.ReactElement)=>renderPipeableToString(node,renderToPipeableStream,15000,'Ghost public Checkbox SSR');
const rgb=(value:string)=>{assert.match(value,/^#[0-9a-f]{6}$/i,'opaque provider paint');return [1,3,5].map(i=>parseInt(value.slice(i,i+2),16));};
const luminance=(c:number[])=>c.reduce((sum,b,i)=>{const v=b/255;return sum+[.2126,.7152,.0722][i]*(v<=.04045?v/12.92:((v+.055)/1.055)**2.4);},0);
const contrast=(a:number[],b:number[])=>{const x=luminance(a),y=luminance(b);return(Math.max(x,y)+.05)/(Math.min(x,y)+.05);};
const backings=[[10,14,20],[28,28,34],[25,49,59]];
const revealed=backings.map(back=>back.map(v=>Math.round(v*.95+255*.05)));

test('Ghost direct and public native checkbox: mixed and checked use distinct actual marks, native form proxies and states',async()=>{
  let markup='';
  for(const direct of [true,false])for(const value of states){
    const id='ghost-'+direct+'-'+value;
    const common={id,name:id,value:'ready',required:true,defaultChecked:value};
    const node=direct?<GhostCheckbox {...common}/>:<PublicCheckbox version="ghost" {...common}/>;
    const html=direct?renderToStaticMarkup(<form>{node}<label htmlFor={id}>Choice</label></form>):await renderPublic(<form>{node}<label htmlFor={id}>Choice</label></form>);
    markup+=html;
    const b=button(html),native=tag(html),state=value==='indeterminate'?'indeterminate':value?'checked':'unchecked';
    assert.deepEqual(['type','role','aria-checked','aria-required','data-state'].map(n=>attr(native,n)),['button','checkbox',value==='indeterminate'?'mixed':String(value),'true',state]);
    assert.ok(html.includes('<label for="'+id+'">'));
    const proxy=[...html.matchAll(/<input\b[^>]*>/g)].map(m=>m[0]);
    assert.equal(proxy.length,1);assert.deepEqual(['type','name','aria-hidden','tabindex','required','value','checked'].map(n=>attr(proxy[0],n)),['checkbox',id,'true','-1','','ready',value===true?'':undefined]);
    if(!value){assert.doesNotMatch(b,/<svg\b/);continue;}
    const icons=[...b.matchAll(/<svg\b[^>]*>[\s\S]*?<\/svg>/g)].map(m=>m[0]);
    assert.equal(icons.length,2,'real Check and Minus with independent native state selectors');
    const check=icons.find(svg=>svg.includes('lucide-check')),minus=icons.find(svg=>svg.includes('lucide-minus'));assert.ok(check&&minus);
    assert.match(check,/M20 6 9 17l-5-5/);assert.match(minus,/M5 12h14/);
    assert.match(check,/aria-hidden="true"/);assert.match(minus,/aria-hidden="true"/);
    assert.match(check,/group-data-\[state=checked\]\/ghost-checkbox-mark:block/);assert.match(minus,/group-data-\[state=indeterminate\]\/ghost-checkbox-mark:block/);
  }
  const css=await cssFor(markup);
  assert.match(css,/:where\(\.group\\\/ghost-checkbox-mark\)\[data-state="checked"\] \*\)\s*\{\s*display: block;/);
  assert.match(css,/:where\(\.group\\\/ghost-checkbox-mark\)\[data-state="indeterminate"\] \*\)\s*\{\s*display: block;/);
  assert.match(css,/\.hidden\s*\{\s*display: none;/);
});

test('Ghost actual opaque stock rims keep the original revealed face and contrast with both physical backing and inner face',async()=>{
  const ratios:number[]=[],focus:number[]=[];
  for(const variant of variants){
    const html=renderToStaticMarkup(<GhostCheckbox {...props({variant})} defaultChecked/>);
    const publicHtml=await renderPublic(<PublicCheckbox version="ghost" variant={variant} defaultChecked/>);
    assert.equal(attr(tag(publicHtml),'class'),attr(tag(html),'class'),variant+' same real direct and public stock candidate');
    const css=await cssFor(html),v=createVariantCssVariables(variant,'ghost');
    // Determine the actual compiled border candidate rather than asserting a
    // preferred token independent of what the native host renders.
    const role=css.includes('border-color: var(--df-ring,var(--gh-text-hover,#fafafa));')?'--df-ring':'--gh-border';
    assert.equal(role,['default','secondary','accent','neutral','destructive'].includes(variant)?'--df-ring':'--gh-border',variant+' only the five weak rims borrow the qualified ring');
    const edge=rgb(v[role]);
    for(const b of [...backings,...revealed]){const r=contrast(edge,b);ratios.push(r);assert.ok(r>=3,variant+' native edge: '+r.toFixed(3));}
    for(const b of backings){const r=contrast(rgb(v['--df-ring']),b);focus.push(r);assert.ok(r>=3,variant+' focus');}
    assert.equal(v['--gh-surface-hover'],'hsl(0 0% 100% / 0.05)');assert.equal(v['--gh-text-hover'],'hsl(0 0% 98%)');
    for(const b of revealed)assert.ok(contrast([250,250,250],b)>=4.5);
    assert.match(css,/:where\(&\[data-state=checked\]\)\s*\{\s*background-color: var\(--gh-surface-hover\);/);
    assert.match(css,/:where\(&:is\(\[data-state=checked\],\[data-state=indeterminate\]\)\)\s*\{\s*color: var\(--gh-text-hover,#fafafa\);/);
    assert.match(css,/@media \(hover:hover\) and \(forced-colors:none\)\s*\{\s*:where\(&:hover\)\s*\{\s*background-color: rgba\(255,255,255,0\.05\);/);
    assert.doesNotMatch(css,/border-color: rgba\(255,255,255,0\.15\)|border-color: transparent/,'no stock powered rim invisible on hover');
  }
  console.log('Ghost Checkbox minimum rim '+Math.min(...ratios).toFixed(3)+' and focus '+Math.min(...focus).toFixed(3)+':1 against bundled dark backings');
});

test('Ghost actual geometry, focus, forced roles, reduced motion and caller overrides',async()=>{
  const caller=renderToStaticMarkup(<GhostCheckbox className="h-7 w-7 rounded-lg bg-[#123456] text-[#abcdef] [border-width:4px] [border-color:#334455] [outline-color:#440088]" style={{backgroundColor:'#445566',color:'#eeffee'}} disabled required defaultChecked/>);
  const c=tag(caller);assert.equal(attr(c,'aria-checked'),'true');assert.equal(attr(c,'disabled'),'');assert.equal(attr(c,'aria-required'),'true');
  assert.match(c,/background-color:#445566;color:#eeffee/);
  const on=renderToStaticMarkup(<GhostCheckbox defaultChecked effects="on"/>),off=renderToStaticMarkup(<GhostCheckbox defaultChecked effects="off"/>),css=await cssFor(on+caller);
  assert.match(css,/:where\(&\)\s*\{\s*height: calc\(var\(--spacing\) \* 4\);/);
  assert.match(css,/:where\(&\)\s*\{\s*width: calc\(var\(--spacing\) \* 4\);/);
  assert.match(css,/:where\(&\)\s*\{\s*border-radius: var\(--radius-sm\);/);
  assert.match(css,/:where\(&\)\s*\{\s*border-width: 1px;/);
  assert.match(css,/:where\(&\)\s*\{\s*border-style: solid;/);
  assert.match(css,/:where\(&:focus-visible\)\s*\{\s*outline-width: 2px;/);
  assert.match(css,/:where\(&:focus-visible\)\s*\{\s*outline-offset: 2px;/);
  assert.match(css,/:where\(&:focus-visible\)\s*\{\s*outline-color: var\(--df-ring,var\(--gh-text-hover,#fafafa\)\);/);
  assert.match(css,/@media \(prefers-reduced-motion: reduce\)\s*\{\s*:where\(&\)\s*\{\s*transition-property: none;/);
  assert.match(css,/@media \(forced-colors: active\)\s*\{\s*:where\(&\)\s*\{\s*transition-property: none;/);
  assert.match(css,/@media \(forced-colors: active\)\s*\{\s*:where\(&:focus-visible\)\s*\{\s*outline-color: Highlight;/);
  for(const [property,role] of [['background-color','ButtonFace'],['border-color','ButtonText'],['color','ButtonText']])
    assert.match(css,new RegExp('@media \\(forced-colors: active\\)\\s*\\{\\s*:where\\(&\\)\\s*\\{\\s*'+property+': '+role+';'));
  assert.match(css,/@media \(forced-colors: active\)\s*\{\s*:where\(&\[data-state=checked\]\)\s*\{\s*background-color: ButtonFace;/);
  assert.match(css,/@media \(forced-colors: active\)\s*\{\s*:where\(&:is\(\[data-state=checked\],\[data-state=indeterminate\]\)\)\s*\{\s*color: ButtonText;/);
  assert.match(css,/\.h-7\s*\{\s*height: calc\(var\(--spacing\) \* 7\);/);assert.match(css,/\.w-7\s*\{\s*width: calc\(var\(--spacing\) \* 7\);/);assert.match(css,/\.rounded-lg\s*\{\s*border-radius: var\(--radius-lg\);/);
  for(const [property,value] of [['background-color','#123456'],['color','#abcdef'],['border-width','4px'],['border-color','#334455'],['outline-color','#440088']])assert.ok(css.includes(property+': '+value+';'));
  assert.match(on,/duration-150/);assert.doesNotMatch(off,/duration-150|transition-all|hover:bg/);
  assert.doesNotMatch(css,/!important|forced-color-adjust: none/);
});

test('Ghost native Slot/raw, nonstock types and translucent/custom variants keep their original marker and paint',()=>{
  const slot=renderToStaticMarkup(<GhostCheckbox asChild defaultChecked="indeterminate" name="slot" className="h-7 bg-[#123456]" style={{marginLeft:3}}><button type="button" id="own" style={{marginLeft:7}}><i>Own mark</i></button></GhostCheckbox>);
  assert.match(slot,/role="checkbox"/);assert.match(slot,/aria-checked="mixed"/);assert.match(slot,/margin-left:7px/);assert.match(slot,/>Own mark<\/i>/);assert.doesNotMatch(slot,/<svg|ghost-checkbox-mark|--df-ring/);
  const raw=renderToStaticMarkup(<GhostCheckbox asChild defaultChecked><button id="raw" type="button" dangerouslySetInnerHTML={{__html:'<i>Raw owner</i>'}}/></GhostCheckbox>);
  assert.match(raw,/>Raw owner<\/i>/);assert.doesNotMatch(raw,/<svg|ghost-checkbox-mark|--df-ring/);
  for(const legacy of [{visualType:'outline'},{visualType:'unstyled'},{variant:'danger-soft'},{variant:'warning-soft'},{variant:'success-soft'},{variant:'custom'},{effects:'custom'},{type:'submit',uiType:'submit'},{style:{'--gh-border':'#123456'}},{className:'[--gh-border:#123456]'},{className:'hover:[--gh-border:#123456]'}]){
    const html=renderToStaticMarkup(<GhostCheckbox {...props(legacy)} defaultChecked="indeterminate"/>);
    assert.match(html,/h-4 w-4 shrink-0 rounded-sm border border-\[var\(--gh-border\)\]/);assert.match(html,/lucide-check/);assert.doesNotMatch(html,/lucide-minus|ghost-checkbox-mark|--df-ring/);
  }
});

test('Ghost explicit legal native button types are stock only without a visual alias or with explicit stock default',async()=>{
  const forms=async(kind:'direct'|'public'|'inherited',input:Record<string,unknown>)=>{
    const common={name:'typed-ghost',value:'ready',required:true,defaultChecked:'indeterminate' as const,...input};
    const node=kind==='direct'?<GhostCheckbox {...props(common)}/>:<PublicCheckbox {...props(common)} {...(kind==='public'?{version:'ghost'}:{})}/>;
    const host=<form>{node}</form>;
    return kind==='direct'?renderToStaticMarkup(host):renderPublic(kind==='inherited'?<VersionContext.Provider value={{version:'ghost',setVersion:()=>{}}}>{host}</VersionContext.Provider>:host);
  };
  for(const kind of ['direct','public','inherited'] as const){
    for(const type of [undefined,'button','submit','reset'] as const)for(const input of (type===undefined?[{},{uiType:'default'},{visualType:'default'}]:[{type},{type,uiType:'default'},{type,visualType:'default'}])){
      const html=await forms(kind,input),b=button(html),native=tag(html),css=await cssFor(html);
      assert.deepEqual(['type','role','aria-checked','data-state','aria-required'].map(n=>attr(native,n)),[type??'button','checkbox','mixed','indeterminate','true'],kind+' '+JSON.stringify(input)+' native type and state');
      assert.match(b,/lucide-check/);assert.match(b,/lucide-minus/,kind+' '+JSON.stringify(input)+' real mixed indicator rather than unrecognized visual variant');
      assert.match(css,/border-color: var\(--df-ring,var\(--gh-text-hover,#fafafa\)\);/);
      assert.match(css,/outline-width: 2px;/);
      assert.doesNotMatch(native,/__ariseGhostCheckboxNativeTypeDefault/i,'private handler marker never reaches native DOM');
      const proxy=[...html.matchAll(/<input\b[^>]*>/g)].map(m=>m[0]);
      assert.equal(proxy.length,1);assert.deepEqual(['type','name','aria-hidden','tabindex','required','value','checked'].map(n=>attr(proxy[0],n)),['checkbox','typed-ghost','true','-1','','ready',undefined]);
    }
    for(const type of ['button','submit','reset'] as const)for(const input of [{type,uiType:type},{type,visualType:type},{type,visualType:'outline'},{type,uiType:'unstyled'},{type,variant:'danger-soft'},{type,variant:'custom'},{type,style:{'--gh-border':'#123456'}},{type,className:'[--gh-border:#123456]'}]){
      const html=await forms(kind,input),native=tag(html);
      assert.deepEqual(['type','role','aria-checked'].map(n=>attr(native,n)),[type,'checkbox','mixed']);
      assert.match(html,/lucide-check/);assert.doesNotMatch(html,/lucide-minus|--df-ring|ghost-checkbox-mark|__ariseGhostCheckboxNativeTypeDefault/i,kind+' '+JSON.stringify(input)+' original explicit caller/nonstock path');
    }
  }
});

test('Ghost only true host rim-token ownership selects legacy; unambiguous descendants and pseudos retain stock native mixed mark',async()=>{
  const token='[--gh-border:#123456]';
  const cases=[
    {className:token,stock:false,selector:/--gh-border:\s*#123456;/},
    {className:'hover:'+token,stock:false,selector:/&:hover\s*\{[\s\S]*?--gh-border:\s*#123456;/},
    {className:'[&:hover]:'+token,stock:false,selector:/&:hover\s*\{\s*--gh-border:\s*#123456;/},
    {className:'[&>span]:'+token,stock:true,selector:/&>span\s*\{\s*--gh-border:\s*#123456;/},
    {className:'[&_*]:'+token,stock:true,selector:/& \*\s*\{\s*--gh-border:\s*#123456;/},
    {className:'before:'+token,stock:true,selector:/&::before\s*\{[\s\S]*?--gh-border:\s*#123456;/},
    {className:'after:'+token,stock:true,selector:/&::after\s*\{[\s\S]*?--gh-border:\s*#123456;/},
    {className:'[&:is(.a,.b)]:'+token,stock:false,selector:/&:is\(\.a,\.b\)\s*\{\s*--gh-border:\s*#123456;/},
  ];
  for(const {className,stock,selector} of cases){
    for(const html of [renderToStaticMarkup(<GhostCheckbox className={className} defaultChecked="indeterminate"/>),
      await renderPublic(<PublicCheckbox version="ghost" className={className} defaultChecked="indeterminate"/>)]){
      const css=await cssFor(html),native=tag(html);
      assert.match(css,selector,className+' actual locked compiler target');
      assert.equal(attr(native,'aria-checked'),'mixed');
      assert.match(html,/lucide-check/);
      if(stock){
        assert.match(html,/lucide-minus/,className+' non-host token must not remove actual native mixed mark');
        assert.match(css,/border-color: var\(--df-ring,var\(--gh-text-hover,#fafafa\)\);/);
        assert.match(css,/outline-width: 2px;/);
      }else{
        assert.doesNotMatch(html,/lucide-minus|ghost-checkbox-mark|--df-ring/,className+' retains conservative host-owned legacy');
      }
    }
  }
});
