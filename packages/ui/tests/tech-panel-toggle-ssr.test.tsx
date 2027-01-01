import assert from 'node:assert/strict';
import test from 'node:test';
import * as React from 'react';
import { renderToStaticMarkup, renderToPipeableStream } from 'react-dom/server';
import { compile } from 'tailwindcss';
import { Toggle } from '../../../src/ui/components/tech-panel/toggle';
import { ToggleGroup, ToggleGroupItem } from '../../../src/ui/components/tech-panel/toggle-group';
import { createVariantCssVariables } from '../../../src/ui/core/variant-style-provider';
import { Toggle as PublicToggle } from '../../../src/ui/handlers/toggle';
import { ToggleGroup as PublicToggleGroup, ToggleGroupItem as PublicToggleGroupItem } from '../../../src/ui/handlers/toggle-group';
import { renderPipeableToString } from '../../../src/ui/core/__tests__/render-pipeable';

const variants = ['default','primary','secondary','accent','neutral','inverse','success','warning','destructive','info'] as const;
const tags = (html: string, name: string) => [...html.matchAll(new RegExp('<'+name+'\\b[^>]*>','g'))].map(match=>match[0]);
const attr = (tag: string, name: string) => tag.match(new RegExp('\\s'+name+'="([^"]*)"'))?.[1];
const classes = (html: string) => [...html.matchAll(/class="([^"]*)"/g)]
  .flatMap(match=>match[1].replaceAll('&amp;','&').replaceAll('&#x27;',"'").replaceAll('&quot;','"').split(/\s+/)).filter(Boolean);
const css = async (html: string) => (await compile('@theme { --spacing: .25rem; } @tailwind utilities;')).build([...new Set(classes(html))]);
const rgb = (value:string) => {
  assert.match(value,/^#[0-9a-f]{6}$/i,'known opaque provider role');
  return [1,3,5].map(index=>parseInt(value.slice(index,index+2),16));
};
const lum = (color:number[]) => color.reduce((sum,byte,index)=>{const x=byte/255;return sum+[.2126,.7152,.0722][index]*(x<=.04045?x/12.92:((x+.055)/1.055)**2.4);},0);
const contrast = (a:number[],b:number[]) => { const x=lum(a),y=lum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05); };
const backings = [[10,14,20],[28,28,34],[25,49,59]];
const tag = (markup:string,id:string) => {
  const found = tags(markup,'button').filter(node=>attr(node,'id')===id);
  assert.equal(found.length,1,id);return found[0];
};

