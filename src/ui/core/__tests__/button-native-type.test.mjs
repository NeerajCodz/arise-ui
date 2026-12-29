import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { VERSIONS } from '../../../../packages/core/src/versions.ts';

const read = (path) => readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8');

test('Button classifies native types without leaking visual aliases or changing ordinary handlers', async () => {
  assert.match(read('handlers/button.tsx'), /componentName:\s*'button',[\s\S]*?nativeTypeMatcher:\s*isNativeButtonType/);
  assert.match(read('core/create-handler.tsx'), /resolveHandlerTypeProps\(type, uiType, explicitVisualType, defaultType, nativeTypeMatcher\)/);
  const resolver = await import('../handler-type-props.ts');
  const native = await import('../../components/_base/button-native-type.ts');
  const resolve = resolver.resolveHandlerTypeProps;
  assert.deepEqual(resolve('outline', undefined, undefined, 'default'), { rawType: 'outline', visualType: 'outline' });
  for (const valid of ['button', 'submit', 'reset']) {
    assert.deepEqual(resolve(valid, undefined, undefined, 'default', native.isNativeButtonType), { rawType: valid, visualType: 'default' });
    assert.deepEqual(resolve(valid, 'solid', undefined, 'default', native.isNativeButtonType), { rawType: valid, visualType: 'solid' });
    assert.deepEqual(resolve(valid, 'solid', 'ghost', 'default', native.isNativeButtonType), { rawType: valid, visualType: 'ghost' });
  }
  assert.deepEqual(resolve('outline', undefined, undefined, 'default', native.isNativeButtonType), { rawType: undefined, visualType: 'outline' });
  assert.deepEqual(resolve(undefined, undefined, undefined, 'default', native.isNativeButtonType), { rawType: undefined, visualType: 'default' });
});

test('public Button types distinguish the visual alias, native type and Slot option', () => {
  const publicType = read('types/components/button.ts');
  assert.match(publicType, /type\?:\s*ButtonType/);
  assert.match(publicType, /visualType\?:\s*ButtonVisualType/);
  assert.match(publicType, /asChild\?:\s*boolean/);
  assert.match(publicType, /htmlType\?:\s*NativeButtonType/);
});

test('every Button family reaches a native type sink, after forwarding ordinary props', () => {
  const direct = [];
  const base = read('components/_base/button.tsx');
  assert.match(base, /type:\s*nativeType,\s*htmlType,/);
  assert.match(base, /const target = resolveButtonTarget\(asChild, children, htmlType, nativeType\)/);
  assert.match(base, /\{\.\.\.stripButtonVisualAliases\(props\)\}\s*type=\{target\.type\}/);
  assert.match(base, /\{target\.children\}/);
  assert.match(base, /data-type=\{visualType\}/);
  for (const version of VERSIONS) {
    const source = read(`components/${version}/button.tsx`);
    if (/<ButtonBase\b/.test(source)) {
      assert.match(source, /<ButtonBase[\s\S]*?visualType=\{[^}]+\}[\s\S]*?\{\.\.\.props\}/, version);
      continue;
    }
    direct.push(version);
    assert.match(source, /type:\s*nativeType,\s*htmlType,/, version);
    if (version === 'matrix-grid') {
      // Existing wrapped children do not represent a native Slot child.
      assert.match(source, /\{\.\.\.stripButtonVisualAliases\(props\)\}\s*type=\{resolveNativeButtonType/);
      assert.match(source, /resolveNativeButtonType\(asChild \? 'slot-other' : 'button', htmlType, nativeType\)/);
    } else {
      assert.match(source, /const target = resolveButtonTarget\(asChild, children, htmlType, nativeType\)/, version);
      assert.match(source, /\{\.\.\.stripButtonVisualAliases\(props\)\}\s*type=\{target\.type\}/, version);
      assert.match(source, /\{target\.children\}/, version);
    }
  }
  assert.deepEqual(direct.sort(), ['ghost', 'glass-morphism', 'honey-comb', 'matrix-grid', 'neon', 'padding']);
});

