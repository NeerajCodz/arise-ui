import assert from 'node:assert/strict';
import test from 'node:test';
import React, { type ComponentPropsWithoutRef } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { NativeSelect } from '../../../src/ui/index';
import { VERSIONS } from '../../../src/ui/types/common';

type Props = ComponentPropsWithoutRef<typeof NativeSelect>;
type FamilySelect = React.ComponentType<Props>;
const fromUntypedCaller = (props: Record<string, unknown>) => props as Props;

const choices = () => <>
  <option value="0">Zero</option>
  <optgroup label="More"><option value="b">Beta</option></optgroup>
</>;

function optionTags(html: string) {
  return Array.from(html.matchAll(/<option\b[^>]*>/g), match => match[0]);
}

function selectedValues(html: string) {
  return optionTags(html).filter(tag => /\sselected=""/.test(tag))
    .map(tag => tag.match(/\svalue="([^"]*)"/)?.[1]);
}

function render(Select: FamilySelect, props: Props) {
  return renderToStaticMarkup(<Select name="facility" form="owner-form" className="caller-select"
    aria-label="Facility" style={{ backgroundColor: '#121212' }} {...props}>{choices()}</Select>);
}

function assertNativeMarkup(html: string, placeholder: boolean, label: string) {
  const host = html.match(/<select\b[^>]*>/)?.[0];
  assert.ok(host, label + ': native select host');
  assert.match(host, /\sname="facility"/, label);
  assert.match(host, /\sform="owner-form"/, label);
  assert.match(host, /\saria-label="Facility"/, label);
  assert.match(host, /\bcaller-select\b/, label);
  assert.match(host, /background-color:#121212/, label);
  assert.match(html, /<optgroup label="More">/, label + ': caller optgroup');
  const tags = optionTags(html);
  assert.equal(tags.length, placeholder ? 3 : 2, label + ': options');
  if (placeholder) {
    assert.match(tags[0], /\svalue=""/, label + ': first placeholder has blank value');
    assert.match(tags[0], /\sdisabled=""/, label + ': placeholder is not a valid choice');
  }
}

test('public required native select starts with its disabled placeholder selected', () => {
  const html = render(NativeSelect, { placeholder:'Choose one',required:true });
  assertNativeMarkup(html, true, 'public');
  assert.match(html, /<select\b[^>]*\srequired=""/);
  assert.deepEqual(selectedValues(html), [''],
    'single-row untouched select must not implicitly choose a real option instead of its disabled placeholder');
});

test('nullish runtime value initializes an uncontrolled placeholder without adding conflicting React props', () => {
  const errors: string[] = [];
  const original = console.error;
  try {
    console.error = (...args: unknown[]) => errors.push(args.map(String).join(' '));
    const html = render(NativeSelect, fromUntypedCaller({ placeholder:'Choose one',value:null,defaultValue:null }));
    assert.deepEqual(selectedValues(html), ['']);
  } finally {
    console.error = original;
  }
  assert.deepEqual(errors, [], 'nullish value must not be passed alongside the implicit default');
});

test('all 21 NativeSelect skins only initialize a disabled placeholder for an untouched single dropdown', async () => {
  const cases: { id:string; props:Props; selected:string[]; placeholder?:boolean }[] = [
    { id:'required',props:{placeholder:'Choose one',required:true},selected:[''] },
    { id:'optional',props:{placeholder:'Choose one'},selected:[''] },
    { id:'nullish-runtime',props:fromUntypedCaller({placeholder:'Choose one',value:null,defaultValue:null}),selected:[''] },
    { id:'disabled',props:{placeholder:'Choose one',required:true,disabled:true},selected:[''] },
    { id:'explicit-default',props:{placeholder:'Choose one',defaultValue:'b'},selected:['b'] },
    { id:'numeric-default',props:{placeholder:'Choose one',defaultValue:0},selected:['0'] },
    { id:'explicit-empty',props:{placeholder:'Choose one',defaultValue:''},selected:[''] },
    { id:'controlled',props:{placeholder:'Choose one',value:'b',onChange(){}},selected:['b'] },
    { id:'controlled-zero',props:{placeholder:'Choose one',value:0,onChange(){}},selected:['0'] },
    { id:'controlled-empty',props:{placeholder:'Choose one',value:'',onChange(){}},selected:[''] },
    { id:'multiple',props:{placeholder:'Choose one',multiple:true},selected:[] },
    { id:'multiple-default',props:{placeholder:'Choose one',multiple:true,defaultValue:['0','b']},selected:['0','b'] },
    { id:'multiple-controlled',props:{placeholder:'Choose one',multiple:true,value:['b'],onChange(){}},selected:['b'] },
    { id:'runtime-listbox',props:fromUntypedCaller({placeholder:'Choose one',size:3}),selected:[] },
    { id:'runtime-listbox-default',props:fromUntypedCaller({placeholder:'Choose one',size:3,defaultValue:'b'}),selected:['b'] },
    { id:'runtime-single-row',props:fromUntypedCaller({placeholder:'Choose one',size:1}),selected:[''] },
    { id:'no-placeholder',props:{},selected:[],placeholder:false },
    { id:'no-placeholder-default',props:{defaultValue:'b'},selected:['b'],placeholder:false },
    { id:'empty-placeholder',props:{placeholder:''},selected:[],placeholder:false },
  ];
  for (const family of VERSIONS) {
    const { NativeSelect: Family } = await import('../../../src/ui/components/' + family + '/native-select.tsx');
    for (const { id, props, selected, placeholder=true } of cases) {
      const label = family + ' ' + id;
      const html = render(Family, props);
      assertNativeMarkup(html, placeholder, label);
      if (props.disabled) assert.match(html, /<select\b[^>]*\sdisabled=""/, label);
      if (props.multiple) assert.match(html, /<select\b[^>]*\smultiple=""/, label);
      assert.deepEqual(selectedValues(html), selected, label);
    }
  }
});