test('Tech Panel actual opaque pressed Toggle and group item retain visible native ink', async () => {
  const ratios:number[] = [];
  for (const variant of variants) for (const visualType of ['default','outline']) {
    const markup = renderToStaticMarkup(<form>
      <Toggle id="standalone" defaultPressed aria-label="Bold" visualType={visualType} variant={variant as 'default'}><svg aria-hidden="true"/></Toggle>
      <ToggleGroup type="multiple" aria-label="Formatting" defaultValue={['a']} visualType={visualType} variant={variant as 'default'}>
        <ToggleGroupItem value="a" id="selected" aria-label="Italic">I</ToggleGroupItem>
        <ToggleGroupItem value="b" id="unselected">U</ToggleGroupItem>
      </ToggleGroup>
    </form>);
    const v=createVariantCssVariables(variant,'tech-panel');
    for (const id of ['standalone','selected']) {
      const button=tag(markup,id);
      assert.deepEqual([attr(button,'type'),attr(button,'aria-pressed'),attr(button,'data-state')],['button','true','on']);
      const compiled=await css(button);
      const actualPair = /color: var\(--df-accent-foreground(?:,[^)]+)?\);/.test(compiled);
      assert.match(compiled,/background-color: var\(--tp-accent\);/);
      assert.ok(actualPair || /color: var\(--tp-bg\);/.test(compiled),'actual compiled stock pressed ink');
      const ratio=contrast(rgb(v['--tp-accent']),rgb(v[actualPair?'--df-accent-foreground':'--tp-bg']));
      assert.ok(ratio>=4.5,variant+' '+visualType+' '+id+' actual opaque pressed ink '+ratio.toFixed(3)+':1');
      ratios.push(ratio);
      assert.match(compiled,/:where\(&\[data-state="?on"?\]\)\s*\{\s*color: var\(--df-accent-foreground/,'weak selected ink');
      assert.doesNotMatch(compiled,/&:hover\s*\{[^}]*color: var\(--tp-accent\);/s,'hover cannot override pressed ink');
    }
    assert.equal(attr(tag(markup,'unselected'),'aria-pressed'),'false');
  }
  console.log('Tech Panel toggle minimum authored pressed ink '+Math.min(...ratios).toFixed(3)+':1');
});

test('Tech Panel stock native square edge and keyboard focus are qualified with static forced/reduced paint', async () => {
  const markup=renderToStaticMarkup(<Toggle aria-label="Native" defaultPressed>Bold</Toggle>);
  const compiled=await css(markup);
  assert.match(compiled,/:where\(&\)\s*\{\s*border-color: var\(--df-ring,var\(--tp-border-outer\)\);/);
  assert.match(compiled,/:where\(&:focus-visible\)\s*\{[^{}]*outline-width: 2px;/);
  assert.match(compiled,/:where\(&:focus-visible\)\s*\{\s*outline-offset: 2px;/);
  assert.match(compiled,/outline-color: var\(--df-ring,var\(--tp-accent\)\);/);
  assert.match(compiled,/border-radius: 0;/);
  assert.match(compiled,/@media \(prefers-reduced-motion: reduce\)[\s\S]*transition-property: none;/);
  assert.match(compiled,/@media \(forced-colors: active\)[\s\S]*outline-color: Highlight;/);
  assert.match(compiled,/@media \(forced-colors: active\)[\s\S]*color: HighlightText;/);
  assert.doesNotMatch(compiled,/!important/);
  for(const variant of variants) {
    const v=createVariantCssVariables(variant,'tech-panel');
    assert.ok(backings.every(backing=>contrast(rgb(v['--df-ring']),backing)>=3),variant+' qualified perimeter/focus outside edge');
  }
});

test('Tech Panel native caller paint, Slot, raw and semantic soft paths preserve host contracts', async () => {
  const callerClass='rounded-full bg-[#123456] text-[#abcdef] border-[#e9ca72] outline-[#112233]';
  const html=renderToStaticMarkup(<div>
    <Toggle id="caller" className={callerClass} style={{color:'#556677',background:'#112233'}} defaultPressed aria-label="caller">Caller</Toggle>
    <Toggle asChild defaultPressed><button id="slot" type="submit" data-probe="slot"><em>native slot</em></button></Toggle>
    <Toggle id="raw" dangerouslySetInnerHTML={{__html:'<i>raw text</i>'}}/>
    <Toggle id="soft" variant={'danger-soft' as 'default'} defaultPressed>Soft</Toggle>
    <ToggleGroup type="multiple" variant={'success-soft' as 'default'} defaultValue={['a']}>
      <ToggleGroupItem value="a" id="soft-group">Soft group</ToggleGroupItem>
    </ToggleGroup>
    <ToggleGroup type="multiple" defaultValue={['a']}>
      <ToggleGroupItem value="a" id="caller-group" className={callerClass} style={{color:'#556677'}}>Group caller</ToggleGroupItem>
      <ToggleGroupItem value="b" asChild><button id="group-slot" type="button"><em>Group slot</em></button></ToggleGroupItem>
    </ToggleGroup>
  </div>);
  assert.match(tag(html,'caller'),/style="color:#556677;background:#112233"/);
  assert.match(tag(html,'caller-group'),/style="color:#556677"/);
  for (const id of ['caller','caller-group']) assert.ok(attr(tag(html,id),'class')?.endsWith(callerClass));
  for (const id of ['slot','group-slot']) {
    assert.ok(tag(html,id));assert.match(html,/\<em\>(?:native slot|Group slot)\<\/em\>/);
  }
  assert.match(html,/<i>raw text<\/i>/);
  for (const id of ['slot','group-slot','raw','soft','soft-group']) {
    assert.doesNotMatch(attr(tag(html,id),'class')??'',/\[:where\(/,id+' unchanged caller/legacy path');
    assert.match(attr(tag(html,id),'class')??'',/data-\[state=on\]:text-\[var\(--tp-bg\)\]/,id+' retains legacy ink');
  }
  const compiled=await css(tag(html,'caller')+tag(html,'caller-group'));
  assert.match(compiled,/background-color: #123456;/);assert.match(compiled,/color: #abcdef;/);
  assert.match(compiled,/border-color: #e9ca72;/);assert.match(compiled,/outline-color: #112233;/);
});
test('Tech Panel public omitted stock size uses native 40px default without re-owning legacy paths', async () => {
  const sizes = [undefined, 'default', 'sm', 'lg'] as const;
  const markup = await renderPipeableToString(<form>
    {(['default','outline'] as const).flatMap(uiType => sizes.map(size => (
      <PublicToggle key={uiType+size} id={'public-'+uiType+'-'+size} version="tech-panel" uiType={uiType}
        size={size} defaultPressed aria-label="Bold"><svg aria-hidden="true"/></PublicToggle>
    )))}
    <PublicToggleGroup version="tech-panel" uiType="outline" type="multiple" defaultValue={['a']}>
      <PublicToggleGroupItem id="public-group-default" value="a">Default</PublicToggleGroupItem>
    </PublicToggleGroup>
    <PublicToggleGroup version="tech-panel" uiType="default" type="multiple" size="sm" defaultValue={['b']}>
      <PublicToggleGroupItem id="public-group-sm" value="b" size="lg">Group owns size</PublicToggleGroupItem>
    </PublicToggleGroup>
    <PublicToggle id="public-caller" version="tech-panel" uiType="default" className="h-8 px-1" defaultPressed>Caller</PublicToggle>
    <PublicToggle version="tech-panel" uiType="default" asChild defaultPressed><button id="public-slot" type="submit"><em>Slot</em></button></PublicToggle>
    <PublicToggle id="public-raw" version="tech-panel" uiType="default" dangerouslySetInnerHTML={{__html:'<i>Raw</i>'}}/>
    <PublicToggle id="public-soft" version="tech-panel" variant="danger-soft" defaultPressed>Soft</PublicToggle>
  </form>, renderToPipeableStream);
  const publicClass = (id: string) => (attr(tag(markup,id),'class')??'').replaceAll('&amp;','&');
  for (const uiType of ['default','outline']) for (const size of sizes) {
    const button = tag(markup,'public-'+uiType+'-'+size);
    const expected = size === 'sm' ? 9 : size === 'lg' ? 11 : 10;
    assert.deepEqual([attr(button,'type'),attr(button,'aria-pressed')],['button','true']);
    assert.match(publicClass('public-'+uiType+'-'+size),new RegExp('\\[:where\\(&\\)\\]:h-'+expected+'(?:\\s|$)'));
    assert.match(await css(button),new RegExp('height: calc\\(var\\(--spacing\\) \\* '+expected+'\\);'));
  }
  assert.match(publicClass('public-group-default'),/\[:where\(&\)\]:h-10/);
  assert.match(publicClass('public-group-sm'),/\[:where\(&\)\]:h-9/);
  const caller = publicClass('public-caller');
  assert.match(caller,/\[:where\(&\)\]:h-10/);
  assert.ok(caller.endsWith('h-8 px-1'),'caller sizing still wins weak stock paint');
  for (const id of ['public-slot','public-raw','public-soft']) {
    const cls = publicClass(id);
    assert.doesNotMatch(cls,/\[:where\(&\)\]:h-10|(?:^| )h-10(?: |$)/,id+' legacy omitted sizing remains unchanged');
    assert.match(cls,/data-\[state=on\]:text-\[var\(--tp-bg\)\]/);
  }
  assert.equal(attr(tag(markup,'public-slot'),'type'),'submit');
  assert.match(markup,/<em>Slot<\/em>/);
  assert.match(markup,/<i>Raw<\/i>/);
});
