import { useId, useState } from 'react';
import { FileInput } from '@arise-ui/ui';

/** Local metadata only. The example neither reads file contents nor uploads. */
export function FileInputResourceLab() {
  const hint = useId();
  const [message, setMessage] = useState('');
  const [receipt, setReceipt] = useState('');
  return (
    <section id="file-input-resource-lab" aria-labelledby="file-input-resource-heading"
      className="mx-auto w-full min-w-0 max-w-3xl px-3 pb-10 sm:px-6">
      <div className="grid min-w-0 gap-4 rounded-sm border border-primary/50 bg-card p-4 sm:p-6">
        <header className="min-w-0">
          <p className="text-sm font-semibold uppercase tracking-widest text-accent">Vercel UI SDK · Default</p>
          <h2 id="file-input-resource-heading" className="text-xl font-bold">Local Manifest Picker</h2>
          <p id={hint} className="text-sm">Choose one .txt file, up to 1 KB. Record shows its name and size here; no upload occurs.</p>
        </header>
        <button id="file-input-before" type="button" className="sr-only focus:not-sr-only">Before local picker</button>
        <FileInput id="file-input-sample" form="file-input-request" name="manifest" accept=".txt" maxSize={1024} required
          onValueChange={() => setMessage('')}
          onReject={() => setMessage('That file could not be selected. Choose a .txt file up to 1 KB.')}>
          <FileInput.Trigger id="file-input-choose" aria-describedby={hint}>Choose a file</FileInput.Trigger>
          <FileInput.List aria-label="Selected file">
            <FileInput.Item><FileInput.Remove>Remove</FileInput.Remove></FileInput.Item>
          </FileInput.List>
        </FileInput>
        <p className="text-sm">{message}</p>
        <form id="file-input-request" className="flex min-w-0 flex-wrap gap-2"
          onSubmit={event => {
            event.preventDefault();
            const file = new FormData(event.currentTarget).get('manifest');
            setReceipt(file instanceof File ? file.name + ' · ' + file.size + ' bytes' : '');
          }}
          onReset={() => { setMessage(''); setReceipt(''); }}>
          <button type="submit" className="min-h-11 rounded-sm border border-primary/60 px-3 font-semibold">Record</button>
          <button type="reset" className="min-h-11 rounded-sm border border-primary/60 px-3 font-semibold">Reset</button>
        </form>
        <p className="text-sm">Recorded file: <output id="file-input-receipt" className="break-all">{receipt}</output></p>
      </div>
    </section>
  );
}
