import { useRef, useState } from 'react';
import { ArrowLeft, Gift } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Progress, SystemNotification, SystemObjectiveList, SystemPanel, summarizeSystemObjectives, type SystemEffects, type SystemObjectiveItem } from '@arise-ui/ui';
import './system-showcase.css';

const tasks: readonly SystemObjectiveItem[] = [
  { id: 'route', title: 'Review route notes', state: 'complete' },
  { id: 'equipment', title: 'Verify equipment manifest', state: 'complete' },
  { id: 'readings', title: 'Collect three sample readings', state: 'active' },
  { id: 'report', title: 'Submit the field report', state: 'pending' },
];

const { total, completed, remaining, percent } = summarizeSystemObjectives(tasks);

export function SystemShowcase() {
  const [effects, setEffects] = useState<SystemEffects>('on');
  const [showNotice, setShowNotice] = useState(true);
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
          <dl className="arise-system-preview__metrics">
            <div><dt>Access tier</dt><dd>02</dd></div>
            <div><dt>Available capacity</dt><dd>8 / 12</dd></div>
            <div>
              <dt>Readiness</dt><dd>72%</dd>
              <dd className="arise-system-preview__readiness-meter">
                {/* This existing family forwards value to Radix and updates its fill.
                    No CRT effects, even when the surrounding panel glow is enabled. */}
                <Progress
                  version="terminal-window"
                  effects="off"
                  value={72}
                  aria-label="Readiness"
                  className="arise-system-preview__progress"
                />
              </dd>
            </div>
          </dl>
        </SystemPanel>

        <SystemPanel
          title="Survey the northern relay"
          eyebrow="Quest / Objective 04"
          description="Prepare a short sample report from the relay inspection."
          effects={effects}
          status={<span className="arise-system-preview__tag" data-state="active">In progress</span>}
          footer={<span>{remaining} tasks remaining</span>}
        >
          <div className="arise-system-preview__summary">
            <span>Objective progress</span>
            <strong>{completed} / {total} tasks complete</strong>
          </div>
          <Progress
            version="terminal-window"
            effects="off"
            value={percent}
            aria-label="Objective completion"
            getValueLabel={() => `${completed} of ${total} tasks complete`}
            className="arise-system-preview__progress"
          />
          <SystemObjectiveList aria-label="Objective tasks" items={tasks} />
        </SystemPanel>

        <SystemPanel
          className="arise-system-preview__reward"
          title="Reward preview"
          eyebrow="Objective / Completion grant"
          description="Illustrative rewards shown before the final report. Nothing is issued by this preview."
          tone="success"
          effects={effects}
          status={<span className="arise-system-preview__tag">Pending completion</span>}
        >
          <ul className="arise-system-preview__rewards">
            <li><Gift size={19} aria-hidden="true" /><span>25 merit points</span></li>
            <li><Gift size={19} aria-hidden="true" /><span>Archive access token</span></li>
          </ul>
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
