'use client';

import type { ComponentPropsWithRef } from 'react';
import {
  Meter as VendorMeter,
  MeterIndicator as VendorMeterIndicator,
  MeterLabel as VendorMeterLabel,
  MeterTrack as VendorMeterTrack,
  MeterValue as VendorMeterValue,
} from '@ui-sdk/react/meter';

/** A reading is always finite and within its explicit range, unlike task progress. */
export interface MeterValueLabelDetails {
  readonly formatted: string;
  readonly percent: number;
  readonly min: number;
  readonly max: number;
}

type MeterHostProps = Omit<ComponentPropsWithRef<'div'>,
  'role' | 'tabIndex' | 'aria-valuemin' | 'aria-valuemax' | 'aria-valuenow' | 'aria-valuetext' | 'defaultValue'>;

export type MeterProps = MeterHostProps & {
  value: number;
  min?: number;
  max?: number;
  format?: Intl.NumberFormatOptions | ((value: number) => string);
  locale?: string;
  getValueLabel?: (value: number, details: MeterValueLabelDetails) => string;
};

export type MeterLabelProps = Omit<ComponentPropsWithRef<'span'>, 'id' | 'role' | 'tabIndex' | 'aria-hidden'>;
export type MeterValueProps = Omit<ComponentPropsWithRef<'span'>, 'children' | 'role' | 'tabIndex' | 'aria-hidden'>;
export type MeterTrackProps = Omit<ComponentPropsWithRef<'div'>, 'role' | 'tabIndex'>;
export type MeterIndicatorProps = Omit<ComponentPropsWithRef<'div'>, 'children' | 'role' | 'tabIndex' | 'aria-hidden' | 'style'>;

function classes(base: string, extra?: string) {
  return extra ? base + ' ' + extra : base;
}

function MeterRoot({ value, min = 0, max = 100, className, ...props }: MeterProps) {
  // Vendor clamping can otherwise leave the visible formatted value and the
  // accessible range out of agreement. Never invent a different reading.
  if (!Number.isFinite(value) || !Number.isFinite(min) || !Number.isFinite(max) ||
      max <= min || !Number.isFinite(max - min) || value < min || value > max) {
    throw new RangeError('Meter requires a finite value within a finite, increasing range');
  }
  return <VendorMeter {...props} value={value} min={min} max={max}
    className={classes('arise-meter', className)} />;
}

/** Visible name, linked to the real meter by the vendor. */
export function MeterLabel({ className, ...props }: MeterLabelProps) {
  return <VendorMeterLabel {...props} className={classes('arise-meter__label', className)} />;
}

/** The same formatted reading; hidden from assistive tech to avoid duplicate announcements. */
export function MeterValue({ className, ...props }: MeterValueProps) {
  return <VendorMeterValue {...props} aria-hidden={true} className={classes('arise-meter__value', className)} />;
}

export function MeterTrack({ className, ...props }: MeterTrackProps) {
  return <VendorMeterTrack {...props} className={classes('arise-meter__track cyber-shape-frame', className)} />;
}

/** Decorative fill with vendor-owned percentage geometry. */
export function MeterIndicator({ className, ...props }: MeterIndicatorProps) {
  return <VendorMeterIndicator {...props} aria-hidden={true} className={classes('arise-meter__indicator', className)} />;
}

/** Default-only read-only range measurement; not an interactive Slider or task Progress. */
export const Meter = Object.assign(MeterRoot, {
  Label: MeterLabel,
  Value: MeterValue,
  Track: MeterTrack,
  Indicator: MeterIndicator,
});
