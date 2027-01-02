import assert from 'node:assert/strict';
import test from 'node:test';
import './select-trigger-slot-ssr.test.tsx';
import './signal-channel-lab-ssr.test.tsx';
import './radio-group-slot-ssr.test.tsx';
import './textarea-autogrow.test.tsx';
import type { CSSProperties } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import './native-select-placeholder.test.tsx';
import '../../../src/ui/components/default/__tests__/tooltip-motion.test.tsx';
import '../../../src/ui/components/default/__tests__/tooltip-motion-lifecycle.test.ts';
import './checkbox-slot-ssr.test.tsx';
import './toolbar-ssr.test.tsx';
import '../../../src/ui/components/default/__tests__/skeleton-motion-ownership.test.tsx';
import { Input as AngularInput } from '../../../src/ui/components/angular-corner/input';
import { Textarea as AngularTextarea } from '../../../src/ui/components/angular-corner/textarea';
import { NativeSelect as AngularSelect } from '../../../src/ui/components/angular-corner/native-select';
import { Input as HoneyInput } from '../../../src/ui/components/honey-comb/input';
import { Textarea as HoneyTextarea } from '../../../src/ui/components/honey-comb/textarea';
import { NativeSelect as HoneySelect } from '../../../src/ui/components/honey-comb/native-select';
import { Input as QuantumInput } from '../../../src/ui/components/quantum-gate/input';
import './input-native-rendering.test.tsx';
import './tech-panel-accordion-ssr.test.tsx';
import './quantum-radio-ssr.test.tsx';

const fields = [
  ['input', 'angular input', (style?: CSSProperties) => <AngularInput style={style} name="field" required />],
  ['textarea', 'angular textarea', (style?: CSSProperties) => <AngularTextarea style={style} name="field" required />],
  ['select', 'angular select', (style?: CSSProperties) => <AngularSelect style={style} name="field" required><option value="a">A</option></AngularSelect>],
  ['input', 'honey input', (style?: CSSProperties) => <HoneyInput style={style} name="field" required />],
  ['textarea', 'honey textarea', (style?: CSSProperties) => <HoneyTextarea style={style} name="field" required />],
  ['select', 'honey select', (style?: CSSProperties) => <HoneySelect style={style} name="field" required><option value="a">A</option></HoneySelect>],
  ['input', 'quantum input', (style?: CSSProperties) => <QuantumInput style={style} name="field" required effects="off" />],
] as const;

test('actual native fields retain caller paint, border, clip and native semantics', () => {
  const cases: { style: CSSProperties; css: string; clipped?: boolean }[] = [
    { style: { background: '#121212' }, css: 'background:#121212' },
    { style: { backgroundImage: 'none' }, css: 'background-image:none' },
    { style: { border: '3px solid red' }, css: 'border:3px solid red' },
    { style: { clipPath: 'inset(2px)' }, css: 'clip-path:inset(2px)', clipped: true },
  ];
  for (const [tag, name, render] of fields) {
    // TextareaBase intentionally retains its native vertical resize style
    // before merging the caller's declaration. Assert the entire actual style.
    const baseStyle = tag === 'textarea' ? 'resize:vertical;' : '';
    for (const { style, css, clipped } of cases) {
      const markup = renderToStaticMarkup(render(style));
      const field = markup.match(new RegExp(`<${tag}\\b[^>]*>`))?.[0];
      assert.ok(field, name);
      assert.match(field, /\barise-angular-field--native\b/, name);
      assert.equal(field.includes('arise-angular-field--native-clipped'), Boolean(clipped), name);
      assert.equal(field.match(/\bstyle="([^"]*)"/)?.[1], baseStyle + css, `${name}: ${css}`);
      assert.match(field, /\bname="field"/, name);
      assert.match(field, /\brequired=""/, name);
    }
    const defaultMarkup = renderToStaticMarkup(render({ backgroundColor: '#121212' }));
    assert.match(defaultMarkup, /\barise-angular-field\b/, name);
    assert.doesNotMatch(defaultMarkup, /arise-angular-field--native/, name);
    const defaultField = defaultMarkup.match(new RegExp(`<${tag}\\b[^>]*>`))?.[0];
    assert.ok(defaultField, name);
    assert.equal(defaultField.match(/\bstyle="([^"]*)"/)?.[1], baseStyle + 'background-color:#121212', name);
  }
});

test('unstyled inputs do not acquire a native contour on caller paint override', () => {
  for (const node of [
    <AngularInput visualType="unstyled" style={{ backgroundImage: 'none' }} />,
    <QuantumInput visualType="unstyled" style={{ backgroundImage: 'none' }} />,
  ]) {
    assert.doesNotMatch(renderToStaticMarkup(node), /arise-angular-field/);
  }
});

import './angular-accordion-ssr.test.tsx';
import './quantum-accordion-ssr.test.tsx';
import './pill-accordion-ssr.test.tsx';
import './circuit-switch-ssr.test.tsx';
import './neon-switch-ssr.test.tsx';
import './matrix-switch-ssr.test.tsx';
import './tactical-badge-ink-ssr.test.tsx';
import './raised-radio-ssr.test.tsx';
import './energy-radio-forced-ssr.test.tsx';
import './terminal-window-input-ssr.test.tsx';
import './neon-tooltip-ssr.test.tsx';
import './energy-shield-badge-ink-ssr.test.tsx';
import './compact-badge-ink-ssr.test.tsx';
import './padding-checkbox-ssr.test.tsx';
