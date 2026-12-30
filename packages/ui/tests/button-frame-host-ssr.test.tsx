import assert from 'node:assert/strict';
import test from 'node:test';
import { forwardRef, type ComponentPropsWithoutRef, type CSSProperties, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Button as AngularButton } from '../../../src/ui/components/angular-corner/button';
import { IconButton as AngularIcon } from '../../../src/ui/components/angular-corner/icon-button';
import { Button as HoneyButton } from '../../../src/ui/components/honey-comb/button';
import { IconButton as HoneyIcon } from '../../../src/ui/components/honey-comb/icon-button';
import { Button as QuantumButton } from '../../../src/ui/components/quantum-gate/button';
import { IconButton as QuantumIcon } from '../../../src/ui/components/quantum-gate/icon-button';
import { Button as EnergyButton } from '../../../src/ui/components/energy-shield/button';
import { IconButton as EnergyIcon } from '../../../src/ui/components/energy-shield/icon-button';

type Props = { asChild?: boolean; style?: CSSProperties; children?: ReactNode };
const controls = [
  ['Angular', (p: Props) => <AngularButton {...p} />, (p: Props) => <AngularIcon aria-label="Icon" {...p} />],
  ['Honey', (p: Props) => <HoneyButton {...p} variant="hex" />, (p: Props) => <HoneyIcon aria-label="Icon" variant="hex" {...p} />],
  ['Quantum', (p: Props) => <QuantumButton {...p} />, (p: Props) => <QuantumIcon aria-label="Icon" {...p} />],
  ['Energy', (p: Props) => <EnergyButton {...p} />, (p: Props) => <EnergyIcon aria-label="Icon" {...p} />],
] as const;

const frame = /\bcyber-shape-frame(?:-after)?\b/;
const anyFrame = /\bcyber-shape-(?:frame(?:-after)?|hex-(?:flat|pointed))\b/;
const clip: CSSProperties = { clipPath: 'inset(0 round 10px)' };
const CustomLink = forwardRef<HTMLAnchorElement, ComponentPropsWithoutRef<'a'>>((props, ref) => <a ref={ref} {...props} />);

test('known button and anchor slots keep their actual themed perimeter and native semantics', () => {
  for (const [name, button] of controls) {
    const native = renderToStaticMarkup(button({ children: 'Action' }));
    assert.match(native, /^<button\b/, name);
    assert.match(native, /type="button"/, name);
    assert.match(native, frame, name);
    const anchor = renderToStaticMarkup(button({ asChild: true, children: <a href="#destination">Link</a> }));
    assert.match(anchor, /^<a\b/, name);
    assert.match(anchor, /href="#destination"/, name);
    assert.doesNotMatch(anchor, /type="button"/, name);
    assert.match(anchor, frame, name);
    const slot = renderToStaticMarkup(button({ asChild: true, children: <button type="submit">Submit</button> }));
    assert.match(slot, /^<button\b/, name);
    assert.match(slot, /type="submit"/, name);
    assert.match(slot, frame, name);
  }
});

test('replaced Slot children use native paint instead of unsupported pseudo geometry', () => {
  for (const [name, button, icon] of controls) for (const render of [button, icon]) {
    const replaced = renderToStaticMarkup(render({
      asChild: true, children: <input type="submit" value="Submit" />,
    }));
    assert.match(replaced, /^<input\b/, name);
    assert.match(replaced, /type="submit"/, name);
    assert.match(replaced, /arise-button-native-frame/, name);
    assert.doesNotMatch(replaced, anyFrame, name);
    const unknown = renderToStaticMarkup(render({
      asChild: true, children: <CustomLink href="#destination">Link</CustomLink>,
    }));
    assert.match(unknown, /^<a\b/, name);
    assert.match(unknown, /arise-button-native-frame/, name);
    assert.doesNotMatch(unknown, anyFrame, name);
  }
});

test('caller and Slot child clip/border styles retain native frame fallback without wrappers', () => {
  for (const [name, button, icon] of controls) for (const render of [button, icon]) {
    for (const node of [
      render({ style: clip, children: 'Action' }),
      render({ asChild: true, children: <a style={clip} href="#destination">Link</a> }),
    ]) {
      const markup = renderToStaticMarkup(node);
      assert.match(markup, /^<(?:button|a)\b/, name);
      assert.match(markup, /style="clip-path:inset\(0 round 10px\)"/, name);
      assert.match(markup, /arise-button-native-frame--clipped/, name);
      assert.doesNotMatch(markup, anyFrame, name);
    }
    const border = renderToStaticMarkup(render({ style: { border: '3px solid red' }, children: 'Action' }));
    assert.match(border, /style="border:3px solid red"/, name);
    assert.match(border, /arise-button-native-frame/, name);
    assert.doesNotMatch(border, anyFrame, name);
  }
});
