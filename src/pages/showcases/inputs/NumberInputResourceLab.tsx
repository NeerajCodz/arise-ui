import { useEffect, useId, useRef, useState, type FormEventHandler } from 'react';
import { NumberInput } from '@arise-ui/ui';

/** Local demonstration; addresses no service and sends no real allocation. */
export function NumberInputResourceLab() {
  const englishLabel = useId();
  const germanLabel = useId();
  const hint = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const minusRef = useRef<HTMLButtonElement>(null);
  const plusRef = useRef<HTMLButtonElement>(null);
  const [receipt, setReceipt] = useState('');
  const [tags, setTags] = useState('');

  useEffect(() => {
    const parts = [rootRef.current, inputRef.current, minusRef.current, plusRef.current];
    if (parts.every(part => part && rootRef.current!.contains(part))) {
      setTags(parts.map(part => part!.tagName).join('/'));
    }
  }, []);

  const submit: FormEventHandler<HTMLFormElement> = event => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setReceipt(String(data.get('quantity') ?? ''));
  };
  return (
    <section id="number-input-resource-lab" aria-labelledby="number-input-resource-heading"
      className="mx-auto w-full min-w-0 max-w-3xl px-3 pb-10 sm:px-6">
      <div className="grid min-w-0 gap-5 rounded-sm border border-primary/50 bg-card p-4 sm:p-6">
        <header className="min-w-0">
          <p className="text-sm font-semibold uppercase tracking-widest text-accent">Vercel UI SDK · Default</p>
          <h2 id="number-input-resource-heading" className="text-xl font-bold">Resource Quantity Lab</h2>
          <p id={hint} className="text-sm">Type a number or use Up and Down arrows. Submitting this local demo shows the raw quantity.</p>
        </header>
        <button id="number-input-before" type="button" className="sr-only focus:not-sr-only">Before quantity controls</button>
        <div className="grid min-w-0 gap-2">
          <span id={englishLabel} className="text-sm font-semibold">Shard allocation</span>
          <NumberInput id="number-input-en" name="quantity" form="number-input-request" locale="en-US"
            min={0} max={2} step={0.25} defaultValue={1.25} required ref={rootRef}
            format={{ minimumFractionDigits: 2, maximumFractionDigits: 2 }}>
            <NumberInput.Group>
              <NumberInput.Decrement aria-label="Decrease shard allocation" ref={minusRef}>−</NumberInput.Decrement>
              <NumberInput.Control aria-labelledby={englishLabel} aria-describedby={hint} ref={inputRef} />
              <NumberInput.Increment aria-label="Increase shard allocation" ref={plusRef}>+</NumberInput.Increment>
            </NumberInput.Group>
          </NumberInput>
          <form id="number-input-request" onSubmit={submit} onReset={() => setReceipt('')}
            className="flex min-w-0 flex-wrap gap-2">
            <button type="submit" className="min-h-11 rounded-sm border border-primary/60 px-3 font-semibold">Record</button>
            <button type="reset" className="min-h-11 rounded-sm border border-primary/60 px-3 font-semibold">Reset</button>
          </form>
          <p className="text-sm">Submitted amount: <output id="number-input-submit-receipt" className="break-all">{receipt}</output></p>
        </div>
        <div className="grid min-w-0 gap-2">
          <span id={germanLabel} className="text-sm font-semibold">Sensor threshold (German format)</span>
          <NumberInput id="number-input-de" name="threshold" form="number-input-calibration"
            defaultValue={1234.5} min={0} max={2000} step={0.25} locale="de-DE"
            format={{ minimumFractionDigits: 2, maximumFractionDigits: 2 }}>
            <NumberInput.Group>
              <NumberInput.Decrement aria-label="Decrease sensor threshold">−</NumberInput.Decrement>
              <NumberInput.Control aria-labelledby={germanLabel} aria-describedby={hint} />
              <NumberInput.Increment aria-label="Increase sensor threshold">+</NumberInput.Increment>
            </NumberInput.Group>
          </NumberInput>
          <form id="number-input-calibration" onSubmit={event => event.preventDefault()}>
            <button type="reset" className="min-h-11 rounded-sm border border-primary/60 px-3 font-semibold">Reset threshold</button>
          </form>
        </div>
        <form id="number-input-state-form" className="grid min-w-0 gap-3" onSubmit={event => event.preventDefault()}>
          <NumberInput id="number-input-readonly" name="reference" value={7} readOnly>
            <NumberInput.Group>
              <NumberInput.Decrement aria-label="Decrease reference quantity">−</NumberInput.Decrement>
              <NumberInput.Control aria-label="Reference quantity" />
              <NumberInput.Increment aria-label="Increase reference quantity">+</NumberInput.Increment>
            </NumberInput.Group>
          </NumberInput>
          <NumberInput id="number-input-disabled" name="unavailable" value={9} disabled>
            <NumberInput.Group>
              <NumberInput.Decrement aria-label="Decrease unavailable quantity">−</NumberInput.Decrement>
              <NumberInput.Control aria-label="Unavailable quantity" />
              <NumberInput.Increment aria-label="Increase unavailable quantity">+</NumberInput.Increment>
            </NumberInput.Group>
          </NumberInput>
        </form>
        <output id="number-input-ref-tags" hidden>{tags}</output>
      </div>
    </section>
  );
}
