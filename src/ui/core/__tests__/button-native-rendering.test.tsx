import '../../components/matrix-grid/__tests__/button-grid.test';
import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { compile } from 'tailwindcss';
import { renderToPipeableStream, renderToStaticMarkup } from 'react-dom/server';
import { forwardRef, type ComponentPropsWithoutRef, type ReactElement, type CSSProperties } from 'react';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { Button } from '../../handlers/button';
import { VERSIONS } from '../../types/common';
import { ButtonBase } from '../../components/_base/button';
import { Button as DefaultButton } from '../../components/default/button';
import { VariantStyleProvider } from '../variant-style-provider';
import { VARIANT_OPTIONS } from '../../config/variants';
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
  const markup = await renderLazy(<div>{['default', 'angular-corner', 'ghost', 'matrix-grid'].map(version =>
    <Button key={version} version={version} asChild type="outline" htmlType="submit">
      <a href="/settings" data-case={version}>Settings</a>
    </Button>
  )}</div>);
  for (const version of ['default', 'angular-corner', 'ghost', 'matrix-grid']) {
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

// Terminal-window still wraps loading children before Slot; this
// representative test does not claim every existing family's asChild parity.
test('native Slot button children retain valid form actions and get a safe default', async () => {
  const markup = await renderLazy(<form>{['default', 'angular-corner', 'ghost', 'matrix-grid'].map(version => <div key={version}>
    <Button version={version} asChild type="outline"><button data-case={`${version}-slot-default`}>Default</button></Button>
    <Button version={version} asChild type="outline" htmlType="submit"><button data-case={`${version}-slot-submit`}>Submit</button></Button>
    <Button version={version} asChild type="solid" htmlType="reset"><button type={undefined} data-case={`${version}-slot-reset`}>Reset</button></Button>
    <Button version={version} asChild htmlType="reset"><button type="submit" data-case={`${version}-slot-child-precedence`}>Submit</button></Button>
  </div>)}</form>);
  for (const version of ['default', 'angular-corner', 'ghost', 'matrix-grid']) {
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

function buttonClasses(tag: string): string[] {
  const classes = tag.match(/\sclass="([^"]+)"/)?.[1];
  assert.ok(classes, 'expected rendered Button classes');
  return classes.split(' ');
}

function opaqueContrast(foreground: string, background: string): number {
  const luminance = (hex: string) => {
    assert.match(hex, /^#[0-9a-f]{6}$/i);
    const channels = [1, 3, 5].map(start => parseInt(hex.slice(start, start + 2), 16) / 255);
    return channels.reduce((sum, c, i) => sum + [0.2126, 0.7152, 0.0722][i] *
      (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4), 0);
  };
  const [dark, light] = [luminance(foreground), luminance(background)].sort((a, b) => a - b);
  return (light + 0.05) / (dark + 0.05);
}

async function compileButtonClasses(classes: string[]) {
  const require = createRequire(import.meta.url);
  const baseTheme = readFileSync(require.resolve('tailwindcss/theme.css'), 'utf8');
  const source = readFileSync(new URL('../../../index.css', import.meta.url), 'utf8');
  const galleryTheme = source.match(/@theme\s*\{[^}]*\}/)?.[0];
  assert.ok(galleryTheme, 'expected the actual Arise semantic theme');
  const compiler = await compile(baseTheme + '\n' + galleryTheme + '\n@tailwind utilities;');
  return compiler.build(classes);
}

test('solid Default Button consumes paired semantic ink on every supported opaque variant', async () => {
  let renderedClasses: string[] | undefined;
  const translucent: string[] = [];
  const contrasts: number[] = [];
  for (const variant of VARIANT_OPTIONS) {
    const markup = renderToStaticMarkup(
      <VariantStyleProvider variant={variant} version="default">
        <DefaultButton visualType="solid" variant={variant} data-case="tone">Action</DefaultButton>
      </VariantStyleProvider>
    );
    const tag = tagFor(markup, 'button', 'tone');
    const classes = buttonClasses(tag);
    if (!renderedClasses) renderedClasses = classes;
    else assert.deepEqual(classes, renderedClasses, variant);

    const surface = markup.match(/--df-accent:([^;"]+)/)?.[1];
    const ink = markup.match(/--df-accent-foreground:([^;"]+)/)?.[1];
    assert.ok(surface && ink, variant);
    // Translucent soft accents depend on the actual backdrop. Never assert
    // backdrop-independent contrast from a nominal RGB channel alone.
    if (!/^#[0-9a-f]{6}$/i.test(surface)) {
      assert.match(surface, /^rgba\(/, variant);
      translucent.push(variant);
    } else {
      const contrast = opaqueContrast(ink, surface);
      assert.ok(contrast >= 4.5, variant + ' opaque semantic pair');
      contrasts.push(contrast);
    }
  }
  assert.equal(contrasts.length, 10);
  assert.deepEqual(translucent, ['danger-soft', 'warning-soft', 'success-soft']);
  assert.ok(renderedClasses);
  const css = await compileButtonClasses(renderedClasses);
  // Compile the actual emitted utility candidates to guard against text-color
  // class ambiguity or a nominal token whose CSS never sets the color.
  assert.match(css, /background-color:\s*var\(--df-accent,var\(--color-accent\)\)/);
  assert.match(css, /(?:^|\s)color:\s*var\(--df-accent-foreground,var\(--color-accent-foreground\)\)/);
  assert.doesNotMatch(css, /(?:^|\s)color:\s*var\(--color-white\)/);
  const fallbackFill = css.match(/--color-accent:\s*(#[0-9a-f]{6});/i)?.[1];
  const fallbackInk = css.match(/--color-accent-foreground:\s*(#[0-9a-f]{6});/i)?.[1];
  assert.ok(fallbackFill && fallbackInk, 'generated fallback semantic pair must exist');
  assert.ok(opaqueContrast(fallbackInk, fallbackFill) >= 4.5);
});

test('solid Default Button keeps its semantic pair unchanged through hover/press and retains focus paint', async () => {
  const tag = tagFor(renderToStaticMarkup(
    <DefaultButton visualType="solid" data-case="feedback">Action</DefaultButton>
  ), 'button', 'feedback');
  const classes = buttonClasses(tag);
  const css = await compileButtonClasses(classes);
  assert.match(css, /&:hover\s*\{[\s\S]*?--tw-shadow:\s*inset 0 0 0 1px var\(--tw-shadow-color, currentColor\)/i);
  assert.match(css, /&:active\s*\{[\s\S]*?--tw-shadow:\s*inset 0 0 0 2px var\(--tw-shadow-color, currentColor\)/i);
  assert.doesNotMatch(css, /--tw-brightness|opacity:\s*(?:0\.9|90%);/);
  assert.equal(css.match(/(?:^|\n)\s*background-color:/g)?.length, 1);
  assert.equal(css.match(/(?:^|\n)\s*color:/g)?.length, 1);
  assert.match(css, /transition-property:\s*box-shadow;/);
  assert.doesNotMatch(css, /transition-property:\s*all;/);
  assert.match(css, /@media \(prefers-reduced-motion: reduce\)\s*\{[\s\S]*?transition-property:\s*none;/);

  assert.ok(classes.includes('arise-forced-focus'));
  assert.ok(classes.includes('focus-visible:ring-2'));
  assert.match(css, /&:focus-visible\s*\{[\s\S]*?--tw-ring-shadow/);
});

test('solid Default Button preserves public native type, Slot identity, caller colors and state overrides', async () => {
  const markup = await renderLazy(<form>
    <Button version="default" type="solid" htmlType="submit" data-case="solid-native"
      className="text-[#123456] bg-[#abcdef] hover:shadow-none active:shadow-none">Save</Button>
    <Button version="default" type="solid" asChild data-case="solid-anchor">
      <a href="/details" className="caller-link" style={{ color: '#123456' }}>Details</a>
    </Button>
    <Button version="default" type="solid" loading data-case="solid-loading">Saving</Button>
  </form>);
  const native = tagFor(markup, 'button', 'solid-native');
  assertNativeType(native, 'submit');
  assert.match(native, /\sdata-type="solid"/);
  const classes = buttonClasses(native);
  assert.ok(classes.includes('hover:shadow-none'));
  assert.ok(classes.includes('active:shadow-none'));
  const css = await compileButtonClasses(classes);
  assert.match(css, /(?:^|\s)color:\s*#123456;/);
  assert.match(css, /background-color:\s*#abcdef;/);
  assert.doesNotMatch(css, /(?:^|\s)color:\s*var\(--df-accent-foreground/);
  assert.doesNotMatch(css, /background-color:\s*var\(--df-accent/);
  assert.doesNotMatch(css, /--tw-shadow:\s*inset 0 0 0 [12]px /);
  const anchor = tagFor(markup, 'a', 'solid-anchor');
  assertNativeType(anchor);
  assert.match(anchor, /href="\/details"/);
  assert.match(anchor, /style="color:#123456"/);
  assert.ok(buttonClasses(anchor).includes('caller-link'));
  assert.ok(buttonClasses(anchor).includes('arise-forced-focus'));
  const loading = tagFor(markup, 'button', 'solid-loading');
  assertNativeType(loading, 'button');
  assert.match(loading, /\sdisabled=""/);
  assert.match(loading, /\saria-busy="true"/);
});

test('Tactical solid Button uses the scoped opaque ink pair and stock Hover falls back to the actual fill', async () => {
  let nativeClasses: string[] | undefined;
  const failures: string[] = [];
  const unknown: string[] = [];
  for (const variant of VARIANT_OPTIONS) {
    const markup = await renderLazy(
      <VariantStyleProvider version="tactical-hud" variant={variant}>
        <Button version="tactical-hud" uiType="solid" variant={variant} effects="off" data-case="tactical-ink">Launch</Button>
      </VariantStyleProvider>
    );
    const tag = tagFor(markup, 'button', 'tactical-ink');
    assertNativeType(tag, 'button');
    assert.match(tag, /data-type="solid"/);
    const classes = buttonClasses(tag);
    if (!nativeClasses) nativeClasses = classes;
    else assert.deepEqual(classes, nativeClasses, variant);
    const read = (name: string) => markup.match(new RegExp(name + ':([^;"]+)'))?.[1];
    const fill = read('--th-primary');
    const usePaired = classes.some(name => name.includes('--df-accent-foreground'));
    const ink = read(usePaired ? '--df-accent-foreground' : '--th-bg');
    assert.ok(fill && ink, variant);
    const packedPairs: Record<string, readonly [string, string]> = {
      primary:['#06b6d4','#000000'], secondary:['#475569','#ffffff'],
      neutral:['#1e293b','#ffffff'], inverse:['#f8fafc','#000000'],
    };
    if (Object.hasOwn(packedPairs, variant)) assert.deepEqual([fill, ink], packedPairs[variant], variant + ' installed fixture token receipt');
    if (/^#[0-9a-f]{6}$/i.test(fill)) {
      const ratio = opaqueContrast(ink, fill);
      if (ratio < 4.5) failures.push(variant + ':' + ratio.toFixed(2));
    } else {
      assert.match(fill, /^rgba\(/, variant);
      unknown.push(variant);
    }
    assert.equal(read('--th-active'), undefined, variant + ' stock variant has no authored active override');
  }
  assert.deepEqual(failures, [], 'actual opaque Tactical solid text needs 4.5:1 contrast');
  assert.deepEqual(unknown, ['danger-soft', 'warning-soft', 'success-soft']);
  assert.ok(nativeClasses);
  const css = await compileButtonClasses(nativeClasses);
  assert.match(css, /background-color:\s*var\(--th-primary,var\(--th-accent\)\)/);
  assert.match(css, /color:\s*var\(--df-accent-foreground,var\(--th-bg\)\)/);
  assert.match(css, /&:hover\s*\{[\s\S]*?background-color:\s*var\(--th-active,var\(--th-primary,var\(--th-accent\)\)\)/);
  assert.ok(nativeClasses.includes('arise-forced-focus') && nativeClasses.includes('focus-visible:ring-1'));
  assert.ok(nativeClasses.includes('transition-all'), 'retain existing Tactical motion and native focus styles');
});

test('Tactical solid Button keeps native submit and Slot plus caller paint', async () => {
  const markup = await renderLazy(<form>
    <Button version="tactical-hud" type="solid" htmlType="submit" data-case="tactical-native"
      className="text-[#123456] bg-[#abcdef] hover:bg-[#fedcba]">Submit</Button>
    <Button version="tactical-hud" uiType="solid" asChild data-case="tactical-slot">
      <a href="/target" className="caller-target text-[#253746] hover:bg-[#455667]" style={{ color: '#334455' }}>Target</a>
    </Button>
    <Button version="tactical-hud" uiType="solid" style={{ '--th-active': '#64748b' } as CSSProperties}
      data-case="tactical-active" effects="on">Active</Button>
  </form>);
  const native = tagFor(markup, 'button', 'tactical-native');
  assertNativeType(native, 'submit');
  const css = await compileButtonClasses(buttonClasses(native));
  assert.match(css, /(?:^|\s)color:\s*#123456;/);
  assert.match(css, /background-color:\s*#abcdef;/);
  assert.match(css, /&:hover\s*\{[\s\S]*?background-color:\s*#fedcba;/);
  assert.doesNotMatch(css, /--df-accent-foreground|--th-active/);
  const slot = tagFor(markup, 'a', 'tactical-slot');
  assertNativeType(slot);
  assert.match(slot, /href="\/target"/);
  assert.match(slot, /style="color:#334455"/);
  assert.ok(buttonClasses(slot).includes('caller-target'));
  const slotCss = await compileButtonClasses(buttonClasses(slot));
  assert.match(slotCss, /color:\s*#253746;/);
  assert.match(slotCss, /background-color:\s*#455667;/);
  assert.doesNotMatch(slotCss, /--df-accent-foreground|--th-active/);
  const active = tagFor(markup, 'button', 'tactical-active');
  assert.match(active, /style="--th-active:#64748b"/);
  assert.ok(buttonClasses(active).includes('hover:before:opacity-20'), 'Tactical scanline feedback stays intact');
});
