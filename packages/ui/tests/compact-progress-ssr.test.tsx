
import assert from 'node:assert/strict';
import test from 'node:test';
import * as React from 'react';
import { renderToStaticMarkup, renderToPipeableStream } from 'react-dom/server';
import { compile } from 'tailwindcss';
import { Progress as Native } from '../../../src/ui/components/compact/progress';
import { Progress as Public } from '../../../src/ui/handlers/progress';
import { createVariantCssVariables, VariantStyleProvider } from '../../../src/ui/core/variant-style-provider';
import { renderPipeableToString } from '../../../src/ui/core/__tests__/render-pipeable';

const variants=['default','primary','secondary','accent','neutral','inverse','success','warning','destructive','info'] as const;
const backings=[[10,14,20],[28,28,34],[25,49,59]];
const attr=(tag:string,name:string)=>tag.match(new RegExp('\\s'+name+'="([^"]*)"'))?.[1];
const classes=(tag:string)=>(attr(tag,'class')??'').replaceAll('&amp;','&').split(/\s+/).filter(Boolean);
const cssFor=async(tag:string)=>(await compile('@theme { --spacing: .25rem; --radius-md:.375rem; } @tailwind utilities;')).build([...new Set(classes(tag))]);
const rgb=(value:string)=>{
  assert.match(value,/^#[0-9a-f]{6}$/i,'actual opaque stock role');
  return [1,3,5].map(i=>parseInt(value.slice(i,i+2),16));
};
const luminance=(color:number[])=>color.reduce((sum,byte,i)=>{const v=byte/255;return sum+[.2126,.7152,.0722][i]*(v<=.04045?v/12.92:((v+.055)/1.055)**2.4);},0);
const contrast=(a:number[],b:number[])=>{const x=luminance(a),y=luminance(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);};
const tags=(markup:string)=>{
  const roots=[...markup.matchAll(/<div\b[^>]*>/g)].filter(x=>attr(x[0],'aria-label')==='Compact objective');
  assert.equal(roots.length,1,'actual native Compact progress root');
  const root=roots[0][0],fill=markup.slice(roots[0].index!+root.length).match(/^<div\b[^>]*>/)?.[0];
  assert.ok(fill,'actual native generated Compact objective range');return {root,fill};
};
const native=(props:Record<string,unknown>={})=>renderToStaticMarkup(<Native aria-label="Compact objective" value={13} max={20}
  getValueLabel={(value,max)=>value+' of '+max+' objectives'} {...props}/>);
const publicRender=(variant:string,props:Record<string,unknown>={})=>renderPipeableToString(
  <VariantStyleProvider version="compact" variant={variant as any}><Public version="compact" variant={variant as any}
    aria-label="Compact objective" value={13} max={20} getValueLabel={(value,max)=>value+' of '+max+' objectives'} className="w-full max-w-64 min-w-0" {...props}/></VariantStyleProvider>,
    renderToPipeableStream,15000,'Compact native public range SSR');
async function paint(markup:string,variant:string,direct=true){
  const {root,fill}=tags(markup),rootCss=await cssFor(root),fillCss=await cssFor(fill),values=createVariantCssVariables(variant as any,'compact');
  assert.match(fillCss,/background-color: var\(--cp-accent\);/,'original native accent fill');
  assert.deepEqual(['role','aria-valuemin','aria-valuemax','aria-valuenow','aria-valuetext','data-state','tabindex'].map(name=>attr(root,name)),
    ['progressbar','0','20','13','13 of 20 objectives','loading',undefined]);
  assert.equal(attr(root,'style'),direct?'border-radius:2px':undefined,'original direct/public native radius contracts');
  assert.equal(attr(fill,'style'),'transform:translateX(-35%)');assert.equal(attr(fill,'data-arise-progress-fill'),'true');
  assert.doesNotMatch(root,/data-arise-progress-fill/);
  const paired=rootCss.includes('background-color: color-mix(in srgb,var(--df-accent-foreground,var(--cp-bg,#0a0e14)) 85%,var(--cp-bg,#0a0e14));');
  assert.ok(paired||rootCss.includes('background-color: var(--cp-bg);'),'actual stock emitted quiet rail');
  const edgePaired=rootCss.includes('border-color: var(--df-ring,var(--cp-border,#1e293b));');
  assert.ok(edgePaired||rootCss.includes('border-color: var(--cp-border);'),'actual stock emitted native outside border');
  const accent=rgb(values['--cp-accent']),original=rgb(values['--cp-bg']),neutral=rgb(values['--df-accent-foreground']);
  const track=paired?original.map((channel,i)=>Math.round(channel*.15+neutral[i]*.85)):original;
  const edge=rgb(values[edgePaired?'--df-ring':'--cp-border']);
  return {variant,range:contrast(accent,track),edge:Math.min(...backings.map(back=>contrast(edge,back))),root,fill,rootCss,fillCss};
}
test('Compact actual native stock progress has independent readably distinct range and outside rail in every opaque palette',async()=>{
  const results=[];for(const variant of variants)results.push(await paint(native({variant}),variant));
  const failures=results.filter(v=>v.range<3||v.edge<3).map(v=>[v.variant,+v.range.toFixed(3),+v.edge.toFixed(3)]);
  console.log('Compact native actual range/edge',JSON.stringify(results.map(v=>[v.variant,+v.range.toFixed(3),+v.edge.toFixed(3)])));
  assert.deepEqual(failures,[],'actual authored native progress range and outside edge contrast');
  assert.ok(Math.min(...results.map(v=>v.range))>=3.5&&Math.min(...results.map(v=>v.edge))>=3.3,'qualified stock range and outside edge margin');
});
test('Compact public lazy actual gallery native progress preserves 65% semantics and readable selected rail roles',async()=>{
  const results=[];for(const variant of variants)results.push(await paint(await publicRender(variant),variant,false));
  const failures=results.filter(v=>v.range<3||v.edge<3).map(v=>[v.variant,+v.range.toFixed(3),+v.edge.toFixed(3)]);
  console.log('Compact public actual range/edge',JSON.stringify(results.map(v=>[v.variant,+v.range.toFixed(3),+v.edge.toFixed(3)])));
  assert.deepEqual(failures,[],'actual lazy public native selected range and outside edge contrast');
  assert.ok(Math.min(...results.map(v=>v.range))>=3.5&&Math.min(...results.map(v=>v.edge))>=3.3,'qualified public stock margin');
});
test('Compact stock native paint remains weak, caller exact inline style wins, and forced roles are scoped',async()=>{
  const html=native({variant:'primary',className:'h-7 bg-[#123456] border-[#abcdef] caller-owned',style:{backgroundColor:'#112233',borderColor:'#445566',height:19}});
  const {root,fill}=tags(html),css=await cssFor(root),fillCss=await cssFor(fill);
  assert.match(root,/style="background-color:#112233;border-color:#445566;height:19px"/);
  assert.ok(classes(root).join(' ').endsWith('h-7 bg-[#123456] border-[#abcdef] caller-owned'));
  assert.match(css,/:where\(&\)\s*\{\s*background-color: var\(--df-accent-foreground,var\(--cp-bg,#0a0e14\)\);\s*@supports \(color: color-mix\(in lab, red, red\)\)\s*\{\s*background-color: color-mix\(in srgb,var\(--df-accent-foreground,var\(--cp-bg,#0a0e14\)\) 85%,var\(--cp-bg,#0a0e14\)\);/);
  assert.match(css,/:where\(&\)\s*\{\s*border-color: var\(--df-ring,var\(--cp-border,#1e293b\)\);/);
  assert.match(css,/@media \(forced-colors: active\)\s*\{\s*:where\(&\)\s*\{\s*background-color: Canvas;/);
  assert.match(css,/@media \(forced-colors: active\)\s*\{\s*:where\(&\)\s*\{\s*border-color: CanvasText;/);
  assert.match(fillCss,/background-color: var\(--cp-accent\);/);
  assert.match(css,/:where\(&\)\s*\{\s*height: calc\(var\(--spacing\) \* 4\);/);
  assert.match(css,/:where\(&\)\s*\{\s*border-width: 1px;/);
  assert.match(css,/:where\(&\)\s*\{\s*border-style: solid;/);
  assert.match(css,/background-color: #123456;/);assert.match(css,/border-color: #abcdef;/);assert.doesNotMatch(css,/!important/);
});
test('Compact native caller Slot/raw, translucent and nonstock paths keep the original semantic range',()=>{
  const plain=renderToStaticMarkup(<Native asChild value={13} max={20}><span id="caller" style={{backgroundColor:'#123456'}}><em>Caller</em></span></Native>);
  assert.match(plain,/<span[^>]*role="progressbar"[^>]*>/);assert.match(plain,/<em>Caller<\/em>/);
  assert.equal([...plain.matchAll(/data-arise-progress-fill="true"/g)].length,1);
  assert.doesNotMatch(plain,/--df-accent-foreground|--df-ring/);
  const raw=renderToStaticMarkup(<Native asChild value={13} max={20}><span id="raw" dangerouslySetInnerHTML={{__html:'<i>Raw</i>'}}/></Native>);
  assert.match(raw,/<i>Raw<\/i>/);assert.doesNotMatch(raw,/data-arise-progress-fill|--df-accent-foreground|--df-ring/);
  for(const variant of ['danger-soft','success-soft','warning-soft','operator-custom'])assert.doesNotMatch(native({variant}),/--df-accent-foreground|--df-ring/);
});

test('Compact actual direct and public passive range retains all normalized native states and original geometry',async()=>{
  for(const item of [
    {value:0,now:'0',state:'loading',offset:-100},
    {value:13,now:'13',state:'loading',offset:-35},
    {value:20,now:'20',state:'complete',offset:0},
    {value:null,now:undefined,state:'indeterminate',offset:-100},
    {value:13,indeterminate:true,now:undefined,state:'indeterminate',offset:-100},
  ]){
    for(const [markup,direct] of [[native({variant:'primary',value:item.value,indeterminate:item.indeterminate}),true],
      [await publicRender('primary',{value:item.value,indeterminate:item.indeterminate}),false]] as const){
      const {root,fill}=tags(markup);
      assert.deepEqual(['role','aria-valuemin','aria-valuemax','aria-valuenow','aria-valuetext','data-state','tabindex'].map(name=>attr(root,name)),
        ['progressbar','0','20',item.now,item.now===undefined?undefined:item.now+' of 20 objectives',item.state,undefined]);
      assert.equal(attr(root,'style'),direct?'border-radius:2px':undefined);
      assert.equal(attr(fill,'style'),'transform:translateX('+item.offset+'%)');
      assert.equal(attr(fill,'data-state'),item.state);assert.equal(attr(fill,'data-arise-progress-fill'),'true');
      assert.equal([...markup.matchAll(/data-arise-progress-fill="true"/g)].length,1);
    }
  }
});
