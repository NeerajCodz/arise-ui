import { useId, useState, type FormEventHandler } from 'react';
import {
  Combobox, ComboboxClear, ComboboxContent, ComboboxEmpty, ComboboxInput, ComboboxItem,
  ComboboxItemIndicator, ComboboxItemText, ComboboxLabel, ComboboxList, ComboboxTrigger,
} from '@ui-sdk/react/combobox';
import { Check, ChevronsUpDown, X } from 'lucide-react';
import './signal-channel-lab.css';

const channels = [
  { value: 'aurora-relay', label: 'Aurora Relay', disabled: false },
  { value: 'echo-relay', label: 'Echo Relay', disabled: true },
  { value: 'echo-gate', label: 'Echo Gate', disabled: false },
  { value: 'veil-uplink', label: 'Veil Uplink', disabled: false },
] as const;
const channelLabel = (value: string) => channels.find(channel => channel.value === value)?.label ?? value;

/** The editable text is a query; only the selected channel ID is recorded. */
export function SignalChannelLab() {
  const title = useId();
  const hint = useId();
  const formId = useId();
  const [receipt, setReceipt] = useState('');
  const record: FormEventHandler<HTMLFormElement> = event => {
    event.preventDefault();
    const value = new FormData(event.currentTarget).get('channel');
    setReceipt(typeof value === 'string' ? value : '');
  };

  return (
    <section id="signal-channel-lab" className="arise-signal-channel" aria-labelledby={title}>
      <span className="arise-signal-channel__frame cyber-shape-frame" aria-hidden="true" />
      <header className="arise-signal-channel__header">
        <p className="arise-signal-channel__caption">Vercel UI SDK · local preview</p>
        <h2 id={title}>Signal Channel Lab</h2>
        <p id={hint}>Type to filter, then choose a channel. Echo Relay is offline. Only your selected channel ID is recorded locally.</p>
      </header>
      <form id={formId} onSubmit={record} onReset={() => setReceipt('')}>
        <Combobox defaultValue="aurora-relay" itemToLabel={channelLabel} name="channel" form={formId}
          presentation="popover" loop={false}>
          <ComboboxLabel className="arise-signal-channel__label">Signal channel</ComboboxLabel>
          <div className="arise-signal-channel__entry">
            <ComboboxInput className="arise-signal-channel__input" aria-describedby={hint}
              placeholder="Find a channel" />
            <span className="arise-signal-channel__clear-slot">
              <ComboboxClear className="arise-signal-channel__icon" aria-label="Clear channel">
                <X size={16} aria-hidden="true" />
              </ComboboxClear>
            </span>
            <ComboboxTrigger className="arise-signal-channel__icon" aria-label="Show channels">
              <ChevronsUpDown size={16} aria-hidden="true" />
            </ComboboxTrigger>
          </div>
          <ComboboxContent className="arise-signal-channel__popup" sideOffset={6} collisionPadding={12}>
            <ComboboxEmpty className="arise-signal-channel__empty">No channels match.</ComboboxEmpty>
            <ComboboxList>
              {channels.map(channel => (
                <ComboboxItem key={channel.value} value={channel.value} label={channel.label}
                  disabled={channel.disabled} className="arise-signal-channel__option">
                  <ComboboxItemText />
                  <ComboboxItemIndicator><Check size={16} aria-hidden="true" /></ComboboxItemIndicator>
                </ComboboxItem>
              ))}
            </ComboboxList>
          </ComboboxContent>
        </Combobox>
        <div className="arise-signal-channel__actions">
          <button type="submit">Record channel</button>
          <button type="reset">Reset channel</button>
        </div>
      </form>
      <p className="arise-signal-channel__receipt">Recorded locally: <output>{receipt || 'None'}</output></p>
    </section>
  );
}
