import { useEffect, useRef, useState } from 'react';
import { Meter, MeterIndicator, MeterLabel, MeterTrack, MeterValue } from '@arise-ui/ui';

/** A real controlled measurement, not a task-progress bar or simulated slider. */
export function MeterResourceLab() {
  const [reading, setReading] = useState(40);
  const [hasChanged, setHasChanged] = useState(false);
  const [refTags, setRefTags] = useState('');
  const root = useRef<HTMLDivElement>(null);
  const label = useRef<HTMLSpanElement>(null);
  const value = useRef<HTMLSpanElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const indicator = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const nodes = [root.current, label.current, value.current, track.current, indicator.current];
    if (root.current && nodes.every(node => node && root.current!.contains(node))) {
      setRefTags(nodes.map(node => node!.tagName).join('/'));
    }
  }, []);

  return (
    <section id="meter-resource-lab" aria-labelledby="meter-resource-heading"
      className="mx-auto w-full min-w-0 max-w-3xl px-3 pb-10 sm:px-6">
      <div className="grid min-w-0 gap-5 rounded-sm border border-primary/50 bg-card p-4 sm:p-6">
        <header className="min-w-0">
          <p className="text-sm font-semibold uppercase tracking-widest text-accent">Vercel UI SDK · Default</p>
          <h2 id="meter-resource-heading" className="text-xl font-bold">Resource Meter Lab</h2>
          <p className="text-sm">A live reading within a known range. It can rise or fall without representing task completion.</p>
        </header>
        <Meter id="meter-resource" value={reading} ref={root}>
          <MeterLabel ref={label}>Mana reserve</MeterLabel>
          <MeterValue ref={value} />
          <MeterTrack ref={track}><MeterIndicator ref={indicator} /></MeterTrack>
        </Meter>
        <div className="flex min-w-0 flex-wrap gap-2">
          {([[0, 'Deplete'], [68, 'Recover'], [100, 'Restore']] as const).map(([next, text]) => (
            <button key={next} id={'meter-set-' + next} type="button" onClick={() => { setReading(next); setHasChanged(true); }}
              className="min-h-11 min-w-11 rounded-sm border border-primary/70 px-3 font-semibold text-foreground hover:border-accent focus-visible:outline-2 focus-visible:outline-accent">
              {text}
            </button>
          ))}
        </div>
        <p id="meter-resource-status" role="status" aria-live="polite" aria-atomic="true" className="sr-only">
          {hasChanged ? 'Mana reserve: ' + reading + '%' : ''}
        </p>
        <Meter id="meter-sensor" value={12.5} min={-20} max={45} locale="de-DE"
          format={{ maximumFractionDigits: 1 }} getValueLabel={(_, detail) => 'Temperature ' + detail.formatted + ' °C'}>
          <Meter.Label>Sensor temperature</Meter.Label>
          <Meter.Value />
          <Meter.Track><Meter.Indicator /></Meter.Track>
        </Meter>
        <output id="meter-ref-tags" hidden>{refTags}</output>
      </div>
    </section>
  );
}
