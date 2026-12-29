import assert from 'node:assert/strict';
import test from 'node:test';
import { renderToPipeableStream, renderToStaticMarkup } from 'react-dom/server';
import { forwardRef, type ComponentPropsWithoutRef, type ReactElement } from 'react';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { Button } from '../../handlers/button';
import { VERSIONS } from '../../types/common';
import { ButtonBase } from '../../components/_base/button';
import { Button as GhostButton } from '../../components/ghost/button';
import { renderPipeableToString } from './render-pipeable.ts';

function renderLazy(element: ReactElement): Promise<string> {
  return renderPipeableToString(element, renderToPipeableStream, 15_000, 'public Button SSR timed out');
}

function tagFor(markup: string, element: 'button' | 'a', name: string): string {
  const tags: string[] = markup.match(new RegExp(`<${element}\\b[^>]*>`, 'g')) ?? [];
  const result = tags.filter(tag => tag.includes(`data-case="${name}"`));
  assert.equal(result.length, 1, `expected one ${element} for ${name}; found ${result.length}`);
  return result[0];
}

function assertNativeType(tag: string, expected?: string) {
  assert.equal(tag.match(/\stype="([^"]*)"/)?.[1], expected, tag);
  assert.doesNotMatch(tag, /\shtmlType=/i, 'htmlType must not reach the DOM');
  assert.doesNotMatch(tag, /\s(?:uiType|visualType)\s*=/i, 'visual aliases must not reach the DOM');
}

test('public Button selects a native type separately from visual type in all 21 families', async () => {
  const markup = await renderLazy(<form>{VERSIONS.map(version => <div key={version}>
    <Button version={version} data-case={`${version}-default`}>Default</Button>
    <Button version={version} type="outline" data-case={`${version}-visual`}>Visual</Button>
    <Button version={version} type="solid" htmlType="submit" data-case={`${version}-submit`}>Submit</Button>
    <Button version={version} visualType="ghost" htmlType="reset" data-case={`${version}-reset`}>Reset</Button>
    <Button version={version} uiType="outline" data-case={`${version}-ui-alias`}>UI alias</Button>
    <Button version={version} type="solid" uiType="outline" visualType="ghost" data-case={`${version}-precedence`}>Precedence</Button>
  </div>)}</form>);
  for (const version of VERSIONS) {
    assertNativeType(tagFor(markup, 'button', `${version}-default`), 'button');
    assertNativeType(tagFor(markup, 'button', `${version}-visual`), 'button');
    assertNativeType(tagFor(markup, 'button', `${version}-submit`), 'submit');
    assertNativeType(tagFor(markup, 'button', `${version}-reset`), 'reset');
    assertNativeType(tagFor(markup, 'button', `${version}-ui-alias`), 'button');
    assertNativeType(tagFor(markup, 'button', `${version}-precedence`), 'button');
  }
  const direct = new Set(['ghost', 'glass-morphism', 'honey-comb', 'matrix-grid', 'neon', 'padding']);
  for (const version of VERSIONS) {
    if (direct.has(version)) {
      // These existing direct families use CVA variant, not visualType.
      // Filtering a UI-only alias must not reinterpret it as their variant.
      const classAttr = (suffix: string) => tagFor(markup, 'button', `${version}-${suffix}`).match(/\sclass="([^"]*)"/)?.[1];
      assert.ok(classAttr('default'), version);
      for (const suffix of ['visual', 'submit', 'reset', 'ui-alias', 'precedence']) assert.equal(classAttr(suffix), classAttr('default'), version);
      continue;
    }
    assert.match(tagFor(markup, 'button', `${version}-visual`), /\sdata-type="outline"/);
    assert.match(tagFor(markup, 'button', `${version}-submit`), /\sdata-type="solid"/);
    assert.match(tagFor(markup, 'button', `${version}-reset`), /\sdata-type="ghost"/);
    assert.match(tagFor(markup, 'button', `${version}-ui-alias`), /\sdata-type="outline"/);
    assert.match(tagFor(markup, 'button', `${version}-precedence`), /\sdata-type="ghost"/);
  }
});

test('representative Slot anchors are not assigned a native button type', async () => {
  const markup = await renderLazy(<div>{['default', 'angular-corner', 'ghost'].map(version =>
    <Button key={version} version={version} asChild type="outline" htmlType="submit">
      <a href="/settings" data-case={version}>Settings</a>
    </Button>
  )}</div>);
  for (const version of ['default', 'angular-corner', 'ghost']) {
    const tag = tagFor(markup, 'a', version);
    assertNativeType(tag, undefined);
    assert.match(tag, /\shref="\/settings"/);
  }
});

test('internal direct native types remain compatible, but explicit htmlType takes precedence', () => {
  const markup = renderToStaticMarkup(<div>
    <ButtonBase type="submit" data-case="base-native">Submit</ButtonBase>
    <ButtonBase type="submit" htmlType="reset" data-case="base-explicit">Reset</ButtonBase>
    <GhostButton type="submit" data-case="ghost-native">Submit</GhostButton>
    <GhostButton type="submit" htmlType="reset" data-case="ghost-explicit">Reset</GhostButton>
  </div>);
  for (const family of ['base', 'ghost']) {
    assertNativeType(tagFor(markup, 'button', `${family}-native`), 'submit');
    assertNativeType(tagFor(markup, 'button', `${family}-explicit`), 'reset');
  }
});

