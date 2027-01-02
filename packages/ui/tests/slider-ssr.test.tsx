import assert from 'node:assert/strict';
import test from 'node:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { Slider as DefaultSlider } from '@arise-ui/ui';
import { Slider as AngularSlider } from '../../../src/ui/components/angular-corner/slider';
import { Slider as HoneySlider } from '../../../src/ui/components/honey-comb/slider';
import { Slider as PillSlider } from '../../../src/ui/components/pill/slider';
import { SliderThumbs } from '../../../src/ui/components/_shared/slider-thumbs';

import './default-carousel-native-ssr.test.tsx';
import './angular-carousel-native-ssr.test.tsx';
import './pill-carousel-native-ssr.test.tsx';
import './data-panel-carousel-native-ssr.test.tsx';
import './tactical-carousel-native-ssr.test.tsx';
import './compact-carousel-native-ssr.test.tsx';
import './context-menu-submenu-ssr.test.tsx';

import './dossier-tree-lab-ssr.test.tsx';
import './resonance-range-lab-ssr.test.tsx';
import './relay-channels-lab-ssr.test.tsx';

// The normal contour/range SSR suite also exercises Progress's normalized
// values, native and opaque Slot hosts, and generated motion-marker policy.
import './progress-ssr.test.tsx';
import './progress-motion-ssr.test.tsx';
import './collapsible-motion-ssr.test.tsx';
import './default-popover-entry.test.tsx';
import './angular-hover-card-entry-ssr.test.tsx';
import '../../../src/ui/components/default/__tests__/meter.test.tsx';
import './meter-resource-lab-ssr.test.tsx';
import './number-input-native-ssr.test.tsx';
import './file-input-native-ssr.test.tsx';

// Actual React server rendering verifies initial structure, not Radix's
// measured thumb positions or live value/keyboard behavior after hydration.
test('shared thumb collection initializes defaults and honors controlled cardinality on the server', () => {
  const renderThumb = (index: number) => <span key={index} data-slider-index={index} />;
  for (const [props, count] of [
    [{ defaultValue: [20, 80] }, 2],
    [{ value: [10, 50, 90], defaultValue: [40] }, 3],
    [{ value: [], defaultValue: [20, 80] }, 0],
    [{}, 1],
  ] as const) {
    const markup = renderToStaticMarkup(<SliderThumbs {...props} renderThumb={renderThumb} />);
    assert.equal((markup.match(/data-slider-index=/g) ?? []).length, count);
  }
});

test('public default and representative gallery families render initial Radix range thumb structure', () => {
  for (const Slider of [DefaultSlider, AngularSlider, HoneySlider, PillSlider]) {
    const markup = renderToStaticMarkup(<Slider defaultValue={[20, 80]} orientation="vertical" />);
    assert.match(markup, /data-orientation="vertical"/);
    assert.equal((markup.match(/role="slider"/g) ?? []).length, 2);
  }
});
