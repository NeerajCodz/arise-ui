import type { NumberInputController } from '@ui-sdk/react/number-input';

type Bounds = { min?: number; max?: number };

export function isNumberInputReading(reading: number | null | undefined, { min, max }: Bounds) {
  return reading == null || (Number.isFinite(reading) &&
    (min === undefined || reading >= min) && (max === undefined || reading <= max));
}

export function reconcileNumberInputReading(
  controller: Pick<NumberInputController, 'getValue' | 'setValue'>,
  bounds: Bounds,
) {
  const reading = controller.getValue();
  if (reading == null || isNumberInputReading(reading, bounds)) return;
  if (Number.isFinite(reading)) {
    controller.setValue(Math.min(bounds.max ?? Infinity, Math.max(bounds.min ?? -Infinity, reading)));
  }
  // Some finite configurations overflow the vendor's internal grid arithmetic.
  // A native empty quantity is safer than keeping an invalid raw form reading.
  if (!isNumberInputReading(controller.getValue(), bounds)) controller.setValue(null);
}
