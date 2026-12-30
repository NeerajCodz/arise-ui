import {
  SegmentedControl,
  SegmentedControlIndicator,
  SegmentedControlItem,
} from '@ui-sdk/react/segmented-control';

export const fieldModes = {
  survey: { label: 'Survey', description: 'Wide scan with steady, low-noise readings.' },
  trace: { label: 'Trace', description: 'Narrow scan for following a single signal.' },
  standby: { label: 'Standby', description: 'Hold the current reading without advancing the scan.' },
} as const;

export type FieldMode = keyof typeof fieldModes;

export function FieldModeControl({
  value, onChange,
}: {
  value: FieldMode;
  onChange: (value: FieldMode) => void;
}) {
  return (
    <SegmentedControl<FieldMode>
      aria-label="Field mode"
      className="arise-field-control"
      value={value}
      onValueChange={(mode) => {
        if (mode !== null) onChange(mode);
      }}
    >
      <SegmentedControlIndicator className="arise-field-control__indicator cyber-shape-frame" />
      {(Object.keys(fieldModes) as FieldMode[]).map((mode) => (
        <SegmentedControlItem className="arise-field-control__item" key={mode} value={mode}>
          {fieldModes[mode].label}
        </SegmentedControlItem>
      ))}
    </SegmentedControl>
  );
}