// Matrix-grid and terminal-window wrap their children before Slot; this
// representative test does not claim their existing asChild parity.
test('native Slot button children retain valid form actions and get a safe default', async () => {
  const markup = await renderLazy(<form>{['default', 'angular-corner', 'ghost'].map(version => <div key={version}>
    <Button version={version} asChild type="outline"><button data-case={`${version}-slot-default`}>Default</button></Button>
    <Button version={version} asChild type="outline" htmlType="submit"><button data-case={`${version}-slot-submit`}>Submit</button></Button>
    <Button version={version} asChild type="solid" htmlType="reset"><button type={undefined} data-case={`${version}-slot-reset`}>Reset</button></Button>
    <Button version={version} asChild htmlType="reset"><button type="submit" data-case={`${version}-slot-child-precedence`}>Submit</button></Button>
  </div>)}</form>);
  for (const version of ['default', 'angular-corner', 'ghost']) {
    assertNativeType(tagFor(markup, 'button', `${version}-slot-default`), 'button');
    assertNativeType(tagFor(markup, 'button', `${version}-slot-submit`), 'submit');
    assertNativeType(tagFor(markup, 'button', `${version}-slot-reset`), 'reset');
    assertNativeType(tagFor(markup, 'button', `${version}-slot-child-precedence`), 'submit');
  }
});

test('direct native Slot buttons honor native type and never let undefined child type erase it', () => {
  const markup = renderToStaticMarkup(<div>
    <ButtonBase asChild type="submit"><button type={undefined} data-case="base-slot-native">Submit</button></ButtonBase>
    <GhostButton asChild type="reset"><button data-case="ghost-slot-native">Reset</button></GhostButton>
    <ButtonBase asChild><button type={'outline' as any} data-case="base-slot-invalid">Default</button></ButtonBase>
    <GhostButton asChild htmlType="reset"><button type={'outline' as any} data-case="ghost-slot-invalid">Reset</button></GhostButton>
  </div>);
  assertNativeType(tagFor(markup, 'button', 'base-slot-native'), 'submit');
  assertNativeType(tagFor(markup, 'button', 'ghost-slot-native'), 'reset');
  assertNativeType(tagFor(markup, 'button', 'base-slot-invalid'), 'button');
  assertNativeType(tagFor(markup, 'button', 'ghost-slot-invalid'), 'reset');
});

const ForwardedButton = forwardRef<HTMLButtonElement, ComponentPropsWithoutRef<'button'>>((props, ref) => <button {...props} ref={ref} />);

test('custom Slot components preserve only explicitly valid native type and child precedence', async () => {
  const markup = renderToStaticMarkup(<div>
    <ButtonBase asChild type="submit"><ForwardedButton data-case="base-custom-native">Submit</ForwardedButton></ButtonBase>
    <GhostButton asChild type="reset"><ForwardedButton data-case="ghost-custom-native">Reset</ForwardedButton></GhostButton>
    <ButtonBase asChild type="reset"><ForwardedButton type="submit" data-case="custom-child-precedence">Submit</ForwardedButton></ButtonBase>
    <ButtonBase asChild><ForwardedButton data-case="custom-no-default">Custom</ForwardedButton></ButtonBase>
    <ButtonBase asChild type={'outline' as any}><ForwardedButton data-case="custom-invalid-raw">Custom</ForwardedButton></ButtonBase>
    <ButtonBase asChild htmlType="reset"><ForwardedButton data-case="custom-no-guessed-html-type">Custom</ForwardedButton></ButtonBase>
    <ButtonBase asChild type="submit"><a href="/settings" data-case="anchor-no-native">Settings</a></ButtonBase>
  </div>);
  assertNativeType(tagFor(markup, 'button', 'base-custom-native'), 'submit');
  assertNativeType(tagFor(markup, 'button', 'ghost-custom-native'), 'reset');
  assertNativeType(tagFor(markup, 'button', 'custom-child-precedence'), 'submit');
  for (const name of ['custom-no-default', 'custom-invalid-raw', 'custom-no-guessed-html-type']) assertNativeType(tagFor(markup, 'button', name), undefined);
  assertNativeType(tagFor(markup, 'a', 'anchor-no-native'), undefined);

  const publicMarkup = await renderLazy(<div>{['default', 'ghost'].map(version =>
    <Button key={version} asChild version={version} uiType="outline" visualType="ghost">
      <ForwardedButton data-case={`public-visual-not-native-${version}`}>Custom</ForwardedButton>
    </Button>
  )}</div>);
  for (const version of ['default', 'ghost']) assertNativeType(tagFor(publicMarkup, 'button', `public-visual-not-native-${version}`), undefined);
});

test('Radix Dialog Trigger injects a native button type through the public Button and custom Slot', async () => {
  const markup = await renderLazy(<form>
    <DialogPrimitive.Root>
      <DialogPrimitive.Trigger asChild>
        <Button asChild version="default" visualType="outline">
          <ForwardedButton data-case="radix-trigger">Open</ForwardedButton>
        </Button>
      </DialogPrimitive.Trigger>
    </DialogPrimitive.Root>
  </form>);
  const trigger = tagFor(markup, 'button', 'radix-trigger');
  assertNativeType(trigger, 'button');
  assert.match(trigger, /\sdata-type="outline"/);
  assert.match(trigger, /\saria-haspopup="dialog"/);
});
