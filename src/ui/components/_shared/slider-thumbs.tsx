import { useState, type ReactElement } from 'react';
import { getSliderThumbCount } from './slider-values';

interface SliderThumbsProps {
  value?: readonly number[];
  defaultValue?: readonly number[];
  renderThumb: (index: number) => ReactElement;
}

/**
 * The default value is an initializer, not a subsequent update. Mirror
 * Radix's controlled/uncontrolled count without replacing its value state.
 * The fragment keeps all keyed thumbs directly in the Slider's collection.
 */
export function SliderThumbs({ value, defaultValue, renderThumb }: SliderThumbsProps) {
  const [initialCount] = useState(() => getSliderThumbCount({ defaultValue }));
  const count = value?.length ?? initialCount;
  return <>{Array.from({ length: count }, (_, index) => renderThumb(index))}</>;
}
