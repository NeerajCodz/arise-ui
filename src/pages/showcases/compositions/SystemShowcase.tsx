import { useId, useRef, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Meter, SystemInventory, SystemMetricList, SystemNotification, SystemPanel, SystemQuestPanel, type SystemEffects, type SystemInventoryItem, type SystemMetricItem } from '@arise-ui/ui';
import { advanceFieldExercise, getFieldExercise, type FieldExerciseStep } from './system-field-exercise';
import './system-showcase.css';

const fieldMetrics: readonly SystemMetricItem[] = [
  { id: 'tier', label: 'Access tier', kind: 'text', value: '02' },
  { id: 'capacity', label: 'Available capacity', kind: 'ratio', value: 8, max: 12 },
];

const rewards: readonly SystemInventoryItem[] = [
  { id: 'merit', name: 'merit points', quantity: 25, description: 'Illustrative merit points; not issued by this preview.' },
  { id: 'token', name: 'Archive access token', description: 'Illustrative access token; not issued by this preview.' },
];

export function SystemShowcase() {
  const [effects, setEffects] = useState<SystemEffects>('on');
  const [showNotice, setShowNotice] = useState(true);
  const [selectedReward, setSelectedReward] = useState<string | null>('merit');
  const [exerciseStep, setExerciseStep] = useState<FieldExerciseStep>(0);
  const questId = useId();
  const { tasks, readings, submitted, status, action } = getFieldExercise(exerciseStep);
  const restoreNoticeRef = useRef<HTMLButtonElement>(null);

  function dismissNotice() {
    setShowNotice(false);
    restoreNoticeRef.current?.focus();
  }

  return (
    <div className="arise-system-preview">
      <header className="arise-system-preview__header">
        <Link to="/ui" className="arise-system-preview__back">
          <ArrowLeft size={16} aria-hidden="true" />
          Component showcases
        </Link>
        <p className="arise-system-preview__eyebrow">Arise UI / Compositions</p>
        <h1>System UI</h1>
        <p>Layered panels, readable objectives and structured notifications. All data in this showcase is illustrative and does not represent a real account or game state.</p>
        <div className="arise-system-preview__controls">
          <button
            type="button"
            aria-pressed={effects === 'on'}
            onClick={() => setEffects((current) => current === 'on' ? 'off' : 'on')}
          >
            Panel glow
          </button>
          <button type="button" ref={restoreNoticeRef} onClick={() => setShowNotice(true)}>
            Restore sample notice
          </button>
        </div>
      </header>

      {showNotice && (
        <SystemNotification
          effects={effects}
          tone="info"
          title="Field briefing available"
          announce="off"
          onDismiss={dismissNotice}
          dismissLabel="Dismiss sample briefing"
        >
          Review the objective and its remaining tasks below.
        </SystemNotification>
      )}

      <div className="arise-system-preview__grid">
        <SystemPanel
          title="Field status"
          eyebrow="Profile / 07"
          description="Illustrative readiness and resource information."
          effects={effects}
          status={<span className="arise-system-preview__tag" data-state="complete">Ready</span>}
        >
          <SystemMetricList aria-label="Field metrics" items={fieldMetrics} />
          <Meter className="arise-system-preview__readiness" value={72}>
            <Meter.Label>Readiness</Meter.Label>
            <Meter.Value />
            <Meter.Track><Meter.Indicator /></Meter.Track>
          </Meter>
        </SystemPanel>

        <div className="arise-system-preview__mission">
          <SystemQuestPanel
            id={questId}
            title="Survey the northern relay"
            eyebrow="Quest / Objective 04"
            description="Prepare a short sample report from the relay inspection."
            effects={effects}
            items={tasks}
          />
          <div className="arise-system-preview__exercise" role="group" aria-label="Relay exercise">
            <span className="arise-system-preview__exercise-frame cyber-shape-frame" aria-hidden="true" />
            <div className="arise-system-preview__exercise-summary">
              <span className="arise-system-preview__eyebrow" aria-hidden="true">Relay exercise</span>
              <span className="arise-system-preview__exercise-readings" aria-hidden="true">
                {[1, 2, 3].map(reading => <span key={reading} data-reading-recorded={reading <= readings} />)}
              </span>
              <p role="status" aria-atomic="true">{status}</p>
            </div>
            <button type="button" aria-controls={questId} onClick={() => setExerciseStep(advanceFieldExercise)}>
              {action}
            </button>
          </div>
        </div>

        <SystemPanel
          className="arise-system-preview__reward"
          title="Reward preview"
          eyebrow="Objective / Completion grant"
          description="Illustrative rewards for this objective. Nothing is issued by this preview."
          tone="success"
          effects={effects}
          status={<span className="arise-system-preview__tag" data-state={submitted ? 'complete' : undefined}>
            {submitted ? 'Sample complete' : 'Pending completion'}
          </span>}
        >
          <SystemInventory label="Completion grant preview" items={rewards} selectedId={selectedReward}
            onSelectionChange={setSelectedReward} />
        </SystemPanel>
      </div>

      <section className="arise-system-preview__examples" aria-label="Additional notification examples">
        <SystemNotification title="Report accepted" tone="success" effects={effects} announce="off">
          A completed submission example.
        </SystemNotification>
        <SystemNotification title="Reading needs review" tone="warning" effects={effects} announce="off">
          A caution state, not a real warning about your system.
        </SystemNotification>
        <SystemNotification title="Unable to open report" tone="destructive" effects={effects} announce="off">
          An error example with explanatory text.
        </SystemNotification>
      </section>
    </div>
  );
}

export default SystemShowcase;