test('native type resolver selects valid explicit types, defaults safely and omits Slot type', async () => {
  const module = await import('../../components/_base/button-native-type.ts').catch(error => {
    if (error.code === 'ERR_MODULE_NOT_FOUND') return {};
    throw error;
  });
  assert.equal(typeof module.resolveNativeButtonType, 'function', 'native Button type resolver is missing');
  const resolve = module.resolveNativeButtonType;
  for (const native of ['button', 'submit', 'reset']) {
    assert.equal(resolve('button', native, 'outline'), native);
    assert.equal(resolve('button', undefined, native), native);
    assert.equal(resolve('button', 'button', native), 'button');
    assert.equal(resolve('slot-button', native, undefined), native);
    assert.equal(resolve('slot-button', undefined, native), native);
    assert.equal(resolve('slot-button', 'reset', 'submit', native), native);
    assert.equal(resolve('slot-other', native, native), undefined);
    assert.equal(resolve('slot-custom', 'reset', native), native);
  }
  assert.equal(resolve('button', undefined, undefined), 'button');
  assert.equal(resolve('button', undefined, 'outline'), 'button');
  assert.equal(resolve('button', 'nonsense', undefined), 'button');
  assert.equal(resolve('button', 'nonsense', 'reset'), 'reset');
  assert.equal(resolve('slot-button', undefined, undefined), 'button');
  assert.equal(resolve('slot-button', undefined, undefined, 'nonsense'), 'button');
  assert.equal(resolve('slot-button', 'submit', undefined, 'nonsense'), 'submit');
  assert.equal(resolve('slot-other', 'submit', undefined, 'reset'), undefined);
  assert.equal(resolve('slot-custom', 'submit', undefined), undefined);
  assert.equal(resolve('slot-custom', undefined, undefined), undefined);
  assert.equal(resolve('slot-custom', undefined, 'outline'), undefined);
});

// The helper must set the child prop itself when needed because Radix Slot
// lets the child's prop override its own, including an explicit undefined.
test('native Slot targets are detected from the actual child and normalized before Slot merging', () => {
  let source = '';
  try { source = read('components/_base/button-target.ts'); } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
  assert.ok(source, 'native child target adapter is missing');
  assert.match(source, /isValidElement<[^>]+>\(children\)\s*&&\s*children\.type === 'button'/);
  assert.match(source, /resolveNativeButtonType\('slot-button', htmlType, nativeType, children.props.type\)/);
  assert.match(source, /cloneElement\(children, \{ type \}\)/);
  assert.match(source, /resolveNativeButtonType\('slot-other', htmlType, nativeType\)/);
  assert.match(source, /resolveNativeButtonType\('slot-custom', htmlType, nativeType\)/);
});

test('only internal visual aliases are omitted from Button DOM/Slot prop forwarding', async () => {
  const { stripButtonVisualAliases } = await import('../../components/_base/button-native-type.ts');
  assert.equal(typeof stripButtonVisualAliases, 'function');
  const callback = () => {};
  const ref = { current: null };
  const style = { color: 'blue' };
  const child = { type: 'button' };
  const ordinary = { type: 'submit', className: 'kept', 'data-type': 'outline', 'aria-label': 'Action',
    'aria-haspopup': 'dialog', disabled: false, style, children: child, onClick: callback, ref };
  const input = Object.freeze({ uiType: 'outline', visualType: 'ghost', ...ordinary });
  const result = stripButtonVisualAliases(input);
  assert.deepEqual(result, ordinary);
  assert.equal(result.onClick, callback);
  assert.equal(result.ref, ref);
  assert.equal(result.children, child);
  assert.equal(result.style, style);
  assert.equal(input.uiType, 'outline');
  assert.equal(input.visualType, 'ghost');
  assert.deepEqual(stripButtonVisualAliases({ ...ordinary, uiType: undefined, visualType: undefined }), ordinary);
});
