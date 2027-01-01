import { useId, useState, type FormEventHandler } from 'react';
import { Slider, SliderControl, SliderIndicator, SliderThumb, SliderTrack, SliderValue } from '@ui-sdk/react/slider';
import './resonance-range-lab.css';

const initialBand = [25, 70];
const formatResonance = (value: number) => value + '%';

/** Gallery-only calibration. The named range is recorded locally, never sent. */
export function ResonanceRangeLab() {
  const title = useId();
  const label = useId();
  const hint = useId();
  const formId = useId();
  const [glow, setGlow] = useState(false);
  const [receipt, setReceipt] = useState('');
  const record: FormEventHandler<HTMLFormElement> = event => {
    event.preventDefault();
    const value = new FormData(event.currentTarget).get('resonance');
    setReceipt(typeof value === 'string' ? value : '');
  };

  return (
    <section id="resonance-range-lab" className="arise-resonance-range" aria-labelledby={title}
      data-resonance-glow={glow ? 'on' : 'off'}>
      <span className="arise-resonance-range__frame cyber-shape-frame" aria-hidden="true" />
      <header className="arise-resonance-range__header">
        <p className="arise-resonance-range__caption">Vercel UI SDK · local preview</p>
        <h2 id={title}>Resonance Range Lab</h2>
        <p id={hint}>Set the minimum and maximum with the arrow keys or drag either thumb. The ends stay at least 20 points apart.</p>
        <button type="button" className="arise-resonance-range__glow" aria-pressed={glow}
          onClick={() => setGlow(enabled => !enabled)}>Frame glow</button>
      </header>
      <Slider defaultValue={initialBand} min={0} max={100} step={5} largeStep={20}
        minStepsBetweenThumbs={4} format={formatResonance} name="resonance" form={formId}
        aria-labelledby={label} aria-describedby={hint}>
        <div className="arise-resonance-range__readout">
          <span id={label}>Resonance band</span>
          <SliderValue />
        </div>
        <SliderControl className="arise-resonance-range__control">
          <SliderTrack className="arise-resonance-range__track">
            <SliderIndicator className="arise-resonance-range__indicator" />
            <SliderThumb index={0} aria-label="Minimum resonance" aria-describedby={hint} className="arise-resonance-range__thumb">
              <span className="arise-resonance-range__face cyber-shape-frame" aria-hidden="true" />
            </SliderThumb>
            <SliderThumb index={1} aria-label="Maximum resonance" aria-describedby={hint} className="arise-resonance-range__thumb">
              <span className="arise-resonance-range__face cyber-shape-frame" aria-hidden="true" />
            </SliderThumb>
          </SliderTrack>
        </SliderControl>
        <div className="arise-resonance-range__scale" aria-hidden="true"><span>0%</span><span>100%</span></div>
      </Slider>
      <form id={formId} className="arise-resonance-range__actions" onSubmit={record} onReset={() => setReceipt('')}>
        <button type="submit">Record range</button>
        <button type="reset">Reset range</button>
      </form>
      <p className="arise-resonance-range__receipt">Recorded locally: <output id="resonance-range-receipt">{receipt || 'None'}</output></p>
    </section>
  );
}
