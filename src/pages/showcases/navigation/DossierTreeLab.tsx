import { useId, useState } from 'react';
import {
  Tree,
  TreeGroup,
  TreeItem,
  TreeItemIndicator,
  TreeItemLabel,
} from '@ui-sdk/react/tree';
import type { TreeItemData } from '@ui-sdk/core/tree';
import './dossier-tree-lab.css';

type Dossier = Omit<TreeItemData, 'children' | 'href'> & {
  detail: string;
  children?: Dossier[];
};

const dossiers: Dossier[] = [
  { value: 'surfaces', label: 'Surface records', detail: 'Reference geometry for the System UI preview.', children: [
    { value: 'perimeter', label: 'Perimeter geometry', detail: 'Continuous cut edges in the preview.' },
    { value: 'retired', label: 'Retired calibration', detail: 'This preview record is unavailable.', disabled: true },
  ] },
  { value: 'signals', label: 'Signal records', detail: 'Local interface feedback examples.', children: [
    { value: 'broadcast', label: 'Broadcast sequence', detail: 'A local example of sequenced interface notices.' },
    { value: 'motion', label: 'Reduced-motion and forced-color reference', detail: 'A reference for static feedback and visible focus.' },
  ] },
];
const initialDossier = 'perimeter';
const dossierDetails = new Map(dossiers.flatMap(branch => [branch, ...(branch.children ?? [])])
  .map(dossier => [dossier.value, { label: dossier.label, detail: dossier.detail }]));

function renderDossiers(nodes: Dossier[]) {
  return nodes.map(node => (
    <TreeItem key={node.value} value={node.value} label={node.label} disabled={node.disabled}
      data-dossier-item={node.value}>
      <span className="arise-dossier-tree__row">
        {node.children ? (
          <TreeItemIndicator className="arise-dossier-tree__indicator">
            <span aria-hidden="true">›</span>
          </TreeItemIndicator>
        ) : <span aria-hidden="true" className="arise-dossier-tree__leaf">•</span>}
        <TreeItemLabel className="arise-dossier-tree__label">{node.label}</TreeItemLabel>
      </span>
      {node.children && <TreeGroup>{renderDossiers(node.children)}</TreeGroup>}
    </TreeItem>
  ));
}

/** A gallery-only composition of the locked Vercel UI SDK Tree parts. */
export function DossierTreeLab() {
  const title = useId();
  const instructions = useId();
  const [selected, setSelected] = useState<string | null>(initialDossier);
  const [glow, setGlow] = useState(false);
  const record = selected === null ? undefined : dossierDetails.get(selected);

  return (
    <section id="dossier-tree-lab" className="arise-dossier-tree" aria-labelledby={title}
      data-dossier-glow={glow ? 'on' : 'off'}>
      <span aria-hidden="true" className="arise-dossier-tree__frame cyber-shape-frame" />
      <header className="arise-dossier-tree__header">
        <p className="arise-dossier-tree__caption">Vercel UI SDK · local preview</p>
        <h2 id={title}>Dossier Tree Lab</h2>
        <p id={instructions}>Arrow keys move or open branches. Enter or Space selects a record.</p>
        <button type="button" className="arise-dossier-tree__effects" aria-pressed={glow}
          onClick={() => setGlow(enabled => !enabled)}>Frame glow</button>
      </header>
      <div className="arise-dossier-tree__layout">
        <Tree items={dossiers} mode="single" value={selected} onValueChange={setSelected}
          defaultExpanded={['surfaces']} activation="manual" expandOnPress={false}
          focusableWhenDisabled={false} aria-labelledby={title} aria-describedby={instructions}>
          {renderDossiers(dossiers)}
        </Tree>
        <div className="arise-dossier-tree__readout" aria-live="polite" aria-atomic="true" data-dossier-readout={selected ?? ''}>
          <p className="arise-dossier-tree__caption">Selected record</p>
          <h3>{record?.label ?? 'No record selected'}</h3>
          {record && <p>{record.detail}</p>}
        </div>
      </div>
    </section>
  );
}
