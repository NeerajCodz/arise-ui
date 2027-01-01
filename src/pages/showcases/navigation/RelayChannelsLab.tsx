import { useId, useState } from 'react';
import { Tabs, TabsIndicator, TabsList, TabsPanel, TabsTab } from '@ui-sdk/react/tabs';
import './relay-channels-lab.css';

/** Gallery-only example of Vercel's native manual Tabs and measured indicator. */
export function RelayChannelsLab() {
  const title = useId();
  const hint = useId();
  const [glow, setGlow] = useState(false);

  return (
    <section id="relay-channels-lab" className="arise-relay-channels" aria-labelledby={title}
      data-relay-glow={glow ? 'on' : 'off'}>
      <span aria-hidden="true" className="arise-relay-channels__frame cyber-shape-frame" />
      <header className="arise-relay-channels__header">
        <p className="arise-relay-channels__caption">Vercel UI SDK · local preview</p>
        <h2 id={title}>Relay Channels Lab</h2>
        <p id={hint}>Arrow keys move focus; Enter or Space opens a channel. The locked channel cannot open.</p>
        <button type="button" className="arise-relay-channels__glow" aria-pressed={glow}
          onClick={() => setGlow(enabled => !enabled)}>Frame glow</button>
      </header>
      <Tabs defaultValue="core" activation="manual" orientation="horizontal">
        <TabsList aria-label="Relay channels" aria-describedby={hint} className="arise-relay-channels__tabs">
          <TabsTab value="core" data-relay-tab="core">Core</TabsTab>
          <TabsTab value="locked" disabled data-relay-tab="locked">Locked</TabsTab>
          <TabsTab value="log" data-relay-tab="log">Log</TabsTab>
          <TabsIndicator aria-hidden="true" className="arise-relay-channels__indicator" />
        </TabsList>
        <TabsPanel value="core" keepMounted data-relay-panel="core" className="arise-relay-channels__panel">
          <p className="arise-relay-channels__caption">Channel 01 · Core</p>
          <h3>Relay ready</h3>
          <p>Interface calibration and native focus paths are available in this local preview.</p>
        </TabsPanel>
        <TabsPanel value="locked" keepMounted data-relay-panel="locked" className="arise-relay-channels__panel">
          <p className="arise-relay-channels__caption">Channel 02 · Locked</p>
          <h3>Channel unavailable</h3>
          <p>This channel is not selectable in the preview.</p>
        </TabsPanel>
        <TabsPanel value="log" keepMounted data-relay-panel="log" className="arise-relay-channels__panel">
          <p className="arise-relay-channels__caption">Channel 03 · Log</p>
          <h3>Local interface log</h3>
          <ul><li>Manual selection enabled.</li><li>No remote service connected.</li></ul>
        </TabsPanel>
      </Tabs>
    </section>
  );
}
