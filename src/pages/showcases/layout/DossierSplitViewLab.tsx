import { useId, useState } from 'react';
import { Resizable, ResizableHandle, ResizablePanel } from '@ui-sdk/react/resizable';
import './dossier-split-view-lab.css';

const initialSplit = [50, 50];

/** Gallery-only local split view. Vercel owns the size, direction, keys and drag. */
export function DossierSplitViewLab() {
  const title = useId();
  const hint = useId();
  const records = useId();
  const detail = useId();
  const separator = useId();
  const [stacked, setStacked] = useState(false);
  const [mirrored, setMirrored] = useState(false);
  const [locked, setLocked] = useState(false);
  const [commit, setCommit] = useState({layout: initialSplit, reason: 'initial'});

  return (
    <section id="dossier-split-view-lab" className="arise-dossier-split" aria-labelledby={title}>
      <span aria-hidden="true" className="arise-dossier-split__frame cyber-shape-frame" />
      <header className="arise-dossier-split__header">
        <p className="arise-dossier-split__caption">Vercel UI SDK · local preview</p>
        <h2 id={title}>Dossier Split View Lab</h2>
        <p id={hint}>Drag the divider or focus it and use the arrow keys. Hold Shift for larger steps;
          Home and End reach the pane limits. Stack the panes or mirror their direction to try the native layout.</p>
      </header>
      <div className="arise-dossier-split__controls">
        <button type="button" data-split-control="stack" aria-pressed={stacked}
          onClick={() => setStacked(value => !value)}>Stack panels</button>
        <button type="button" data-split-control="mirror" aria-pressed={mirrored}
          onClick={() => setMirrored(value => !value)}>Mirror layout</button>
        <button type="button" data-split-control="lock" aria-pressed={locked}
          onClick={() => setLocked(value => !value)}>Lock divider</button>
      </div>
      <Resizable className="arise-dossier-split__group" orientation={stacked ? 'vertical' : 'horizontal'}
        dir={mirrored ? 'rtl' : 'ltr'} disabled={locked} step={5} largeStep={15}
        onLayoutCommit={(layout, details) => setCommit({layout, reason: details.reason})}>
        <ResizablePanel id={records} data-split-panel="records" defaultSize={50} minSize={30} maxSize={70}>
          <div className="arise-dossier-split__pane">
            <p className="arise-dossier-split__caption">01</p>
            <h3>Records</h3>
            <p>Frame</p><p>Signal</p>
          </div>
        </ResizablePanel>
        <ResizableHandle id={separator} className="arise-dossier-split__handle"
          aria-label="Resize dossier records" aria-describedby={hint}>
          <span aria-hidden="true" className="arise-dossier-split__grip" />
        </ResizableHandle>
        <ResizablePanel id={detail} data-split-panel="detail" defaultSize={50} minSize={30} maxSize={70}>
          <div className="arise-dossier-split__pane">
            <p className="arise-dossier-split__caption">02</p>
            <h3>Detail</h3>
            <p>Local preview</p>
          </div>
        </ResizablePanel>
      </Resizable>
      <p>Last committed split: <output aria-live="polite" data-split-receipt="" data-reason={commit.reason}>
        {commit.layout.map(value => Math.round(value * 10) / 10 + '%').join(' / ')}
      </output></p>
    </section>
  );
}
