import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { compile } from 'tailwindcss';
import { Button } from '../button';
import { createVariantCssVariables } from '../../../core/variant-style-provider';

const stock = 'arise-matrix-button-default';
const grid = 'arise-matrix-button-lattice';
const sweep = 'arise-matrix-button-sweep';
function host(markup:string, tag='button') {
  const match = markup.match(new RegExp('<'+tag+'\\b[^>]*>'));
  assert.ok(match, markup);
  return match[0];
}
function classes(markup:string, tag='button') {
  return (host(markup, tag).match(/\bclass="([^"]*)"/)?.[1] ?? '').split(/\s+/);
}
const contrast = (a:string,b:string) => {
  const luminance=(color:string) => {
    assert.match(color,/^#[0-9a-f]{6}$/i);
    return [1,3,5].map(i=>parseInt(color.slice(i,i+2),16)/255)
      .reduce((s,v,i)=>s+[.2126,.7152,.0722][i]*(v<=.04045?v/12.92:((v+.055)/1.055)**2.4),0);
  };
  const x=luminance(a),y=luminance(b);
  return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);
};

test('Matrix Button Slot renders the actual caller anchor and native form button without wrappers',()=>{
  const anchor=renderToStaticMarkup(<Button variant="default" asChild htmlType="submit"><a href="/matrix" id="matrix-anchor" className="text-[#123456]" style={{color:'#334455'}}>Explore</a></Button>);
  assert.match(anchor,/^<a [^>]*href="\/matrix"[^>]*>Explore<\/a>$/);
  assert.doesNotMatch(host(anchor,'a'),/\stype=|\seffects=/);
  assert.match(host(anchor,'a'),/style="color:#334455"/);
  assert.ok(classes(anchor,'a').includes('text-[#123456]'));
  assert.ok(!classes(anchor,'a').includes(grid)&&!classes(anchor,'a').includes(sweep));
  for(const [supplied,expected] of [['button','button'],['submit','submit'],['reset','reset']] as const){
    const html=renderToStaticMarkup(<Button variant="default" asChild htmlType={supplied}><button type={undefined} data-caller="yes">Use</button></Button>);
    assert.match(html,/^<button [^>]*>Use<\/button>$/);
    assert.match(host(html),new RegExp('type="'+expected+'"'));
    assert.match(host(html),/data-caller="yes"/);
  }
  const childWins=renderToStaticMarkup(<Button asChild htmlType="reset"><button type="submit">Run</button></Button>);
  assert.match(host(childWins),/type="submit"/);
});

test('Matrix stock default is a square native button with static lattice and optional own sweep',()=>{
  const enabled=renderToStaticMarkup(<Button variant="default" effects="on" size="default" htmlType="submit"><span data-caller-label="">Launch</span></Button>);
  const off=renderToStaticMarkup(<Button variant="default" effects="off" size="default"><span data-caller-label="">Launch</span></Button>);
  for(const html of [enabled,off]){
    const names=classes(html);
    assert.ok(names.includes(stock)&&names.includes(grid),html);
    assert.ok(names.includes('h-10')&&names.includes('font-mono')&&names.includes('rounded-none'),html);
    assert.ok(names.includes('arise-forced-focus'),html);
    assert.match(html,/^[\s\S]*<span data-caller-label="">Launch<\/span><\/button>$/);
    assert.equal((html.match(/<span\b/g)??[]).length,1);
    assert.doesNotMatch(html,/<div|animate-shine|\seffects=/);
  }
  assert.match(host(enabled),/type="submit"/);
  assert.ok(classes(enabled).includes(sweep));
  assert.ok(!classes(off).includes(sweep));
  const disabled=renderToStaticMarkup(<Button variant="default" effects="on" disabled>Disabled</Button>);
  const aria=renderToStaticMarkup(<Button variant="default" effects="on" aria-disabled="true">Disabled</Button>);
  for(const html of [disabled,aria])assert.ok(classes(html).includes(grid)&&!classes(html).includes(sweep));
});

