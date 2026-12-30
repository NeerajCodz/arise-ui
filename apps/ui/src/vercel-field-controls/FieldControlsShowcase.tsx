import { useState } from 'react';
import { SystemPanel } from '@arise-ui/ui';
import { FieldModeControl, fieldModes, type FieldMode } from './FieldModeControl';

export default function FieldControlsShowcase() {
  const [mode, setMode] = useState<FieldMode>('survey');

  return (
    <div className="arise-field-lab">
      <SystemPanel title="Field Controls Lab" eyebrow="Vercel UI SDK / behavior preview" effects="off">
        <div className="arise-field-lab__console" data-field-mode={mode}>
          <p>Switch between three signal modes. Vercel UI SDK handles selection and keyboard navigation; Arise draws the moving corner frame.</p>
          <FieldModeControl value={mode} onChange={setMode} />
          <p className="arise-field-lab__reading">{fieldModes[mode].description}</p>
        </div>
      </SystemPanel>
    </div>
  );
}
