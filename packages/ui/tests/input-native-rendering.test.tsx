import assert from 'node:assert/strict';
import test from 'node:test';
import { compile } from 'tailwindcss';
import { renderToPipeableStream } from 'react-dom/server';
import type { ComponentPropsWithoutRef, ReactElement } from 'react';
import Input from '../../../src/ui/handlers/input';
import { renderPipeableToString } from '../../../src/ui/core/__tests__/render-pipeable';
import { VERSIONS } from '../../../src/ui/types/common';
import type { HTMLInputType } from '../../../src/ui/types/components/input';

const nativeTypes = [
  'text', 'password', 'email', 'number', 'tel', 'url', 'search', 'date', 'time',
  'datetime-local', 'month', 'week', 'color', 'file', 'range', 'hidden',
] as const satisfies readonly HTMLInputType[];

function renderLazy(element: ReactElement) {
  return renderPipeableToString(element, renderToPipeableStream, 15_000, 'public Input SSR timed out');
}

function nativeTags(html: string) {
  const tags = new Map<string, string>();
  for (const match of html.matchAll(/<input\b[^>]*>/g)) {
    const tag = match[0], name = tag.match(/\sname="([^"]+)"/)?.[1];
    assert.ok(name && !tags.has(name), 'expected unique named native input: ' + tag);
    tags.set(name, tag);
  }
  return tags;
}

function attr(tag: string, name: string) {
  return tag.match(new RegExp('\\s' + name + '="([^"]*)"', 'i'))?.[1];
}

function expectNative(tag: string | undefined, name: string, native: string) {
  assert.ok(tag, name + ': missing native INPUT');
  assert.equal(attr(tag, 'type'), native, name + ': wrong actual native type');
  assert.equal(attr(tag, 'htmlType'), undefined, name + ': private native alias leaked to DOM');
  return tag;
}

test('every advertised native input type reaches the real host in all 21 public families', async () => {
  const html = await renderLazy(<form>{VERSIONS.flatMap(version => nativeTypes.map(htmlType =>
    <Input key={version + '-' + htmlType} version={version} type="outline"
      htmlType={htmlType} name={version + '-' + htmlType} />))}</form>);
  const tags = nativeTags(html);
  assert.equal(tags.size, VERSIONS.length * nativeTypes.length);
  for (const version of VERSIONS) {
    for (const native of nativeTypes) {
      const name = version + '-' + native;
      expectNative(tags.get(name), name, native);
    }
  }
});

const noVisualVariants = new Set(['ghost', 'glass-morphism', 'honey-comb', 'matrix-grid', 'neon', 'padding']);
type PublicProps = ComponentPropsWithoutRef<typeof Input>;
const fromUntypedCaller = (props: Record<string, unknown>) => props as PublicProps;

test('public Input keeps visual aliases independent of native type and preserves caller form attributes', async () => {
  const cases = [
    { id: 'default', props: {}, native: 'text', visual: 'default' },
    { id: 'outline', props: { type: 'outline' }, native: 'text', visual: 'outline' },
    { id: 'email', props: { type: 'outline', htmlType: 'email' }, native: 'email', visual: 'outline' },
    { id: 'password', props: { type: 'outline', uiType: 'ghost', htmlType: 'password' }, native: 'password', visual: 'ghost' },
    { id: 'runtime-native', props: fromUntypedCaller({ type: 'number' }), native: 'number', visual: 'default' },
    { id: 'override-native', props: fromUntypedCaller({type:'number',htmlType:'password',uiType:'outline'}), native:'password',visual:'outline' },
    { id: 'runtime-visual', props: fromUntypedCaller({type:'outline',uiType:'ghost',visualType:'default',htmlType:'email'}), native:'email',visual:'default' },
    { id: 'invalid-alias', props: fromUntypedCaller({type:'outline',htmlType:'submit'}), native:'text',visual:'outline' },
    { id: 'invalid-action', props: fromUntypedCaller({type:'submit',htmlType:'arbitrary'}), native:'text',visual:'submit' },
  ] as const;
  const html = await renderLazy(<>{VERSIONS.flatMap(version => cases.map(({ id, props }) =>
    <Input key={version + '-' + id} version={version} {...props} name={version + '-' + id}
      inputMode="numeric" required disabled defaultValue="2" form="external-form"
      defaultChecked className="caller-input-class" style={{backgroundColor:'#010203'}} />))}</>);
  const tags = nativeTags(html);
  for (const version of VERSIONS) {
    for (const {id, native, visual} of cases) {
      const name = version + '-' + id;
      const tag = expectNative(tags.get(name), name, native);
      for (const [key,value] of Object.entries({
        inputmode:'numeric',required:'',disabled:'',value:'2',form:'external-form',checked:'',
      })) assert.equal(attr(tag,key),value,name + ': caller ' + key);
      assert.match(attr(tag,'class') || '', /\bcaller-input-class\b/,name);
      assert.match(attr(tag,'style') || '', /background-color:#010203/,name);
      if (!noVisualVariants.has(version)) {
        assert.equal(attr(tag,'data-type'),visual,name + ': visual alias changed');
      }
    }
    const classes = (id: string) => attr(tags.get(version + '-' + id)!, 'class');
    assert.equal(classes('outline'), classes('email'), version + ': native email changes competitor visual styling');
    assert.equal(classes('default'), classes('runtime-native'), version + ': legacy native number changes default styling');
    assert.equal(classes('outline'), classes('override-native'), version + ': explicit native type changes outline styling');
  }
});

test('Default native email and text keep the same locked compiled outline and caller ink', async () => {
  const html = await renderLazy(<>
    <Input version="default" name="plain" type="outline" />
    <Input version="default" name="typed" type="outline" htmlType="email" />
  </>);
  const tags = nativeTags(html);
  const plain = expectNative(tags.get('plain'), 'plain', 'text');
  const typed = expectNative(tags.get('typed'), 'typed', 'email');
  const plainClasses = attr(plain, 'class')!.split(/\s+/);
  const typedClasses = attr(typed, 'class')!.split(/\s+/);
  assert.deepEqual(plainClasses, typedClasses);
  const compiler = await compile('@tailwind utilities;');
  const css = compiler.build(typedClasses);
  assert.match(css, /background-color:\s*transparent;/);
  assert.match(css, /border-color:\s*var\(--df-border\)/);
  assert.match(css, /&::placeholder\s*\{\s*color:\s*var\(--df-muted-foreground\)/);
});