test('Matrix caller-owned stock artwork is not synthesized, even through same-host pseudo utilities',()=>{
  for(const props of [
    {className:"caller-owned bg-[#abcdef] text-[#112233] before:content-['caller']"},
    {style:{backgroundImage:'linear-gradient(red,blue)',backgroundColor:'#abcdef',color:'#112233'}},
  ]){
    const html=renderToStaticMarkup(<Button variant="default" effects="on" {...props}>Own</Button>);
    assert.ok(!classes(html).includes(grid)&&!classes(html).includes(sweep),html);
    assert.doesNotMatch(html,/<div|animate-shine|\seffects=/);
    if(props.className)assert.ok(classes(html).includes('caller-owned'));
    else assert.match(host(html),/background-image:linear-gradient\(red,blue\);background-color:#abcdef;color:#112233/);
  }
  for(const variant of ['outline','secondary','ghost','link','solid','destructive'] as const){
    const html=renderToStaticMarkup(<Button variant={variant}>Other</Button>);
    assert.ok(![stock,grid,sweep].some(name=>classes(html).includes(name)),html);
  }
});

test('Matrix actual default provider edge and focus role are qualified and compiled lattice retains two axes',async()=>{
  const tokens=createVariantCssVariables('default','matrix-grid');
  assert.equal(tokens['--mg-surface'],'#1e293b');assert.equal(tokens['--mg-text'],'#e2e8f0');
  assert.equal(tokens['--mg-border'],'#475569');assert.equal(tokens['--df-ring'],'#94a3b8');
  assert.ok(contrast(tokens['--mg-border'],tokens['--mg-surface'])<3);
  assert.ok(contrast(tokens['--df-ring'],tokens['--mg-surface'])>=3);
  assert.ok(contrast(tokens['--df-ring'],'#19313b')>=3);
  assert.ok(contrast(tokens['--mg-text'],tokens['--mg-surface'])>=4.5);
  const names=classes(renderToStaticMarkup(<Button variant="default" effects="on">Compile</Button>));
  assert.ok(names.includes(stock)&&names.includes(grid)&&names.includes(sweep));
  assert.ok(names.includes('focus-visible:outline-[color:var(--df-ring,var(--mg-accent))]'));
  assert.ok(names.includes('focus-visible:outline-2')&&names.includes('focus-visible:outline-offset-2')&&names.includes('focus-visible:outline-solid'));
  assert.ok(!names.includes('focus-visible:outline-none')&&!names.includes('focus-visible:ring-2')&&!names.includes('focus-visible:ring-offset-2'));
  assert.ok(names.includes('focus-visible:ring-offset-0'));
  const authored=readFileSync(new URL('../button-grid.css',import.meta.url),'utf8');
  const css=(await compile(authored+'\n@theme { --spacing: .25rem; }\n@tailwind utilities;')).build(names);
  assert.match(css,/border:\s*1px solid var\(--df-ring,\s*var\(--mg-text\)\)/);
  assert.match(css,/background-color:\s*var\(--mg-surface\)/);
  assert.match(css,/color:\s*var\(--mg-text\)/);
  assert.match(css,/linear-gradient\(to right,[^;]*var\(--mg-grid\)[^;]*linear-gradient\(to bottom,[^;]*var\(--mg-grid\)/);
  assert.match(css,/background-size:\s*10px 10px/);
  assert.match(css,/pointer-events:\s*none/);
  assert.match(css,/z-index:\s*-1/);
  assert.match(css,/animation:\s*arise-matrix-button-sweep 500ms/);
  assert.match(css,/prefers-reduced-motion:\s*no-preference/);
  assert.match(css,/forced-colors:\s*none/);
  assert.match(css,/forced-colors:\s*active/);
  assert.match(css,/background-image:\s*none/);
  assert.match(css,/border-color:\s*ButtonText/i);
  assert.match(css,/outline-color:\s*var\(--df-ring,\s*var\(--mg-accent\)\)/);
  assert.match(css,/outline-width:\s*2px/);
});
