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

// Owned names serve both the TypeScript facade and unchecked JavaScript.
const fixedHostKeys = [
  'render', 'role', 'class', 'data-slot', 'tabIndex', 'tabindex', 'contentEditable', 'contenteditable',
] as const;
const fixedPartKeys = {
  root: ['aria-valuemin', 'aria-valuemax', 'aria-valuenow', 'aria-valuetext', 'defaultValue'],
  label: ['id', 'aria-hidden'],
  value: ['aria-hidden', 'children', 'dangerouslySetInnerHTML'],
  track: [],
  indicator: ['aria-hidden', 'children', 'dangerouslySetInnerHTML', 'style'],
} as const;
type MeterPart = keyof typeof fixedPartKeys;
type OwnedKeys<Part extends MeterPart> = typeof fixedHostKeys[number] | (typeof fixedPartKeys)[Part][number];
type MeterHostProps<Tag extends 'div' | 'span', Part extends MeterPart> =
  Omit<ComponentPropsWithRef<Tag>, OwnedKeys<Part>> & { [Key in OwnedKeys<Part>]?: never };

export type MeterProps = MeterHostProps<'div', 'root'> & {
  value: number;
  min?: number;
  max?: number;
  format?: Intl.NumberFormatOptions | ((value: number) => string);
  locale?: string;
  getValueLabel?: (value: number, details: MeterValueLabelDetails) => string;
};

export type MeterLabelProps = MeterHostProps<'span', 'label'>;
export type MeterValueProps = MeterHostProps<'span', 'value'>;
export type MeterTrackProps = MeterHostProps<'div', 'track'>;
export type MeterIndicatorProps = MeterHostProps<'div', 'indicator'>;

function classes(base: string, extra?: string) {
  return extra ? base + ' ' + extra : base;
}

const commonOwnedAttributes = new Set(fixedHostKeys.map(key => key.toLowerCase()));
const partOwnedAttributes = {
  root: new Set(fixedPartKeys.root.map(key => key.toLowerCase())),
  label: new Set(fixedPartKeys.label.map(key => key.toLowerCase())),
  value: new Set(fixedPartKeys.value.map(key => key.toLowerCase())),
  track: new Set<string>(),
  indicator: new Set(fixedPartKeys.indicator.map(key => key.toLowerCase())),
};

const rootCanonicalOnlyAttributes = new Set([
  'style', 'aria-label', 'aria-labelledby', 'aria-describedby', 'aria-description',
]);

function fixedHostProps<T extends object>(rest: T, part: MeterPart): T {
  // HTML takes the first case-insensitive attribute on SSR. Remove conflicting
  // aliases before the vendor composes native props. Canonical caller names,
  // descriptions and root styles remain supported; their raw aliases cannot
  // shadow either those choices or the vendor's generated label linkage.
  for (const key of Object.keys(rest)) {
    const attribute = key.toLowerCase();
    if (commonOwnedAttributes.has(attribute) || partOwnedAttributes[part].has(attribute) ||
        (part === 'root' && key !== attribute && rootCanonicalOnlyAttributes.has(attribute))) delete rest[key as keyof T];
  }
  return rest;
}

function MeterRoot({ value, min = 0, max = 100, className, ...props }: MeterProps) {
  // Vendor clamping can otherwise leave the visible formatted value and the
  // accessible range out of agreement. Never invent a different reading.
  if (!Number.isFinite(value) || !Number.isFinite(min) || !Number.isFinite(max) ||
      max <= min || !Number.isFinite(max - min) || value < min || value > max) {
    throw new RangeError('Meter requires a finite value within a finite, increasing range');
  }
  // Also guard unchecked JavaScript and spreads at runtime, after props.
  return <VendorMeter {...fixedHostProps(props, 'root')} value={value} min={min} max={max}
    className={classes('arise-meter', className)} />;
}

/** Visible name, linked to the real meter by the vendor. */
export function MeterLabel({ className, ...props }: MeterLabelProps) {
  return <VendorMeterLabel {...fixedHostProps(props, 'label')} className={classes('arise-meter__label', className)} />;
}

/** The same formatted reading; hidden from assistive tech to avoid duplicate announcements. */
export function MeterValue({ className, ...props }: MeterValueProps) {
  return <VendorMeterValue {...fixedHostProps(props, 'value')}
    aria-hidden={true} className={classes('arise-meter__value', className)} />;
}

export function MeterTrack({ className, ...props }: MeterTrackProps) {
  return <VendorMeterTrack {...fixedHostProps(props, 'track')} className={classes('arise-meter__track cyber-shape-frame', className)} />;
}

/** Decorative fill with vendor-owned percentage geometry. */
export function MeterIndicator({ className, ...props }: MeterIndicatorProps) {
  return <VendorMeterIndicator {...fixedHostProps(props, 'indicator')}
    aria-hidden={true} className={classes('arise-meter__indicator', className)} />;
}

/** Default-only read-only range measurement; not an interactive Slider or task Progress. */
export const Meter = Object.assign(MeterRoot, {
  Label: MeterLabel,
  Value: MeterValue,
  Track: MeterTrack,
  Indicator: MeterIndicator,
});
