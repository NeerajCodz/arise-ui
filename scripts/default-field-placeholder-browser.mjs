import assert from 'node:assert/strict';
import { relativePixelContrast } from './outline-pixel-contract.mjs';

const variants = ['default', 'success', 'warning', 'destructive'];

function selectSetting(label, value) {
  const controls = [...document.querySelectorAll('.arise-docs-showcase-controls label')]
    .filter(node => node.textContent.trim() === label).map(node => node.control);
  const control = controls[0];
  if (controls.length !== 1 || !(control instanceof HTMLSelectElement)
    || control.disabled || ![...control.options].some(option => option.value === value)) {
    throw Error('Missing actual field showcase setting ' + label + '=' + value);
  }
  control.value = value;
  control.dispatchEvent(new Event('change', { bubbles: true }));
  return control.value;
}

function paintSnapshot(selector) {
  const fields = document.querySelectorAll(selector);
  if (fields.length !== 1) return null;
  const field = fields[0];
  const host = getComputedStyle(field);
  const placeholder = getComputedStyle(field, '::placeholder');
  const bounds = field.getBoundingClientRect();
  let opaque = true;
  for (let node = field; node; node = node.parentElement) {
    const style = getComputedStyle(node);
    opaque &&= Number(style.opacity) === 1 && style.filter === 'none';
  }
  return {
    tag: field.localName, type: field.dataset.type, variant: field.dataset.variant,
    visible: bounds.width > 0 && bounds.height > 0 && host.visibility === 'visible',
    showing: field.matches(':placeholder-shown') && !!field.placeholder,
    disabled: field.disabled, forced: matchMedia('(forced-colors: active)').matches,
    width: innerWidth, opaque, image: host.backgroundImage,
    background: host.backgroundColor, ink: placeholder.color, opacity: placeholder.opacity,
    fillToken: host.getPropertyValue('--df-surface').trim(),
    inkToken: host.getPropertyValue('--df-muted-foreground').trim(),
  };
}

function opaqueRgb(value) {
  if (/^#[0-9a-f]{6}$/i.test(value)) return [1, 3, 5].map(i => parseInt(value.slice(i, i + 2), 16));
  const channels = /^rgb\(\s*(\d+)[,\s]+(\d+)[,\s]+(\d+)\s*\)$/.exec(value);
  return channels?.slice(1).map(Number);
}

export async function assertDefaultFieldPlaceholderPaint({ evaluate, visit, viewport, poll }) {
  const contrast = [];
  const set = (label, value) => evaluate('(' + selectSetting.toString() + ')(' + JSON.stringify(label) + ',' + JSON.stringify(value) + ')');
  try {
    for (const [tag, name] of [['input', 'default text input'], ['textarea', 'default multi-line text input']]) {
      const selector = '[data-showcase-family="default"] ' + tag + '[aria-label="' + name + '"]';
      const read = () => evaluate('(' + paintSnapshot.toString() + ')(' + JSON.stringify(selector) + ')');
      await viewport(1440);
      await visit('/ui/' + tag, '!!document.querySelector(' + JSON.stringify(selector) + ')');
      assert.equal(await set('Type', 'default'), 'default');
      for (const [width, cases] of [[1440, variants], [320, ['default']]]) {
        if (width !== 1440) await viewport(width);
        for (const variant of cases) {
          assert.equal(await set('Variant', variant), variant);
          const label = 'Default ' + tag + ', ' + variant + ', ' + width + 'px';
          const expectedVariant = tag === 'input' && variant === 'default' ? 'neutral' : variant;
          const state = await poll(label + ' opaque native field after variant change', async () => {
            const current = await read();
            if (!current || current.width !== width || current.type !== 'default'
              || current.variant !== expectedVariant || !current.opaque) return false;
            const fill = opaqueRgb(current.background), token = opaqueRgb(current.fillToken);
            return fill && token && fill.every((value, index) => value === token[index]) && current;
          });
          assert.deepEqual(
            [state.tag, state.visible, state.showing, state.disabled, state.forced, state.image, Number(state.opacity)],
            [tag, true, true, false, false, 'none', 1], label + ': native opaque placeholder paint');
          const ink = opaqueRgb(state.ink), background = opaqueRgb(state.background);
          assert.ok(ink && background, label + ': unrecognized paint: ' + JSON.stringify(state));
          const ratio = relativePixelContrast(ink, background);
          assert.ok(ratio >= 4.5, label + ': actual placeholder contrast ' + ratio.toFixed(2) + ':1');
          assert.deepEqual(ink, opaqueRgb(state.inkToken), label + ': placeholder is not using scoped foreground');
          contrast.push(ratio);
        }
      }
    }
    return Math.min(...contrast);
  } finally {
    await viewport(1440);
  }
}
