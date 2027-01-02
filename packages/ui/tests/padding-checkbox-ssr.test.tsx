import assert from 'node:assert/strict';
import test from 'node:test';
import * as React from 'react';
import { Writable } from 'node:stream';
import { renderToStaticMarkup, renderToPipeableStream } from 'react-dom/server';
import { compile } from 'tailwindcss';
import { Checkbox } from '../../../src/ui/components/padding/checkbox';
import { Checkbox as PublicCheckbox } from '../../../src/ui/handlers/checkbox';
import { createVariantCssVariables } from '../../../src/ui/core/variant-style-provider';

const states=[false,true,'indeterminate'] as const;
const variants=['default','primary','secondary','accent','neutral','inverse','success','warning','destructive','info'] as const;
const tag=(html:string)=>html.match(/<button\b[^>]*>/)?.[0]??'';
const attr=(html:string,name:string)=>html.match(new RegExp('\\s'+name+'="([^"]*)"'))?.[1];
const classes=(html:string)=>[...html.matchAll(/class="([^"]*)"/g)].flatMap(m=>m[1].replaceAll('&amp;','&').split(/\s+/)).filter(Boolean);
const cssFor=async(html:string)=>(await compile('@theme { --spacing: .25rem; --color-white: #fff; --default-transition-duration: 150ms; } @tailwind utilities;')).build([...new Set(classes(html))]);
const rgb=(hex:string)=>{assert.match(hex,/^#[0-9a-f]{6}$/i);return [1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));};
const lum=(a:number[])=>a.map(n=>n/255).map(n=>n<=.04045?n/12.92:((n+.055)/1.055)**2.4).reduce((s,n,i)=>s+n*[.2126,.7152,.0722][i],0);
const contrast=(a:number[],b:number[])=>(Math.max(lum(a),lum(b))+.05)/(Math.min(lum(a),lum(b))+.05);
const stream=(element:React.ReactElement)=>new Promise<string>((resolve,reject)=>{
  let html='',failed=false;const target=new Writable({write(chunk,_encoding,next){html+=String(chunk);next();}});
  target.on('finish',()=>{if(!failed)resolve(html);});target.on('error',reject);
  const pending=renderToPipeableStream(element,{onAllReady(){if(!failed)pending.pipe(target);},onError(error){failed=true;reject(error);}});
});

test('Padding actual native and public checkbox preserve 24px geometry, roles and distinct mixed marks',async()=>{
  const all:string[]=[];
  for(const variant of variants)for(const checked of states){
    const props={id:'padding-choice',name:'padding-name',value:'ready',variant,required:true,defaultChecked:checked} as const;
    const doc=(node:React.ReactElement)=><form><label htmlFor="padding-choice">Choice</label>{node}</form>;
    for(const html of [renderToStaticMarkup(doc(<Checkbox {...props}/>)),await stream(doc(<PublicCheckbox version="padding" {...props}/>))]){
      all.push(html);
      const button=tag(html),state=checked==='indeterminate'?'indeterminate':checked?'checked':'unchecked';
      assert.deepEqual(['type','role','aria-checked','aria-required','data-state','value'].map(n=>attr(button,n)),['button','checkbox',checked==='indeterminate'?'mixed':String(checked),'true',state,'ready']);
      assert.match(html,/<label for="padding-choice">/);
      const proxy=html.match(/<input\b[^>]*>/g)??[];assert.equal(proxy.length,1);
      assert.deepEqual(['type','name','value','tabindex','aria-hidden','required','checked'].map(n=>attr(proxy[0],n)),['checkbox','padding-name','ready','-1','true','',checked===true?'':undefined]);
      assert.ok(classes(button).includes('[:where(&)]:h-6')&&classes(button).includes('[:where(&)]:w-6')&&classes(button).includes('[:where(&)]:rounded-[4px]'));
      const icons=html.match(/<svg\b[^>]*>[\s\S]*?<\/svg>/g)??[];
      if(!checked){assert.deepEqual(icons,[]);continue;}
      assert.equal(icons.length,2);assert.ok(icons.every(svg=>attr(svg.match(/^<svg\b[^>]*>/)![0],'aria-hidden')==='true'));
      const check=icons.find(svg=>svg.includes('lucide-check')),minus=icons.find(svg=>svg.includes('lucide-minus'));
      assert.ok(check&&minus);
      assert.ok(classes(check).includes('hidden')&&classes(check).includes('group-data-[state=checked]/padding-mark:block'));
      assert.ok(classes(minus).includes('hidden')&&classes(minus).includes('group-data-[state=indeterminate]/padding-mark:block'));
      assert.match(check,/M20 6 9 17l-5-5/);assert.match(minus,/M5 12h14/);
    }
  }
  const css=await cssFor(all.join(''));
  assert.match(css,/:where\(\.group\\\/padding-mark\)\[data-state="checked"\] \*\)\s*\{\s*display: block;/);
  assert.match(css,/:where\(\.group\\\/padding-mark\)\[data-state="indeterminate"\] \*\)\s*\{\s*display: block;/);
  assert.match(css,/\.hidden\s*\{\s*display: none;/);
});

test('Padding original quiet face and qualified opaque mark/rim roles, independent focus and static media compile',async()=>{
  const css=await cssFor(renderToStaticMarkup(<Checkbox defaultChecked="indeterminate"/>));
  for(const rule of ['border-color: var(--df-ring,var(--pd-border))','background-color: rgba(255,255,255,0.05)','background-color: var(--pd-accent)','color: var(--df-accent-foreground,#ffffff)','outline-offset: 2px','outline-width: 2px','outline-color: Highlight','border-color: ButtonText','background-color: ButtonFace','forced-color-adjust: none','prefers-reduced-motion: reduce','forced-colors: active'])assert.ok(css.includes(rule),rule);
  for(const [normal,forced] of [['border-color: var(--df-ring,var(--pd-border))','border-color: ButtonText'],['outline-color: var(--df-ring,var(--pd-accent))','outline-color: Highlight'],['background-color: var(--pd-accent)','background-color: ButtonFace'],['color: var(--df-accent-foreground,#ffffff)','color: ButtonText'],['transition-property: color','transition-property: none']]){
    const locate=(value:string)=>css.split('\n').findIndex(line=>line.trim().startsWith(value));
    assert.ok(locate(normal)>=0&&locate(forced)>locate(normal),'actual locked forced/reduced cascade '+forced);
  }
  const glyph:number[]=[],edges:number[]=[];
  for(const variant of variants){
    const v=createVariantCssVariables(variant,'padding');
    assert.equal(v['--df-accent'],v['--pd-accent']);
    glyph.push(contrast(rgb(v['--pd-accent']),rgb(v['--df-accent-foreground'])));
    for(const backing of [[10,14,20],[28,28,34],[25,49,59]])edges.push(contrast(rgb(v['--df-ring']),backing));
  }
  assert.ok(Math.min(...glyph)>=4.5&&Math.min(...edges)>=3);
});

test('Padding caller raw, native type, inline and Slot remain ownership boundaries; nonstock/soft retain their old skin',async()=>{
  const legacy='peer h-6 w-6 shrink-0 rounded-[4px] border border-[rgba(255,255,255,0.2)] ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 data-[state=checked]:bg-[var(--pd-accent)] data-[state=checked]:text-white data-[state=checked]:border-transparent bg-[rgba(255,255,255,0.05)] transition-colors';
  for(const variant of ['danger-soft','warning-soft','success-soft','custom-variant'])for(const checked of states)for(const uiType of [undefined,'default','outline','solid','unstyled']){
    const legacyPaint=renderToStaticMarkup(<Checkbox variant={variant} uiType={uiType} checked={checked} className="bg-black" style={{outlineOffset:9}}/>);
    assert.equal(attr(tag(legacyPaint),'class'),legacy+' bg-black');assert.match(tag(legacyPaint),/outline-offset:9px/);
    assert.equal((legacyPaint.match(/lucide-check/g)||[]).length,checked===false?0:1);
    assert.ok(!legacyPaint.includes('lucide-minus'));
  }
  for(const variant of variants)for(const checked of states)for(const uiType of ['outline','solid','soft','neutral','tinted','unstyled','custom']){
    const html=renderToStaticMarkup(<Checkbox variant={variant} uiType={uiType} checked={checked}/>);
    assert.equal(attr(tag(html),'class'),legacy);
  }
  for(const checked of states){
    const leaf=renderToStaticMarkup(<Checkbox asChild checked={checked} variant="primary" className="bg-black"><button data-caller-leaf="yes"><span>Caller content</span></button></Checkbox>);
    assert.equal((leaf.match(/data-caller-leaf/g)||[]).length,1);assert.match(leaf,/<span>Caller content<\/span>/);assert.ok(!leaf.includes('lucide-check')&&!leaf.includes('lucide-minus'));assert.equal(attr(tag(leaf),'class'),legacy+' bg-black');
  }
  const raw={__html:'<span data-owned>authored</span>'};
  for(const html of [renderToStaticMarkup(<Checkbox variant="primary" dangerouslySetInnerHTML={raw}/>),await stream(<PublicCheckbox version="padding" variant="primary" dangerouslySetInnerHTML={raw}/>)]){assert.match(html,/<span data-owned>authored<\/span>/);assert.ok(!html.includes('lucide-check')&&!html.includes('lucide-minus'));assert.equal(attr(tag(html),'class'),legacy);}
  const caller=renderToStaticMarkup(<Checkbox checked type="submit" className="bg-black text-red-500 outline-none" style={{backgroundColor:'#ff00ff'}}/>);
  assert.match(tag(caller),/type="submit"/);assert.match(tag(caller),/background-color:#ff00ff/);assert.ok(classes(caller).includes('bg-black')&&classes(caller).includes('text-red-500')&&classes(caller).includes('outline-none'));
});
