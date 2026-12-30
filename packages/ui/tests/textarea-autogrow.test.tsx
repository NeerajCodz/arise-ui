import assert from 'node:assert/strict';
import test from 'node:test';
import React, { type ComponentPropsWithoutRef } from 'react';
import { compile } from 'tailwindcss';
import { renderToStaticMarkup } from 'react-dom/server';
import { Textarea } from '../../../src/ui/index';
import { VERSIONS } from '../../../src/ui/types/common';

type Props = ComponentPropsWithoutRef<typeof Textarea>;
type FamilyTextarea = React.ComponentType<Props>;
const lines = 'first line\nsecond line\nthird line\nfourth line\nfifth line\nsixth line';

function render(Family: FamilyTextarea, props: Props) {
  return renderToStaticMarkup(<Family name="notes" form="owner-form" rows={2} required disabled
    aria-label="Notes" aria-describedby="notes-hint" className="caller-textarea"
    defaultValue={lines} {...props} />);
}

function nativeTag(html: string) {
  const tags = Array.from(html.matchAll(/<textarea\b[^>]*>/g), match=>match[0]);
  assert.equal(tags.length,1,'expected one real native textarea');
  const tag=tags[0];
  for(const [name,value] of Object.entries({name:'notes',form:'owner-form',rows:'2',required:'',disabled:'',
    'aria-label':'Notes','aria-describedby':'notes-hint'})) {
    assert.equal(tag.match(new RegExp('\\s'+name+'="([^"]*)"'))?.[1],value,name);
  }
  assert.match(tag,/\bcaller-textarea\b/);
  assert.ok(html.includes('>'+lines+'</textarea>'),'caller multiline default value lost');
  return tag;
}

function attribute(tag: string,name: string) {
  return tag.match(new RegExp('\\s'+name+'="([^"]*)"'))?.[1];
}

function styles(tag: string) {
  return Object.fromEntries((attribute(tag,'style')??'').split(';')
    .filter(Boolean).map(declaration=>{
      const i=declaration.indexOf(':');
      return [declaration.slice(0,i),declaration.slice(i+1)];
    }));
}

test('public Textarea autoGrow opts into native content sizing without disabling fallback resizing', async()=>{
  const fixed=nativeTag(render(Textarea,{maxHeight:160,resize:'vertical'}));
  const auto=nativeTag(render(Textarea,{maxHeight:160,autoGrow:true}));
  const paint=styles(auto);
  assert.equal(attribute(auto,'data-auto-grow'),'true');
  assert.equal(paint['field-sizing'],'content','advertised autoGrow needs actual native content-based height');
  assert.equal(paint.resize,'vertical','manual resize remains available when native content sizing is unsupported');
  assert.equal(paint['max-height'],'160px');
  assert.equal(styles(fixed)['field-sizing'],undefined,'ordinary Textarea did not opt into autoGrow');
  assert.equal(attribute(auto,'class'),attribute(fixed,'class'),'autoGrow must preserve visual family styling');
  const classes=attribute(auto,'class')!.split(/\s+/).filter(name=>name==='w-full'||name.startsWith('min-h-['));
  assert.ok(classes.includes('w-full'));
  assert.ok(classes.some(name=>name.startsWith('min-h-[')));
  const compiler=await compile('@tailwind utilities;');
  const css=compiler.build(classes);
  assert.match(css,/\bwidth:\s*100%;/,'fixed available inline width');
  assert.match(css,/\bmin-height:\s*\d+px;/,'family minimum height retained');
});

test('all 21 delegated Textarea families keep native constraints, explicit resize and caller sizing authority', async()=>{
  for(const version of VERSIONS) {
    const {Textarea:Family}=await import('../../../src/ui/components/'+version+'/textarea.tsx');
    const auto=nativeTag(render(Family,{autoGrow:true,maxHeight:'14rem'}));
    const normal=nativeTag(render(Family,{maxHeight:'14rem'}));
    assert.equal(styles(auto)['field-sizing'],'content',version);
    assert.equal(styles(auto).resize,'vertical',version+' manual fallback');
    assert.equal(styles(auto)['max-height'],'14rem',version+' caller cap');
    assert.equal(styles(normal)['field-sizing'],undefined,version+' ordinary sizing');
    assert.equal(styles(normal).resize,'vertical',version+' ordinary native resize');
    assert.equal(attribute(auto,'class'),attribute(normal,'class'),version+' visual chrome unchanged');
    assert.match(attribute(auto,'class')??'',/\bw-full\b/,version);
    assert.match(attribute(auto,'class')??'',/\bmin-h-\[\d+px\]/,version);
    for(const resize of ['none','vertical','horizontal','both'] as const) {
      assert.equal(styles(nativeTag(render(Family,{autoGrow:true,resize}))).resize,resize,version+' explicit resize');
    }
    const override=styles(nativeTag(render(Family,{autoGrow:true,resize:'both',maxHeight:160,
      style:{fieldSizing:'fixed',height:'96px',maxHeight:'180px',resize:'horizontal'}})));
    assert.equal(override['field-sizing'],'fixed',version+' inline fieldSizing wins');
    assert.equal(override.height,'96px',version+' inline height wins');
    assert.equal(override['max-height'],'180px',version+' inline cap wins');
    assert.equal(override.resize,'horizontal',version+' inline resize wins');
  }
});
